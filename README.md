# Memoraic — The Mosaic Workshop

A free, local-first picture-to-brick workshop with an old-web interface. Upload a picture, adjust the crop and palette, see the required blocks, and print a numbered building guide. No accounts, payments, API keys, database, or external services.

## Run

Open `index.html` directly in a modern browser. Alternatively, with Node.js installed:

```sh
npm start
```

Visit http://127.0.0.1:4173. No dependency installation or build is required.

## Use

1. Choose a JPG, PNG or WebP up to 20 MB, or experiment with the included original mountain illustration.
2. Set dimensions, layout, zoom, crop position, brightness and palette.
3. Use individual 1 × 1 pieces or a mix of horizontal 1 × 1 through 1 × 4 pieces.
4. Download the parts CSV and preview PNG, or print the instructions. Choose **Save as PDF** in the browser print dialog for a downloadable guide.

The guide contains an overview, section map, parts checklist, and numbered 16 × 16 stud sections with a colour key and block outlines. Blocks never cross section boundaries. Counts exclude baseplates and spares. Physical dimensions assume 8 mm stud spacing. Check colour and piece availability with your supplier; the palette is not a stock catalogue.

Images are decoded and processed locally with Canvas. Transparent pixels use a white background. Colours are matched to the nearest RGB entry in the original project's 23-colour palette. The sample is drawn locally; no external image, font, analytics or CDN requests are made.

## Development

- `index.html`: accessible form controls and page structure.
- `style.css`: retro desktop styling, mobile layout and print styles.
- `core.js`: colour matching, section-safe horizontal packing and inventory.
- `app.js`: image input, crop, previews, exports and instructions.
- `server.cjs`: optional loopback-only static server.
- `tests/core.test.cjs`: algorithm invariants. Run `npm test`.

This edition intentionally does not include the commercial backend's order management, stock integration, frame connectors or structural board planning. Baseplates need separate support if joining multiple boards.

## Separate repository

This folder is the root of the new edition. Do not copy the parent repository's `.git`, `.env` files, customer data, order files or deployment configuration into it. Publish this folder to a new GitHub repository after reviewing it.

An open-source licence has not yet been selected by the owner. Choose and add a licence before publishing this as open source; until then this is a local release candidate, not a licensed public release.
