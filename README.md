<p align="center">
  <img src="docs/icon.png" width="92" height="92" alt="">
</p>
<h1 align="center">Design Archive Viewer</h1>
<p align="center">
  A local, read-only library for design systems, artwork, motion and code on macOS.
</p>
<p align="center">
  <a href="README.ko.md">한국어</a> ·
  <a href="#build-and-run">Build and run</a> ·
  <a href="examples">Examples</a> ·
  <a href="PRIVACY.md">Privacy</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-en-dark.png">
  <img src="docs/overview-en.png" alt="The example library with three palettes, four coastal illustrations and eight app icons">
</picture>

Find a color by its hex value, check an icon at Dock size, or open the CSS behind a component preview. Design Archive Viewer reads your files where they are. It runs without an account or a server.

## Build and run

You'll need **macOS 14 or later**, the Xcode Command Line Tools and **Node.js 22.18 or later** with npm. This is a source release. The build creates a locally signed app for your Mac.

```sh
git clone https://github.com/Go-MinSeong/design-archive-macos.git
cd design-archive-macos
npm ci
npm run build
open ".build/Design Archive Viewer.app"
```

On first launch, explore the bundled **Coast** collection. The interface follows your Mac’s language preference for English or Korean.

- Open **Themes → Dusk** and click a color to copy its hex value.
- Press **⌘K** and search for `aria-current` to find the HTML and CSS for the page indicator.
- Open **App icons → Cove** to compare 32 px and 64 px previews on light and dark backgrounds.
- Play **Motion → Phase** and open its poster or scene metadata from the same panel.

<details>
<summary>See the Dusk palette and its color tokens</summary>

![Dusk color tokens and the file they came from](docs/tokens-en.png)

</details>

## Connect your files

In **Settings → Choose folder**, select a dedicated design folder. Its files replace the examples in the viewer. Use **Link files** to include individual icons, apps with a declared ICNS icon, or `SKILL.md` documents. Disconnect all sources to return to the examples.

Start with any folder. These optional names give the viewer more context.

| In your folder | What you get |
| --- | --- |
| [design-system.md](examples/design-system.md) | A guide with Markdown links and spacing samples |
| [themes/](examples/themes/Coast.md) | Palettes from Markdown tables with token names and six-digit hex values |
| [icons/](examples/icons) | Small-size previews. Put variants together in a subfolder |
| [art/](examples/art) | A gallery with full-size previews |
| [motion/](examples/motion/phase) | Video with an optional `poster.png` and `scene_config.json` |
| [design-code/](examples/design-code/steps) | One component per folder, with a README, source and `preview.png` or `preview.mp4` |
| [skills/](examples/skills/palette-review/SKILL.md) | Searchable skill documents with preview and source views |
| [usage.json](examples/usage.json) | Your notes about individual files, keyed by exact relative path |

Press **⌘R** to refresh. Use **←** and **→** to move through a selection and **Esc** to close it. Closing the window leaves the app in the menu bar. **⌘Q** quits.

## Privacy and limits

The viewer has no upload or analytics feature. Search and previews run locally. Component source, HTML and skills are displayed as text. The app remembers connected paths and appearance on this Mac. [How file access works](PRIVACY.md)

A folder scan covers up to 10,000 files. The viewer reads up to 4 MB per text file and 32 MB of text per scan. For videos over 64 MB, use **Show in Finder**.

## Development and licensing

The [Swift shell](mac) handles file access and hosts a [React and TypeScript interface](web) in WKWebView. Run `npm test` for type checks, catalog tests and native file-access checks.

The viewer and example code use the [MIT license](LICENSE). [Sample artwork, motion and screenshots](examples/USAGE.md) have separate terms. Third-party notices ship in `Contents/Resources/Licenses.txt`. Your own files keep their existing rights.
