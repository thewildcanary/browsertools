import JSZip from "jszip";
import { escapeHtml, formatBytes, stripExtension, triggerDownload } from "../lib/format.js";
import { isProActive, showProNotice } from "./common.js";

let sourceImages = []; // { file, img, width, height, previewUrl }
let processedOutputs = []; // { name, origSize, blob, width, height, previewUrl }

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ file, img, width: img.naturalWidth, height: img.naturalHeight, previewUrl: url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image "${file.name}".`));
    };
    img.src = url;
  });
}

function renderSourceList() {
  const listEl = document.getElementById("img-file-list");
  const runBtn = document.getElementById("resize-btn");
  const widthInput = document.getElementById("target-width");
  const heightInput = document.getElementById("target-height");

  if (!listEl) return;
  if (sourceImages.length === 0) {
    listEl.innerHTML = '<p class="muted-center">Drop JPG, PNG, or WebP image(s) above to resize & compress.</p>';
    if (runBtn) runBtn.disabled = true;
    return;
  }

  if (runBtn) runBtn.disabled = false;
  if (sourceImages.length === 1 && widthInput && heightInput && !widthInput.value) {
    widthInput.value = String(sourceImages[0].width);
    heightInput.value = String(sourceImages[0].height);
  }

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

function renderOutputs() {
  const resultsEl = document.getElementById("resize-results");
  const zipBtn = document.getElementById("download-zip-btn");
  if (!resultsEl) return;

  if (processedOutputs.length === 0) {
    resultsEl.innerHTML = "";
    if (zipBtn) zipBtn.hidden = true;
    return;
  }

  if (zipBtn) zipBtn.hidden = processedOutputs.length < 2;
  resultsEl.innerHTML = processedOutputs
    .map((o, idx) => {
      const saved = o.origSize - o.blob.size;
      const pct = o.origSize > 0 ? (saved / o.origSize) * 100 : 0;
      const pill =
        saved > 0
          ? `<span class="pill pill-green">-${pct.toFixed(1)}%</span>`
          : `<span class="pill">+${Math.abs(pct).toFixed(1)}%</span>`;
      return `
        <div class="thumb-card">
          <img src="${o.previewUrl}" alt="${escapeHtml(o.name)} preview" />
          <div class="thumb-meta">
            <div>
              <strong>${escapeHtml(o.name)}</strong>
              <div class="file-sub">${o.width}×${o.height}px · ${formatBytes(o.origSize)} → ${formatBytes(o.blob.size)} ${pill}</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-dl="${idx}">Download</button>
          </div>
        </div>`;
    })
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const dropzone = document.getElementById("img-dropzone");
  const fileInput = document.getElementById("img-input");
  const listEl = document.getElementById("img-file-list");
  const modeSelect = document.getElementById("resize-mode");
  const dimFields = document.getElementById("dimension-fields");
  const pctFields = document.getElementById("percent-fields");
  const widthInput = document.getElementById("target-width");
  const heightInput = document.getElementById("target-height");
  const lockAspect = document.getElementById("lock-aspect");
  const scaleInput = document.getElementById("scale-percent");
  const scaleVal = document.getElementById("scale-percent-val");
  const qualityInput = document.getElementById("img-quality");
  const qualityVal = document.getElementById("img-quality-val");
  const formatSelect = document.getElementById("output-format");
  const runBtn = document.getElementById("resize-btn");
  const zipBtn = document.getElementById("download-zip-btn");
  const resultsEl = document.getElementById("resize-results");
  const status = document.getElementById("tool-status");
  const gate = document.getElementById("pro-gate-slot");

  const addFiles = async (fileList) => {
    if (gate) gate.hidden = true;
    const imgs = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (imgs.length === 0) return;

    const pro = isProActive();
    let toAdd = imgs;
    if (!pro && (imgs.length > 1 || sourceImages.length >= 1)) {
      sourceImages.forEach((s) => URL.revokeObjectURL(s.previewUrl));
      sourceImages = [];
      toAdd = [imgs[0]];
      showProNotice(
        gate,
        "Free tier processes 1 image at a time. Upgrade to Pro to batch-resize and compress 20+ images at once into a ZIP."
      );
    }

    for (const file of toAdd) {
      try {
        sourceImages.push(await loadImageFile(file));
      } catch (err) {
        if (status) {
          status.hidden = false;
          status.className = "status-banner status-error";
          status.textContent = err.message;
        }
      }
    }
    if (widthInput) widthInput.value = "";
    renderSourceList();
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
    renderSourceList();
  });

  modeSelect?.addEventListener("change", () => {
    const isPct = modeSelect.value === "percent";
    if (dimFields) dimFields.hidden = isPct;
    if (pctFields) pctFields.hidden = !isPct;
  });

  widthInput?.addEventListener("input", () => {
    if (lockAspect?.checked && sourceImages.length === 1) {
      const w = Number(widthInput.value);
      if (w > 0) {
        heightInput.value = String(Math.max(1, Math.round((w * sourceImages[0].height) / sourceImages[0].width)));
      }
    }
  });
  heightInput?.addEventListener("input", () => {
    if (lockAspect?.checked && sourceImages.length === 1) {
      const h = Number(heightInput.value);
      if (h > 0) {
        widthInput.value = String(Math.max(1, Math.round((h * sourceImages[0].width) / sourceImages[0].height)));
      }
    }
  });

  scaleInput?.addEventListener("input", () => {
    if (scaleVal) scaleVal.textContent = `${scaleInput.value}%`;
  });
  qualityInput?.addEventListener("input", () => {
    if (qualityVal) qualityVal.textContent = `${qualityInput.value}%`;
  });

  runBtn?.addEventListener("click", async () => {
    if (sourceImages.length === 0) return;
    processedOutputs.forEach((o) => URL.revokeObjectURL(o.previewUrl));
    processedOutputs = [];

    const mode = modeSelect?.value || "percent";
    const scalePct = Math.max(5, Math.min(300, Number(scaleInput?.value || 75))) / 100;
    const quality = Math.max(0.1, Math.min(1, Number(qualityInput?.value || 82) / 100));
    const requestedFmt = formatSelect?.value || "keep";

    runBtn.disabled = true;
    runBtn.textContent = "Processing locally…";

    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      for (const item of sourceImages) {
        let outW;
        let outH;
        if (mode === "percent") {
          outW = Math.max(1, Math.round(item.width * scalePct));
          outH = Math.max(1, Math.round(item.height * scalePct));
        } else {
          const reqW = Number(widthInput?.value) || item.width;
          const reqH = Number(heightInput?.value) || item.height;
          if (lockAspect?.checked) {
            const ratio = Math.min(reqW / item.width, reqH / item.height);
            outW = Math.max(1, Math.round(item.width * ratio));
            outH = Math.max(1, Math.round(item.height * ratio));
          } else {
            outW = Math.max(1, Math.round(reqW));
            outH = Math.max(1, Math.round(reqH));
          }
        }

        let mime = requestedFmt === "keep" ? item.file.type || "image/jpeg" : requestedFmt;
        if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) mime = "image/jpeg";
        const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";

        canvas.width = outW;
        canvas.height = outH;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        if (mime === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, outW, outH);
        } else {
          ctx.clearRect(0, 0, outW, outH);
        }
        ctx.drawImage(item.img, 0, 0, outW, outH);

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
        processedOutputs.push({
          name: `${stripExtension(item.file.name)}-${outW}x${outH}.${ext}`,
          origSize: item.file.size,
          blob,
          width: outW,
          height: outH,
          previewUrl: URL.createObjectURL(blob),
        });
      }

      renderOutputs();
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-success";
        status.textContent = `Resized & compressed ${processedOutputs.length} image${processedOutputs.length === 1 ? "" : "s"} locally.`;
      }
    } catch (err) {
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = err?.message || String(err);
      }
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = "Resize & Compress";
    }
  });

  resultsEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-dl]");
    if (!btn) return;
    const item = processedOutputs[Number(btn.dataset.dl)];
    if (item) triggerDownload(item.blob, item.name);
  });

  zipBtn?.addEventListener("click", async () => {
    if (processedOutputs.length === 0) return;
    const zip = new JSZip();
    processedOutputs.forEach((o) => zip.file(o.name, o.blob));
    const blob = await zip.generateAsync({ type: "blob" });
    triggerDownload(blob, "resized-images.zip");
  });

  renderSourceList();
});
