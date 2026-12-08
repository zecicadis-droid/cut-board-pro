# Project memory

## Product intent & audience

- Vite + React + TypeScript + shadcn/ui project (`vite_react_shadcn_ts`) deployed via a managed build pipeline.
- App stores and syncs user projects: expects database tables for user profiles and workshop documents ("radionica"), with per-user data isolation and automatic profile creation on registration. Offline-capable hints (advice to refresh/reinstall an installed app), to confirm.
- Users communicate in Croatian (Croatian-language support assumed).

## Brand personality & voice

- No explicit brand context yet; assistant replies are in Croatian.

## Visual design & UX direction

- Stack: shadcn/ui component patterns, Vite tooling; Tailwind likely part of the toolchain — to confirm.
- No explicit design system, colors, or typography decisions recorded yet.

## Decisions, constraints & rationale

- Build failures tied to missing `vite` command resolved by reinstalling dependencies; treat "command not found" during deploy builds as an install-state issue, not a code defect.
- Production build succeeds; Vite chunk-size warnings are non-blocking and acceptable for now; possible future code-splitting target.
- Root cause of "app not working" (2025 session): database was empty — migration file existed locally but had never been applied. Fix: applied migration creating tables for user profiles and workshop documents, with row-level protection so each user sees only their own data, plus auto profile creation on registration. When DB-dependent failures occur, first check whether schema/migrations were actually applied to the database.
- Test suite: 74 automated tests, all passing.

## Open questions & assumptions

- Assumption: full dependency install is required before build in the deploy environment; confirm deploy configs keep deps installed.
- Unconfirmed: whether Tailwind is actually configured; full feature scope of the app beyond profiles/workshop documents sync.
- Whether bundle splitting should be prioritized to silence chunk warnings.
- Confirm offline/installable behavior (PWA?) observed from refresh/reinstall guidance.