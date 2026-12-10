## 0.5.0

- Start launcher: folder-based projects (scene, settings, preview image, Assets/, Exports/), grid or list, search, recent list.
- Layout: real splitter tracks (no more jumping bars), inspector tabs stay fixed and only the active page scrolls, darker flatter theme, coloured tool icons.
- Floating windows (UV, Nodes) can be dragged and resized; window positions, panel sizes, theme, quality and bloom are stored per project.
- Node editor (N): colour, image, noise, randomizer, gradient, checker, scatter (stickers), mix with mask, invert, levels, threshold, blur, height-to-normal, output. Apply bakes into a new layer (channels and mask) with undo.
- Decals: transparent stickers write albedo, height, normal, roughness, metallic and emission into a "Decals" layer, so relief is part of the exported textures.
- Bloom with threshold / strength / radius, emission intensity per material (exported to Unity), graphics quality presets that only affect the viewport.
- Assets explorer: folders, breadcrumb, Reload button, grid/list, filter, import and drag-and-drop, thumbnails, context menus (apply to channel, decal, brush, node graph).
- Right-click menus in viewport, outliner and layers; box select (X); primitives; custom brush images; material preview.
- Importing an image now creates a new layer instead of overwriting the active one.
- Painting recomposes layers once per frame (smoother 3D painting). Export writes VexoraImporter.cs and vexora_bloom.json for Unity.

# Changelog

This file records notable user-facing changes for published VEXORA releases.

Release binaries and release-specific notes are published on the [GitHub Releases page](https://github.com/smoxeq27012026/VEXORA/releases).

Entries will be added here when a release has a reviewed, user-facing change summary. The automated EXE build number is not, by itself, a description of product changes.
