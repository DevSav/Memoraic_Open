"use strict";
const $ = (id) => document.getElementById(id);
const {
  palette,
  getPalette,
  customDimensions,
  quantize,
  pack,
  inventory,
  planBoards,
  blockWidth,
  blockHeight,
  connectionReport,
  buildSteps,
} = Mosaic;
const preview = $("mosaic"),
  ctx = preview.getContext("2d");
let source = null,
  model = null,
  original = false,
  loadVersion = 0,
  frame = 0;
const colour = (id) => palette[id - 1];
const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
function sample() {
  loadVersion++;
  const c = canvas(720, 720),
    p = c.getContext("2d");
  // An original, locally drawn postcard, included so the workshop works offline.
  p.fillStyle = "#74869d";
  p.fillRect(0, 0, 720, 720);
  p.fillStyle = "#f5cd2f";
  p.beginPath();
  p.arc(530, 165, 76, 0, Math.PI * 2);
  p.fill();
  p.fillStyle = "#00395e";
  p.beginPath();
  p.moveTo(0, 435);
  p.lineTo(220, 165);
  p.lineTo(470, 465);
  p.lineTo(640, 265);
  p.lineTo(720, 375);
  p.lineTo(720, 720);
  p.lineTo(0, 720);
  p.fill();
  p.fillStyle = "#f2f3f2";
  p.beginPath();
  p.moveTo(153, 248);
  p.lineTo(220, 165);
  p.lineTo(303, 264);
  p.lineTo(240, 240);
  p.lineTo(214, 265);
  p.lineTo(190, 230);
  p.fill();
  p.fillStyle = "#789082";
  p.beginPath();
  p.moveTo(0, 460);
  p.quadraticCurveTo(180, 340, 390, 490);
  p.quadraticCurveTo(570, 380, 720, 465);
  p.lineTo(720, 720);
  p.lineTo(0, 720);
  p.fill();
  p.fillStyle = "#68c3e2";
  p.beginPath();
  p.moveTo(380, 470);
  p.bezierCurveTo(180, 590, 570, 570, 260, 720);
  p.lineTo(560, 720);
  p.bezierCurveTo(740, 550, 300, 570, 420, 470);
  p.fill();
  p.fillStyle = "#184632";
  for (const [x, y, s] of [
    [85, 555, 1],
    [140, 630, 0.8],
    [590, 540, 0.7],
    [640, 640, 1.2],
  ]) {
    p.fillRect(x - 6, y, 12, 65 * s);
    p.beginPath();
    p.moveTo(x, y - 90 * s);
    p.lineTo(x - 43 * s, y + 35 * s);
    p.lineTo(x + 43 * s, y + 35 * s);
    p.fill();
  }
  source = c;
  $("filename").textContent = "Sample picture: a mountain postcard";
  $("upload").value = "";
  resetCrop();
  hideError();
  render();
}
function resetCrop() {
  for (const id of ["panX", "panY"]) $(id).value = 50;
  $("zoom").value = 1;
}
function hideError() {
  $("error").hidden = true;
}
function error(message) {
  $("error").textContent = message;
  $("error").hidden = false;
}
function crop(w, h) {
  const sw = source.naturalWidth || source.width,
    sh = source.naturalHeight || source.height;
  const scale = Math.max(w / sw, h / sh) * Number($("zoom").value);
  const cw = w / scale,
    ch = h / scale;
  return [
    ((sw - cw) * Number($("panX").value)) / 100,
    ((sh - ch) * Number($("panY").value)) / 100,
    cw,
    ch,
  ];
}

