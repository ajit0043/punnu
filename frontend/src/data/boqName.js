export function shortBoqName(text, limit = 48) {
  let value = String(text || "").replace(/\s+/g, " ").trim();
  if (!value) return "";
  value = value
    .replace(/^supply,\s*installation,\s*testing\s*(?:and|&)\s*commissioning of\s+/i, "SITC of ")
    .replace(/^supplying and laying of\s+/i, "Laying of ")
    .replace(/^supply and laying of\s+/i, "Laying of ")
    .replace(/^installation,\s*testing\s*(?:and|&)\s*commissioning of\s+/i, "ITC of ")
    .replace(/^design,\s*fabrication,\s*supply,\s*installation,\s*testing and commissioning of\s+/i, "SITC of ")
    .replace(/^supplying and making\s+/i, "")
    .replace(/^supply of\s+/i, "");
  value = value.split(/\b(?:including|as per|complete as|conforming to|suitable for|etc\.?|with required|mentioned in)\b/i)[0].trim();
  const comma = value.split(",")[0].trim();
  if (comma.length >= 28 && comma.length <= limit) value = comma;
  value = value.replace(/[ ,;:-]+$/g, "").trim();
  if (value.length <= limit) return value;
  const cut = value.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return (space > 24 ? cut.slice(0, space) : cut).trim();
}
