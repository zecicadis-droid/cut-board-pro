/*
# AI render history and quota

1. New Tables
- `render_history`: one row per AI render a user makes. Columns:
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, matches the signed-in user, filled automatically from the session)
  - `project_id` (text, the local project the render belongs to)
  - `style` (text, one of: moderan, klasican, minimalisticcki, industrijski)
  - `angle` (text, one of: prednji, izometrijski, iz-ugla-sobe)
  - `image_path` (text, path of the rendered image inside the private storage bucket)
  - `created_at` (timestamp, defaults to now) — also powers the monthly quota count.

2. Storage
- Private bucket `ai-renders`: rendered images are stored under `<user_id>/<uuid>.png`.
  Access only via short-lived signed URLs. Owner-scoped storage policies.

3. Security
- RLS enabled on `render_history`; users see and create only their own rows.
- `user_id` defaults to `auth.uid()` and INSERT is column-restricted so a caller
  cannot forge ownership or pre-fill the path — the path is written by the
  ai-render edge function using the service role.
- Monthly quota (e.g. 5 renders) is enforced by the ai-render edge function,
  which counts this table with the service role; the client cannot bypass it.
*/

CREATE TABLE IF NOT EXISTS public.render_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id text NOT NULL,
  style text NOT NULL CHECK (style IN ('moderan','klasican','minimalistican','industrijski')),
  angle text NOT NULL CHECK (angle IN ('prednji','izometrijski','iz-ugla-sobe')),
  image_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS render_history_user_created_idx
  ON public.render_history (user_id, created_at DESC);

ALTER TABLE public.render_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.render_history TO authenticated;
GRANT ALL ON public.render_history TO service_role;

REVOKE INSERT ON public.render_history FROM authenticated;
GRANT INSERT (project_id, style, angle) ON public.render_history TO authenticated;

DROP POLICY IF EXISTS "read own renders" ON public.render_history;
CREATE POLICY "read own renders" ON public.render_history
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert own renders" ON public.render_history;
CREATE POLICY "insert own renders" ON public.render_history
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Private bucket for rendered images; served only via short-lived signed URLs.
INSERT INTO storage.buckets (id, name, public)
VALUES ('ai-renders', 'ai-renders', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "ai-renders read own folder" ON storage.objects;
CREATE POLICY "ai-renders read own folder" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'ai-renders' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "ai-renders write own folder" ON storage.objects;
CREATE POLICY "ai-renders write own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ai-renders' AND (storage.foldername(name))[1] = auth.uid()::text);