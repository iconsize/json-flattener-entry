import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(join(inDir, name), "utf8"));

const columns = new Set();
const flatRows = [];

function walk(obj, prefix, out) {
  for (const key of Object.keys(obj)) {
    const path = prefix === "" ? key : prefix + "." + key;
    const value = obj[key];
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      walk(value, path, out);
    } else {
      columns.add(path);
      out.set(
        path,
        value === null
          ? ""
          : Array.isArray(value)
            ? JSON.stringify(value)
            : String(value),
      );
    }
  }
}

for (const row of rows) {
  const out = new Map();
  walk(row, "", out);
  flatRows.push(out);
}

const cols = [...columns].sort();
const colIndex = new Map(cols.map((c, i) => [c, i]));

function escape(field) {
  return field.includes(",") ||
    field.includes('"') ||
    field.includes("\n") ||
    field.includes("\r")
    ? '"' + field.replaceAll('"', '""') + '"'
    : field;
}

const lines = [cols.map(escape).join(",")];
for (const row of flatRows) {
  const cells = new Array(cols.length).fill("");
  for (const [path, value] of row) {
    cells[colIndex.get(path)] = escape(value);
  }
  lines.push(cells.join(","));
}

mkdirSync(outDir, { recursive: true });
const outName = name.endsWith(".in") ? name.slice(0, -2) + "out" : name + ".out";
writeFileSync(join(outDir, outName), lines.join("\n") + "\n");
