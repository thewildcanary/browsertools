import JSZip from "jszip";
import { escapeHtml, formatBytes, stripExtension, triggerDownload } from "../lib/format.js";
import { isProActive, showProNotice } from "./common.js";

let sourceImages = [];
let convertedOutputs = [];

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ file, img, width: img.naturalWidth, height: img.naturalHeight, previewUrl: url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Unsupported or unreadable image "${file.name}".`));
    };
    img.src = url;
  });
}

function renderSources() {
  const listEl = document.getElementById("conv-file-list");
  const btn = document.getElementById("convert-btn");
  if (!listEl) return;
  if (sourceImages.length === 0) {
    listEl.innerHTML = '<p class="muted-center">Drop WebP, PNG, or JPG image(s) above to convert locally.</p>';
    if (btn) btn.disabled = true;
    return;
  }
  if (btn) btn.disabled = false;
  listEl.innerHTML = sourceImages
    .map(
      (item, idx) => `
      <div class="file-row">
        <div class="file-meta">
          <img class="mini-thumb" src="${item.previewUrl}" alt="" />
          <div>
            <div class="file-name">${escapeHtml(item.file.name)}</div>
            <div class="file-sub">${item.width}×${item.height}px · ${formatBytes(item.file.size)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-remove="${idx}">✕</button>
      </div>`
    )
    .join("");
}

function renderResults() {
  const resultsEl = document.getElementById("conv-results");
  const zipBtn = document.getElementById("download-zip-btn");
  if (!resultsEl) return;

  if (convertedOutputs.length === 0) {
    resultsEl.innerHTML = "";
    if (zipBtn) zipBtn.hidden = true;
    return;
  }
  if (zipBtn) zipBtn.hidden = convertedOutputs.length < 2;
  resultsEl.innerHTML = convertedOutputs
    .map(
      (o, idx) => `
      <div class="thumb-card">
        <img src="${o.previewUrl}" alt="${escapeHtml(o.name)}" />
        <div class="thumb-meta">
          <div>
            <strong>${escapeHtml(o.name)}</strong>
            <div class="file-sub">${formatBytes(o.origSize)} → ${formatBytes(o.blob.size)}</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-dl="${idx}">Download</button>
        </div>
      </div>`
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const dropzone = document.getElementById("img-dropzone");
  const fileInput = document.getElementById("img-input");
  const listEl = document.getElementById("conv-file-list");
  const targetFmt = document.getElementById("target-format");
  const qualityInput = document.getElementById("conv-quality");
  const qualityVal = document.getElementById("conv-quality-val");
  const bgInput = document.getElementById("jpg-bg-color");
  const convertBtn = document.getElementById("convert-btn");
  const zipBtn = document.getElementById("download-zip-btn");
  const resultsEl = document.getElementById("conv-results");
  const status = document.getElementById("tool-status");
  const gate = document.getElementById("pro-gate-slot");

  const addFiles = async (files) => {
    if (gate) gate.hidden = true;
    const imgs = Array.from(files || []).filter((f) => f.type.startsWith("image/"));
    if (imgs.length === 0) return;

    let toAdd = imgs;
    if (!isProActive() && (imgs.length > 1 || sourceImages.length >= 1)) {
      sourceImages.forEach((s) => URL.revokeObjectURL(s.previewUrl));
      sourceImages = [];
      toAdd = [imgs[0]];
      showProNotice(
        gate,
        "Free tier converts 1 image at a time. Upgrade to Pro to batch-convert unlimited images into a single ZIP."
      );
    }

    for (const file of toAdd) {
      try {
        sourceImages.push(await loadImage(file));
      } catch (err) {
        if (status) {
          status.hidden = false;
          status.className = "status-banner status-error";
          status.textContent = err.message;
        }
      }
    }
    renderSources();
  };

  dropzone?.addEventListener("click", () => fileInput?.click());
  dropzone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone?.addEventListener("dragleave", () => dropzone.classList.remove("drag-over"));
  dropzone?.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag-over");
    addFiles(e.dataTransfer?.files);
  });
  fileInput?.addEventListener("change", () => {
    addFiles(fileInput.files);
    fileInput.value = "";
  });

  listEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-remove]");
    if (!btn) return;
    const idx = Number(btn.dataset.remove);
    URL.revokeObjectURL(sourceImages[idx].previewUrl);
    sourceImages.splice(idx, 1);
    renderSources();
  });

  qualityInput?.addEventListener("input", () => {
    if (qualityVal) qualityVal.textContent = `${qualityInput.value}%`;
  });

  convertBtn?.addEventListener("click", async () => {
    if (sourceImages.length === 0) return;
    convertedOutputs.forEach((o) => URL.revokeObjectURL(o.previewUrl));
    convertedOutputs = [];

    const mime = targetFmt?.value || "image/webp";
    const ext = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : "webp";
    const quality = Math.max(0.1, Math.min(1, Number(qualityInput?.value || 90) / 100));
    const bg = bgInput?.value || "#ffffff";

    convertBtn.disabled = true;
    convertBtn.textContent = "Converting locally…";

    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      for (const item of sourceImages) {
        canvas.width = item.width;
        canvas.height = item.height;
        if (mime === "image/jpeg") {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(item.img, 0, 0);

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
        convertedOutputs.push({
          name: `${stripExtension(item.file.name)}.${ext}`,
          origSize: item.file.size,
          blob,
          previewUrl: URL.createObjectURL(blob),
        });
      }

      renderResults();
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-success";
        status.textContent = `Converted ${convertedOutputs.length} image${convertedOutputs.length === 1 ? "" : "s"} to ${ext.toUpperCase()} locally.`;
      }
    } catch (err) {
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = err?.message || String(err);
      }
    } finally {
      convertBtn.disabled = false;
      convertBtn.textContent = "Convert Images";
    }
  });

  resultsEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-dl]");
    if (!btn) return;
    const item = convertedOutputs[Number(btn.dataset.dl)];
    if (item) triggerDownload(item.blob, item.name);
  });

  zipBtn?.addEventListener("click", async () => {
    const zip = new JSZip();
    convertedOutputs.forEach((o) => zip.file(o.name, o.blob));
    const blob = await zip.generateAsync({ type: "blob" });
    triggerDownload(blob, "converted-images.zip");
  });

  renderSources();
});
