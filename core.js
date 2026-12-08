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
  ].map(([name, ...rgb], index) => ({
    name,
    rgb,
    id: index + 1,
    css: `rgb(${rgb.join(",")})`,
  }));
  function getPalette(mode) {
    return mode === "gray"
      ? palette.slice(0, 4)
      : mode === "warm"
        ? palette.filter((_, i) => [0, 1, 4, 5, 6, 7, 8, 9].includes(i))
        : palette;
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
  const api = { palette, getPalette, quantize, pack, inventory };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Mosaic = api;
})(globalThis);
