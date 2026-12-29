# Design Archive Viewer

소속: 개인

This repository contains the public, read-only macOS viewer. Keep changes focused on the viewer and its examples.

- Read only the bundled sample or files the user explicitly selects. Keep previews local and render code as text.
- Keep personal libraries, private configuration, user identifiers, signing material and build outputs out of Git.
- Only ship examples created for public use. Capture documentation screenshots with the example library and verify their contents before committing.
- Use `dev/` for local experiments. Run `npm ci`, `npm test` and `npm run build` before publishing. Check the built app in light and dark modes, including a narrow window.
- Keep the English and Korean documentation in sync.
