-- ==============================================================================
-- MIGRATION : TABLE DES ABONNEMENTS WEB PUSH PWA (push_subscriptions)
-- ==============================================================================
-- Exécuter dans le SQL Editor de Supabase.
-- Cette table stocke uniquement les clés techniques anonymes (endpoint, p256dh, auth)
-- nécessaires au protocole Web Push (VAPID). Aucun accès public en lecture/écriture :
-- seules les fonctions Serverless Vercel (via SUPABASE_SERVICE_ROLE_KEY) y accèdent.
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
