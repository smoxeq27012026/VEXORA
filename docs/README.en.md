# VEXORA User Guide

[← Project home](../README.md) · [Русская версия](README.ru.md)

VEXORA is a desktop application for viewing 3D models, painting textures, authoring materials and preparing assets for Unity.

## Contents

- [System requirements](#system-requirements)
- [Download and launch](#download-and-launch)
- [Interface overview](#interface-overview)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Importing models](#importing-models)
- [Materials and layers](#materials-and-layers)
- [Texture painting](#texture-painting)
- [UV Editor](#uv-editor)
- [Undo and Redo](#undo-and-redo)
- [Saving and export](#saving-and-export)
- [Troubleshooting](#troubleshooting)

## System requirements

- Windows for the published desktop build.
- A graphics driver and GPU that support WebGL.
- Blender installed and accessible to the application to import `.blend` files.
- A valid UV map for full texture-painting workflows.

Performance depends on scene complexity, texture resolution, GPU capability and available memory.

## Download and launch

1. Visit the [latest GitHub Release](https://github.com/smoxeq27012026/VEXORA/releases/latest).
2. Download `VEXORA.exe` from the release Assets.
3. Run the executable on Windows.
4. Use **Open** in the top toolbar to import a model.

VEXORA is currently distributed as a portable Windows executable. Windows may display a security prompt for an application downloaded from the Internet; verify the download source and release page before running it.

## Interface overview

- **Top toolbar:** file and project actions, workspace modes, UV window, Undo/Redo and export.
- **Scene / Outliner:** scene hierarchy and object selection.
- **Viewport:** scene navigation, selection and 3D interaction.
- **Inspector:** Paint, Light, Material and Transform tabs.
- **Layers:** layer and mask management, opacity and blending.
- **Assets / Materials:** access to the selected asset folder and scene materials.
- **UV window:** 2D texture painting and UV editing.

Drag the panel dividers to adjust the side and bottom areas. The UV window can be resized from its border.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Q` | Select |
| `W` or `G` | Move |
| `E` | Rotate |
| `R` or `S` | Scale |
| `V` | Face Select |
| `B` | Paint |
| `F` | Frame selected |
| `U` | Toggle UV Editor |
| `P` | Open the selected-face operations menu |
| `F2` | Rename selected object |
| `Shift + Click` | Add/remove an object from the selection |
| `Ctrl + C` | Copy selected objects |
| `Ctrl + V` | Paste objects |
| `Ctrl + X` | Cut selected objects |
| `Ctrl + Z` | Undo |
| `Ctrl + Y` or `Ctrl + Shift + Z` | Redo |
| `Delete` | Delete selected objects |

Shortcuts are handled when focus is not inside a text-editing field. Some commands require a compatible selection.

## Importing models

Supported formats:

| Format | Notes |
| --- | --- |
| OBJ | Geometry and external material/texture files when available |
| FBX | Geometry, material groups and available textures |
| GLTF / GLB | Geometry and embedded or external resources |
| BLEND | Converted to GLB using an installed Blender application |

For OBJ and FBX, keep related material and texture files alongside the model or in accessible subfolders. Texture lookup uses file names; duplicate names can make resource matching ambiguous.

A model needs a UV map for texture painting and texture layers to display correctly across its surface. If UVs are missing, create them in a 3D application and export the model again.

## Materials and layers

Select a Mesh in the Scene panel or viewport. In Paint, choose **+ Layer** to add a layer or **+ Mask** to add a mask to the active layer.

The active layer supports:
- visibility;
- opacity;
- blend mode;
- a layer mask;
- painting-channel selection.

Available channels are Albedo, Metallic, Roughness, Emission, Normal, Ambient Occlusion, Height and Layer mask.

The final appearance depends on the source material and the model's UV data.

## Texture painting

1. Select a Mesh.
2. Switch to **Paint** or press `B`.
3. Choose a material channel.
4. Set the brush color and parameters.
5. Paint in the 3D viewport or open the UV Editor with `U`.

Brush controls include size, hardness, opacity, shape, angle, aspect ratio and mirroring. Available brush shapes and options are shown in the Paint panel.

To paint a mask, create a layer mask first and select **Layer mask** as the active channel.

## UV Editor

Press `U` to open the UV Editor. It has two modes:

- **Paint** — paint on the 2D texture.
- **UV Edit** — edit UV coordinates.

UV Edit provides Vertex and Face selection, individual and linked selection, Move, Rotate, Scale, Detach and Fit 0–1. Numeric U, V, Scale and Rotation fields are available for precise adjustments.

Use the mouse wheel to zoom the UV view and right-drag to pan. Zoom changes the content view inside the window, not the window dimensions.

UV behavior depends on the model's geometry and topology. Save a copy of the source project before making substantial UV changes.

## Undo and Redo

Undo and Redo are available from the top toolbar and keyboard shortcuts. The history covers implemented scene, layer, painting and UV editing operations. The history stores up to the latest 100 recorded actions.

Do not assume importing or external file operations can be undone. Save the project before operations that are important to preserve.

## Saving and export

VEXORA projects use the `.tsproj` format. Use Save and Load in the top toolbar.

Choose **Export Unity** to create an asset folder and ZIP archive containing prepared materials and textures for use in Unity. Review the exported assets in your target Unity project: shader and material settings may need adjustment for the selected Render Pipeline and Unity version.

## Troubleshooting

**The model does not appear after import**
- Confirm that the file contains Mesh geometry.
- Check that the file is valid and try importing it again.
- For FBX, check that related texture files are available.

**The model appears without textures**
- Make sure texture images are beside the model or in accessible subfolders.
- Check file names and material references.
- Confirm that the model has UV coordinates.

**A BLEND file cannot be opened**
- Install Blender.
- Make sure Blender is accessible to the application.
- Retry the import after verifying the installation.

**Painting has no visible effect**
- Select a Mesh rather than an empty object or group.
- Confirm that the Mesh has UV coordinates.
- Check the active layer, channel and mask.

**An error or crash occurs**
- Verify that you are using an executable from the official [Releases page](https://github.com/smoxeq27012026/VEXORA/releases).
- Check [Issues](https://github.com/smoxeq27012026/VEXORA/issues) for an existing report.
- When opening a new issue, include the VEXORA version, Windows version, file format and reproduction steps. Do not publish private project assets.

---

[← Project home](../README.md) · [Русское руководство](README.ru.md) · [Report a problem](https://github.com/smoxeq27012026/VEXORA/issues/new/choose)
