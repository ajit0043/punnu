import * as pdfjs from "pdfjs-dist";
import * as XLSX from "xlsx";
import { shortBoqName } from "./boqName";

pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env?.BASE_URL || "/"}pdf.worker.min.js`;

const HEADER = {
  code: /^(item\s*)?(code|no\.?|number|#)|^(sr|s\.?\s*no|sl\.?)/i,
  name: /item\s*description|^(item(\s*name)?|name|description|particulars?|work|details?|specification)/i,
  category: /^(category|heading|group|head|section|type)$/i,
  unit: /\bunits?\b|\buom\b/i,
  qty: /^(qty|quantity|boq\s*qty)/i,
  procured: /^(procured|received|done)$/i,
  rate: /rate|unit\s*rate|^price|^basic\s*rate/i,
  cost: /total\s*amount|^amount|^cost|^value/i,
  vendor: /^(vendor|supplier)$/i,
};

const SKIP = /^(total|grand total|abstract|page|sub[- ]?total|carried forward|brought forward|total in figures|quoted rate in words)$/i;
const UNIT_NAMES = "each|nos?|no\\.?|jobs?|mtr|metre|meter|meters|rmt|r\\.?m|rm|sqm|cum|kgs?|mt|tons?|sets?|lots?|ls|l\\.?s\\.?|pairs?|bags?|rft|sft|cft|m2|m3|ltr|litre";
const UNITS = new RegExp(`\\b(${UNIT_NAMES})\\b`, "i");
const UNIT_CELL = new RegExp(`^(${UNIT_NAMES})$`, "i");
const UNIT_TOKEN = new RegExp(`(Each|Nos?|No\\.|Jobs?|Mtr|Metre|Rmt|R\\.?m|RM|Sqm|Cum|Kgs?|MT|LS|Sets?|Lots?|Bags?|Rft|Sft|Cft|m2|m3)`, "i");

function decode(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  return new TextDecoder("utf-8").decode(bytes);
}

function splitCsvLine(line, delimiter) {
  const cells = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(current.trim());
      current = "";
    } else current += char;
  }
  cells.push(current.trim());
  return cells;
}

function detectDelimiter(text) {
  const sample = text.split(/\r?\n/).slice(0, 8).join("\n");
  const counts = [
    [sample.split("\t").length, "\t"],
    [sample.split(";").length, ";"],
    [sample.split(",").length, ","],
    [sample.split("|").length, "|"],
  ].sort((a, b) => b[0] - a[0]);
  return counts[0][0] > 2 ? counts[0][1] : ",";
}

export function parseCsvText(text) {
  const delimiter = detectDelimiter(text);
  return text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => splitCsvLine(line, delimiter))
    .filter((row) => row.some((cell) => cell));
}

function asNumber(value) {
  if (value == null || value === "") return 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const match = String(value).replace(/[₹$£€]/g, "").match(/-?\d[\d,]*(?:\.\d+)?/);
  if (!match) return 0;
  const parsed = Number(match[0].replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function looksMoney(value) {
  const text = String(value || "").trim().split(/\s+/)[0].replace(/,/g, "");
  return /^\d+(?:\.\d+)?$/.test(text);
}

function guessCategory(name) {
  const text = String(name || "").toLowerCase();
  if (/electr|cable|light|led|dmx|db\b|wire|panel|mccb|mcb/.test(text)) return "Electrical";
  if (/plumb|pipe|hdpe|dwc|sanitary|water/.test(text)) return "Plumbing";
  if (/mep|hvac|duct|tray/.test(text)) return "MEP";
  if (/steel|tmt|bar|rebar/.test(text)) return "Structural";
  if (/paint|tile|plaster|finish|floor|door|window/.test(text)) return "Finishing";
  if (/concrete|rcc|excav|mason|brick|civil|earth|foundation/.test(text)) return "Civil Work";
  return "Civil Work";
}

function guessUnit(value, name) {
  const text = `${value || ""} ${name || ""}`;
  const match = text.match(UNITS);
  if (!match) return String(value || "Nos");
  const unit = match[1].toLowerCase().replace(/\s+/g, "");
  if (unit.startsWith("cu") || unit === "m3") return "Cum";
  if (unit.startsWith("sq") || unit === "m2") return "Sqm";
  if (unit === "mtr" || unit.startsWith("metr") || unit.startsWith("rm")) return "Rmt";
  if (unit === "mt" || unit.startsWith("ton")) return "MT";
  if (unit.startsWith("no") || unit === "each") return "Nos";
  if (unit.startsWith("job")) return "Job";
  if (unit.startsWith("set")) return "Set";
  return match[1];
}

function scoreHeader(row) {
  return row.reduce((sum, cell) => {
    const value = String(cell || "").replace(/[^a-z0-9. ]/gi, " ").trim();
    if (!value) return sum;
    return sum + (Object.values(HEADER).some((pattern) => pattern.test(value)) ? 1 : 0);
  }, 0);
}

function mapHeaders(row) {
  const map = {};
  row.forEach((cell, index) => {
    const value = String(cell || "").replace(/\s+/g, " ").trim();
    for (const [key, pattern] of Object.entries(HEADER)) {
      if (map[key] == null && pattern.test(value)) map[key] = index;
    }
  });
  return map;
}

function isSection(row, map) {
  const filled = row.filter((cell) => String(cell || "").trim()).length;
  const name = String(row[map.name ?? 0] || row[0] || "").trim();
  const qty = asNumber(row[map.qty]);
  const rate = asNumber(row[map.rate]);
  if (!name || SKIP.test(name)) return false;
  if (filled <= 2 && !qty && !rate && name.length < 80) return true;
  return false;
}

function shapeItem({ code, name, category, unit, qty, procured = 0, rate, cost, vendor = "", spec }) {
  const full = String(spec || name || "").replace(/\s+/g, " ").trim();
  const cleanName = shortBoqName(full) || String(name || "").replace(/\s+/g, " ").trim();
  return {
    code: String(code || "").trim(),
    name: cleanName,
    category: category || guessCategory(full || cleanName),
    unit: guessUnit(unit, full || cleanName),
    qty: asNumber(qty),
    procured: asNumber(procured),
    rate: asNumber(rate),
    cost: asNumber(cost) || asNumber(qty) * asNumber(rate),
    vendor: vendor || "",
    spec: full || cleanName,
  };
}

export function gridToBoqItems(grid) {
  if (!grid.length) return [];
  let headerIndex = 0;
  let best = -1;
  grid.slice(0, 20).forEach((row, index) => {
    const score = scoreHeader(row);
    if (score > best) {
      best = score;
      headerIndex = index;
    }
  });
  const map = best >= 2 ? mapHeaders(grid[headerIndex]) : { code: 0, name: 1, unit: 2, qty: 3, rate: 4, cost: 5 };
  if (map.name == null) map.name = map.code != null ? 1 : 0;
  if (map.qty == null && grid[headerIndex]?.length >= 4) map.qty = 3;
  if (map.rate == null && grid[headerIndex]?.length >= 5) map.rate = 4;
  if (map.unit == null && grid[headerIndex]?.length >= 3) map.unit = 2;
  if (map.code == null) map.code = 0;

  const start = best >= 2 ? headerIndex + 1 : 0;
  let category = "Civil Work";
  const items = [];
  grid.slice(start).forEach((row) => {
    const cells = row.map((cell) => (cell == null ? "" : String(cell).trim()));
    if (!cells.some(Boolean)) return;
    const label = cells[map.name] || cells.find(Boolean) || "";
    if (SKIP.test(label)) return;
    if (isSection(cells, map)) {
      category = label.replace(/[:.]+$/, "");
      return;
    }
    const name = cells[map.name] || cells[1] || cells[0];
    if (!name || asNumber(name) === Number(name) && String(name).length < 8 && !/[a-zA-Z]/.test(name)) return;
    if (best >= 2 && map.name != null && !cells[map.name] && !cells[map.code]) return;
    const qty = asNumber(cells[map.qty]);
    const rate = asNumber(cells[map.rate]);
    const cost = asNumber(cells[map.cost]) || qty * rate;
    const code = cells[map.code] && cells[map.code] !== name ? cells[map.code] : "";
    if (!qty && !rate && !code && name.length > 90) return;
    if (!qty && !rate && !code) return;
    if (!/[a-zA-Z]/.test(name)) return;
    items.push(shapeItem({
      code,
      name,
      category: cells[map.category] || category || guessCategory(name),
      unit: cells[map.unit],
      qty,
      procured: asNumber(cells[map.procured]),
      rate,
      cost,
      vendor: cells[map.vendor] || "",
      spec: name,
    }));
  });
  return items;
}

function isAmountWords(text) {
  const value = String(text || "").trim();
  if (!value) return true;
  if (/^(INR|Rs\.?|Only)$/i.test(value)) return true;
  if (/\bINR\b/i.test(value) && /\b(lakh|thousand|hundred|crore|only)\b/i.test(value)) return true;
  if (/^(only|thousand|hundred|lakh|crore)\b/i.test(value) && !/supply|install|cable|light|pipe|panel|laying/i.test(value)) return true;
  return false;
}

function isNoiseRow(cells) {
  const text = cells.join(" ").replace(/\s+/g, " ").trim();
  if (!text) return true;
  if (/validate|print\b|item rate boq|tender inviting|name of work|contract no|price schedule|boq template must not|name of the bidder|bidding firm|number\s*#|quoted rate in words|total in figures/i.test(text) && text.length < 220) return true;
  if (/^[\d\s]+$/.test(text) && cells.filter((cell) => /^\d+$/.test(cell)).length >= 4) return true;
  if (/^(sl\.?|no\.|item description|quantity|units|basic rate)/i.test(text) && text.length < 80) return true;
  return false;
}

function isSerialStart(cells) {
  if (!/^\d{1,4}$/.test(String(cells[0] || ""))) return false;
  const next = String(cells[1] || "");
  if (!next || /^\d+([.]\d+)?$/.test(next)) return false;
  if (next.length < 8) return false;
  if (/^(item description|quantity|units|sl\.?|basic rate)/i.test(next)) return false;
  return /[A-Za-z]/.test(next);
}

function itemFromBlock(code, parts) {
  const cells = parts.map((cell) => String(cell || "").replace(/\s+/g, " ").trim()).filter(Boolean);
  let unitIndex = -1;
  for (let index = 1; index < cells.length - 1; index += 1) {
    if (UNIT_CELL.test(cells[index]) && looksMoney(cells[index - 1]) && looksMoney(cells[index + 1])) {
      unitIndex = index;
      break;
    }
  }
  let qty;
  let unit;
  let rate;
  let cost;
  let nameCells = cells;
  if (unitIndex >= 0) {
    qty = asNumber(cells[unitIndex - 1]);
    unit = cells[unitIndex];
    rate = asNumber(cells[unitIndex + 1]);
    cost = asNumber(cells[unitIndex + 2]) || qty * rate;
    nameCells = cells.filter((_, index) => index !== unitIndex - 1 && index !== unitIndex && index !== unitIndex + 1 && index !== unitIndex + 2);
  } else {
    const joined = cells.join(" ");
    const match = joined.match(new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s+(${UNIT_NAMES})\\s+(\\d[\\d,]*(?:\\.\\d+)?)(?:\\s+(\\d[\\d,]*(?:\\.\\d+)?))?`, "i"));
    if (!match) return null;
    qty = asNumber(match[1]);
    unit = match[2];
    rate = asNumber(match[3]);
    cost = asNumber(match[4]) || qty * rate;
    nameCells = [joined.replace(match[0], " ")];
  }
  const name = nameCells.filter((cell) => !isAmountWords(cell)).join(" ").replace(/\bINR\b/gi, " ").replace(/\s+/g, " ").trim();
  if (!name || name.length < 8 || (!qty && !rate)) return null;
  return shapeItem({
    code,
    name,
    category: guessCategory(name),
    unit,
    qty,
    rate,
    cost,
    spec: name,
  });
}

