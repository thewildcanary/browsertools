import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import { formatBytes, stripExtension, triggerDownload } from "../lib/format.js";
import { parsePageRanges } from "../lib/pdf-utils.js";

let currentFile = null;
let currentBytes = null;
let currentPageCount = 0;

document.addEventListener("DOMContentLoaded", () => {
  const dropzone = document.getElementById("pdf-dropzone");
  const fileInput = document.getElementById("pdf-input");
  const infoEl = document.getElementById("split-file-info");
  const modeSelect = document.getElementById("split-mode");
  const rangeGroup = document.getElementById("range-input-group");
  const rangeInput = document.getElementById("page-range-input");
  const splitBtn = document.getElementById("split-btn");
  const status = document.getElementById("tool-status");

  const loadPdf = async (file) => {
    if (!file) return;
    if (status) status.hidden = true;
    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      currentFile = file;
      currentBytes = bytes;
      currentPageCount = doc.getPageCount();
      if (infoEl) {
        infoEl.hidden = false;
        infoEl.textContent = `Loaded "${file.name}" · ${currentPageCount} pages · ${formatBytes(file.size)}`;
      }
      if (rangeInput && !rangeInput.value) {
        rangeInput.placeholder = currentPageCount > 1 ? `e.g. 1-${Math.min(3, currentPageCount)}` : "1";
      }
      if (splitBtn) splitBtn.disabled = false;
    } catch (err) {
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = `Could not load PDF: ${err?.message || err}`;
      }
    }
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
    loadPdf(e.dataTransfer?.files?.[0]);
  });
  fileInput?.addEventListener("change", () => {
    loadPdf(fileInput.files?.[0]);
    fileInput.value = "";
  });

  modeSelect?.addEventListener("change", () => {
    if (rangeGroup) rangeGroup.hidden = modeSelect.value === "every";
  });

  splitBtn?.addEventListener("click", async () => {
    if (!currentBytes || !currentFile) return;
    const mode = modeSelect?.value || "range";
    splitBtn.disabled = true;
    splitBtn.textContent = "Splitting locally…";
    if (status) status.hidden = true;

    try {
      const src = await PDFDocument.load(currentBytes);
      const baseName = stripExtension(currentFile.name);

      if (mode === "range") {
        const indices = parsePageRanges(rangeInput?.value || "", currentPageCount);
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, indices);
        copied.forEach((p) => outDoc.addPage(p));
        const outBytes = await outDoc.save({ useObjectStreams: true });
        triggerDownload(new Blob([outBytes], { type: "application/pdf" }), `${baseName}-extracted.pdf`);
        if (status) {
          status.hidden = false;
          status.className = "status-banner status-success";
          status.textContent = `Extracted ${indices.length} page${indices.length === 1 ? "" : "s"} (${formatBytes(outBytes.length)}) locally.`;
        }
      } else {
        const zip = new JSZip();
        for (let i = 0; i < currentPageCount; i++) {
          const single = await PDFDocument.create();
          const [page] = await single.copyPages(src, [i]);
          single.addPage(page);
          const bytes = await single.save({ useObjectStreams: true });
          const num = String(i + 1).padStart(String(currentPageCount).length, "0");
          zip.file(`${baseName}-page-${num}.pdf`, bytes);
        }
        const zipBlob = await zip.generateAsync({ type: "blob" });
        triggerDownload(zipBlob, `${baseName}-pages.zip`);
        if (status) {
          status.hidden = false;
          status.className = "status-banner status-success";
          status.textContent = `Split into ${currentPageCount} individual PDFs inside a ZIP (${formatBytes(zipBlob.size)}).`;
        }
      }
    } catch (err) {
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = err?.message || String(err);
      }
    } finally {
      splitBtn.disabled = false;
      splitBtn.textContent = "Split PDF & Download";
    }
  });
});
