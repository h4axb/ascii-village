// Exports the case studies: as an .xlsx file that Google Sheets and Excel open
// (a sheet per country and the ASCIIA BAY Insights, with the colours and links
// of the original spreadsheet), and as a table for the browser's "Save as PDF".
// Always everything, whatever the page is filtered to.
import { CASE_COUNTRIES, KINDS, PRODUCT_CATEGORIES, insightColor, isFilled, productColor, titleOf, toUrl } from './caseData';
import { shotUrl } from './caseParts';
import type { CaseInsight, CasePoint, CaseStudy } from './types';

const INSIGHTS = 'ASCIIA BAY Insights';
const HEAD = ['Company', 'Case Study', 'Shortlist', 'Favorite', 'Product Category', 'URL'];
const HEAD_INSIGHTS = ['Company', 'Case Study', 'Category', 'Essence', 'Strengths', 'Weaknesses', 'Takeaway for ASCIIA BAY'];
const name = () => `Case studies ${new Date().toLocaleDateString('sv')}`; // sv: 2026-12-26

const insightRows = (list: CaseStudy[]) => list.flatMap((c) => c.insights.filter(isFilled).map((i) => ({ c, i })));
const pointsOf = (i: CaseInsight, kind: CasePoint['kind']) => i.points.filter((p) => p.kind === kind);

const esc = (s: string) =>
  s
    // characters XML does not allow, e.g. from a pasted title
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]!);

// ---- .xlsx ----
interface Cell {
  text: string;
  style?: number;
  link?: string;
}
interface Sheet {
  name: string;
  widths: number[];
  rows: Cell[][];
}
// the cell styles, by their place in styles.xml
const PLAIN = 0;
const HEADER = 1;
const LINK = 2;
const YES = 3;
const FILL = 4; // + the category's place in FILLS
const FILLS = PRODUCT_CATEGORIES.map((c) => productColor(c.name)); // both category lists share these colours
const fillOf = (color?: string) => (color ? FILL + FILLS.indexOf(color) : PLAIN);

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006';
const letter = (i: number) => String.fromCharCode(65 + i);

