import { PDFDocument } from "pdf-lib";
import { SITE_CONFIG } from "../lib/config.js";
import { escapeHtml, formatBytes, triggerDownload } from "../lib/format.js";
import { isProActive, showProNotice } from "./common.js";

const filesState = [];

function renderList() {
  const listEl = document.getElementById("pdf-file-list");
  const mergeBtn = document.getElementById("merge-btn");
  const clearBtn = document.getElementById("clear-btn");
  const countEl = document.getElementById("file-count-label");
  if (!listEl) return;

  if (filesState.length === 0) {
    listEl.innerHTML = '<p class="muted-center">No PDF files added yet. Drop or select 2 or more PDFs above.</p>';
    if (mergeBtn) mergeBtn.disabled = true;
    if (clearBtn) clearBtn.disabled = true;
    if (countEl) countEl.textContent = "0 files selected";
    return;
  }

  const totalPages = filesState.reduce((sum, f) => sum + (f.pageCount || 0), 0);
  if (countEl) {
    countEl.textContent = `${filesState.length} file${filesState.length === 1 ? "" : "s"} · ${totalPages} total pages`;
  }
  if (mergeBtn) mergeBtn.disabled = filesState.length < 2;
  if (clearBtn) clearBtn.disabled = false;

  listEl.innerHTML = filesState
    .map(
      (item, idx) => `
      <div class="file-row" data-idx="${idx}">
        <div class="file-meta">
          <span class="file-index">${idx + 1}</span>
          <div>
            <div class="file-name">${escapeHtml(item.file.name)}</div>
            <div class="file-sub">${formatBytes(item.file.size)} · ${item.pageCount} page${item.pageCount === 1 ? "" : "s"}</div>
          </div>
        </div>
        <div class="file-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-move="up" data-idx="${idx}" ${idx === 0 ? "disabled" : ""} aria-label="Move up">↑</button>
          <button type="button" class="btn btn-ghost btn-sm" data-move="down" data-idx="${idx}" ${idx === filesState.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button>
          <button type="button" class="btn btn-ghost btn-sm" data-remove="${idx}" aria-label="Remove">✕</button>
        </div>
      </div>`
    )
    .join("");
}

async function addFiles(fileList) {
  const gate = document.getElementById("pro-gate-slot");
  const status = document.getElementById("tool-status");
  if (gate) gate.hidden = true;

  const incoming = Array.from(fileList || []).filter(
    (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
  );
  if (incoming.length === 0) return;

  const maxAllowed = isProActive() ? Infinity : SITE_CONFIG.freeLimits.mergePdfMaxFiles;

  for (const file of incoming) {
    if (filesState.length >= maxAllowed) {
      showProNotice(
        gate,
        `Free tier merges up to ${maxAllowed} PDFs at once. Upgrade to Pro to merge unlimited PDFs in one click.`
      );
      break;
    }
    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
      filesState.push({ file, bytes, pageCount: doc.getPageCount() });
    } catch (err) {
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = `Could not read "${file.name}": ${err?.message || "encrypted or invalid PDF"}`;
      }
    }
  }
  renderList();
}

async function mergeAll() {
  const status = document.getElementById("tool-status");
  const mergeBtn = document.getElementById("merge-btn");
  if (filesState.length < 2) return;

  try {
    if (mergeBtn) {
      mergeBtn.disabled = true;
      mergeBtn.textContent = "Merging locally…";
    }
    const merged = await PDFDocument.create();
    for (const item of filesState) {
      const src = await PDFDocument.load(item.bytes);
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
    }
    const outBytes = await merged.save({ useObjectStreams: true });
    const blob = new Blob([outBytes], { type: "application/pdf" });
    const nameInput = document.getElementById("output-filename");
    const rawName = (nameInput?.value || "merged").trim().replace(/\.pdf$/i, "");
    triggerDownload(blob, `${rawName || "merged"}.pdf`);

    if (status) {
      status.hidden = false;
      status.className = "status-banner status-success";
      status.textContent = `Merged ${filesState.length} PDFs (${merged.getPageCount()} pages, ${formatBytes(blob.size)}) directly in your browser.`;
    }
  } catch (err) {
    if (status) {
      status.hidden = false;
      status.className = "status-banner status-error";
      status.textContent = `Merge failed: ${err?.message || err}`;
    }
  } finally {
    if (mergeBtn) {
      mergeBtn.disabled = filesState.length < 2;
      mergeBtn.textContent = "Merge PDFs & Download";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const dropzone = document.getElementById("pdf-dropzone");
  const fileInput = document.getElementById("pdf-input");
  const listEl = document.getElementById("pdf-file-list");
  const mergeBtn = document.getElementById("merge-btn");
  const clearBtn = document.getElementById("clear-btn");

  if (dropzone && fileInput) {
    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("drag-over");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag-over"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("drag-over");
      addFiles(e.dataTransfer?.files);
    });
    fileInput.addEventListener("change", () => {
      addFiles(fileInput.files);
      fileInput.value = "";
    });
  }

  if (listEl) {
    listEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.remove !== undefined) {
        filesState.splice(Number(btn.dataset.remove), 1);
        renderList();
      } else if (btn.dataset.move) {
        const idx = Number(btn.dataset.idx);
        const swap = btn.dataset.move === "up" ? idx - 1 : idx + 1;
        if (swap >= 0 && swap < filesState.length) {
          [filesState[idx], filesState[swap]] = [filesState[swap], filesState[idx]];
          renderList();
        }
      }
    });
  }

  mergeBtn?.addEventListener("click", mergeAll);
  clearBtn?.addEventListener("click", () => {
    filesState.length = 0;
    const status = document.getElementById("tool-status");
    const gate = document.getElementById("pro-gate-slot");
    if (status) status.hidden = true;
    if (gate) gate.hidden = true;
    renderList();
  });

  renderList();
});