export function assembleBoqBlocks(grid) {
  const items = [];
  let current = null;
  const flush = () => {
    if (!current) return;
    const item = itemFromBlock(current.code, current.parts);
    if (item) items.push(item);
    current = null;
  };
  grid.forEach((row) => {
    const cells = (row || []).map((cell) => String(cell == null ? "" : cell).trim()).filter(Boolean);
    if (!cells.length) return;
    const text = cells.join(" ");
    if (/total in figures|quoted rate in words|grand total/i.test(text)) {
      flush();
      return;
    }
    if (isNoiseRow(cells)) return;
    if (isSerialStart(cells)) {
      flush();
      current = { code: cells[0], parts: cells.slice(1) };
      return;
    }
    if (current) current.parts.push(...cells);
  });
  flush();
  return items;
}

export function looseBoqFromText(text) {
  const items = [];
  let category = "Civil Work";
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    if (!line || SKIP.test(line) || /bill of quantit|page\s+\d+|abstract of cost/i.test(line)) continue;
    if (!UNIT_TOKEN.test(line) && line.length < 70 && /[a-zA-Z]/.test(line) && !/^\d/.test(line)) {
      category = line.replace(/[:.]+$/, "");
      continue;
    }
    const unitMatch = line.match(UNIT_TOKEN);
    if (!unitMatch) continue;
    const unitIndex = line.search(UNIT_TOKEN);
    const before = line.slice(0, unitIndex).trim();
    const after = line.slice(unitIndex + unitMatch[0].length).trim();
    const numbers = after.match(/\d[\d,]*(?:\.\d+)?/g) || [];
    if (numbers.length < 1) continue;
    const qty = asNumber(numbers[0]);
    const rate = asNumber(numbers[1] || 0);
    const cost = asNumber(numbers[2] || 0) || qty * rate;
    const codeMatch = before.match(/^([A-Za-z]{1,8}[-.\s]?\d[\w./-]*)\b/);
    const code = codeMatch ? codeMatch[1].replace(/\s+/g, "") : "";
    const name = (codeMatch ? before.slice(codeMatch[0].length) : before).replace(/^[\d.)\s-]+/, "").trim();
    if (!name || name.length < 3) continue;
    items.push(shapeItem({
      code,
      name,
      category: guessCategory(name) === "Civil Work" ? category : guessCategory(name),
      unit: unitMatch[0],
      qty,
      rate,
      cost,
      spec: name,
    }));
  }
  return items;
}

