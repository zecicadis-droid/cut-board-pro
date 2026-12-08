# Project memory

## Product intent & audience

- Vite + React + TypeScript + shadcn/ui project (`vite_react_shadcn_ts` v0.0.0) deployed via a managed build pipeline.
- Audience/end-user goals not yet stated; project likely a web app UI built with shadcn components.

## Brand personality & voice

- No explicit brand context yet.

## Visual design & UX direction

- Inferred stack: shadcn/ui component patterns, Vite tooling; Tailwind likely part of the toolchain (standard for this template) — to confirm.
- No explicit design system, colors, or typography decisions recorded yet.

## Decisions, constraints & rationale

- Build failures tied to missing `vite` command resolved by reinstalling dependencies; treat "command not found" during deploy builds as an install-state issue rather than a code defect.
- Production build succeeds; Vite chunk-size warnings appear but are considered non-blocking and acceptable.
- Bundle may be large enough to trigger chunk warnings — possible future code-splitting target.

## Open questions & assumptions

- Assumption: full dependency install is required before build in the deploy environment; confirm deploy configs keep deps installed.
- Unconfirmed: whether Tailwind is actually configured; what the app's actual features/domain are.
- Whether bundle splitting should be prioritized to silence chunk warnings.