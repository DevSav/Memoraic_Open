"use strict";
const $ = (id) => document.getElementById(id);
const { palette, getPalette, customDimensions, quantize, pack, inventory } =
  Mosaic;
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
  const small = canvas(w, h),
    p = small.getContext("2d");
  p.fillStyle = "#fff";
  p.fillRect(0, 0, w, h);
  p.drawImage(source, ...crop(w, h), 0, 0, w, h);
  const grid = quantize(
    p.getImageData(0, 0, w, h).data,
    getPalette($("palette").value, custom),
    Number($("brightness").value),
  );
  const blocks = pack(grid, w, h, $("pieces").value === "mixed"),
    parts = inventory(blocks);
  model = { w, h, grid, blocks, parts };
  $("zoom-value").textContent = `${Number($("zoom").value).toFixed(2)}×`;
  $("brightness-value").textContent = $("brightness").value;
  $("dimensions").textContent =
    `${w} × ${h} studs · ${(w * 0.8).toFixed(1)} × ${(h * 0.8).toFixed(1)} cm`;
  $("piece-count").textContent = blocks.length.toLocaleString();
  $("colour-count").textContent = new Set(grid).size;
  $("status").textContent = `Ready · ${((w / 16) * h) / 16} printable sections`;
  $("parts").replaceChildren();
  for (const item of parts) {
    const tr = document.createElement("tr"),
      name = document.createElement("td"),
      qty = document.createElement("td"),
      swatch = document.createElement("span"),
      size = document.createElement("small");
    swatch.className = "swatch";
    swatch.style.background = colour(item.colour).css;
    size.textContent = `1 × ${item.length}`;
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
  const { w, h, grid, blocks } = model,
    cell = 12;
  preview.width = w * cell;
  preview.height = h * cell;
  preview.setAttribute(
    "aria-label",
    `${original ? "Original crop" : "Mosaic preview"}, ${w} by ${h} studs, ${blocks.length} pieces`,
  );
  if (original) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, preview.width, preview.height);
    ctx.drawImage(source, ...crop(w, h), 0, 0, preview.width, preview.height);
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
  if ($("studs").checked) {
    ctx.strokeStyle = "#0006";
    ctx.lineWidth = 0.8;
    for (const b of blocks)
      ctx.strokeRect(
        b.x * cell + 0.4,
        b.y * cell + 0.4,
        b.length * cell - 0.8,
        cell - 0.8,
      );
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
function preparePrint() {
  if (!model) return;
  $("print-guide").replaceChildren();
  const { w, h, grid, blocks, parts } = model;
  const cover = printPage("Memoraic — your building guide");
  paragraph(
    cover,
    `${w} × ${h} studs • ${(w * 0.8).toFixed(1)} × ${(h * 0.8).toFixed(1)} cm • ${blocks.length.toLocaleString()} pieces • ${new Set(grid).size} colours`,
  );
  const wasOriginal = original;
  original = false;
  drawPreview();
  const img = new Image();
  img.src = preview.toDataURL();
  img.className = "print-overview";
  img.alt = "Complete mosaic overview";
  cover.append(img);
  original = wasOriginal;
  drawPreview();
  paragraph(
    cover,
    "Start at the top-left corner. Each section covers 16 × 16 studs. Section coordinates refer to the full mosaic. Numbers inside the blocks match the colour key. Thick outlines show whole blocks; thin lines mark studs. All blocks run horizontally.",
  );
  paragraph(
    cover,
    "Use compatible plates or tiles of the listed sizes, and baseplates covering the full mosaic. Baseplates and spare pieces are not included in the parts count. Physical size assumes 8 mm stud spacing.",
  );
  const map = document.createElement("table");
  for (let y = 0; y < h / 16; y++) {
    const tr = document.createElement("tr");
    for (let x = 0; x < w / 16; x++) {
      const td = document.createElement("td");
      td.textContent = `Section ${y * (w / 16) + x + 1}`;
      tr.append(td);
    }
    map.append(tr);
  }
  cover.append(map);
  const shopping = printPage("Parts checklist");
  paragraph(
    shopping,
    "Colour IDs below match the numbers in the build sections. Choose one consistent piece type (plates or tiles). Check supplier availability for each colour and size.",
  );
  const table = document.createElement("table");
  table.innerHTML =
    "<thead><tr><th>Colour ID / name</th><th>Block size</th><th>Quantity</th></tr></thead>";
  const tbody = document.createElement("tbody");
  for (const item of parts) {
    const tr = document.createElement("tr");
    for (const text of [
      `${item.colour} · ${colour(item.colour).name}`,
      `1 × ${item.length}`,
      String(item.quantity),
    ]) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.append(td);
    }
    tbody.append(tr);
  }
  table.append(tbody);
  shopping.append(table);
  for (let sy = 0; sy < h; sy += 16)
    for (let sx = 0; sx < w; sx += 16) {
      const n = (sy / 16) * (w / 16) + sx / 16 + 1,
        page = printPage(`Section ${n} of ${((w / 16) * h) / 16}`);
      paragraph(
        page,
        `Rows ${sy + 1}–${sy + 16} · Columns ${sx + 1}–${sx + 16} · Keep the top of this page facing the top of your mosaic.`,
      );
      const c = canvas(850, 850),
        p = c.getContext("2d"),
        cell = 48,
        offset = 60,
        ids = new Set();
      p.fillStyle = "#fff";
      p.fillRect(0, 0, 850, 850);
      p.font = "16px Arial";
      p.textAlign = "center";
      p.textBaseline = "middle";
      for (let i = 0; i < 16; i++) {
        p.fillStyle = "#111";
        p.fillText(String(sx + i + 1), offset + (i + 0.5) * cell, 30);
        p.fillText(String(sy + i + 1), 30, offset + (i + 0.5) * cell);
      }
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const id = grid[(sy + y) * w + sx + x];
          ids.add(id);
          p.fillStyle = colour(id).css;
          p.fillRect(offset + x * cell, offset + y * cell, cell, cell);
          p.strokeStyle = "#888";
          p.lineWidth = 0.5;
          p.strokeRect(offset + x * cell, offset + y * cell, cell, cell);
        }
      for (const b of blocks.filter(
        (b) => b.x >= sx && b.x < sx + 16 && b.y >= sy && b.y < sy + 16,
      )) {
        const x = offset + (b.x - sx) * cell,
          y = offset + (b.y - sy) * cell;
        p.strokeStyle = "#111";
        p.lineWidth = 2;
        p.strokeRect(x, y, b.length * cell, cell);
        const cx = x + (b.length * cell) / 2,
          cy = y + cell / 2;
        p.fillStyle = "white";
        p.fillRect(cx - 13, cy - 12, 26, 24);
        p.fillStyle = "black";
        p.fillText(String(b.colour), cx, cy);
      }
      c.className = "print-section";
      page.append(c);
      const key = document.createElement("div");
      key.className = "print-key";
      for (const id of [...ids].sort((a, b) => a - b)) {
        const label = document.createElement("span");
        label.textContent = `${id} = ${colour(id).name}`;
        key.append(label);
      }
      page.append(key);
      paragraph(page, "□ Section completed");
    }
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
  const lines = [
    "Colour ID,Colour,Block size,Quantity",
    ...model.parts.map(
      (p) =>
        `${p.colour},${colour(p.colour).name},1 x ${p.length},${p.quantity}`,
    ),
  ];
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
  preparePrint();
  window.print();
});
window.addEventListener("beforeprint", preparePrint);
sample();
