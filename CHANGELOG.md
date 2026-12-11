## 0.7.0

- New look based on the OpenCode desktop client: layered greys (#101010 / #151515 / #1c1c1c / #232323), hairline borders, soft elevation, 6-14 px radii, Inter (bundled, Latin + Cyrillic), neutral selection, light primary buttons, custom sliders, segmented inspector tabs. No glow or neon.
- Short ease-out motion for menus, windows, dialogs, toasts and launcher cards; respects reduced-motion.
- Toolbar: no more horizontal scrolling, icon-only grouped buttons with separators, project name next to the home button, Export collapses to an icon on narrow windows.
- Start screen redesigned like the OpenCode home: recent projects on the left (list or grid), large name and create card in the centre.
- Viewport background and grid follow the theme; node editor uses muted category colours.

## 0.6.0

- Projection decals (like URP Decal Projector): baked into the UV textures of every face inside the projector box, so they never stretch. Live preview, drag to move, Accept / Cancel, size relative to the object, depth, max angle, wear (noise erosion) and an optional wear mask from the node editor (Output target "decalmask"). Accepted decals write albedo, height, normal (tangent space), roughness, metallic and emission into the "Decals" layer. Generated decals: bullet hole, scratch, weld seam, rivet, crack, stain.
- Brush fill "Texture / material": paint with any texture or a set of maps (basecolor / height / normal / roughness / metallic / ao / emission); relief and normal can be derived from brightness; seamless option; also usable from the Assets menu (image or folder).
- Procedural texture generator (Material tab): rust, dirt, paint chipping, brushed metal, concrete, skin / leather pores, fabric, wood. Add as a layer or use as a brush.
- Layers panel: readable rows with thumbnail, name, blend and opacity, mask badge, eye toggle, drag to reorder, "..." menu (rename, duplicate, mask, clear, merge down, move, delete).
- Hold Alt to erase while painting.
- Ctrl+Z works while a slider or colour field has focus (this was the main reason undo looked broken). Node graph edits, decals and generated layers are undoable. Stroke undo stores only touched tiles (much less memory), up to 300 steps by default.
- Faster painting: only the dirty rectangle is recomposed, viewport raycasts are throttled to one per frame, face-limited painting uses a cached mask instead of a heavy clip path.
- Settings popup (gear, Ctrl+,): editor, viewport, painting, project and shortcut pages.
- Assets: explicit "..." button, multi-select (Ctrl / Shift), Delete key while the mouse is over Assets, "Use as texture brush", "Use as material brush" for folders.
- The window menu bar is removed so Alt can be used for erasing.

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
