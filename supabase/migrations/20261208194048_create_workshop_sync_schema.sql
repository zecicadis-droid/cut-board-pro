/*
# Create workshop sync schema

1. New Tables
- `profiles`: one row per signed-in user; `id` (uuid, matches the auth user), `display_name` (text, defaults to empty string).
- `workshop_documents`: one row per user per synced document; `user_id` (uuid), `document_key` (text: cutmaster_projects, cutmaster_folders or cutmaster_app_settings), `payload` (jsonb), `revision` (integer, optimistic-locking counter), `updated_at` (timestamp). Primary key on (user_id, document_key).

2. Functions & Triggers
- `create_workshop_profile` (SECURITY DEFINER trigger): on sign-up, creates the matching `profiles` row, seeding `display_name` from the user's metadata.
- `save_workshop_document(doc_key, doc_payload, expected_revision)`: atomically inserts or updates the caller's document with optimistic locking; returns the new revision, or -1 on a revision conflict. Locked down to `authenticated` only.

3. Security
- RLS enabled on both tables; users can only read and write their own rows (owner checks via `auth.uid()`).
- Grants: `authenticated` may select/insert/update/delete the rows RLS lets it see; `service_role` has full access for server-side code.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT ''
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Own profile" ON public.profiles;
CREATE POLICY "Own profile" ON public.profiles
  FOR ALL TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.create_workshop_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'name', ''));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS workshop_profile_signup ON auth.users;
CREATE TRIGGER workshop_profile_signup
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_workshop_profile();

CREATE TABLE IF NOT EXISTS public.workshop_documents (
  user_id uuid NOT NULL,
  document_key text NOT NULL CHECK (document_key IN ('cutmaster_projects','cutmaster_folders','cutmaster_app_settings')),
  payload jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, document_key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.workshop_documents TO authenticated;
GRANT ALL ON public.workshop_documents TO service_role;

ALTER TABLE public.workshop_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Own workshop documents" ON public.workshop_documents;
CREATE POLICY "Own workshop documents" ON public.workshop_documents
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.save_workshop_document(doc_key text, doc_payload jsonb, expected_revision integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  result integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in required';
  END IF;
  IF expected_revision = 0 THEN
    INSERT INTO public.workshop_documents (user_id, document_key, payload)
    VALUES (auth.uid(), doc_key, doc_payload)
    ON CONFLICT DO NOTHING
    RETURNING revision INTO result;
  ELSE
    UPDATE public.workshop_documents
    SET payload = doc_payload, revision = revision + 1, updated_at = now()
    WHERE user_id = auth.uid() AND document_key = doc_key AND revision = expected_revision
    RETURNING revision INTO result;
  END IF;
  RETURN COALESCE(result, -1);
END;
$$;

REVOKE ALL ON FUNCTION public.save_workshop_document(text,jsonb,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_workshop_document(text,jsonb,integer) TO authenticated;