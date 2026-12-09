# Texture Studio (part 4)
Upload this folder to `main` on GitHub -> Actions "Build EXE" -> Artifacts -> TextureStudio.exe
Keys: Q select, W move, E rotate, R scale, V face select, B paint, F frame, Ctrl+Z undo, Del delete. Shift+click = multi-select.
Layers: + Layer, + Mask (channel "Layer mask"), blend/opacity per layer. Assets: open a folder, click models/images.
.blend needs Blender installed (auto-converted to GLB). Export: folder + ZIP, Unity URP/Lit ready.
Part 3: channels AO + Height (bump), 2D texture window (U: paint on UV, wheel = zoom, right-drag = pan),
Redo (Ctrl+Y / Ctrl+Shift+Z), rename in outliner (double-click or F2), multi-material meshes (Slot selector, auto-switch by face under brush).
Part 4: brush shape/angle/aspect, mirror (UV X/Y/XY and object X in 3D), live brush cursor in the 2D window (size, angle, color, mirror copies).
UV Edit (2D window): Vertex/Face select, click/Shift/box select, drag to Move/Rotate/Scale, Linked, All, Detach, Fit 0-1, numeric U/V/Scale/Rotate, Sticky = move connected corners together. Ctrl+Z works for UV edits.
