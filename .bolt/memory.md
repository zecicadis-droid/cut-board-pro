# Project memory

## Product intent & audience

- Vite + React + TypeScript + shadcn/ui project (`vite_react_shadcn_ts`) deployed via Netlify.
- Domain: furniture/kitchen planning app — 3D kitchen scene viewer (`KitchenScene.tsx`, react-three-fiber style canvas) with cut list ("krojna lista"), used to produce client-facing offers. Users communicate in Croatian; assistant replies in Croatian.
- Cloud sync of user projects: profiles + workshop documents ("radionica") tables, per-user RLS isolation, auto profile creation on registration. Offline-capable hints (refresh/reinstall), to confirm.
- AI render feature (additive to 3D view): dialog from 3D toolbar with style choice (moderan/klasičan/minimalistički/industrijski), angle choice (prednji/izometrijski/iz ugla sobe), loading state, result preview, PNG/JPG download (JPG gets white background for offers), per-project render history.
- Auth lives on an SPA route (`/account`); render history and monthly quota are tied to the signed-in user.

## Brand personality & voice

- No explicit brand context; replies patient, reassuring, plain-language — user has shown repeated frustration during startup/auth failures; emphasize exact root cause found, not guessing.

## Visual design & UX direction

- shadcn/ui component patterns; Tailwind likely in toolchain — to confirm. Bordered container around 3D scene with stats below; toolbar row above canvas (perspective/front view/fronts/reset) is the patterned home for scene-related actions.
- Dialog pattern for feature flows (options + loading + preview + history list with thumbnail, metadata, timestamp, download).
- UX guardrails: never alter existing 3D view or cut list when adding features; show clear, understandable messages for unavailable services, quota limits, and auth requirements.

## Decisions, constraints & rationale

- Build "command not found" (vite) failures = dependency install-state issue; full install required before build in deploy env.
- Empty DB earlier caused by unapplied migration; for DB failures, first check schema/migrations applied.
- Recurring black screen at startup: Supabase URL/anon key not injected at build time; hard in-code fallback added (anon keys are public). Pattern: prefer in-code config fallbacks over environment reliance.
- Test suite: 74 automated tests, all passing.
- AI render architecture: `render_history` table (owner-scoped RLS) + private `ai-renders` storage bucket; `ai-render` edge function (JWT-verified) validates style/angle allowlist, enforces 5 renders/month quota server-side, calls image AI, returns signed URL. Requires signed-in user.
- Canvas snapshot needed `preserveDrawingBuffer: true` (canvas uses `frameloop="demand"`).
- Netlify SPA routing: redirect rule added (non-file paths serve app entry) to fix 404 on direct navigation/refresh to `/account`.
- **Google OAuth fix**: "Nastavi s Googleom"/"Nastavi s Lovableom" used a Lovable-platform-only intermediary path (`/~oauth/initiate`) that 404s on Netlify. Fixed: Google sign-in now goes directly through Supabase auth (hosting-agnostic); Lovable button hidden on Netlify (only shown where it can work). Email/password, registration, and password reset were unaffected. Requires Google provider enabled in Supabase project.
- Key constraint: no image-generation AI key configured — render flow shows "service unavailable" until the generative-image service is enabled; auth, quota, and history work independently.

## Open questions & assumptions

- Verify after redeploy: SPA routing fix (no 404 on `/account`), Google sign-in works (needs Google provider enabled in Supabase; ask for exact error text if not), and earlier black screen resolved by the in-code Supabase fallback.
- Unconfirmed: Tailwind configured; full feature scope beyond profiles/workshop sync; offline/PWA behavior.
- Whether bundle splitting should be prioritized to silence Vite chunk warnings.
- When/whether the image AI service key will be enabled — blocks the feature's core value.
- Does the app have paid tiers beyond "basic package" (quota implies a package system)?