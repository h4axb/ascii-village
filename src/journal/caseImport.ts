// Reads the portfolio research spreadsheet (.xlsx) in the browser: the sheets
// Germany, Korea and USA with the columns Company, URL, Case Study Title,
// Analyze and Product Category. The rows go to the journal's database only;
// they are not part of the code.
import { CASE_COUNTRIES, blankCase } from './caseData';
import type { CaseStudy } from './types';

// an .xlsx is a zip: its files by name, unpacked when asked for
async function unzip(file: Blob): Promise<(name: string) => Promise<string | null>> {
  const buf = await file.arrayBuffer();
  const v = new DataView(buf);
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not an .xlsx file');
  const at = new Map<string, { offset: number; size: number; method: number }>();
  for (let i = 0, p = v.getUint32(end + 16, true); i < v.getUint16(end + 10, true); i++) {
    const nameLen = v.getUint16(p + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nameLen));
    at.set(name, { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), offset: v.getUint32(p + 42, true) });
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async (name) => {
    const f = at.get(name);
    if (!f) return null;
    const start = f.offset + 30 + v.getUint16(f.offset + 26, true) + v.getUint16(f.offset + 28, true);
    const data = new Blob([new Uint8Array(buf, start, f.size)]);
    return f.method === 0 ? data.text() : new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}

const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml');
const all = (n: Document | Element, tag: string) => [...n.getElementsByTagNameNS('*', tag)];
// a cell's text; the phonetic hints of Korean text (rPh) are not part of it
const textOf = (n: Element) =>
  all(n, 't')
    .filter((t) => (t.parentNode as Element).localName !== 'rPh')
    .map((t) => t.textContent)
    .join('');

export async function readCases(file: Blob): Promise<CaseStudy[]> {
  const read = await unzip(file);
  const need = async (name: string) => {
    const s = await read(name);
    if (s === null) throw new Error('not an .xlsx file');
    return xml(s);
  };
  const strings = all(xml((await read('xl/sharedStrings.xml')) ?? '<sst/>'), 'si').map(textOf);
  const targets = new Map(all(await need('xl/_rels/workbook.xml.rels'), 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target') ?? '']));
  const sheets = new Map(all(await need('xl/workbook.xml'), 'sheet').map((s) => [s.getAttribute('name'), targets.get(s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')) ?? '']));
  const out: CaseStudy[] = [];
  for (const [n, country] of CASE_COUNTRIES.entries()) {
    const target = sheets.get(country);
    if (!target) throw new Error(`the sheet “${country}” is missing`);
    const rows = all(await need(target.startsWith('/') ? target.slice(1) : `xl/${target}`), 'row').map((r) => {
      const cells: Record<string, string> = {};
      for (const c of all(r, 'c')) {
        const type = c.getAttribute('t');
        const val = all(c, 'v')[0]?.textContent ?? '';
        const text = type === 's' ? strings[Number(val)] : type === 'inlineStr' ? textOf(c) : type === 'e' ? '' : val;
        if (text?.trim()) cells[(c.getAttribute('r') ?? '').replace(/\d+/g, '')] = text.trim();
      }
      return { nr: Number(r.getAttribute('r')), cells };
    });
    const head = rows.findIndex((r) => Object.values(r.cells).includes('Company') && Object.values(r.cells).includes('URL'));
    // the first column with that heading: the lists beside the table repeat some
    const col = (name: string) => Object.entries(rows[head]?.cells ?? {}).find(([, v]) => v === name)?.[0] ?? '';
    const [company, url, title, analyze, category] = ['Company', 'URL', 'Case Study Title (input)', 'Analyze', 'Product Category'].map(col);
    if (!company || !url || !title) throw new Error(`the sheet “${country}” has no columns Company, URL and Case Study Title`);
    for (const { nr, cells } of rows.slice(head + 1)) {
      if (!cells[company] && !cells[url] && !cells[title]) continue;
      out.push({
        ...blankCase(`${country}-${nr}`, country, n * 10_000 + nr),
        company: cells[company] ?? '',
        title: cells[title] ?? '',
        url: cells[url] ?? '',
        category: cells[category] ?? '',
        shortlist: /^(yes|true|1)$/i.test(cells[analyze] ?? ''),
      });
    }
  }
  if (!out.length) throw new Error('no case studies found');
  return out;
}
