<div align="center">

<img src="renderer/resources/icons/exe_icon.png" width="88" alt="VEXORA icon">

# VEXORA

**3D текстурирование и работа с материалами на Windows**

Создавайте и редактируйте 3D-сцены, настраивайте материалы, рисуйте по моделям и UV-развёрткам, а затем экспортируйте результат для дальнейшей работы.

[English overview](README.en.md) · [Скачать VEXORA](https://github.com/smoxeq27012026/VEXORA/releases/latest) · [Документация RU](docs/README.ru.md) · [Documentation EN](docs/README.en.md) · [Сообщить об ошибке](https://github.com/smoxeq27012026/VEXORA/issues)

[![Build EXE](https://github.com/smoxeq27012026/VEXORA/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/smoxeq27012026/VEXORA/actions/workflows/build.yml)
[![Latest release](https://img.shields.io/github/v/release/smoxeq27012026/VEXORA?display_name=tag)](https://github.com/smoxeq27012026/VEXORA/releases/latest)
[![License: Unlicense](https://img.shields.io/badge/license-Unlicense-blue.svg)](LICENSE)

</div>

---

## О VEXORA

VEXORA — настольное приложение для работы с 3D-моделями, текстурами и материалами. Проект объединяет 3D viewport, инструменты рисования, UV-редактор, управление слоями и экспорт в одном интерфейсе.

Приложение построено на [Electron](https://www.electronjs.org/) и [Three.js](https://threejs.org/).

### Возможности

- **3D-сцена:** просмотр моделей, навигация по сцене, выбор объектов и трансформации.
- **Импорт моделей:** OBJ, FBX, GLTF и GLB. Для импорта файлов Blender `.blend` требуется установленный Blender.
- **Texture Painting:** рисование непосредственно по модели и в 2D UV-окне.
- **UV Editor:** просмотр UV-развёртки, выделение вершин и граней, перемещение, вращение и масштабирование UV.
- **Слои:** создание слоёв и масок, настройка прозрачности и режима смешивания.
- **Каналы материала:** Albedo, Metallic, Roughness, Emission, Normal, Ambient Occlusion и Height.
- **Инструменты кисти:** настройка размера, жёсткости, прозрачности, формы, угла, пропорций и зеркального рисования.
- **Редактирование сцены:** выбор объектов, копирование, вставка, удаление, переименование и отделение выбранных граней.
- **История действий:** Undo / Redo для поддерживаемых операций.
- **Экспорт:** подготовка материалов и текстур для Unity (папка или ZIP).

> Поддержка конкретных возможностей зависит от формата исходной модели, наличия UV-развёртки, текстур и данных материала.

## Загрузить

Готовая Windows-сборка публикуется в GitHub Releases.

**[Перейти к последнему выпуску →](https://github.com/smoxeq27012026/VEXORA/releases/latest)**

Скачайте `VEXORA.exe` из раздела Assets соответствующего выпуска. Если для выпуска опубликованы дополнительные файлы или примечания, ознакомьтесь с ними перед установкой.

## Документация

| Документ | Описание |
| --- | --- |
| [Руководство на русском](docs/README.ru.md) | Установка, интерфейс, управление, импорт, UV, кисти и экспорт |
| [User guide in English](docs/README.en.md) | Setup, interface, controls, importing, UV editing, painting and export |
| [Политика безопасности](SECURITY.md) | Как сообщить об уязвимости |
| [Участие в разработке](CONTRIBUTING.md) | Подготовка окружения и правила изменений |
| [Лицензия](LICENSE) | Условия распространения проекта |

## Обратная связь

- **Ошибка или проблема:** [создать Issue](https://github.com/smoxeq27012026/VEXORA/issues/new/choose).
- **Предложение функции:** [обсудить идею в Issues](https://github.com/smoxeq27012026/VEXORA/issues).
- **Уязвимость безопасности:** следуйте инструкции в [SECURITY.md](SECURITY.md), не публикуйте детали уязвимости в открытом Issue.

При создании отчёта об ошибке укажите версию VEXORA, версию Windows, формат файла и последовательность действий, после которой возникла проблема. Не прикладывайте конфиденциальные модели и текстуры без необходимости.

## Лицензия

Код проекта распространяется на условиях [The Unlicense](LICENSE). Сторонние библиотеки и материалы могут иметь собственные лицензии и условия использования.


## Projects, nodes and decals (0.5.0)

Start screen: create or open a project folder. Press **N** for the node editor, **U** for the UV window, **X** for box select, right-click for context menus.
Unity: copy `VexoraImporter.cs` from an export into `Assets/Editor`, select the exported folder in the Project window and run *Assets > VEXORA > Create Materials*.


## Decals, texture brush, generator (0.6.0)

Paint tab: Decals / Stickers (click on the model, drag, Accept with Enter) and Brush fill (Colour or Texture / material).
Material tab: Preview and Generate texture. Settings: gear button or Ctrl+,.
