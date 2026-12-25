import * as pdfjsLib from "pdfjs-dist";
import JSZip from "jszip";
import { escapeHtml, formatBytes, stripExtension, triggerDownload } from "../lib/format.js";
import { withBase } from "../lib/paths.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = withBase("/assets/pdf.worker.min.mjs");

let currentPdfFile = null;
let renderedPages = [];

function renderGallery() {
  const gallery = document.getElementById("jpg-gallery");
  const zipBtn = document.getElementById("download-zip-btn");
  if (!gallery) return;

  if (renderedPages.length === 0) {
    gallery.innerHTML = "";
    if (zipBtn) zipBtn.hidden = true;
    return;
  }

  if (zipBtn) zipBtn.hidden = renderedPages.length < 2;
  gallery.innerHTML = renderedPages
    .map(
      (p, idx) => `
      <div class="thumb-card">
        <img src="${p.previewUrl}" alt="Page ${p.pageNumber} preview" loading="lazy" />
        <div class="thumb-meta">
          <span>Page ${p.pageNumber} · ${p.width}×${p.height} · ${formatBytes(p.blob.size)}</span>
          <button type="button" class="btn btn-secondary btn-sm" data-dl="${idx}">Download JPG</button>
        </div>
      </div>`
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const dropzone = document.getElementById("pdf-dropzone");
  const fileInput = document.getElementById("pdf-input");
  const fileLabel = document.getElementById("selected-pdf-label");
  const dpiSelect = document.getElementById("dpi-select");
  const qualityInput = document.getElementById("jpg-quality");
  const qualityVal = document.getElementById("jpg-quality-val");
  const convertBtn = document.getElementById("convert-btn");
  const zipBtn = document.getElementById("download-zip-btn");
  const gallery = document.getElementById("jpg-gallery");
  const status = document.getElementById("tool-status");

  const setFile = (file) => {
    if (!file) return;
    currentPdfFile = file;
    if (fileLabel) {
      fileLabel.hidden = false;
      fileLabel.textContent = `Selected: ${file.name} (${formatBytes(file.size)})`;
    }
    if (convertBtn) convertBtn.disabled = false;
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
    setFile(e.dataTransfer?.files?.[0]);
  });
  fileInput?.addEventListener("change", () => {
    setFile(fileInput.files?.[0]);
    fileInput.value = "";
  });

  qualityInput?.addEventListener("input", () => {
    if (qualityVal) qualityVal.textContent = `${qualityInput.value}%`;
  });

  convertBtn?.addEventListener("click", async () => {
    if (!currentPdfFile) return;
    // Revoke previous previews
    renderedPages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    renderedPages = [];
    renderGallery();

    const dpi = Number(dpiSelect?.value || 150);
    const scale = dpi / 72;
    const quality = Math.max(0.4, Math.min(0.98, Number(qualityInput?.value || 90) / 100));

    convertBtn.disabled = true;
    convertBtn.textContent = "Rendering pages locally…";
    if (status) status.hidden = true;

    try {
      const data = await currentPdfFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data }).promise;
      const baseName = stripExtension(currentPdfFile.name);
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

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        const previewUrl = URL.createObjectURL(blob);
        const num = String(p).padStart(String(pdf.numPages).length, "0");
        renderedPages.push({
          pageNumber: p,
          filename: `${baseName}-page-${num}.jpg`,
          width: canvas.width,
          height: canvas.height,
          blob,
          previewUrl,
        });
      }

      renderGallery();
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-success";
        status.textContent = `Rendered ${renderedPages.length} page${renderedPages.length === 1 ? "" : "s"} at ${dpi} DPI directly in your browser.`;
      }
    } catch (err) {
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = `Conversion failed: ${escapeHtml(err?.message || err)}`;
      }
    } finally {
      convertBtn.disabled = false;
      convertBtn.textContent = "Convert PDF to JPG";
    }
  });

  gallery?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-dl]");
    if (!btn) return;
    const item = renderedPages[Number(btn.dataset.dl)];
    if (item) triggerDownload(item.blob, item.filename);
  });

  zipBtn?.addEventListener("click", async () => {
    if (renderedPages.length === 0) return;
    const zip = new JSZip();
    renderedPages.forEach((p) => zip.file(p.filename, p.blob));
    const zipBlob = await zip.generateAsync({ type: "blob" });
    triggerDownload(zipBlob, `${stripExtension(currentPdfFile?.name || "pdf")}-jpgs.zip`);
  });
});
