# Project memory

## Product intent & audience

- Vite + React + TypeScript + shadcn/ui project (`vite_react_shadcn_ts`) deployed via a managed build pipeline.
- App stores and syncs user projects: database tables for user profiles and workshop documents ("radionica"), with per-user data isolation and automatic profile creation on registration. Offline-capable hints (refresh/reinstall an installed app), to confirm.
- Users communicate in Croatian (Croatian-language support assumed).

## Brand personality & voice

- No explicit brand context yet; assistant replies are in Croatian.

## Visual design & UX direction

- Stack: shadcn/ui component patterns, Vite tooling; Tailwind likely part of the toolchain — to confirm.
- No explicit design system, colors, or typography decisions recorded yet.

## Decisions, constraints & rationale

- Build failures tied to missing `vite` command resolved by reinstalling dependencies; treat "command not found" during deploy builds as an install-state issue, not a code defect.
- Production build succeeds; Vite chunk-size warnings are non-blocking for now; possible future code-splitting target.
- Database was empty at one point because the local migration file had never been applied; fixed by applying migration (profiles + workshop documents, row-level per-user protection, auto profile creation on registration). When DB-dependent failures occur, first check whether schema/migrations were actually applied.
- Black-screen-at-startup (2025 session): frontend crashed because Supabase URL/anon key were not loaded into the built app — keys existed in config but the dev environment didn't read them. Fix: explicitly pointed config at the project directory so env keys are baked into the build; verified URL/key present in production bundle. For startup crashes, verify env/config vars are actually injected into the build, not just present in files.
- Test suite: 74 automated tests, all passing.

## Open questions & assumptions

- Assumption: full dependency install is required before build in the deploy environment; confirm deploy configs keep deps installed.
- Unconfirmed: whether Tailwind is actually configured; full feature scope beyond profiles/workshop document sync.
- Whether bundle splitting should be prioritized to silence chunk warnings.
- Confirm offline/installable behavior (PWA?) observed from refresh/reinstall guidance.