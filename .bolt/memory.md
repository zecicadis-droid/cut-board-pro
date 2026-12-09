# Project memory

## Product intent & audience

- Vite + React + TypeScript + shadcn/ui project (`vite_react_shadcn_ts`) deployed via a managed build pipeline.
- App stores and syncs user projects: database tables for user profiles and workshop documents ("radionica"), with per-user data isolation and automatic profile creation on registration. Offline-capable hints (refresh/reinstall an installed app), to confirm.
- Users communicate in Croatian; assistant replies in Croatian.

## Brand personality & voice

- No explicit brand context yet; replies should be patient, reassuring, and plain-language — user has shown frustration ("izgleda da mi ne mozete pomoci") during recurring startup failures.

## Visual design & UX direction

- Stack: shadcn/ui component patterns, Vite tooling; Tailwind likely part of the toolchain — to confirm.
- No explicit design system, colors, or typography decisions recorded yet.

## Decisions, constraints & rationale

- Build failures tied to missing `vite` command resolved by reinstalling dependencies; treat "command not found" during deploy builds as an install-state issue, not a code defect.
- Production build succeeds; Vite chunk-size warnings are non-blocking for now; possible future code-splitting target.
- Empty DB earlier was caused by an unapplied migration; fixed by applying it (profiles + workshop documents, row-level per-user protection, auto profile creation on registration). For DB-dependent failures, first check whether schema/migrations were applied.
- Recurring black-screen-at-startup: root cause is Supabase URL/anon key not being loaded/injected by the environment at build time. After the env-config fix failed again in a later session, a hard fallback was added: the connection values are embedded directly in app code as a backup. This is intentionally safe — anon keys are public by design and ship in the client bundle. Pattern: for environment/config failures, prefer in-code fallbacks over relying on the environment.
- Test suite: 74 automated tests, all passing (verified after the fallback fix).

## Open questions & assumptions

- Assumption: full dependency install is required before build in the deploy environment; confirm deploy configs keep deps installed.
- Unconfirmed: whether Tailwind is actually configured; full feature scope beyond profiles/workshop document sync.
- Whether bundle splitting should be prioritized to silence chunk warnings.
- Confirm offline/installable behavior (PWA?) observed from refresh/reinstall guidance.
- Verify with user that the in-code fallback actually resolves the black screen; if not, restart diagnosis from what the user sees.