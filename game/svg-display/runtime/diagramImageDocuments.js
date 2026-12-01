// Presentation transport only. Source SVG coordinates/text/IDs stay untouched.
export function splitImageDocuments(svg, allowed) {
  if (!svg || !allowed(svg)) return [];
  const parts = []; let depth = 0, start = -1, end = 0;
  for (const m of svg.matchAll(/<\/?svg\b[^>]*>/gi)) {
    const closing = /^<\//.test(m[0]), self = /\/>$/.test(m[0]);
    if (!closing) {
      if (depth === 0) { if (svg.slice(end, m.index).trim()) return []; start = m.index; }
      if (!self) depth++;
      else if (depth === 0) { end = m.index + m[0].length; parts.push(svg.slice(start, end)); }
    } else {
      if (--depth < 0) return [];
      if (depth === 0) { end = m.index + m[0].length; parts.push(svg.slice(start, end)); }
    }
  }
  if (depth !== 0 || !parts.length || svg.slice(end).trim()) return [];
  const documents = parts.map(part => /\bxmlns\s*=/.test(part) ? part : part.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"'));
  return documents.every(allowed) ? documents : [];
}
