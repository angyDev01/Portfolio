-- ==============================================================================
-- MIGRATION : UNIFICATION & FIABILISATION DE LA MODÉRATION DES COMMENTAIRES
-- ==============================================================================
-- Script idempotent :
-- 1. Supprime les surcharges conflictuelles de post_announcement_comment (p_website vs p_website_honeypot / VARCHAR vs TEXT)
-- 2. Redéfinit une signature canonique unique avec p_website TEXT DEFAULT NULL
-- 3. Utilise COALESCE(v_moderated, FALSE) pour garantir is_approved et le statut 'pending'
-- 4. Assure l'existence de comments_moderated NOT NULL DEFAULT FALSE et les privilèges RLS associés.

BEGIN;

-- 1. Garantir la colonne comments_moderated sans valeur NULL
ALTER TABLE announcements
  ADD COLUMN IF NOT EXISTS comments_moderated BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE announcements
   SET comments_moderated = FALSE
 WHERE comments_moderated IS NULL;

-- 2. Nettoyer toutes les anciennes surcharges possibles de post_announcement_comment
DROP FUNCTION IF EXISTS public.post_announcement_comment(UUID, VARCHAR, TEXT, VARCHAR, TEXT);
DROP FUNCTION IF EXISTS public.post_announcement_comment(UUID, TEXT, TEXT, TEXT, TEXT);

-- 3. Signature canonique unique
CREATE OR REPLACE FUNCTION public.post_announcement_comment(
  p_announcement_id UUID,
  p_author_name TEXT,
  p_content TEXT,
  p_visitor_id TEXT,
  p_website TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_hash TEXT;
  v_allow_comments BOOLEAN;
  v_is_published BOOLEAN;
  v_moderated BOOLEAN;
  v_is_moderated BOOLEAN;
  v_recent_comments INT;
  v_clean_author TEXT;
  v_clean_content TEXT;
  v_new_comment announcement_comments%ROWTYPE;
BEGIN
  -- Honeypot anti-bot
  IF p_website IS NOT NULL AND length(btrim(p_website)) > 0 THEN
    RETURN jsonb_build_object('status', 'link_rejected', 'comment', NULL);
  END IF;

  -- Assainissement texte
  v_clean_author := regexp_replace(coalesce(p_author_name, ''), '[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]', '', 'g');
  v_clean_author := regexp_replace(v_clean_author, '\s+', ' ', 'g');
  v_clean_author := btrim(v_clean_author);

  v_clean_content := regexp_replace(coalesce(p_content, ''), '[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]', '', 'g');
  v_clean_content := regexp_replace(v_clean_content, '[ \t]+', ' ', 'g');
  v_clean_content := regexp_replace(v_clean_content, '\n{3,}', E'\n\n', 'g');
  v_clean_content := btrim(v_clean_content);

  IF length(v_clean_author) < 2 OR length(v_clean_author) > 80
     OR length(v_clean_content) < 2 OR length(v_clean_content) > 1500 THEN
    RETURN jsonb_build_object('status', 'invalid', 'comment', NULL);
  END IF;

  -- Interdiction explicite de liens
  IF v_clean_author ~* '(https?://|www\.)' OR v_clean_content ~* '(https?://|www\.)' THEN
    RETURN jsonb_build_object('status', 'link_rejected', 'comment', NULL);
  END IF;

  SELECT allow_comments, is_published, comments_moderated
    INTO v_allow_comments, v_is_published, v_moderated
    FROM announcements
   WHERE id = p_announcement_id;

  IF NOT FOUND OR NOT COALESCE(v_is_published, FALSE) OR NOT COALESCE(v_allow_comments, FALSE) THEN
    RETURN jsonb_build_object('status', 'closed', 'comment', NULL);
  END IF;

  v_is_moderated := COALESCE(v_moderated, FALSE);

  IF p_visitor_id IS NOT NULL AND length(btrim(p_visitor_id)) >= 8 THEN
    v_hash := encode(extensions.digest(btrim(p_visitor_id) || p_announcement_id::text, 'sha256'), 'hex');

    SELECT count(*) INTO v_recent_comments
      FROM announcement_comments
     WHERE visitor_hash = v_hash
       AND created_at > NOW() - INTERVAL '10 minutes';

    IF v_recent_comments >= 3 THEN
      RETURN jsonb_build_object('status', 'rate_limited', 'comment', NULL);
    END IF;

    PERFORM 1 FROM announcement_comments
     WHERE announcement_id = p_announcement_id
       AND visitor_hash = v_hash
       AND content = v_clean_content
       AND created_at > NOW() - INTERVAL '1 hour';
    IF FOUND THEN
      RETURN jsonb_build_object('status', 'duplicate', 'comment', NULL);
    END IF;
  ELSE
    v_hash := NULL;
  END IF;

  INSERT INTO announcement_comments (
    announcement_id,
    author_name,
    content,
    visitor_hash,
    is_approved
  ) VALUES (
    p_announcement_id,
    v_clean_author,
    v_clean_content,
    v_hash,
    NOT v_is_moderated
  )
  RETURNING * INTO v_new_comment;

  IF v_is_moderated THEN
    RETURN jsonb_build_object('status', 'pending', 'comment', NULL);
  END IF;

  RETURN jsonb_build_object(
    'status', 'ok',
    'comment', jsonb_build_object(
      'id', v_new_comment.id,
      'announcement_id', v_new_comment.announcement_id,
      'author_name', v_new_comment.author_name,
      'content', v_new_comment.content,
      'is_approved', v_new_comment.is_approved,
      'created_at', v_new_comment.created_at
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.post_announcement_comment(UUID, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- 4. Réaffirmation des politiques RLS de modération
ALTER TABLE announcement_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view approved comments" ON announcement_comments;
CREATE POLICY "Public can view approved comments" ON announcement_comments FOR SELECT TO anon, authenticated
USING (
  is_approved = TRUE
  AND EXISTS (
    SELECT 1 FROM announcements a
     WHERE a.id = announcement_comments.announcement_id
       AND a.is_published = TRUE
  )
);

DROP POLICY IF EXISTS "Admin can manage comments" ON announcement_comments;
CREATE POLICY "Admin can manage comments" ON announcement_comments FOR ALL TO authenticated
USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE INSERT, UPDATE, DELETE ON TABLE announcement_comments FROM anon;
GRANT SELECT ON TABLE announcement_comments TO anon, authenticated;
GRANT ALL ON TABLE announcement_comments TO authenticated;

COMMIT;
