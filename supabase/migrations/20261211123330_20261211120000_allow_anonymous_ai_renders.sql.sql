/*
# Allow anonymous AI renders

1. Modified Tables
- `render_history`:
  - `user_id` is now optional (nullable). Rows created by signed-in users keep
    their owner; rows created by visitors have no owner.
  - New column `anon_id` (uuid, nullable): a random identifier the visitor's
    browser generates and keeps locally. It is used only to count the monthly
    quota for visitors; it is not an account and cannot be used to read other
    visitors' renders through the Data API.

2. Indexes
- `render_history_anon_created_idx` on (`anon_id`, `created_at` DESC) so the
  ai-render edge function can count a visitor's monthly usage quickly.

3. Security
- RLS stays enabled and unchanged: signed-in users still see only their own
  rows. No policy grants `anon` any access to the table, so visitors cannot
  list anyone's render history through the database API. Visitors get their
  rendered image back from the ai-render function as a short-lived signed URL,
  and the function enforces the monthly quota server-side for visitors too.
- No new grants are needed: only the ai-render edge function (service role)
  writes visitor rows, and only signed-in users read the table.
*/

ALTER TABLE public.render_history ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.render_history ADD COLUMN IF NOT EXISTS anon_id uuid NULL;

CREATE INDEX IF NOT EXISTS render_history_anon_created_idx
  ON public.render_history (anon_id, created_at DESC);