function render() {
  if (!source) return;
  const custom = $("size").value === "custom";
  $("custom-size-controls").hidden = !custom;
  $("shape").disabled = custom;
  $("custom-size-value").textContent = $("custom-size").value + " studs";
  const standardWidth = Number($("size").value);
  const { w, h } = custom
    ? customDimensions(
        source.naturalWidth || source.width,
        source.naturalHeight || source.height,
        Number($("custom-size").value),
      )
    : {
        w: standardWidth,
        h: Math.round((standardWidth * Number($("shape").value)) / 16) * 16,
      };
  const margin = Number($("margin").value),
    edge = Number($("edge").value);
  const innerW = w - margin * 2,
    innerH = h - margin * 2;
  const small = canvas(w, h),
    p = small.getContext("2d");
  p.fillStyle = "#fff";
  p.fillRect(0, 0, w, h);
  p.drawImage(source, ...crop(innerW, innerH), margin, margin, innerW, innerH);
  const grid = quantize(
    p.getImageData(0, 0, w, h).data,
    getPalette($("palette").value, custom),
    Number($("brightness").value),
  );
  // Preserve the selected physical frame colour independently of image adjustments.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (x < margin || y < margin || x >= w - margin || y >= h - margin)
        grid[y * w + x] = edge;
  const enabled = ["48", "32", "16x32"].filter(
    (key) => $("board-" + key).checked,
  );
  const boards = planBoards(w, h, enabled);
  const blocks = pack(
    grid,
    w,
    h,
    $("pieces").value === "mixed",
    boards || [],
    margin,
  );
  const parts = inventory(blocks),
    connections = connectionReport(boards || [], blocks);
  model = {
    w,
    h,
    grid,
    blocks,
    parts,
    boards: boards || [],
    connections,
    margin,
    edge,
    valid: Boolean(boards),
  };
  $("print-guide").replaceChildren();
  $("zoom-value").textContent = Number($("zoom").value).toFixed(2) + "×";
  $("brightness-value").textContent = $("brightness").value;
  $("dimensions").textContent =
    `${w} × ${h} studs · ${(w * 0.8).toFixed(1)} × ${(h * 0.8).toFixed(1)} cm`;
  $("piece-count").textContent = blocks.length.toLocaleString();
  $("colour-count").textContent = new Set(grid).size;
  for (const id of ["print", "csv"]) $(id).disabled = !boards;
  const uncovered = connections.filter((s) => !s.count);
  $("build-warning").hidden = Boolean(boards) && !uncovered.length;
  $("build-warning").textContent = !boards
    ? "These baseplates cannot cover this mosaic. Enable more baseplate sizes or change the mosaic dimensions. Parts export and instructions are unavailable until the layout fits."
    : `${uncovered.length} board join(s) have no matching-colour connector: ${uncovered.map((s) => "P" + s.a + "–P" + s.b).join(", ")}. Align and support these boards separately, or try a frame / different image settings. Colours are never changed to force a connection.`;
  $("status").textContent = boards
    ? `${boards.length} baseplates · ${blocks.filter((b) => b.crossesSeam).length} connectors · ${buildSteps(boards, blocks, w, h, $("instruction-mode").value).length} build steps`
    : "No compatible baseplate layout";
  $("board-summary").replaceChildren();
  if (boards) {
    const counts = new Map();
    for (const b of boards) {
      const key = [b.width, b.height].sort((a, b) => a - b).join(" × ");
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    for (const [size, count] of counts) {
      const li = document.createElement("li");
      li.textContent = `${count} × ${size} baseplate`;
      $("board-summary").append(li);
    }
  }
  $("parts").replaceChildren();
  for (const item of parts) {
    const tr = document.createElement("tr"),
      name = document.createElement("td"),
      qty = document.createElement("td"),
      swatch = document.createElement("span"),
      size = document.createElement("small");
    swatch.className = "swatch";
    swatch.style.background = colour(item.colour).css;
    size.textContent = "1 × " + item.length;
    name.append(
      swatch,
      document.createTextNode(colour(item.colour).name),
      size,
    );
    qty.textContent = item.quantity;
    tr.append(name, qty);
    $("parts").append(tr);
  }
  drawPreview();
}
function drawPreview() {
  const { w, h, grid, blocks, boards, margin, edge } = model,
    cell = 12;
  preview.width = w * cell;
  preview.height = h * cell;
  preview.setAttribute(
    "aria-label",
    `${original ? "Original crop" : "Mosaic preview"}, ${w} by ${h} studs, ${blocks.length} pieces, ${boards.length} baseplates`,
  );
  if (original) {
    ctx.fillStyle = colour(edge).css;
    ctx.fillRect(0, 0, preview.width, preview.height);
    const iw = w - 2 * margin,
      ih = h - 2 * margin;
    ctx.fillStyle = "#fff";
    ctx.fillRect(margin * cell, margin * cell, iw * cell, ih * cell);
    ctx.drawImage(
      source,
      ...crop(iw, ih),
      margin * cell,
      margin * cell,
      iw * cell,
      ih * cell,
    );
    return;
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      ctx.fillStyle = colour(grid[y * w + x]).css;
      ctx.fillRect(x * cell, y * cell, cell, cell);
      if ($("studs").checked) {
        ctx.beginPath();
        ctx.arc(
          (x + 0.5) * cell,
          (y + 0.5) * cell,
          cell * 0.31,
          0,
          Math.PI * 2,
        );
        ctx.strokeStyle = "#0003";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(
          (x + 0.5) * cell,
          (y + 0.5) * cell - 1,
          cell * 0.27,
          Math.PI,
          Math.PI * 1.8,
        );
        ctx.strokeStyle = "#ffffff65";
        ctx.stroke();
      }
    }
  if ($("studs").checked)
    for (const b of blocks) {
      ctx.strokeStyle =
        b.crossesSeam && $("show-boards").checked ? "#b00055" : "#0008";
      ctx.lineWidth = b.crossesSeam && $("show-boards").checked ? 2 : 1;
      ctx.strokeRect(
        b.x * cell + 0.5,
        b.y * cell + 0.5,
        blockWidth(b) * cell - 1,
        blockHeight(b) * cell - 1,
      );
    }
  if ($("show-boards").checked) {
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = "#000080";
    ctx.lineWidth = 2;
    for (const b of boards)
      ctx.strokeRect(b.x * cell, b.y * cell, b.width * cell, b.height * cell);
    ctx.setLineDash([]);
    ctx.font = "bold 13px Arial";
    for (const b of boards) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(b.x * cell + 2, b.y * cell + 2, 32, 19);
      ctx.fillStyle = "#000080";
      ctx.fillText("P" + b.id, b.x * cell + 5, b.y * cell + 16);
    }
  }
}

