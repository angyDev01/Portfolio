-- ==============================================================================
-- MIGRATION : TABLE DES DIPLÔMES ET CERTIFICATIONS (CREDENTIALS)
-- ==============================================================================
-- Cette migration crée la table des diplômes, certifications et formations
-- avec ses index, ses politiques RLS et l'autorisation du format PDF dans le bucket de stockage.

BEGIN;

CREATE TABLE IF NOT EXISTS credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('degree', 'certification', 'training')),
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  issue_date DATE NOT NULL,
  expiry_date DATE,
  credential_id TEXT,
  verification_url TEXT,
  document_url TEXT,
  description TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS credentials_order_idx ON credentials(is_featured DESC, display_order ASC, issue_date DESC);
CREATE INDEX IF NOT EXISTS credentials_kind_idx ON credentials(kind);

ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view credentials" ON credentials;
CREATE POLICY "Public can view credentials" ON credentials FOR SELECT TO public
USING (true);

DROP POLICY IF EXISTS "Admin can insert credentials" ON credentials;
CREATE POLICY "Admin can insert credentials" ON credentials FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin can update credentials" ON credentials;
CREATE POLICY "Admin can update credentials" ON credentials FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin can delete credentials" ON credentials;
CREATE POLICY "Admin can delete credentials" ON credentials FOR DELETE TO authenticated
USING (public.is_admin());

GRANT SELECT ON credentials TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON credentials TO authenticated;

-- Autorisation du type MIME application/pdf pour les diplômes / justificatifs PDF
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio',
  'portfolio',
  true,
  5242880, -- 5 Mo max
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

COMMIT;
