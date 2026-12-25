/**
 * Parses a human page range specification like "1-3, 5, 8-10" into 0-based page indices.
 * Deduplicates while preserving order. Throws on invalid syntax or out-of-bounds pages.
 */
export function parsePageRanges(spec, totalPages) {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    throw new Error("PDF has no pages.");
  }
  const raw = String(spec ?? "").trim();
  if (!raw) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  const seen = new Set();
  const indices = [];
  const tokens = raw.split(",").map((t) => t.trim()).filter(Boolean);

  if (tokens.length === 0) {
    throw new Error("Enter at least one page number or range (e.g. 1-3, 5).");
  }

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const page = Number(token);
      if (page < 1 || page > totalPages) {
        throw new Error(`Page ${page} is out of range (1–${totalPages}).`);
      }
      if (!seen.has(page - 1)) {
        seen.add(page - 1);
        indices.push(page - 1);
      }
    } else if (/^\d+\s*-\s*\d+$/.test(token)) {
      const [startStr, endStr] = token.split("-").map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        throw new Error(`Range "${token}" is out of bounds (1–${totalPages}).`);
      }
      if (start > end) {
        throw new Error(`Range "${token}" is backwards (start must be <= end).`);
      }
      for (let p = start; p <= end; p++) {
        if (!seen.has(p - 1)) {
          seen.add(p - 1);
          indices.push(p - 1);
        }
      }
    } else {
      throw new Error(`Invalid page range token: "${token}". Use numbers and ranges like 1-3, 5.`);
    }
  }

  return indices;
}
