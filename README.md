# Memoraic

**Turn a picture into a brick mosaic — with a live preview, a parts list, and free printable instructions.**

Memoraic is a small, source-available workshop with an old-web look. Choose a picture, experiment with the settings, and build something you can hold. Everything runs in your browser: no account, checkout, or image-processing service.

## Get started

[Download the source](https://github.com/DevSav/Memoraic_Open/archive/refs/heads/main.zip), extract it, and open `index.html` in a modern browser. The included mountain postcard lets you try the workshop without uploading anything.

You can also clone and serve it locally with **Node.js 22 or newer**:

```sh
git clone https://github.com/DevSav/Memoraic_Open.git
cd Memoraic_Open
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). No dependency installation or build step is needed to run the app. Stop the server with Ctrl+C.

## What you can do

- Upload JPG, PNG, or WebP pictures up to 20 MB.
- Choose a width of 32, 48, 64, or 96 studs, with square, portrait, or landscape layouts.
- Choose a custom longest side from 32 to 192 studs in steps of 16; the other side follows your picture using the original baseplate-compatible sizing rules.
- Adjust zoom, horizontal and vertical crop position, and brightness.
- Use the original classic palette (23 colours) or expanded custom palette (51 colour names), plus greyscale and warm-tone subsets. Automatic mode uses the expanded palette for custom sizes. Original aliases with identical RGB values are preserved; matching favours the first name.
- Build with the original 1 × 1, 1 × 2, and 1 × 4 pieces. Balanced mode enables all three sizes by default; Precision uses only 1 × 1.
- Select available 48 × 48, 32 × 32, and 16 × 32 baseplates (the rectangular plate can rotate).
- Add a one-, two-, or three-stud frame with the original frame colours. See baseplate boundaries and seam connectors in the preview.
- See the mosaic and required quantities update as you change settings.
- Download the piece and baseplate list as CSV and the mosaic preview as PNG.
- Print a build guide, or choose **Save as PDF** in your browser's print dialog.

The interface adapts to desktop and mobile screens. A keyboard can operate the upload field and all settings.

## From picture to build

1. **Choose a picture.** Clear subjects and simple backgrounds work best.
2. **Frame the subject.** Select a size and layout, then adjust zoom and position.
3. **Choose colours and pieces.** Watch how these choices affect the preview and parts list.
4. **Gather your materials.** Use compatible plates or tiles, plus baseplates covering the mosaic.
5. **Print and build.** Align all baseplates first, then follow the numbered board-by-board or row-by-row steps.

Each guide starts with a detailed numbered block map, followed by the labelled baseplate layout, connection report, colour key, and parts checklist. Choose **Board by board** for a shorter guide or **Row by row** for smaller building steps.

On step pages, coloured pieces are new, grey pieces are already placed, and white areas are for later. Magenta outlines identify connectors; dashed navy lines show board joins. A connector is always shown whole, even if it extends onto the next board or into the next row. Each piece appears as new in exactly one step. Row instructions are split into groups of up to 48 columns for readability.

## Baseplates and connections

The planner covers the mosaic using only the enabled original baseplate sizes. It chooses the smallest board count among rectangular subdivisions. If your selected baseplates cannot cover the dimensions, it explains the problem and disables instructions and parts export until you adjust the selection.

Balanced mode restores the original packing sequence: centred frame connectors, symmetric frame and picture borders, matching-colour seam connectors, then the remaining horizontal runs. Both horizontal and vertical pieces can bridge joins. A 1 × 4 connector is centred with two studs on each board where possible; otherwise the planner tries the closest matching-colour crossing and then 1 × 2.

The image colours are never changed to force a connector. Joins with no suitable connector are listed in the workshop and guide. Precision mode cannot connect separate boards because it uses only 1 × 1 pieces. Keep unsupported joins on a suitable backing surface; connector placement alone is not a structural-strength guarantee.

## Privacy

Your chosen picture is decoded and processed on your device. The app does not upload it, store it in browser storage, or send analytics. It uses no remote fonts, image services, or CDNs. Closing or reloading the page clears your current design.

When served from a website, your browser still requests the app's HTML, CSS, and JavaScript from that host. Image processing and exports remain local.

## Where is the code? Why is there no Python?

The code is in the files at the root of this repository:

- [app.js](app.js) handles picture uploads, crop controls, previews, parts lists, and printable instructions.
- [core.js](core.js) contains the colour palettes, custom-size selection, colour matching, baseplate planning, frame and seam packing, and step assignment.
- [index.html](index.html) defines the page and controls.
- [style.css](style.css) gives the page its retro look and formats the printed guide.
- [server.cjs](server.cjs) is an optional JavaScript server for local development.

This standalone edition implements the mosaic workflow in JavaScript so the browser can do the work directly. It does not need a Python interpreter, backend API, database, or payment service. Opening `index.html` loads the JavaScript files alongside it.

The original project's Python backend is separate and was not deleted or copied into this repository. This edition restores its palette, custom-size rules, piece sizes, and frame/seam packing in JavaScript. Tests compare five packing layouts against reference results generated by the original Python code. The baseplate planner uses a bounded rectangular-subdivision algorithm with the same available plate sizes.

## How it works

The browser crops and resizes the picture using Canvas, composites transparency onto white, and maps each pixel to the nearest palette colour by RGB distance. Balanced mode reserves frame and seam connectors before filling the remaining same-colour runs with the original piece sizes. The inventory, preview, and instructions all use the same board and block layout.

## Limits to keep in mind

- The palette is a set of colour approximations, not a supplier catalogue. Verify availability for your chosen piece types and colours.
- Piece counts include frame and connector pieces, with no spares. Baseplates are counted separately and included in CSV exports. Dimensions assume an 8 mm stud spacing.
- Layout heights round to multiples of 16 studs, so some sizes have slightly different aspect ratios.
- The guide describes a flat mosaic with a coloured border and matching-colour seam connectors. It does not design a wall mount, rigid backing, or structural supports.
- Colour matching uses RGB distance; it does not yet support perceptual matching, dithering, or user-defined colour values.
- Projects are not saved between visits. Export your preview and instructions before leaving.
- Large images and long print guides can take more memory, especially on phones.

## Development

Plain HTML, CSS, and JavaScript keep the app easy to run and inspect. Node.js is used only for the optional local server and tests.

```sh
npm test
npm run check
```

Tests check colour mapping, transparent pixels, original palette and sizing references, every baseplate dimension through 192 studs, original Python packing references, centred connectors, unbridged joins, complete stud coverage, inventory totals, and exactly-once step assignment. Syntax checks cover the application scripts.

| File               | Purpose                                                |
| ------------------ | ------------------------------------------------------ |
| `index.html`       | Page structure and form controls                       |
| `style.css`        | Retro styling, responsive layout, and print layout     |
| `core.js`          | Palette, colour matching, block packing, and inventory |
| `app.js`           | Uploads, crop controls, previews, and exports          |
| `server.cjs`       | Optional local server, bound to 127.0.0.1              |
| `tests/*.test.cjs` | Mosaic and build-planning tests                        |

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow and manual checks.

## Hosting

The app can be served by any static host. Publish `index.html`, `style.css`, `core.js`, and `app.js` together at the same path. There is no backend, build command, or environment configuration. Include `README.md`, `LICENSE`, and `NOTICE` so the project information remains available.

The included Node server is a local development convenience, not a production hosting service.

## Contributing

Bug reports, accessibility improvements, documentation fixes, and pull requests are welcome. Use [GitHub Issues](https://github.com/DevSav/Memoraic_Open/issues) for reproducible bugs and feature proposals. Do not include private pictures or credentials in an issue.

## Licence

Starting with version 0.2.0, Memoraic is available under the [PolyForm Noncommercial License 1.0.0](LICENSE). Keep the [required copyright notice](NOTICE) with redistributed copies.

Noncommercial use, modification, and sharing are permitted under the licence. Commercial resale and commercial services using this software require separate permission from DevSav. Read the full licence for its permitted-purpose definitions, including personal uses and noncommercial organizations.

This is **source-available software for noncommercial use**, rather than OSI-defined open source. The included sample artwork is drawn by the app and covered by the same licence.

Earlier commits through `2bf6ffd` were offered under MIT. This change does not revoke permissions already granted for those versions.

Memoraic is an independent project and is not affiliated with or endorsed by the LEGO Group.
