import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import JSZip from "jszip";
import { escapeHtml, formatBytes, stripExtension, triggerDownload } from "../lib/format.js";
import { isProActive, showProNotice } from "./common.js";
import { withBase } from "../lib/paths.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = withBase("/assets/pdf.worker.min.mjs");

let selectedFiles = [];

function renderSelected() {
  const listEl = document.getElementById("compress-file-list");
  const runBtn = document.getElementById("compress-btn");
  if (!listEl) return;

  if (selectedFiles.length === 0) {
    listEl.innerHTML = '<p class="muted-center">Drop a PDF above to check size and compress locally.</p>';
    if (runBtn) runBtn.disabled = true;
    return;
  }

  if (runBtn) runBtn.disabled = false;
  listEl.innerHTML = selectedFiles
    .map(
      (f, i) => `
      <div class="file-row">
        <div class="file-meta">
          <span class="file-index">${i + 1}</span>
          <div>
            <div class="file-name">${escapeHtml(f.name)}</div>
            <div class="file-sub">Original: ${formatBytes(f.size)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-remove="${i}">✕</button>
      </div>`
    )
    .join("");
}

async function compressOnePdf(file, mode, jpegQuality, scale) {
  const origBytes = await file.arrayBuffer();

  if (mode === "lossless") {
    const src = await PDFDocument.load(origBytes);
    const clean = await PDFDocument.create();
    const pages = await clean.copyPages(src, src.getPageIndices());
    pages.forEach((p) => clean.addPage(p));
    clean.setTitle("");
    clean.setAuthor("");
    clean.setSubject("");
    clean.setCreator("BrowserTools");
    clean.setProducer("BrowserTools");
    const out = await clean.save({ useObjectStreams: true, addDefaultPage: false });
    return {
      name: `${stripExtension(file.name)}-compressed.pdf`,
      originalSize: file.size,
      bytes: out,
    };
  }

  // Raster / downscale compression via pdfjs-dist + canvas + pdf-lib
  const pdf = await pdfjsLib.getDocument({ data: origBytes.slice(0) }).promise;
  const outDoc = await PDFDocument.create();
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale });
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const jpgBlob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", jpegQuality)
    );
    const jpgBytes = await jpgBlob.arrayBuffer();
    const embedded = await outDoc.embedJpg(jpgBytes);
    const origViewport = page.getViewport({ scale: 1 });
    const newPage = outDoc.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height,
    });
  }

  const out = await outDoc.save({ useObjectStreams: true });
  return {
    name: `${stripExtension(file.name)}-compressed.pdf`,
    originalSize: file.size,
    bytes: out,
  };
}

document.addEventListener("DOMContentLoaded", () => {
  const dropzone = document.getElementById("pdf-dropzone");
  const fileInput = document.getElementById("pdf-input");
  const listEl = document.getElementById("compress-file-list");
  const modeSelect = document.getElementById("compress-mode");
  const rasterOptions = document.getElementById("raster-options");
  const qualityInput = document.getElementById("jpeg-quality");
  const qualityLabel = document.getElementById("jpeg-quality-val");
  const runBtn = document.getElementById("compress-btn");
  const status = document.getElementById("tool-status");
  const resultsEl = document.getElementById("compress-results");
  const gate = document.getElementById("pro-gate-slot");

  const handleFiles = (files) => {
    if (gate) gate.hidden = true;
    const pdfs = Array.from(files || []).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfs.length === 0) return;

    if (!isProActive() && (pdfs.length > 1 || selectedFiles.length >= 1)) {
      selectedFiles = [pdfs[0]];
      showProNotice(
        gate,
        "Free tier compresses 1 PDF at a time. Upgrade to Pro to batch-compress multiple PDFs into a ZIP."
      );
    } else {
      selectedFiles = isProActive() ? [...selectedFiles, ...pdfs] : [pdfs[0]];
    }
    renderSelected();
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
    handleFiles(e.dataTransfer?.files);
  });
  fileInput?.addEventListener("change", () => {
    handleFiles(fileInput.files);
    fileInput.value = "";
  });

  listEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-remove]");
    if (!btn) return;
    selectedFiles.splice(Number(btn.dataset.remove), 1);
    renderSelected();
  });

  modeSelect?.addEventListener("change", () => {
    if (rasterOptions) rasterOptions.hidden = modeSelect.value === "lossless";
  });

  qualityInput?.addEventListener("input", () => {
    if (qualityLabel) qualityLabel.textContent = `${qualityInput.value}%`;
  });

  runBtn?.addEventListener("click", async () => {
    if (selectedFiles.length === 0) return;
    const mode = modeSelect?.value || "lossless";
    const quality = Math.max(0.2, Math.min(0.95, Number(qualityInput?.value || 72) / 100));
    const scale = mode === "strong" ? 1.0 : 1.5;

    runBtn.disabled = true;
    runBtn.textContent = "Compressing locally…";
    if (status) status.hidden = true;
    if (resultsEl) resultsEl.innerHTML = "";

    try {
      const outputs = [];
      for (const file of selectedFiles) {
        outputs.push(await compressOnePdf(file, mode, quality, scale));
      }

      if (resultsEl) {
        resultsEl.innerHTML = outputs
          .map((out) => {
            const saved = out.originalSize - out.bytes.length;
            const pct = out.originalSize > 0 ? (saved / out.originalSize) * 100 : 0;
            const badge =
              saved > 0
                ? `<span class="pill pill-green">-${pct.toFixed(1)}% (${formatBytes(saved)} saved)</span>`
                : `<span class="pill">Already compact (${formatBytes(out.bytes.length)})</span>`;
            return `
              <div class="file-row">
                <div class="file-meta">
                  <div>
                    <div class="file-name">${escapeHtml(out.name)}</div>
                    <div class="file-sub">${formatBytes(out.originalSize)} → <strong>${formatBytes(out.bytes.length)}</strong></div>
                  </div>
                </div>
                ${badge}
              </div>`;
          })
          .join("");
      }

      if (outputs.length === 1) {
        triggerDownload(new Blob([outputs[0].bytes], { type: "application/pdf" }), outputs[0].name);
      } else {
        const zip = new JSZip();
        outputs.forEach((o) => zip.file(o.name, o.bytes));
        const zipBlob = await zip.generateAsync({ type: "blob" });
        triggerDownload(zipBlob, "compressed-pdfs.zip");
      }

      if (status) {
        status.hidden = false;
        status.className = "status-banner status-success";
        status.textContent = `Compressed ${outputs.length} PDF${outputs.length === 1 ? "" : "s"} locally with zero uploads.`;
      }
    } catch (err) {
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = `Compression error: ${err?.message || err}`;
      }
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = "Compress PDF & Download";
    }
  });

  renderSelected();
});