function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printPage(title) {
  const section = document.createElement("section");
  section.className = "print-page";
  const heading = document.createElement("h2");
  heading.textContent = title;
  section.append(heading);
  $("print-guide").append(section);
  return section;
}
function paragraph(parent, text) {
  const p = document.createElement("p");
  p.textContent = text;
  parent.append(p);
}
function appendTable(parent, headers, rows) {
  const table = document.createElement("table"),
    head = document.createElement("thead"),
    tr = document.createElement("tr"),
    body = document.createElement("tbody");
  for (const name of headers) {
    const th = document.createElement("th");
    th.textContent = name;
    tr.append(th);
  }
  head.append(tr);
  table.append(head);
  for (const row of rows) {
    const tr = document.createElement("tr");
    for (const value of row) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    body.append(tr);
  }
  table.append(body);
  parent.append(table);
}
function appendKey(parent, pieces) {
  const key = document.createElement("div");
  key.className = "print-key";
  for (const id of [...new Set(pieces.map((b) => b.colour))].sort(
    (a, b) => a - b,
  )) {
    const span = document.createElement("span"),
      swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = colour(id).css;
    span.append(swatch, document.createTextNode(id + " = " + colour(id).name));
    key.append(span);
  }
  parent.append(key);
}
let mapSequence = 0;
function buildMap(bounds, active = null, completed = new Set(), empty = false) {
  const { w, h, blocks, boards } = model;
  const { x0, y0, x1, y1 } = bounds,
    pad = 1.5;
  const ns = "http://www.w3.org/2000/svg";
  function element(tag, attributes, text) {
    const el = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attributes))
      el.setAttribute(name, String(value));
    if (text !== undefined) el.textContent = text;
    return el;
  }
  const svg = element("svg", {
    viewBox: `${x0 - pad} ${y0 - pad} ${x1 - x0 + 2 * pad} ${y1 - y0 + 2 * pad}`,
    role: "img",
    "aria-label": empty ? "Baseplate arrangement" : "Numbered block map",
    class: "build-map",
  });
  const id = "map-" + ++mapSequence,
    defs = element("defs", {}),
    clip = element("clipPath", { id });
  clip.append(
    element("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }),
  );
  defs.append(clip);
  svg.append(defs);
  svg.append(
    element("rect", {
      x: x0,
      y: y0,
      width: x1 - x0,
      height: y1 - y0,
      fill: "white",
    }),
  );
  const content = element("g", { "clip-path": "url(#" + id + ")" });
  const labels = element("g", {});
  if (!empty)
    for (const b of blocks) {
      const bw = blockWidth(b),
        bh = blockHeight(b);
      if (b.x >= x1 || b.y >= y1 || b.x + bw <= x0 || b.y + bh <= y0) continue;
      const current = !active || active.has(b),
        done = completed.has(b);
      const fill = current ? colour(b.colour).css : done ? "#e0e0e0" : "white";
      content.append(
        element("rect", {
          x: b.x,
          y: b.y,
          width: bw,
          height: bh,
          fill,
          stroke: current ? (b.crossesSeam ? "#b00055" : "#222") : "#aaa",
          "stroke-width": current ? 0.065 : 0.025,
        }),
      );
      if (current) {
        const cx = b.x + bw / 2,
          cy = b.y + bh / 2;
        labels.append(
          element("rect", {
            x: cx - 0.26,
            y: cy - 0.22,
            width: 0.52,
            height: 0.44,
            fill: "white",
            "fill-opacity": 0.94,
          }),
        );
        labels.append(
          element(
            "text",
            {
              x: cx,
              y: cy + 0.13,
              "font-size": 0.38,
              "font-family": "Arial",
              "text-anchor": "middle",
              fill: "#111",
            },
            b.colour,
          ),
        );
      }
    }
  // One vector path for the stud grid keeps large print guides lightweight.
  let gridPath = "";
  for (let x = x0; x <= x1; x++) gridPath += `M${x},${y0}V${y1}`;
  for (let y = y0; y <= y1; y++) gridPath += `M${x0},${y}H${x1}`;
  content.append(
    element("path", {
      d: gridPath,
      fill: "none",
      stroke: "#444",
      "stroke-opacity": 0.3,
      "stroke-width": 0.015,
    }),
  );
  for (const b of boards) {
    content.append(
      element("rect", {
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        fill: "none",
        stroke: "#000080",
        "stroke-width": 0.12,
        "stroke-dasharray": ".4 .2",
      }),
    );
    if (empty) {
      content.append(
        element(
          "text",
          {
            x: b.x + b.width / 2,
            y: b.y + b.height / 2,
            "font-size": Math.min(b.width, b.height) / 5,
            "text-anchor": "middle",
            fill: "#000080",
          },
          "P" + b.id,
        ),
      );
    }
  }
  content.append(labels);
  svg.append(content);
  const tickEvery = Math.max(x1 - x0, y1 - y0) > 64 ? 8 : 1;
  for (let x = x0; x < x1; x++)
    if (x === x0 || x === x1 - 1 || (x + 1) % tickEvery === 0)
      svg.append(
        element(
          "text",
          {
            x: x + 0.5,
            y: y0 - 0.35,
            "font-size": tickEvery > 1 ? 0.8 : 0.38,
            "text-anchor": "middle",
            "font-family": "Arial",
          },
          x + 1,
        ),
      );
  for (let y = y0; y < y1; y++)
    if (y === y0 || y === y1 - 1 || (y + 1) % tickEvery === 0)
      svg.append(
        element(
          "text",
          {
            x: x0 - 0.3,
            y: y + 0.65,
            "font-size": tickEvery > 1 ? 0.8 : 0.38,
            "text-anchor": "end",
            "font-family": "Arial",
          },
          y + 1,
        ),
      );
  return svg;
}
function preparePrint() {
  $("print-guide").replaceChildren();
  if (!model || !model.valid) {
    const page = printPage("No compatible baseplate layout");
    paragraph(
      page,
      "Return to the workshop and enable compatible baseplates before printing.",
    );
    return;
  }
  const { w, h, blocks, parts, boards, connections } = model;
  const cover = printPage("Memoraic — detailed build map");
  paragraph(
    cover,
    `${w} × ${h} studs · ${(w * 0.8).toFixed(1)} × ${(h * 0.8).toFixed(1)} cm · ${blocks.length.toLocaleString()} pieces · ${boards.length} baseplates`,
  );
  const overview = buildMap({ x0: 0, y0: 0, x1: w, y1: h });
  overview.classList.add("overview-map");
  cover.append(overview);
  paragraph(
    cover,
    "Numbers are colour IDs. Solid outlines show complete blocks; dashed navy lines show baseplate joins. Magenta outlines mark blocks connecting boards. Detailed step pages enlarge the working area.",
  );
  const setup = printPage("Baseplate setup & connection plan");
  const empty = buildMap({ x0: 0, y0: 0, x1: w, y1: h }, null, new Set(), true);
  empty.classList.add("setup-map");
  setup.append(empty);
  paragraph(
    setup,
    "Lay out ALL baseplates on a flat surface before placing blocks. Keep them aligned throughout the build. Cross-board pieces are placed whole, with support under both boards.",
  );
  appendTable(
    setup,
    ["Board", "Size (studs)", "Columns", "Rows"],
    boards.map((b) => [
      "P" + b.id,
      b.width + " × " + b.height,
      `${b.x + 1}–${b.x + b.width}`,
      `${b.y + 1}–${b.y + b.height}`,
    ]),
  );
  const uncovered = connections.filter((s) => !s.count);
  paragraph(
    setup,
    uncovered.length
      ? "Unbridged joins: " +
          uncovered.map((s) => "P" + s.a + "–P" + s.b).join(", ") +
          ". These joins need separate support. No colour-matching connector could be placed with the current settings."
      : connections.length
        ? "Every neighbouring-board join has at least one connector. This is a placement plan, not a guarantee of structural strength."
        : "This mosaic uses one baseplate; no seam connectors are needed.",
  );
  if (connections.length)
    appendTable(
      setup,
      ["Join", "Direction", "Connector pieces"],
      connections.map((s) => [
        "P" + s.a + "–P" + s.b,
        s.orientation === "H" ? "Left / right" : "Top / bottom",
        s.count,
      ]),
    );
  const shopping = printPage("Colour key & parts checklist");
  paragraph(
    shopping,
    "Use 1 × 1, 1 × 2 and 1 × 4 compatible pieces. Counts include the frame and seam connectors, with no spares. Baseplates are listed separately in the setup plan.",
  );
  appendKey(shopping, blocks);
  appendTable(
    shopping,
    ["Colour ID / name", "Block size", "Quantity"],
    parts.map((p) => [
      p.colour + " · " + colour(p.colour).name,
      "1 × " + p.length,
      p.quantity,
    ]),
  );
  const steps = buildSteps(boards, blocks, w, h, $("instruction-mode").value),
    completed = new Set();
  steps.forEach((step, index) => {
    const page = printPage(
      `Step ${index + 1} of ${steps.length} — ${step.title}`,
    );
    paragraph(
      page,
      "Place the coloured, numbered pieces only. Grey pieces were placed earlier; white areas are for later. Place each connector whole, even when it extends into a neighbouring board or the next row.",
    );
    const map = buildMap(step, new Set(step.blocks), completed);
    map.classList.add("step-map");
    page.append(map);
    appendKey(page, step.blocks);
    const list = inventory(step.blocks);
    const needed = document.createElement("p");
    needed.className = "step-parts";
    needed.textContent =
      "Pieces for this step: " +
      list
        .map((p) => `${p.quantity} × [colour ${p.colour}, 1 × ${p.length}]`)
        .join(" · ");
    page.append(needed);
    const bridges = step.blocks.filter((b) => b.crossesSeam);
    paragraph(
      page,
      `${step.blocks.length} new pieces · ${bridges.length} seam connectors · □ Step completed`,
    );
    for (const b of step.blocks) completed.add(b);
  });
}

