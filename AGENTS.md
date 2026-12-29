# Design Archive Viewer

소속: 개인

This repository contains the public, read-only macOS viewer. Keep changes focused on the viewer and its examples.

- Read only the bundled sample or files the user explicitly selects. Keep previews local and render code as text.
- Keep personal libraries, private configuration, user identifiers, signing material and build outputs out of Git.
- Only ship original examples made for public use or copies explicitly cleared for the viewer, its forks and demonstrations. Use descriptive asset names and keep private app names, source paths and approval records out of this repository.
- List every sample in `examples.txt` and record its terms in `examples/USAGE.md` and `examples/usage.json`. Capture documentation screenshots with the example library and verify their contents before committing.
- Use `dev/` for local experiments. Run `npm ci`, `npm test` and `npm run build` before publishing. Check the built app in light and dark modes, including a narrow window.
- Keep the English and Korean documentation in sync.
