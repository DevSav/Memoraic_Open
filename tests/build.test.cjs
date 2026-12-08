const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  planBoards,
  pack,
  inventory,
  boardSeams,
  connectionReport,
  blockWidth,
  blockHeight,
  buildSteps,
} = require("../core.js");

function verifyCoverage(grid, w, h, blocks) {
  const count = new Uint8Array(grid.length);
  for (const b of blocks) {
    assert.ok([1, 2, 4].includes(b.length));
    assert.ok(
      b.x >= 0 &&
        b.y >= 0 &&
        b.x + blockWidth(b) <= w &&
        b.y + blockHeight(b) <= h,
    );
    for (let i = 0; i < b.length; i++) {
      const index =
        (b.y + (b.orientation === "V" ? i : 0)) * w +
        b.x +
        (b.orientation === "H" ? i : 0);
      assert.equal(grid[index], b.colour);
      count[index]++;
    }
  }
  assert.ok(
    count.every((n) => n === 1),
    "every stud must be covered exactly once",
  );
  assert.equal(
    inventory(blocks).reduce((n, p) => n + p.quantity * p.length, 0),
    w * h,
  );
}
test("every supported rectangle tiles exactly with original baseplate sizes", () => {
  for (let w = 16; w <= 192; w += 16)
    for (let h = 16; h <= 192; h += 16) {
      const expected = (((w / 16) * h) / 16) % 2 === 0 || (w >= 48 && h >= 48);
      const boards = planBoards(w, h);
      assert.equal(Boolean(boards), expected, w + "x" + h);
      if (!boards) continue;
      const covered = new Uint8Array(w * h);
      for (const b of boards) {
        assert.ok(
          [
            [48, 48],
            [32, 32],
            [16, 32],
            [32, 16],
          ].some(([x, y]) => x === b.width && y === b.height),
        );
        for (let y = b.y; y < b.y + b.height; y++)
          for (let x = b.x; x < b.x + b.width; x++) covered[y * w + x]++;
      }
      assert.ok(covered.every((n) => n === 1));
    }
});
test("baseplate selections are respected and impossible layouts return null", () => {
  assert.equal(planBoards(48, 48, ["32"]), null);
  assert.equal(planBoards(64, 64, []), null);
  assert.equal(planBoards(64, 64, ["32"]).length, 4);
  assert.ok(planBoards(64, 32, ["16x32"]).every((b) => b.key === "16x32"));
});
test("original Python border and seam layout reference results match", () => {
  for (const fixture of require("./original-layouts.json")) {
    const { w, h, margin, pattern, boards } = fixture;
    const grid = Array.from({ length: w * h }, (_, i) => {
      const x = i % w,
        y = Math.floor(i / w);
      if (x < margin || y < margin || x >= w - margin || y >= h - margin)
        return 1;
      return pattern === "uniform"
        ? 11
        : pattern === "stripe"
          ? x < 32
            ? 11
            : 15
          : ((Math.floor(x / 7) + Math.floor(y / 5)) % 3) + 1;
    });
    const blocks = pack(grid, w, h, true, boards, margin);
    verifyCoverage(grid, w, h, blocks);
    const canonical = blocks.map((b) => [
      b.x,
      b.y,
      b.length,
      b.orientation,
      b.colour,
    ]);
    assert.equal(
      crypto
        .createHash("sha256")
        .update(JSON.stringify(canonical))
        .digest("hex"),
      fixture.sha256,
      fixture.name,
    );
  }
});
test("frame connectors centre 1x4 pieces with two studs on each board", () => {
  const boards = planBoards(64, 64, ["32"]),
    grid = Array(4096).fill(1),
    blocks = pack(grid, 64, 64, true, boards, 1);
  verifyCoverage(grid, 64, 64, blocks);
  for (const [x, y, orientation] of [
    [30, 0, "H"],
    [30, 63, "H"],
    [0, 30, "V"],
    [63, 30, "V"],
  ])
    assert.ok(
      blocks.some(
        (b) =>
          b.x === x &&
          b.y === y &&
          b.length === 4 &&
          b.orientation === orientation &&
          b.crossesSeam,
      ),
    );
  assert.ok(connectionReport(boards, blocks).every((s) => s.count > 0));
});
test("colour boundaries and precision mode report joins they cannot bridge", () => {
  const boards = planBoards(64, 32, ["32"]),
    grid = Array.from({ length: 64 * 32 }, (_, i) => (i % 64 < 32 ? 1 : 2));
  const blocks = pack(grid, 64, 32, true, boards);
  verifyCoverage(grid, 64, 32, blocks);
  assert.equal(connectionReport(boards, blocks)[0].count, 0);
  assert.ok(
    pack(grid, 64, 32, false, boards).every(
      (b) => b.length === 1 && !b.crossesSeam,
    ),
  );
});
test("a connector uses a centred 1x4 first, then the closest same-colour crossing", () => {
  const boards = planBoards(64, 32, ["32"]),
    grid = Array.from(
      { length: 64 * 32 },
      (_, i) => (((i % 64) + Math.floor(i / 64)) % 2) + 1,
    );
  // Only an off-centre 4-long run bridges this row; do not change its colours.
  for (let x = 31; x < 35; x++) grid[10 * 64 + x] = 3;
  const blocks = pack(grid, 64, 32, true, boards);
  assert.ok(
    blocks.some(
      (b) => b.x === 31 && b.y === 10 && b.length === 4 && b.crossesSeam,
    ),
  );
  verifyCoverage(grid, 64, 32, blocks);
});
test("both instruction orders assign every whole piece exactly once", () => {
  const w = 80,
    h = 80,
    boards = planBoards(w, h),
    grid = Array(w * h).fill(1),
    blocks = pack(grid, w, h, true, boards, 1);
  for (const mode of ["boards", "rows"]) {
    const steps = buildSteps(boards, blocks, w, h, mode),
      assigned = steps.flatMap((s) => s.blocks);
    assert.equal(assigned.length, blocks.length);
    assert.equal(new Set(assigned).size, blocks.length);
    for (const s of steps)
      for (const b of s.blocks) {
        assert.ok(
          b.x >= s.x0 &&
            b.y >= s.y0 &&
            b.x + blockWidth(b) <= s.x1 &&
            b.y + blockHeight(b) <= s.y1,
        );
      }
  }
});
