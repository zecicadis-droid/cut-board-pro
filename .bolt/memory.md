# Project memory

## Product intent & audience

- Vite + React + TypeScript + shadcn/ui project (`vite_react_shadcn_ts`) deployed via a managed build pipeline.
- Domain: furniture/kitchen planning app — 3D kitchen scene viewer (`KitchenScene.tsx`, react-three-fiber style canvas) with cut list ("krojna lista"), used to produce client-facing offers. Users communicate in Croatian; assistant replies in Croatian.
- Cloud sync of user projects: profiles + workshop documents ("radionica") tables, per-user RLS isolation, auto profile creation on registration. Offline-capable hints (refresh/reinstall), to confirm.
- New AI render feature (additive to 3D view): button in the 3D toolbar opens a dialog with style choice (moderan/klasičan/minimalistički/industrijski), angle choice (prednji/izometrijski/iz ugla sobe), loading state, result preview, PNG/JPG download (JPG gets white background for offers), and per-project render history.

## Brand personality & voice

- No explicit brand context; replies should be patient, reassuring, plain-language — user has shown frustration during earlier startup failures.

## Visual design & UX direction

- shadcn/ui component patterns; Tailwind likely in toolchain — to confirm. Bordered container around 3D scene with stats below; toolbar row above canvas (perspective/front view/fronts/reset) is the patterned home for scene-related actions.
- Dialog pattern used for feature flows (options + loading + preview + history list with thumbnail, metadata, timestamp, download).
- UX guardrails: never alter existing 3D view or cut list when adding features; show clear, understandable messages for unavailable services, quota limits, and auth requirements.

## Decisions, constraints & rationale

- Build "command not found" (vite) failures = dependency install-state issue; full install required before build in deploy env.
- Empty DB earlier caused by unapplied migration; for DB failures, first check schema/migrations applied.
- Recurring black screen at startup: Supabase URL/anon key not injected at build time; hard in-code fallback added (safe — anon keys are public). Pattern: prefer in-code config fallbacks over environment reliance.
- Test suite: 74 automated tests, all passing (verified after fallback fix and again after AI render work).
- AI render architecture: `render_history` table (owner-scoped RLS) + private `ai-renders` storage bucket; `ai-render` edge function (JWT-verified) validates style/angle against allowlist, enforces 5 renders/month quota server-side (non-bypassable), calls image AI, stores result, returns signed URL. Requires signed-in user.
- Canvas snapshot needed `preserveDrawingBuffer: true` (canvas uses `frameloop="demand"`, no drawing buffer preserved by default) — technical-only change, no visible difference.
- Key constraint: no image-generation AI key configured on the project — render flow always shows "service unavailable" until the generative-image service is enabled; everything else (quota, history, download) works.

## Open questions & assumptions

- Verify with user that the in-code Supabase fallback resolves the black screen; otherwise restart diagnosis.
- Unconfirmed: Tailwind configured; full feature scope beyond profiles/workshop sync; offline/PWA behavior.
- Whether bundle splitting should be prioritized to silence Vite chunk warnings.
- When/whether the image AI service key will be enabled — blocks the feature's core value.
- Does the app have paid tiers beyond "basic package" (quota implies a package system)?