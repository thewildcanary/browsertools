import test from "node:test";
import assert from "node:assert/strict";
import { csvToJson, jsonToCsv, parseCsvRows } from "../src/lib/csv-json.js";

test("CSV -> JSON handles RFC-4180 quoted commas, escaped quotes, and multiline fields", () => {
  const csv = [
    'id,name,city,notes',
    '1,"Smith, Alice","Providence, RI","Loves ""fast"" tools"',
    '2,Bob,"Boston, MA","Line 1\nLine 2"',
    '3,Cara,,',
  ].join("\r\n");

  const out = csvToJson(csv);
  assert.equal(out.length, 3);
  assert.deepEqual(out[0], {
    id: "1",
    name: "Smith, Alice",
    city: "Providence, RI",
    notes: 'Loves "fast" tools',
  });
  assert.equal(out[1].notes, "Line 1\nLine 2");
  assert.deepEqual(out[2], { id: "3", name: "Cara", city: "", notes: "" });
});

test("CSV -> JSON strips UTF-8 BOM and supports type parsing & headerless mode", () => {
  const csv = "\uFEFFa,b,c\n42,true,null";
  const typed = csvToJson(csv, { parseTypes: true });
  assert.deepEqual(typed, [{ a: 42, b: true, c: null }]);

  const noHeader = csvToJson("x,y\n1,2", { hasHeader: false });
  assert.deepEqual(noHeader, [["x", "y"], ["1", "2"]]);
});

test("CSV parser throws on unterminated quoted field", () => {
  assert.throws(() => parseCsvRows('a,b\n1,"unterminated'), /Unterminated quoted field/);
});

test("JSON -> CSV handles union of keys, nested objects, quotes, and round-trips", () => {
  const data = [
    { name: 'Ada, "Lovelace"', score: 100, meta: { active: true } },
    { name: "Grace\nHopper", extra: "yes" },
  ];
  const csv = jsonToCsv(data);
  const back = csvToJson(csv);
  assert.equal(back.length, 2);
  assert.equal(back[0].name, 'Ada, "Lovelace"');
  assert.equal(back[0].meta, '{"active":true}');
  assert.equal(back[1].name, "Grace\nHopper");
  assert.equal(back[1].extra, "yes");
  assert.equal(back[1].score, "");
});