function mergePdfCells(cells) {
  const merged = [];
  for (const cell of cells) {
    const last = merged[merged.length - 1];
    if (last && cell.x - last.xEnd < 8) {
      last.text += `${last.text.endsWith(" ") || cell.text.startsWith(" ") ? "" : " "}${cell.text}`;
      last.xEnd = Math.max(last.xEnd, cell.xEnd);
    } else {
      merged.push({ text: cell.text, x: cell.x, xEnd: cell.xEnd });
    }
  }
  return merged.map((cell) => cell.text.replace(/\s+/g, " ").trim()).filter(Boolean);
}

export async function pdfToGrid(buffer) {
  const data = buffer instanceof ArrayBuffer
    ? new Uint8Array(buffer)
    : Uint8Array.from(buffer);
  const pdf = await pdfjs.getDocument({ data, disableWorker: false }).promise;
  const grid = [];
  const lines = [];
  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const bits = content.items
      .map((item) => {
        const text = String(item.str || "").trim();
        if (!text) return null;
        const transform = item.transform || [1, 0, 0, 1, 0, 0];
        const x = transform[4];
        const y = transform[5];
        const width = item.width || text.length * 4;
        return { text, x, y, xEnd: x + width };
      })
      .filter(Boolean)
      .sort((a, b) => b.y - a.y || a.x - b.x);
    const rows = [];
    bits.forEach((bit) => {
      const row = rows.find((item) => Math.abs(item.y - bit.y) <= 4.5);
      if (row) {
        row.bits.push(bit);
        row.y = (row.y * (row.bits.length - 1) + bit.y) / row.bits.length;
      } else {
        rows.push({ y: bit.y, bits: [bit] });
      }
    });
    rows.forEach((row) => {
      row.bits.sort((a, b) => a.x - b.x);
      const cells = mergePdfCells(row.bits);
      if (cells.length) {
        grid.push(cells);
        lines.push(cells.join("  "));
      }
    });
  }
  return { grid, text: lines.join("\n") };
}

