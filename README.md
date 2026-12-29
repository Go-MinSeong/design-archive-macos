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
  <a href="#explore-the-examples">Examples</a> ·
  <a href="PRIVACY.md">Privacy</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-en-dark.png">
  <img src="docs/overview-en.png" alt="The library overview with four coastal illustrations and previews from five themes and twenty app icons">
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

## Explore the examples

On first launch, you can browse 40 example files from **Coast** and **Studio**. The interface follows your Mac’s language preference for English or Korean.

The [20 app icons](examples/icons) include these **12 Studio icons** adapted from real apps. Select an icon to open its file.

<p align="center">
  <a href="examples/icons/Candles.svg"><img src="examples/icons/Candles.svg" width="54" height="54" alt="Candles" title="Candles"></a>
  <a href="examples/icons/Check.svg"><img src="examples/icons/Check.svg" width="54" height="54" alt="Check" title="Check"></a>
  <a href="examples/icons/Clock.png"><img src="examples/icons/Clock.png" width="54" height="54" alt="Clock" title="Clock"></a>
  <a href="examples/icons/Globe.png"><img src="examples/icons/Globe.png" width="54" height="54" alt="Globe" title="Globe"></a>
  <a href="examples/icons/Loft.svg"><img src="examples/icons/Loft.svg" width="54" height="54" alt="Loft" title="Loft"></a>
  <a href="examples/icons/Note.svg"><img src="examples/icons/Note.svg" width="54" height="54" alt="Note" title="Note"></a>
  <a href="examples/icons/Pins.svg"><img src="examples/icons/Pins.svg" width="54" height="54" alt="Pins" title="Pins"></a>
  <a href="examples/icons/Rings.svg"><img src="examples/icons/Rings.svg" width="54" height="54" alt="Rings" title="Rings"></a>
  <a href="examples/icons/Sheets.png"><img src="examples/icons/Sheets.png" width="54" height="54" alt="Sheets" title="Sheets"></a>
  <a href="examples/icons/Stamp.png"><img src="examples/icons/Stamp.png" width="54" height="54" alt="Stamp" title="Stamp"></a>
  <a href="examples/icons/Swatches.png"><img src="examples/icons/Swatches.png" width="54" height="54" alt="Swatches" title="Swatches"></a>
  <a href="examples/icons/Transfer.png"><img src="examples/icons/Transfer.png" width="54" height="54" alt="Transfer" title="Transfer"></a>
</p>

- Open **App icons → Globe** to compare 32 px and 64 px previews on light and dark backgrounds.
- Under **Themes**, click the accent swatch in [Sunset or Sage](examples/themes/Studio.md) to copy its hex value. Press **⌘K** and search for `#FF7A59` to find the file that defines it.
- In **Motion**, compare the ten-second [Apogee](examples/motion/apogee/Apogee.mp4) loop at 24 fps with the four-second [Phase](examples/motion/phase/Phase.mp4) loop at 60 fps. Open the poster and scene settings alongside each video.
- Press **⌘K** and search for `aria-current` to find the HTML and CSS for the page indicator.

<details>
<summary>See the Sunset palette and its color tokens</summary>

![Ten Sunset color tokens and their source file](docs/tokens-en.png)

</details>

## Connect your files

In **Settings → Choose folder**, select a dedicated design folder. Its files replace the examples in the viewer. Use **Link files** to include individual icons, apps with a declared ICNS icon, or `SKILL.md` documents. Disconnect all sources to return to the examples.

Start with any folder. These optional names give the viewer more context.

| In your folder | What you get |
| --- | --- |
| [design-system.md](examples/design-system.md) | A guide with Markdown links and spacing samples |
| [themes/](examples/themes) | Palettes from Markdown tables with token names and six-digit hex values |
| [icons/](examples/icons) | Small-size previews. Put variants together in a subfolder |
| [art/](examples/art) | A gallery with full-size previews |
| [motion/](examples/motion) | Video with an optional `poster.png` and `scene_config.json` |
| [design-code/](examples/design-code/steps) | One component per folder, with a README, source and `preview.png` or `preview.mp4` |
| [skills/](examples/skills/palette-review/SKILL.md) | Searchable skill documents with preview and source views |
| [usage.json](examples/usage.json) | Your notes about individual files, keyed by exact relative path |

Press **⌘R** to refresh. Use **←** and **→** to move through a selection and **Esc** to close it. Closing the window leaves the app in the menu bar. **⌘Q** quits.

## Privacy and limits

The viewer has no upload or analytics feature. Search and previews run locally. Component source, HTML and skills are displayed as text. The app remembers connected paths and appearance on this Mac. [How file access works](PRIVACY.md)

A folder scan covers up to 10,000 files. The viewer reads up to 4 MB per text file and 32 MB of text per scan. For videos over 64 MB, use **Show in Finder**.

## Development and licensing

The [Swift shell](mac) handles file access and hosts a [React and TypeScript interface](web) in WKWebView. Run `npm test` for type checks, catalog tests and native file-access checks.

The viewer and example code use the [MIT license](LICENSE). Third-party notices ship in `Contents/Resources/Licenses.txt`.

Under the [sample asset terms](examples/USAGE.md), you can distribute the icons, palettes, illustrations, videos and screenshots with the viewer or its forks and use them in demos of the viewer. Keep the notice with distributed copies. Please ask before using the assets separately. Your own files keep their existing rights.
