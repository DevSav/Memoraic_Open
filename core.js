/* Palette retained from the original Memoraic project. No external dependencies. */
(function (root) {
  "use strict";
  const palette = [
    ["White", 242, 243, 242],
    ["Black", 27, 42, 52],
    ["Light Bluish Gray", 160, 165, 169],
    ["Dark Bluish Gray", 99, 95, 98],
    ["Tan", 228, 205, 158],
    ["Dark Tan", 174, 160, 111],
    ["Nougat", 204, 142, 104],
    ["Medium Nougat", 170, 125, 85],
    ["Reddish Brown", 105, 64, 40],
    ["Dark Brown", 72, 47, 36],
    ["Blue", 13, 105, 172],
    ["Dark Blue", 0, 57, 94],
    ["Sand Blue", 116, 134, 157],
    ["Medium Azure", 104, 195, 226],
    ["Red", 196, 40, 27],
    ["Dark Red", 123, 46, 47],
    ["Yellow", 245, 205, 47],
    ["Bright Light Orange", 248, 187, 61],
    ["Orange", 218, 133, 65],
    ["Olive Green", 154, 154, 99],
    ["Sand Green", 120, 144, 130],
    ["Dark Green", 24, 70, 50],
    ["Medium Lavender", 160, 110, 185],
    ["Bright Red", 196, 40, 27],
    ["Bright Pink", 244, 154, 193],
    ["Dark Pink", 228, 93, 150],
    ["Magenta", 146, 57, 120],
    ["Coral", 255, 111, 105],
    ["Very Light Orange", 243, 207, 155],
    ["Very Light Yellow", 255, 242, 126],
    ["Bright Light Yellow", 255, 240, 99],
    ["Pear Gold", 170, 127, 46],
    ["Dark Army Green", 75, 105, 47],
    ["Lime", 187, 233, 11],
    ["Bright Green", 75, 159, 74],
    ["Yellowish Green", 226, 249, 154],
    ["Aqua", 183, 215, 213],
    ["Dark Azure", 70, 155, 195],
    ["Medium Blue", 90, 147, 219],
    ["Bright Light Blue", 159, 195, 233],
    ["Light Blue", 180, 210, 227],
    ["Dark Purple", 63, 54, 145],
    ["Lavender", 150, 142, 194],
    ["Light Violet", 203, 202, 235],
    ["Medium Stone Gray", 160, 165, 169],
    ["Flat Silver", 135, 141, 143],
    ["Dark Orange", 169, 85, 35],
    ["Orange Brown", 179, 88, 42],
    ["Milky White", 238, 238, 232],
    ["Very Light Bluish Gray", 205, 205, 205],
    ["Dark Turquoise", 0, 143, 155],
  ].map(([name, ...rgb], index) => ({
    name,
    rgb,
    id: index + 1,
    css: `rgb(${rgb.join(",")})`,
  }));
  function getPalette(mode, customSize = false) {
    if (mode === "custom" || (mode === "auto" && customSize)) return palette;
    return mode === "gray"
      ? palette.slice(0, 4)
      : mode === "warm"
        ? palette.filter((_, i) => [0, 1, 4, 5, 6, 7, 8, 9].includes(i))
        : palette.slice(0, 23);
  }

  // Original custom-board selection: closest aspect ratio, then greatest area.
  // In 16-stud units, available boards are 3x3, 2x2, 1x2 and 2x1.
  function customDimensions(imageWidth, imageHeight, targetSize) {
    if (
      ![imageWidth, imageHeight, targetSize].every(Number.isFinite) ||
      imageWidth <= 0 ||
      imageHeight <= 0
    )
      throw new Error("Invalid custom dimensions");
    const target =
      Math.round(Math.max(32, Math.min(192, targetSize)) / 16) * 16;
    const ratio = imageWidth / imageHeight;
    const square = ratio >= 0.85 && ratio <= 1.15;
    let best = null;
    for (let w = 16; w <= target; w += 16) {
      for (let h = 16; h <= target; h += 16) {
        if (Math.max(w, h) !== target) continue;
        if (square ? w !== h : ratio > 1.15 ? w < h : h < w) continue;
        const cols = w / 16,
          rows = h / 16;
        // Even rectangles tile with dominoes. Odd rectangles need a 3x3 board.
        if ((cols * rows) % 2 !== 0 && (cols < 3 || rows < 3)) continue;
        const score = Math.abs(w / h - ratio),
          area = w * h;
        if (
          !best ||
          score < best.score ||
          (score === best.score && area > best.area)
        )
          best = { w, h, score, area };
      }
    }
    return { w: best.w, h: best.h };
  }

  function quantize(data, colours, brightness = 0) {
    const grid = [];
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255;
      const rgb = [0, 1, 2].map((c) =>
        Math.max(
          0,
          Math.min(255, data[i + c] * alpha + 255 * (1 - alpha) + brightness),
        ),
      );
      let nearest = colours[0],
        distance = Infinity;
      for (const colour of colours) {
        const d = colour.rgb.reduce((sum, c, j) => sum + (c - rgb[j]) ** 2, 0);
        if (d < distance) {
          distance = d;
          nearest = colour;
        }
      }
      grid.push(nearest.id);
    }
    return grid;
  }
  function pack(grid, width, height, mixed) {
    if (grid.length !== width * height)
      throw new Error("Grid dimensions do not match");
    const blocks = [];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; ) {
        const colour = grid[y * width + x];
        let length = 1;
        if (mixed)
          for (const candidate of [4, 3, 2]) {
            // Never span a printed 16-stud section boundary.
            if (
              x + candidate > width ||
              Math.floor(x / 16) !== Math.floor((x + candidate - 1) / 16)
            )
              continue;
            if (
              Array.from(
                { length: candidate },
                (_, j) => grid[y * width + x + j],
              ).every((id) => id === colour)
            ) {
              length = candidate;
              break;
            }
          }
        blocks.push({ x, y, length, colour });
        x += length;
      }
    return blocks;
  }
  function inventory(blocks) {
    const counts = new Map();
    for (const block of blocks) {
      const key = `${block.colour}:${block.length}`;
      const row = counts.get(key) || {
        colour: block.colour,
        length: block.length,
        quantity: 0,
      };
      row.quantity++;
      counts.set(key, row);
    }
    return [...counts.values()].sort(
      (a, b) =>
        b.quantity - a.quantity || a.colour - b.colour || a.length - b.length,
    );
  }
  const api = {
    palette,
    getPalette,
    customDimensions,
    quantize,
    pack,
    inventory,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Mosaic = api;
})(globalThis);
