# Contributing to Memoraic

Thanks for helping make the workshop easier to use.

## Local setup

Fork and clone the repository, then use Node.js 22 or newer:

```sh
npm start
```

Open http://127.0.0.1:4173. You can also open `index.html` directly. There are no packages to install.

## Making a change

1. Create a branch with a short, descriptive name.
2. Keep the change focused and explain the problem it solves.
3. Run `npm test` and `npm run check`.
4. For interface changes, check the browser flows below.
5. Open a pull request with a summary and your verification results.

Keep image processing local, preserve direct-file use, and avoid adding services or dependencies unless they solve a clear problem. Keep the retro appearance while preserving readable text, visible focus states, and mobile usability.

Use two-space indentation and readable, expanded code. Add meaningful tests when changing colour matching, packing, or inventory logic. Formatting-only changes do not need new tests.

## Browser checks

- Load the sample and upload a JPG, PNG, and transparent PNG.
- Check an invalid file and a file larger than 20 MB produce useful errors.
- Change size, layout, crop, brightness, palette, frame, and block style. Confirm Balanced is the default and uses only 1 × 1, 1 × 2, and 1 × 4 pieces.
- Toggle baseplate availability. Confirm impossible layouts block instructions and missing connectors produce a clear warning.
- Compare the original crop with the mosaic.
- Download CSV and PNG exports.
- Print or save both board-by-board and row-by-row PDFs. Check the first-page map, baseplate setup, colour keys, complete connectors, and one-time placement of each piece.
- Try a narrow mobile viewport and navigate controls with a keyboard.
- Open `index.html` directly to confirm it still works without the server.

Use non-sensitive sample images in reports and screenshots.

## Bug reports

Include the browser and operating system, steps to reproduce, what you expected, and what happened. For print issues, include paper size and print settings. A small public-domain or original test image is useful when the problem depends on the input.

## Licence

By submitting a contribution, you agree that it can be distributed under this project's PolyForm Noncommercial License 1.0.0. Only contribute code and assets that you have permission to share.