async function loadFile(file) {
  if (!file) return;
  const version = ++loadVersion;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    error("Please choose a JPG, PNG or WebP picture.");
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    error(
      "That picture is too large. Please choose a file smaller than 20 MB.",
    );
    return;
  }
  const url = URL.createObjectURL(file),
    img = new Image();
  try {
    img.src = url;
    await img.decode();
    if (version !== loadVersion) return;
    source = img;
    resetCrop();
    $("filename").textContent = file.name;
    hideError();
    render();
  } catch {
    if (version === loadVersion)
      error(
        "This picture could not be opened. Try another JPG, PNG or WebP file.",
      );
  } finally {
    URL.revokeObjectURL(url);
  }
}
$("upload").addEventListener("change", (e) => loadFile(e.target.files[0]));
$("sample").addEventListener("click", sample);
for (const id of [
  "size",
  "custom-size",
  "shape",
  "zoom",
  "panX",
  "panY",
  "palette",
  "brightness",
  "pieces",
  "studs",
  "margin",
  "edge",
  "board-48",
  "board-32",
  "board-16x32",
  "show-boards",
  "instruction-mode",
])
  $(id).addEventListener("input", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  });
$("compare").addEventListener("click", () => {
  original = !original;
  $("compare").setAttribute("aria-pressed", String(original));
  $("compare").textContent = original ? "Show mosaic" : "Show original crop";
  drawPreview();
});
$("csv").addEventListener("click", () => {
  if (!model.valid) return;
  const lines = [
    "Type,Colour ID,Colour,Size,Quantity",
    ...model.parts.map(
      (p) =>
        `Piece,${p.colour},${colour(p.colour).name},1 x ${p.length},${p.quantity}`,
    ),
  ];
  const boardCounts = new Map();
  for (const board of model.boards) {
    const key = [board.width, board.height].sort((a, b) => a - b).join(" x ");
    boardCounts.set(key, (boardCounts.get(key) || 0) + 1);
  }
  for (const [size, quantity] of boardCounts)
    lines.push(`Baseplate,,,${size},${quantity}`);
  download(
    new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }),
    "memoraic-parts.csv",
  );
});
$("png").addEventListener("click", () => {
  const before = original;
  original = false;
  drawPreview();
  preview.toBlob((blob) => {
    if (blob) download(blob, "memoraic-mosaic.png");
    else error("The picture could not be exported. Please try again.");
  });
  original = before;
  drawPreview();
});
$("print").addEventListener("click", () => {
  render();
  if (model.valid) window.print();
});
window.addEventListener("beforeprint", () => {
  render();
  preparePrint();
});
sample();