function stylesXml() {
  const solid = (c: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c.slice(1).toUpperCase()}"/><bgColor indexed="64"/></patternFill></fill>`;
  const font = (extra = '', color = 'FF1D1D1B') => `<font>${extra}<sz val="10"/><color rgb="${color}"/><name val="Inter"/></font>`;
  const xf = (fontId: number, fill: number) => `<xf numFmtId="0" fontId="${fontId}" fillId="${fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;
  return `${XML}<styleSheet xmlns="${MAIN}"><fonts count="4">${font()}${font('<b/>')}${font('<u/>')}${font('<b/>', 'FF304D30')}</fonts><fills count="${FILLS.length + 4}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${solid('#f5f4f0')}${solid('#cbe3ba')}${FILLS.map(solid).join('')}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${FILLS.length + 4}">${xf(0, 0)}${xf(1, 2)}${xf(2, 0)}${xf(3, 3)}${FILLS.map((_, i) => xf(0, i + 4)).join('')}</cellXfs></styleSheet>`;
}

function sheetXml(s: Sheet) {
  const links: string[] = [];
  const rows = s.rows.map((cells, r) => {
    const xml = cells.map((c, i) => {
      const at = `${letter(i)}${r + 1}`;
      if (c.link) links.push(`${at}\n${c.link}`);
      return c.text ? `<c r="${at}" s="${c.style ?? PLAIN}" t="inlineStr"><is><t xml:space="preserve">${esc(c.text.slice(0, 32_000))}</t></is></c>` : `<c r="${at}" s="${c.style ?? PLAIN}"/>`;
    });
    return `<row r="${r + 1}">${xml.join('')}</row>`;
  });
  const hyper = links.map((l, i) => `<hyperlink ref="${l.split('\n')[0]}" r:id="rId${i + 1}"/>`).join('');
  return {
    xml: `${XML}<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData><autoFilter ref="A1:${letter(s.widths.length - 1)}${s.rows.length}"/>${hyper && `<hyperlinks>${hyper}</hyperlinks>`}</worksheet>`,
    rels: `${XML}<Relationships xmlns="${PKG}/relationships">${links.map((l, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/hyperlink" Target="${esc(l.split('\n')[1])}" TargetMode="External"/>`).join('')}</Relationships>`,
  };
}

function crc32(data: Uint8Array) {
  let c = ~0;
  for (const b of data) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}
// a zip of text files, not compressed
function zip(files: [string, string][]): Blob {
  const parts: BlobPart[] = [];
  const central: BlobPart[] = [];
  let at = 0;
  let size = 0;
  const num = (...xs: [number, 2 | 4][]) => {
    const v = new DataView(new ArrayBuffer(xs.reduce((n, x) => n + x[1], 0)));
    let p = 0;
    for (const [x, len] of xs) {
      if (len === 2) v.setUint16(p, x, true);
      else v.setUint32(p, x, true);
      p += len;
    }
    return v.buffer;
  };
  for (const [path, text] of files) {
    const file = new TextEncoder().encode(path);
    const data = new TextEncoder().encode(text);
    // version, UTF-8 names, stored, time, date (1 Jan 1980), checksum, sizes, name length, no extra field
    const meta = num([20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [file.length, 2], [0, 2]);
    parts.push(num([0x04034b50, 4]), meta, file, data);
    central.push(num([0x02014b50, 4], [20, 2]), meta, num([0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), file);
    at += 30 + file.length + data.length;
    size += 46 + file.length;
  }
  return new Blob([...parts, ...central, num([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export function casesXlsx(list: CaseStudy[], favorites: string[]): Blob {
  const header = (xs: string[]): Cell[] => xs.map((text) => ({ text, style: HEADER }));
  const company = (c: CaseStudy): Cell => ({ text: c.company, style: fillOf(productColor(c.category)) });
  const study = (c: CaseStudy): Cell => (toUrl(c.url) ? { text: c.title || c.url, style: LINK, link: toUrl(c.url) } : { text: c.title });
  const points = (i: CaseInsight, kind: CasePoint['kind']): Cell => ({
    text: pointsOf(i, kind)
      .map((p) => [p.text || (p.file ? 'Screenshot' : ''), p.url].filter(Boolean).join('\n'))
      .join('\n\n'),
  });
  const sheets: Sheet[] = [
    ...CASE_COUNTRIES.map((country) => ({
      name: country,
      widths: [26, 70, 11, 11, 38, 60],
      rows: [
        header(HEAD),
        ...list
          .filter((c) => c.country === country)
          .map((c): Cell[] => [company(c), study(c), c.shortlist ? { text: 'Yes', style: YES } : { text: '' }, { text: favorites.includes(c.company) ? '♥' : '' }, { text: c.category }, { text: c.url }]),
      ],
    })),
    {
      name: INSIGHTS,
      widths: [26, 44, 24, 40, 50, 50, 50],
      rows: [header(HEAD_INSIGHTS), ...insightRows(list).map(({ c, i }): Cell[] => [company(c), study(c), { text: i.category, style: fillOf(insightColor(i.category)) }, { text: i.essence }, points(i, 'strength'), points(i, 'weakness'), { text: i.takeaway }])],
    },
  ];
  const xml = sheets.map(sheetXml);
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zip([
    ['[Content_Types].xml', `${XML}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${s.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${PKG}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', stylesXml()],
    ...xml.flatMap((s, i): [string, string][] => [
      [`xl/worksheets/sheet${i + 1}.xml`, s.xml],
      [`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, s.rels],
    ]),
  ]);
}

export function downloadSheet(list: CaseStudy[], favorites: string[]) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(casesXlsx(list, favorites));
  a.download = `${name()}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

// ---- PDF ----
const PRINT_CSS = `
.cs-print { display: none; }
@media print {
  @page { size: A4 landscape; margin: 12mm; }
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body > :not(.cs-print) { display: none !important; }
  .cs-print { display: block; font: 8.5pt/1.4 Inter, system-ui, sans-serif; color: #1d1d1b; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .cs-print h2 { margin: 0 0 3mm; font-size: 14pt; font-weight: 600; }
  .cs-print section + section { break-before: page; }
  .cs-print table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  .cs-print th { padding: 0 3mm 1.5mm 0; border-bottom: 0.3mm solid #1d1d1b; color: #6b6b66; font-weight: 400; text-align: left; }
  .cs-print td { padding: 1.4mm 3mm 1.4mm 0; border-bottom: 0.2mm solid #e4e3de; vertical-align: top; overflow-wrap: anywhere; }
  .cs-print tr { break-inside: avoid; }
  .cs-print a { color: inherit; }
  .cs-print mark { padding: 0.3mm 1.6mm; border-radius: 1mm; color: inherit; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
  .cs-print p { margin: 0; }
  .cs-print p + p { margin-top: 2mm; }
  .cs-print img { display: block; max-width: 100%; max-height: 38mm; margin-bottom: 1mm; border: 0.2mm solid #e4e3de; }
}`;

// a screenshot at the size the table needs, so the PDF stays small
async function smallShot(file: string): Promise<string> {
  const img = new Image();
  img.src = await shotUrl(file);
  await img.decode();
  const k = Math.min(1, 700 / img.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function printCases(list: CaseStudy[], favorites: string[]) {
  const rows = insightRows(list);
  const shots = new Map<string, string>();
  for (const p of rows.flatMap(({ i }) => i.points)) if (p.file) shots.set(p.file, await smallShot(p.file).catch(() => ''));
  const mark = (text: string, color?: string) => (text ? `<mark style="background:${color ?? '#f5f4f0'}">${esc(text)}</mark>` : '');
  const study = (c: CaseStudy) => {
    const url = toUrl(c.url);
    const t = titleOf(c).text;
    return url ? `<a href="${esc(url)}">${esc(t || url)}</a>` : esc(t);
  };
  const point = (p: CasePoint) => `<p>${p.file ? (shots.get(p.file) ? `<img src="${shots.get(p.file)}" alt="Screenshot">` : 'Screenshot not available ') : ''}${esc(p.text)}${p.url ? ` <a href="${esc(p.url)}">Link</a>` : ''}</p>`;
  const table = (title: string, head: [string, number][], body: string[][]) =>
    `<section><h2>${title}</h2><table><colgroup>${head.map(([, w]) => `<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${head.map(([h]) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((d) => `<td>${d}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
  const html = [
    ...CASE_COUNTRIES.map((country) => ({ country, cases: list.filter((c) => c.country === country) }))
      .filter((x) => x.cases.length)
      .map((x) =>
        table(
          x.country,
          [['Company', 19], ['Case Study', 46], ['Shortlist', 7], ['Favorite', 7], ['Product Category', 21]],
          x.cases.map((c) => [mark(c.company, productColor(c.category)), study(c), c.shortlist ? '✓' : '', favorites.includes(c.company) ? '♥' : '', esc(c.category)]),
        ),
      ),
    ...(rows.length
      ? [
          table(
            INSIGHTS,
            [['Case Study', 16], ['Category', 12], ['Essence', 14], [`${KINDS[0].label}s`, 21], ['Weaknesses', 21], ['Takeaway for ASCIIA BAY', 16]],
            rows.map(({ c, i }) => [`<p>${mark(c.company, productColor(c.category))}</p><p>${study(c)}</p>`, mark(i.category, insightColor(i.category)), esc(i.essence), pointsOf(i, 'strength').map(point).join(''), pointsOf(i, 'weakness').map(point).join(''), esc(i.takeaway)]),
          ),
        ]
      : []),
  ].join('');
  document.querySelector('.cs-print')?.remove();
  const root = document.createElement('div');
  root.className = 'cs-print';
  root.innerHTML = `<style>${PRINT_CSS}</style>${html}`;
  document.body.append(root);
  await Promise.all([...root.querySelectorAll('img')].map((i) => i.decode().catch(() => undefined)));
  // the title is the name the browser suggests for the PDF
  const title = document.title;
  window.addEventListener(
    'afterprint',
    () => {
      document.title = title;
      root.remove();
    },
    { once: true },
  );
  document.title = name();
  window.print();
}
