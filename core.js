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

  const BOARD_TYPES = [
    { key: "48", width: 48, height: 48 },
    { key: "32", width: 32, height: 32 },
    { key: "16x32", width: 16, height: 32 },
    { key: "16x32", width: 32, height: 16 },
  ];

  // A memoized rectangular tiler avoids pixel-level backtracking at 192 studs.
  // Choose the smallest board count among rectangular subdivisions.
  function planBoards(width, height, enabled = ["48", "32", "16x32"]) {
    if (
      ![width, height].every(
        (n) => Number.isInteger(n) && n >= 16 && n <= 192 && n % 16 === 0,
      )
    )
      throw new Error("Board dimensions must be multiples of 16, up to 192.");
    const types = BOARD_TYPES.filter((b) => enabled.includes(b.key));
    const memo = new Map();
    function solve(w, h) {
      const key = w + ":" + h;
      if (memo.has(key)) return memo.get(key);
      const exact = types.find((b) => b.width === w && b.height === h);
      if (exact) {
        const result = [{ ...exact, x: 0, y: 0 }];
        memo.set(key, result);
        return result;
      }
      let best = null;
      function combine(a, b, dx, dy) {
        if (a && b && (!best || a.length + b.length < best.length))
          best = [...a, ...b.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }))];
      }
      for (let x = 16; x < w; x += 16)
        combine(solve(x, h), solve(w - x, h), x, 0);
      for (let y = 16; y < h; y += 16)
        combine(solve(w, y), solve(w, h - y), 0, y);
      memo.set(key, best);
      return best;
    }
    const result = solve(width, height);
    return (
      result &&
      result
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((b, i) => ({ ...b, id: i + 1 }))
    );
  }

  function boardSeams(boards) {
    const seams = [];
    for (const a of boards)
      for (const b of boards) {
        if (a.x + a.width === b.x) {
          const start = Math.max(a.y, b.y),
            end = Math.min(a.y + a.height, b.y + b.height);
          if (start < end)
            seams.push({
              orientation: "H",
              at: b.x,
              start,
              end,
              a: a.id,
              b: b.id,
            });
        }
        if (a.y + a.height === b.y) {
          const start = Math.max(a.x, b.x),
            end = Math.min(a.x + a.width, b.x + b.width);
          if (start < end)
            seams.push({
              orientation: "V",
              at: b.y,
              start,
              end,
              a: a.id,
              b: b.id,
            });
        }
      }
    return seams.sort(
      (a, b) =>
        a.orientation.localeCompare(b.orientation) ||
        a.at - b.at ||
        a.start - b.start,
    );
  }

  function blockWidth(b) {
    return b.orientation === "V" ? 1 : b.length;
  }
  function blockHeight(b) {
    return b.orientation === "V" ? b.length : 1;
  }
  function crosses(b, seam) {
    const start = seam.orientation === "H" ? b.x : b.y;
    const along = seam.orientation === "H" ? b.y : b.x;
    return (
      b.orientation === seam.orientation &&
      start < seam.at &&
      start + b.length > seam.at &&
      along >= seam.start &&
      along < seam.end
    );
  }

  // Restores original border-first, centred-connector, then row-fill ordering.
  function pack(grid, width, height, mixed = true, boards = [], margin = 0) {
    if (grid.length !== width * height)
      throw new Error("Grid dimensions do not match");
    const lengths = mixed ? [4, 2, 1] : [1];
    const seams = boardSeams(boards),
      occupied = new Uint8Array(grid.length),
      blocks = [];
    const region = (x, y) =>
      x < margin || y < margin || x >= width - margin || y >= height - margin
        ? 1
        : 0;
    function placeable(x, y, length, orientation, pictureOnly = false) {
      const dx = orientation === "H" ? 1 : 0,
        dy = 1 - dx;
      if (
        x < 0 ||
        y < 0 ||
        x + dx * (length - 1) >= width ||
        y + dy * (length - 1) >= height
      )
        return false;
      const colour = grid[y * width + x],
        r = region(x, y);
      if (pictureOnly && r !== 0) return false;
      for (let i = 0; i < length; i++) {
        const px = x + dx * i,
          py = y + dy * i;
        if (
          occupied[py * width + px] ||
          grid[py * width + px] !== colour ||
          region(px, py) !== r
        )
          return false;
      }
      return true;
    }
    function place(x, y, length, orientation) {
      const b = { x, y, length, orientation, colour: grid[y * width + x] };
      b.crossesSeam = seams.some((s) => crosses(b, s));
      for (let i = 0; i < length; i++)
        occupied[
          (y + (orientation === "V" ? i : 0)) * width +
            x +
            (orientation === "H" ? i : 0)
        ] = 1;
      blocks.push(b);
    }
    function connector(seam, along, pictureOnly, centredOnly = false) {
      for (const length of centredOnly ? [4] : [4, 2]) {
        const starts = Array.from(
          { length: length - 1 },
          (_, i) => seam.at - length + 1 + i,
        ).sort(
          (a, b) =>
            Math.abs(a + length / 2 - seam.at) -
              Math.abs(b + length / 2 - seam.at) || a - b,
        );
        for (const start of starts) {
          if (centredOnly && start + length / 2 !== seam.at) continue;
          const x = seam.orientation === "H" ? start : along,
            y = seam.orientation === "H" ? along : start;
          if (placeable(x, y, length, seam.orientation, pictureOnly)) {
            place(x, y, length, seam.orientation);
            return;
          }
        }
      }
    }
    // Same symmetric run scoring as the original: prefer seam crossings,
    // then fewer pieces, fewer singles, and fewer doubles.
    function symmetricLayout(size, offsets) {
      const memo = new Map();
      function score(pieces) {
        return [
          pieces.reduce(
            (n, [x, l]) => n + offsets.filter((s) => x < s && s < x + l).length,
            0,
          ),
          -pieces.length,
          -pieces.filter((p) => p[1] === 1).length,
          -pieces.filter((p) => p[1] === 2).length,
        ];
      }
      function solve(lo, hi) {
        if (lo > hi) return [];
        const key = lo + ":" + hi;
        if (memo.has(key)) return memo.get(key);
        const remaining = hi - lo + 1,
          candidates = [];
        for (const l of lengths)
          if (l === remaining) candidates.push([[lo, l]]);
        for (const l of lengths)
          if (2 * l <= remaining) {
            const inner = solve(lo + l, hi - l);
            if (inner) candidates.push([[lo, l], ...inner, [hi - l + 1, l]]);
          }
        let best = null,
          bestScore = null;
        for (const candidate of candidates) {
          const s = score(candidate);
          const difference = bestScore
            ? s.findIndex((v, i) => v !== bestScore[i])
            : -1;
          if (
            !best ||
            (difference >= 0 && s[difference] > bestScore[difference])
          ) {
            best = candidate;
            bestScore = s;
          }
        }
        memo.set(key, best);
        return best;
      }
      return solve(0, size - 1);
    }
    function borderRuns(orientation, inside) {
      const alongLimit = orientation === "H" ? height : width,
        acrossLimit = orientation === "H" ? width : height;
      const mask = (x, y) => {
        if (inside) {
          if (orientation === "H")
            return (
              (y === margin || y === height - margin - 1) &&
              x > margin &&
              x < width - margin - 1
            );
          return (
            (x === margin || x === width - margin - 1) &&
            y >= margin &&
            y < height - margin
          );
        }
        if (orientation === "H")
          return (
            (y < margin || y >= height - margin) &&
            x >= margin &&
            x < width - margin
          );
        return x < margin || x >= width - margin;
      };
      for (let along = 0; along < alongLimit; along++)
        for (let start = 0; start < acrossLimit; ) {
          const x = orientation === "H" ? start : along,
            y = orientation === "H" ? along : start;
          if (!mask(x, y) || occupied[y * width + x]) {
            start++;
            continue;
          }
          let end = start;
          while (end < acrossLimit) {
            const px = orientation === "H" ? end : along,
              py = orientation === "H" ? along : end;
            if (
              !mask(px, py) ||
              occupied[py * width + px] ||
              grid[py * width + px] !== grid[y * width + x]
            )
              break;
            end++;
          }
          const offsets = seams
            .filter(
              (s) =>
                s.orientation === orientation &&
                along >= s.start &&
                along < s.end &&
                s.at > start &&
                s.at < end,
            )
            .map((s) => s.at - start);
          for (const [offset, length] of symmetricLayout(
            end - start,
            offsets,
          )) {
            place(
              orientation === "H" ? start + offset : along,
              orientation === "H" ? along : start + offset,
              length,
              orientation,
            );
          }
          start = end;
        }
    }
    if (mixed) {
      // Frame connectors are reserved first, centred with two studs on each board.
      if (margin)
        for (const seam of seams)
          for (let along = seam.start; along < seam.end; along++) {
            const outer =
              seam.orientation === "H"
                ? along < margin || along >= height - margin
                : along < margin || along >= width - margin;
            if (outer) connector(seam, along, false, true);
          }
      if (margin) {
        borderRuns("H", false);
        borderRuns("V", false);
      }
      borderRuns("H", true);
      borderRuns("V", true);
      for (const seam of seams)
        for (let along = seam.start; along < seam.end; along++)
          connector(seam, along, true);
    }
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (occupied[y * width + x]) continue;
        for (const length of lengths)
          if (placeable(x, y, length, "H")) {
            place(x, y, length, "H");
            break;
          }
      }
    return blocks.sort(
      (a, b) =>
        a.y - b.y || a.x - b.x || a.orientation.localeCompare(b.orientation),
    );
  }

  function connectionReport(boards, blocks) {
    return boardSeams(boards).map((s) => ({
      ...s,
      count: blocks.filter((b) => crosses(b, s)).length,
    }));
  }

  // Assign each piece exactly once by its top-left stud. Crossing pieces are
  // kept whole, even when they extend into the next board or row.
  function buildSteps(boards, blocks, width, height, mode = "boards") {
    const steps = [];
    const extent = (pieces, bounds) => {
      for (const b of pieces) {
        bounds.x1 = Math.max(bounds.x1, b.x + blockWidth(b));
        bounds.y1 = Math.max(bounds.y1, b.y + blockHeight(b));
      }
      return bounds;
    };
    if (mode === "rows") {
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x += 48) {
          const pieces = blocks.filter(
            (b) => b.y === y && b.x >= x && b.x < Math.min(width, x + 48),
          );
          if (pieces.length)
            steps.push({
              title: `Row ${y + 1} · columns ${x + 1}–${Math.min(width, x + 48)}`,
              blocks: pieces,
              ...extent(pieces, {
                x0: x,
                y0: y,
                x1: Math.min(width, x + 48),
                y1: y + 1,
              }),
            });
        }
    } else
      for (const board of boards) {
        const pieces = blocks.filter(
          (b) =>
            b.x >= board.x &&
            b.x < board.x + board.width &&
            b.y >= board.y &&
            b.y < board.y + board.height,
        );
        if (pieces.length)
          steps.push({
            title: `Board P${board.id} · ${board.width} × ${board.height}`,
            boardId: board.id,
            blocks: pieces,
            ...extent(pieces, {
              x0: board.x,
              y0: board.y,
              x1: board.x + board.width,
              y1: board.y + board.height,
            }),
          });
      }
    return steps;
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
    BOARD_TYPES,
    planBoards,
    boardSeams,
    blockWidth,
    blockHeight,
    connectionReport,
    buildSteps,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Mosaic = api;
})(globalThis);
