<div align="center">

<img src="renderer/resources/icons/exe_icon.png" width="88" alt="VEXORA icon">

# VEXORA

**3D texture painting and material authoring for Windows**

A desktop workspace for viewing and editing 3D scenes, painting on models and UV maps, managing material layers, and preparing assets for Unity.

[Русский README](README.md) · [Download VEXORA](https://github.com/smoxeq27012026/VEXORA/releases/latest) · [User guide](docs/README.en.md) · [Report an issue](https://github.com/smoxeq27012026/VEXORA/issues)

[![Build EXE](https://github.com/smoxeq27012026/VEXORA/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/smoxeq27012026/VEXORA/actions/workflows/build.yml)
[![Latest release](https://img.shields.io/github/v/release/smoxeq27012026/VEXORA?display_name=tag)](https://github.com/smoxeq27012026/VEXORA/releases/latest)
[![License: Unlicense](https://img.shields.io/badge/license-Unlicense-blue.svg)](LICENSE)

</div>

---

## About

VEXORA brings a 3D viewport, texture-painting tools, a UV editor, material layers and asset export together in one desktop application. It is built with [Electron](https://www.electronjs.org/) and [Three.js](https://threejs.org/).

## Features

- **3D scene workflow** — inspect models, navigate the viewport, select objects and transform them.
- **Model import** — OBJ, FBX, GLTF and GLB. Importing Blender `.blend` files requires Blender to be installed.
- **Texture painting** — paint on 3D surfaces or in the 2D UV view.
- **UV editing** — select vertices or faces, move, rotate, scale, detach and fit UVs to the 0–1 space.
- **Layer workflow** — add paint layers and masks; adjust opacity and blend mode.
- **Material channels** — Albedo, Metallic, Roughness, Emission, Normal, Ambient Occlusion and Height.
- **Brush controls** — size, hardness, opacity, shape, angle, aspect ratio and mirroring.
- **Scene editing** — select, copy, paste, rename, delete and separate selected faces.
- **Undo / Redo** — history for supported editing operations.
- **Unity export** — export prepared materials and textures as a folder and ZIP archive.

Feature availability depends on the source model, UV data, materials and external texture files.

## Download

VEXORA is distributed as a portable Windows executable.

**[Download the latest VEXORA release →](https://github.com/smoxeq27012026/VEXORA/releases/latest)**

Download `VEXORA.exe` from the Assets section of the latest release and review the release notes before running it.

## Documentation

| Resource | Description |
| --- | --- |
| [English user guide](docs/README.en.md) | Setup, interface, shortcuts, import, painting, UV editing and export |
| [Русское руководство](docs/README.ru.md) | Установка, интерфейс, управление, импорт, рисование и экспорт |
| [Security policy](SECURITY.md) | Private vulnerability reporting |
| [Contributing](CONTRIBUTING.md) | Development setup and pull request guidelines |
| [License](LICENSE) | The Unlicense |

## Feedback

- **Bug reports:** [open an issue](https://github.com/smoxeq27012026/VEXORA/issues).
- **Feature ideas:** [start a discussion in Issues](https://github.com/smoxeq27012026/VEXORA/issues).
- **Security concerns:** follow [SECURITY.md](SECURITY.md); do not publish vulnerability details in a public issue.

When reporting a problem, include the VEXORA version, Windows version, file format and steps to reproduce it. Remove personal file paths and do not attach private models or textures unless necessary and authorized.

## License

VEXORA source code is released under [The Unlicense](LICENSE). Third-party libraries and content may be subject to their own licenses and terms.