function gridFromOffice(buffer) {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false });
}

function uniqueItems(rows) {
  const seen = new Set();
  return rows.filter((item) => {
    const key = `${item.code}|${item.name}|${item.qty}|${item.rate}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function downloadBoqExcel(rows, fileName = "boq.xlsx") {
  const sheet = XLSX.utils.json_to_sheet(
    (rows || []).map((item) => ({
      Code: item.code || "",
      Name: item.name || "",
      Specification: item.spec && item.spec !== item.name ? item.spec : "",
      Category: item.category || "",
      Unit: item.unit || "",
      Qty: Number(item.qty) || 0,
      Procured: Number(item.procured) || 0,
      Pending: Number(item.pending) || Math.max((Number(item.qty) || 0) - (Number(item.procured) || 0), 0),
      Rate: Number(item.rate) || 0,
      Amount: Number(item.cost) || 0,
      Status: item.status || "",
      Vendor: item.vendor || "",
    })),
  );
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "BOQ");
  XLSX.writeFile(book, fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`);
}

export async function parseBoqFile(file) {
  const buffer = await file.arrayBuffer();
  const name = (file.name || "").toLowerCase();
  const type = file.type || "";
  const bytes = new Uint8Array(buffer);
  const isPdf = name.endsWith(".pdf") || type === "application/pdf" || (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46);
  let grid = [];
  let text = "";
  if (isPdf) {
    const parsed = await pdfToGrid(buffer);
    grid = parsed.grid;
    text = parsed.text;
    if (!text.trim()) {
      throw new Error("This PDF has no selectable text (it looks like a scan). Export it to Excel or a text PDF, then import again.");
    }
  } else if (/\.(xlsx|xls|ods)$/.test(name) || type.includes("spreadsheet") || type.includes("excel")) {
    grid = gridFromOffice(buffer);
  } else {
    text = decode(buffer);
    grid = parseCsvText(text);
    if (grid.every((row) => row.length <= 1) && (name.endsWith(".xlsx") || name.endsWith(".xls"))) {
      grid = gridFromOffice(buffer);
    }
  }
  const blocked = assembleBoqBlocks(grid);
  const fromGrid = gridToBoqItems(grid);
  const fromLoose = looseBoqFromText(text || grid.map((row) => row.join("  ")).join("\n"));
  const items = uniqueItems(blocked.length >= 3 ? blocked : [...blocked, ...fromGrid, ...fromLoose]);
  if (!items.length) {
    throw new Error("No BOQ rows found. Use a PDF, Excel or CSV with Item Code, Description, Unit, Qty and Rate.");
  }
  return items;
}
