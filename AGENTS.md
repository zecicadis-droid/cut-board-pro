# Architecture rules
- Keep furniture layout, rotated-run bounds and panel calculations in pure TypeScript, shared by the 3D renderer and cut-list exporter, so both describe the same construction.
- Generate kitchen meshes from actual dimensioned panels rather than stock furniture models, because this is a parametric fabrication drawing, not a decorative model viewer.
- Create generated kitchen projects with their parts in one storage write through the existing project hook to avoid losing parts through stale state.
- Use on-demand R3F rendering and local Lightformers for the kitchen viewer; mark the wrapper `data-scene-ready` after its first frame for browser checks.
- Reuse the same planner on the public demo route with an explicit sample preset; do not store anything until the visitor chooses Save.
- Store hinge side and run rotation on each panel; opening a rendered door never changes fabrication dimensions or exported quantities.