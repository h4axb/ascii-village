// Craft Lab, logic B: the LLM draws a constrained SVG, code checks it and asks
// for one repair (proposals §3 B). The part list and colours come from the shared
// interpreter, so the drawing only decides shapes; the S2 renderer does the look.
import { chatJSON, type CallStat } from './api';
import { describeIntent, type Intent } from './intent';
import { sanitizeSvg, rasterSvg, coverage } from '../craft/svgDraw';
import type { Img } from '../glyph/bake';

const SYSTEM = `You draw ONE object for a cozy pixel-art island game as a small SVG. It is turned into glyph art afterwards, so only big, clear shapes count.
Reply with JSON only: {"svg": the SVG markup}
The SVG:
- <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">, transparent background (no background rect), the object centred and filling most of the box.
- Side view like a game sprite, cute chibi proportions (big head / big main body), a bold readable silhouette.
- Draw exactly the given parts, each as one <g> with its fill colour; flat colours, no outlines, no black, no gradients, no text.
- Use only <g>, <path>, <rect>, <circle>, <ellipse>, <polygon>, <polyline>, <line>. At most 40 shapes.`;

export interface BResult {
  img: Img;
  svg: string;
  stats: CallStat[];
  checks: { coverage: number; repaired: boolean; problems: string[] };
}

export async function drawVector(model: string, it: Intent): Promise<BResult> {
  const stats: CallStat[] = [];
  const ask = async (extra: string) => {
    const r = await chatJSON<{ svg?: string }>(
      extra ? 'B repair' : 'B draw',
      model,
      [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: `Draw: ${describeIntent(it)} It is about ${it.aspect.toFixed(1)} times as wide as tall.${extra}` },
      ],
      { temperature: 0.5, maxTokens: 3000, timeoutMs: 60000 },
    );
    stats.push(r.stat);
    return sanitizeSvg(String(r.data.svg ?? ''));
  };
  const problemsOf = async (svg: string | null): Promise<{ img: Img | null; problems: string[]; cov: number }> => {
    if (!svg) return { img: null, problems: ['no usable SVG'], cov: 0 };
    const img = await rasterSvg(svg, 256);
    const cov = coverage(img);
    const problems: string[] = [];
    if (cov < 0.08) problems.push(`it covers only ${(cov * 100).toFixed(0)} % of the box (draw it bigger)`);
    if (cov > 0.85) problems.push('it fills the whole box (leave a transparent background)');
    return { img, problems, cov };
  };
  let svg = await ask('');
  let p = await problemsOf(svg);
  let repaired = false;
  if (p.problems.length) {
    repaired = true;
    svg = await ask(`\nYour previous drawing had problems: ${p.problems.join('; ')}. Fix exactly that.`);
    p = await problemsOf(svg);
  }
  if (!p.img || !svg) throw new Error(p.problems.join('; ') || 'no drawing');
  return { img: p.img, svg, stats, checks: { coverage: p.cov, repaired, problems: p.problems } };
}
