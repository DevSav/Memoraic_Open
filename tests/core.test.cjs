const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  palette,
  customDimensions,
  getPalette,
  quantize,
  pack,
  inventory,
} = require("../core.js");
test("exact palette colours survive quantization", () => {
  for (const c of palette)
    assert.deepEqual(
      palette[quantize([...c.rgb, 255], palette)[0] - 1].rgb,
      c.rgb,
    );
});
test("transparent pixels are composited onto white", () =>
  assert.deepEqual(quantize([0, 0, 0, 0], palette), [1]));
test("restricted palettes only produce permitted colours", () => {
  const allowed = getPalette("gray");
  const result = quantize([255, 0, 0, 255, 0, 255, 0, 255], allowed);
  assert.ok(result.every((id) => allowed.some((c) => c.id === id)));
});
test("mixed packing covers every stud once, preserves colours and supports both orientations", () => {
  const w = 48,
    h = 32,
    grid = Array.from({ length: w * h }, (_, i) => (Math.floor(i / 7) % 3) + 1),
    blocks = pack(grid, w, h, true),
    coverage = Array(w * h).fill(0);
  for (const b of blocks) {
    for (let i = 0; i < b.length; i++) {
      const pos =
        (b.y + (b.orientation === "V" ? i : 0)) * w +
        b.x +
        (b.orientation === "H" ? i : 0);
      assert.equal(grid[pos], b.colour);
      coverage[pos]++;
    }
  }
  assert.ok(coverage.every((n) => n === 1));
  const parts = inventory(blocks);
  assert.equal(
    parts.reduce((n, p) => n + p.quantity * p.length, 0),
    w * h,
  );
  assert.equal(
    parts.reduce((n, p) => n + p.quantity, 0),
    blocks.length,
  );
});
test("single-piece mode gives one block per stud", () =>
  assert.equal(pack(Array(32 * 32).fill(1), 32, 32, false).length, 1024));
test("balanced mode uses only original sizes and reduces piece count", () => {
  const blocks = pack(Array(32 * 32).fill(1), 32, 32, true);
  assert.ok(blocks.every((b) => [1, 2, 4].includes(b.length)));
  assert.ok(blocks.length < 1024);
});

test("original custom palette preserves names, RGB values and aliases", () => {
  const fixture = require("./original-options.json");
  assert.deepEqual(
    getPalette("custom").map((c) => [c.name, ...c.rgb]),
    fixture.palette,
  );
  assert.equal(getPalette("all").length, 23);
  assert.equal(getPalette("auto", false).length, 23);
  assert.deepEqual(getPalette("auto", true), getPalette("custom"));
});
test("custom sizing matches the original backend's reference results", () => {
  for (const { input, expected } of require("./original-options.json").sizes)
    assert.deepEqual(customDimensions(...input), expected);
});
test("custom sizes stay on printable boundaries throughout the slider range", () => {
  for (let size = 32; size <= 192; size += 16) {
    for (const ratio of [0.1, 0.5, 0.85, 1, 1.15, 2, 10]) {
      const { w, h } = customDimensions(ratio * 1000, 1000, size);
      assert.equal(Math.max(w, h), size);
      assert.equal(w % 16, 0);
      assert.equal(h % 16, 0);
      assert.ok(w >= 16 && h >= 16);
      const blocks = pack(Array(w * h).fill(1), w, h, true);
      assert.equal(
        inventory(blocks).reduce((sum, p) => sum + p.quantity * p.length, 0),
        w * h,
      );
    }
  }
});
