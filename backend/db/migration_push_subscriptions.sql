-- ==============================================================================
-- MIGRATION : TABLE & RPCs DES ABONNEMENTS WEB PUSH PWA (push_subscriptions)
-- ==============================================================================
-- Stocke uniquement les clés techniques anonymes (endpoint, p256dh, auth)
-- nécessaires au protocole Web Push (VAPID).
-- Sécurité :
--   - Aucune lecture/écriture directe sur la table par `anon` ou `authenticated`.
--   - Abonnement / désabonnement via RPCs SECURITY DEFINER en écriture seule.
--   - Lecture et purge des abonnements expirés strictement réservées à l'admin
--     authentifié (public.is_admin()), sans besoin de SUPABASE_SERVICE_ROLE_KEY.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  topics TEXT[] NOT NULL DEFAULT ARRAY['projects', 'announcements']::TEXT[],
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_topics
  ON public.push_subscriptions USING GIN (topics);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Aucune lecture/écriture directe par les navigateurs (anon ou authenticated)
REVOKE ALL ON TABLE public.push_subscriptions FROM anon, authenticated;

DROP POLICY IF EXISTS "Admin can count push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Admin can count push subscriptions"
  ON public.push_subscriptions
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- RPC 1 : Enregistrement / mise à jour d'un abonnement visiteur (écriture seule)
CREATE OR REPLACE FUNCTION public.upsert_push_subscription(
  p_endpoint TEXT,
  p_p256dh TEXT,
  p_auth TEXT,
  p_topics TEXT[] DEFAULT ARRAY['projects', 'announcements']::TEXT[],
  p_user_agent TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_topics TEXT[];
BEGIN
  IF p_endpoint IS NULL OR length(p_endpoint) < 16 OR length(p_endpoint) > 2048 OR p_endpoint !~ '^https://' THEN
    RAISE EXCEPTION 'Invalid push endpoint' USING ERRCODE = '22023';
  END IF;
  IF p_p256dh IS NULL OR length(p_p256dh) < 16 OR length(p_p256dh) > 512 THEN
    RAISE EXCEPTION 'Invalid p256dh key' USING ERRCODE = '22023';
  END IF;
  IF p_auth IS NULL OR length(p_auth) < 8 OR length(p_auth) > 256 THEN
    RAISE EXCEPTION 'Invalid auth key' USING ERRCODE = '22023';
  END IF;

  SELECT ARRAY(
    SELECT DISTINCT t
    FROM unnest(COALESCE(p_topics, ARRAY['projects', 'announcements']::TEXT[])) AS t
    WHERE t IN ('projects', 'announcements')
  ) INTO v_clean_topics;

  IF v_clean_topics IS NULL OR array_length(v_clean_topics, 1) IS NULL THEN
    v_clean_topics := ARRAY['projects', 'announcements']::TEXT[];
  END IF;

  INSERT INTO public.push_subscriptions (endpoint, p256dh, auth, topics, user_agent, updated_at)
  VALUES (p_endpoint, p_p256dh, p_auth, v_clean_topics, left(p_user_agent, 240), NOW())
  ON CONFLICT (endpoint) DO UPDATE SET
    p256dh = EXCLUDED.p256dh,
    auth = EXCLUDED.auth,
    topics = EXCLUDED.topics,
    user_agent = EXCLUDED.user_agent,
    updated_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_push_subscription(TEXT, TEXT, TEXT, TEXT[], TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_push_subscription(TEXT, TEXT, TEXT, TEXT[], TEXT) TO anon, authenticated;

-- RPC 2 : Désabonnement d'un appareil (connaissance exacte de l'endpoint requise)
CREATE OR REPLACE FUNCTION public.delete_push_subscription(p_endpoint TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_endpoint IS NULL OR length(p_endpoint) < 16 OR p_endpoint !~ '^https://' THEN
    RETURN;
  END IF;
  DELETE FROM public.push_subscriptions WHERE endpoint = p_endpoint;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_push_subscription(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_push_subscription(TEXT) TO anon, authenticated;

-- RPC 3 : Lecture des abonnements pour l'envoi (réservé admin authentifié)
CREATE OR REPLACE FUNCTION public.get_push_subscriptions_for_admin(p_topic TEXT)
RETURNS TABLE (
  id UUID,
  endpoint TEXT,
  p256dh TEXT,
  auth TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
  FROM public.push_subscriptions AS ps
  WHERE p_topic = ANY(ps.topics);
END;
$$;

REVOKE ALL ON FUNCTION public.get_push_subscriptions_for_admin(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_push_subscriptions_for_admin(TEXT) TO authenticated;

-- RPC 4 : Purge des abonnements expirés 404/410 (réservé admin authentifié)
CREATE OR REPLACE FUNCTION public.delete_push_subscriptions_by_ids(p_ids UUID[])
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF p_ids IS NOT NULL AND array_length(p_ids, 1) IS NOT NULL THEN
    DELETE FROM public.push_subscriptions WHERE id = ANY(p_ids);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_push_subscriptions_by_ids(UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_push_subscriptions_by_ids(UUID[]) TO authenticated;
