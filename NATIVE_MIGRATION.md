# VEXORA native migration

This branch is an isolated migration track. The `main` branch remains the stable
Electron + Three.js implementation until the native path is proven.

## Compatibility rules

- Preserve the existing UI and project workflow while native subsystems are introduced.
- Keep the current Three.js renderer available as a fallback during migration.
- Do not change the default branch or merge this work automatically.
- Every push must run Rust checks and produce a Windows portable EXE artifact.
- A subsystem is switched over only after fixture-based parity tests pass.

## Planned stages

1. **Foundation (current):** Rust workspace, renderer-independent scene/mesh types,
   formatting, tests, Clippy, and a branch-specific Windows EXE workflow.
2. **Asset diagnostics:** Build OBJ/FBX/glTF fixtures and report mesh counts,
   transforms, normals, material slots, texture references, and import warnings.
3. **Native asset core:** Move validated parsing/normalization and CPU-side geometry
   processing behind a stable interface.
4. **Renderer prototype:** Evaluate a Rust GPU backend against representative VEXORA
   scenes; measure startup, import, material update, and frame performance.
5. **Incremental integration:** Add a native bridge and migrate one feature at a time,
   retaining a tested Three.js fallback.
6. **Release qualification:** Compare output and behavior, test Windows EXE startup,
   offline operation, import/export, and representative project files.

## Current status

The native crate is a scaffold, not yet a replacement renderer. No existing UI,
project format, import path, or production renderer has been removed. The CI run is
the first validation gate for this branch.
