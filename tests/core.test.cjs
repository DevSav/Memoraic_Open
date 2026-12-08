const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  palette,
  getPalette,
  quantize,
  pack,
  inventory,
} = require("../core.js");
test("exact palette colours survive quantization", () => {
  for (const c of palette)
    assert.deepEqual(quantize([...c.rgb, 255], palette), [c.id]);
});
test("transparent pixels are composited onto white", () =>
  assert.deepEqual(quantize([0, 0, 0, 0], palette), [1]));
test("restricted palettes only produce permitted colours", () => {
  const allowed = getPalette("gray");
  const result = quantize([255, 0, 0, 255, 0, 255, 0, 255], allowed);
  assert.ok(result.every((id) => allowed.some((c) => c.id === id)));
});
test("mixed packing covers every stud once, preserves colours and stays inside printed sections", () => {
  const w = 48,
    h = 32,
    grid = Array.from({ length: w * h }, (_, i) => (Math.floor(i / 7) % 3) + 1),
    blocks = pack(grid, w, h, true),
    coverage = Array(w * h).fill(0);
  for (const b of blocks) {
    assert.equal(Math.floor(b.x / 16), Math.floor((b.x + b.length - 1) / 16));
    for (let i = 0; i < b.length; i++) {
      const pos = b.y * w + b.x + i;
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
test("uniform rows use 1 x 4 blocks in mixed mode", () =>
  assert.equal(pack(Array(32 * 32).fill(1), 32, 32, true).length, 256));
