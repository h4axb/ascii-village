// Writes memory.md: every commit of the project, newest first, grouped by day,
// with time, short hash, title and (for a merged pull request) which one.
// Run after every push (CLAUDE.md "memory.md"):
//
//   node scripts/update-memory.mjs
//
// The list comes straight from git, so it never drifts from the history.
// Commits that only update memory.md itself are left out.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEP = '\u001f';
const raw = execFileSync(
  'git',
  ['log', '--date=format-local:%Y-%m-%d' + SEP + '%H:%M', `--format=%ad${SEP}%h${SEP}%P${SEP}%s${SEP}%b%x1e`, 'HEAD'],
  { cwd: root, encoding: 'utf-8', env: { ...process.env, TZ: 'UTC' }, maxBuffer: 64 << 20 },
);

const rows = [];
for (const rec of raw.split('\u001e')) {
  const s = rec.replace(/^\n+/, '');
  if (!s.trim()) continue;
  const [day, time, hash, parents, subject, body = ''] = s.split(SEP);
  if (/^Memory:/.test(subject)) continue;
  const merge = parents.trim().split(' ').length > 1;
  const pr = subject.match(/^Merge pull request #(\d+) from ([^\s]+)/);
  // branch merges (main into a work branch) carry no change of their own
  if (merge && !pr) continue;
  // the first line of the body says a bit more, when the title is short
  const more = body
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !/^(Co-Authored-By|Claude-Session|Signed-off-by):/i.test(l));
  rows.push({ day, time, hash, subject, pr, more: merge ? (more ?? '') : '' });
}

const esc = (t) => t.replace(/\|/g, '\\|');
const byDay = new Map();
for (const r of rows) byDay.set(r.day, [...(byDay.get(r.day) ?? []), r]);

let md = `# memory.md: every change, briefly

All commits of the project, newest first, grouped by day (times in UTC).
Merged pull requests are marked **PR**. Generated from git by
\`node scripts/update-memory.mjs\` and refreshed after every push, so it
always matches the history: to go back to any state, use its hash
(\`git show <hash>\`, \`git checkout <hash> -- <file>\`).

${rows.filter((r) => !r.pr).length} commits, ${rows.filter((r) => r.pr).length} merged pull requests, ${byDay.size} days.
`;
for (const [day, list] of byDay) {
  md += `\n## ${day}\n\n| Time | Commit | Change |\n|---|---|---|\n`;
  for (const r of list) {
    const what = r.pr ? `**PR #${r.pr[1]}** merged (${esc(r.pr[2])})${r.more ? `: ${esc(r.more)}` : ''}` : esc(r.subject);
    md += `| ${r.time} | \`${r.hash}\` | ${what} |\n`;
  }
}
writeFileSync(path.join(root, 'memory.md'), md);
console.log(`memory.md: ${rows.length} entries`);
