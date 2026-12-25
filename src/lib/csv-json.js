/**
 * RFC-4180 compliant CSV parser and serializer with bidirectional JSON conversion.
 * Handles quoted fields, escaped quotes (""), embedded commas, and embedded CR/LF newlines.
 */

export function parseCsvRows(input, delimiter = ",") {
  const text = String(input ?? "").replace(/^\uFEFF/, ""); // strip UTF-8 BOM
  if (text.length === 0) return [];

  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i++;
        }
      } else {
        field += ch;
        i++;
      }
    } else {
      if (ch === '"' && field.length === 0) {
        inQuotes = true;
        i++;
      } else if (ch === delimiter) {
        row.push(field);
        field = "";
        i++;
      } else if (ch === "\r") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        if (text[i + 1] === "\n") i += 2;
        else i++;
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else {
        field += ch;
        i++;
      }
    }
  }

  if (inQuotes) {
    throw new Error("Unterminated quoted field in CSV input.");
  }

  // Push final field/row unless trailing newline left an empty row
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export function csvToJson(csvText, { delimiter = ",", hasHeader = true, parseTypes = false } = {}) {
  const rows = parseCsvRows(csvText, delimiter);
  if (rows.length === 0) return [];

  const coerce = (val) => {
    if (!parseTypes) return val;
    if (val === "") return "";
    if (val === "true") return true;
    if (val === "false") return false;
    if (val === "null") return null;
    if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(val)) {
      const n = Number(val);
      if (Number.isSafeInteger(n) || val.includes(".")) return n;
    }
    return val;
  };

  if (!hasHeader) {
    return rows.map((r) => r.map(coerce));
  }

  const headers = rows[0].map((h, idx) => (h.trim() ? h : `column_${idx + 1}`));
  const result = [];
  for (let r = 1; r < rows.length; r++) {
    const current = rows[r];
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = coerce(c < current.length ? current[c] : "");
    }
    result.push(obj);
  }
  return result;
}

export function escapeCsvField(value, delimiter = ",") {
  let str;
  if (value === null || value === undefined) {
    str = "";
  } else if (typeof value === "object") {
    str = JSON.stringify(value);
  } else {
    str = String(value);
  }

  const needsQuote =
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r");

  if (!needsQuote) return str;
  return '"' + str.replace(/"/g, '""') + '"';
}

export function jsonToCsv(jsonInput, { delimiter = ",", includeHeader = true } = {}) {
  const data = typeof jsonInput === "string" ? JSON.parse(jsonInput) : jsonInput;
  if (!Array.isArray(data)) {
    if (data && typeof data === "object") {
      return jsonToCsv([data], { delimiter, includeHeader });
    }
    throw new Error("JSON input must be an array of objects, an array of arrays, or a single object.");
  }
  if (data.length === 0) return "";

  // Array of arrays
  if (Array.isArray(data[0])) {
    return data
      .map((row) =>
        (Array.isArray(row) ? row : [row]).map((cell) => escapeCsvField(cell, delimiter)).join(delimiter)
      )
      .join("\r\n");
  }

  // Array of objects — collect union of keys in insertion order
  const keySet = new Set();
  for (const item of data) {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      for (const k of Object.keys(item)) keySet.add(k);
    }
  }
  const headers = Array.from(keySet);
  if (headers.length === 0) return "";

  const lines = [];
  if (includeHeader) {
    lines.push(headers.map((h) => escapeCsvField(h, delimiter)).join(delimiter));
  }
  for (const item of data) {
    const row = headers.map((h) =>
      item && typeof item === "object" ? escapeCsvField(item[h], delimiter) : ""
    );
    lines.push(row.join(delimiter));
  }
  return lines.join("\r\n");
}
