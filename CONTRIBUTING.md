# Contributing to VEXORA

Thank you for considering a contribution.

## Before opening an issue

- Search existing [Issues](https://github.com/smoxeq27012026/VEXORA/issues) for duplicates.
- Include the VEXORA version, Windows version, relevant file format and clear reproduction steps.
- Remove personal paths, credentials and private project assets from logs or screenshots.

For security vulnerabilities, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Development setup

Requirements:
- Node.js 20
- npm
- Windows for testing the packaged EXE
- Blender installed if you need to test `.blend` import

Clone the repository and install dependencies:

```bash
git clone https://github.com/smoxeq27012026/VEXORA.git
cd VEXORA
npm install
```

Run the desktop application:

```bash
npm start
```

Build the portable Windows executable:

```bash
npm run dist
```

The packaged executable is generated at `dist/VEXORA.exe`.

## Changes and pull requests

- Keep changes focused and avoid unrelated refactoring.
- Preserve existing workflows and user-facing behavior unless the change specifically requires otherwise.
- Do not commit generated build output, local user data, private assets or dependency folders.
- Describe the user-visible effect and list the checks you ran.
- For renderer changes, verify the affected workflow in the running application where possible.
- For import changes, test with representative files and their external texture dependencies.
- For UI changes, check narrow and wide window sizes and ensure panels do not obscure important controls.

There is no automated unit-test command configured at this time. Do not describe a change as fully tested unless it has been exercised in the application.

## Pull request checklist

- [ ] The change is limited to the stated purpose.
- [ ] Existing features and file formats have not been unintentionally affected.
- [ ] Relevant manual checks are described.
- [ ] Documentation is updated when user-facing behavior changes.
- [ ] No private data, generated binaries or secrets are included.

Thank you for helping improve VEXORA.
