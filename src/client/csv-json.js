import { csvToJson, jsonToCsv } from "../lib/csv-json.js";
import { triggerDownload } from "../lib/format.js";

const SAMPLE_CSV = `id,name,city,notes
1,"Smith, Alice","Providence, RI","Loves ""fast"" local tools"
2,Bob Chen,Boston,"Line 1
Line 2"
3,Dana Patel,New York,Active`;

const SAMPLE_JSON = JSON.stringify(
  [
    { id: 1, name: "Smith, Alice", city: "Providence, RI", notes: 'Loves "fast" local tools' },
    { id: 2, name: "Bob Chen", city: "Boston", notes: "Line 1\nLine 2" },
    { id: 3, name: "Dana Patel", city: "New York", notes: "Active" },
  ],
  null,
  2
);

document.addEventListener("DOMContentLoaded", () => {
  const modeSelect = document.getElementById("conv-direction");
  const delimiterSelect = document.getElementById("delimiter-select");
  const hasHeader = document.getElementById("has-header");
  const parseTypes = document.getElementById("parse-types");
  const prettyJson = document.getElementById("pretty-json");
  const inputArea = document.getElementById("input-area");
  const outputArea = document.getElementById("output-area");
  const fileInput = document.getElementById("data-file-input");
  const convertBtn = document.getElementById("convert-btn");
  const swapBtn = document.getElementById("swap-btn");
  const sampleBtn = document.getElementById("sample-btn");
  const copyBtn = document.getElementById("copy-btn");
  const downloadBtn = document.getElementById("download-btn");
  const statsEl = document.getElementById("conv-stats");
  const status = document.getElementById("tool-status");

  const runConvert = () => {
    if (!inputArea || !outputArea) return;
    if (status) status.hidden = true;
    const raw = inputArea.value;
    if (!raw.trim()) {
      outputArea.value = "";
      if (statsEl) statsEl.textContent = "Ready";
      return;
    }

    const dir = modeSelect?.value || "csv-to-json";
    const delimiter = delimiterSelect?.value === "\\t" ? "\t" : delimiterSelect?.value || ",";

    try {
      if (dir === "csv-to-json") {
        const parsed = csvToJson(raw, {
          delimiter,
          hasHeader: hasHeader?.checked ?? true,
          parseTypes: parseTypes?.checked ?? false,
        });
        const formatted = prettyJson?.checked ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed);
        outputArea.value = formatted;
        if (statsEl) statsEl.textContent = `${parsed.length} record${parsed.length === 1 ? "" : "s"} · ${formatted.length.toLocaleString()} chars`;
      } else {
        const csv = jsonToCsv(raw, {
          delimiter,
          includeHeader: hasHeader?.checked ?? true,
        });
        outputArea.value = csv;
        const lineCount = csv ? csv.split(/\r?\n/).length : 0;
        if (statsEl) statsEl.textContent = `${lineCount} CSV line${lineCount === 1 ? "" : "s"} · ${csv.length.toLocaleString()} chars`;
      }
    } catch (err) {
      outputArea.value = "";
      if (status) {
        status.hidden = false;
        status.className = "status-banner status-error";
        status.textContent = err?.message || String(err);
      }
    }
  };

  convertBtn?.addEventListener("click", runConvert);
  inputArea?.addEventListener("input", runConvert);
  modeSelect?.addEventListener("change", runConvert);
  delimiterSelect?.addEventListener("change", runConvert);
  hasHeader?.addEventListener("change", runConvert);
  parseTypes?.addEventListener("change", runConvert);
  prettyJson?.addEventListener("change", runConvert);

  swapBtn?.addEventListener("click", () => {
    if (!modeSelect || !inputArea || !outputArea) return;
    modeSelect.value = modeSelect.value === "csv-to-json" ? "json-to-csv" : "csv-to-json";
    const prevOut = outputArea.value;
    if (prevOut.trim()) inputArea.value = prevOut;
    runConvert();
  });

  sampleBtn?.addEventListener("click", () => {
    if (!inputArea || !modeSelect) return;
    inputArea.value = modeSelect.value === "csv-to-json" ? SAMPLE_CSV : SAMPLE_JSON;
    runConvert();
  });

  fileInput?.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file || !inputArea || !modeSelect) return;
    inputArea.value = await file.text();
    if (file.name.toLowerCase().endsWith(".json")) modeSelect.value = "json-to-csv";
    else if (file.name.toLowerCase().endsWith(".csv")) modeSelect.value = "csv-to-json";
    runConvert();
    fileInput.value = "";
  });

  copyBtn?.addEventListener("click", async () => {
    if (!outputArea?.value) return;
    await navigator.clipboard.writeText(outputArea.value);
    const old = copyBtn.textContent;
    copyBtn.textContent = "Copied ✓";
    setTimeout(() => (copyBtn.textContent = old), 1500);
  });

  downloadBtn?.addEventListener("click", () => {
    if (!outputArea?.value) return;
    const isJson = (modeSelect?.value || "csv-to-json") === "csv-to-json";
    const blob = new Blob([outputArea.value], {
      type: isJson ? "application/json;charset=utf-8" : "text/csv;charset=utf-8",
    });
    triggerDownload(blob, isJson ? "converted.json" : "converted.csv");
  });
});
