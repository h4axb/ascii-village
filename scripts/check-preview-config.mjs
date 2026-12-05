#!/usr/bin/env node
// Fail-closed check before every Worker Preview deploy (the dashboard's
// Previews deploy command runs it right before `npx wrangler preview`; see
// docs/Preview-Deploy.md). Exits 1, so nothing is deployed, when:
//
//   - wrangler.jsonc has no `previews` block (an outdated branch: merge main)
//   - anything still says <REPLACE_ME>
//   - the Preview isn't marked DEPLOY_ENV=preview (the Worker then wouldn't
//     drop the AI / Zotero keys, worker/index.ts)
//   - a Preview binding points at a production resource (same database id or
//     name, KV id, R2 bucket, …) or has no resource id at all
//   - a Preview var looks like a secret (secrets go in the Preview base
//     config, never in the repository)
//   - a VITE_* build variable looks like a secret (Vite writes VITE_* values
//     into the public JavaScript), or a secret-looking build variable's value
//     turns up in the built files (dist/)
//
// Reads the config with Wrangler's own parser, so JSONC comments are fine.
// Usage: node scripts/check-preview-config.mjs [--config wrangler.jsonc] [--dist dist]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const configPath = arg('--config', 'wrangler.jsonc');
const distDir = arg('--dist', 'dist');

const errors = [];
const fail = (msg) => errors.push(msg);

if (!existsSync(configPath)) {
  console.error(`✖ ${configPath} not found.`);
  process.exit(1);
}
const { experimental_readRawConfig } = await import('wrangler');
const { rawConfig: config } = experimental_readRawConfig({ config: configPath });
const previews = config.previews;

// ---- the previews block ------------------------------------------------------
if (!previews || typeof previews !== 'object') {
  fail('wrangler.jsonc has no `previews` block. This branch predates the Worker Previews config: merge main into it.');
} else {
  if (JSON.stringify(config).includes('<REPLACE_ME>')) fail('wrangler.jsonc still contains <REPLACE_ME>. Replace it with a Preview-safe value.');
  if (previews.vars?.DEPLOY_ENV !== 'preview') fail('previews.vars.DEPLOY_ENV must be "preview" (worker/index.ts drops the production keys on it).');

  const SECRET_NAME = /KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|crafting/i;
  for (const name of Object.keys(previews.vars ?? {})) {
    if (SECRET_NAME.test(name)) fail(`previews.vars.${name} looks like a secret. Put it in the Preview base config (npx wrangler preview base-config secret put ${name}), not in the repository.`);
  }

  // binding kinds that point at a stored resource, and the fields naming it
  const RESOURCE_FIELDS = {
    d1_databases: ['database_id', 'database_name'],
    kv_namespaces: ['id'],
    r2_buckets: ['bucket_name'],
    vectorize: ['index_name'],
    hyperdrive: ['id'],
    analytics_engine_datasets: ['dataset'],
  };
  const REQUIRED_FIELD = { d1_databases: 'database_id', kv_namespaces: 'id', r2_buckets: 'bucket_name', vectorize: 'index_name', hyperdrive: 'id' };
  const production = new Set();
  for (const [kind, fields] of Object.entries(RESOURCE_FIELDS)) {
    for (const b of config[kind] ?? []) for (const f of fields) if (b[f]) production.add(`${f}:${b[f]}`);
  }
  for (const [kind, fields] of Object.entries(RESOURCE_FIELDS)) {
    for (const b of previews[kind] ?? []) {
      for (const f of fields) {
        if (b[f] && production.has(`${f}:${b[f]}`)) fail(`previews.${kind} "${b.binding}" uses production's ${f} (${b[f]}). Previews need their own test resource.`);
      }
      const req = REQUIRED_FIELD[kind];
      if (req && !b[req]) {
        const hint = kind === 'd1_databases' ? ` Create it once (npx wrangler d1 create ${b.database_name ?? '<name>'}) and paste the printed database_id into previews.d1_databases.` : '';
        fail(`previews.${kind} "${b.binding}" has no ${req}.${hint}`);
      }
    }
  }
}

// ---- nothing private in the client bundle ------------------------------------
const SECRET_ENV = /KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i;
for (const [name, value] of Object.entries(process.env)) {
  if (name.startsWith('VITE_') && SECRET_ENV.test(name) && value) {
    fail(`Build variable ${name} is set: Vite writes VITE_* values into the public JavaScript. Remove it from the Preview build variables.`);
  }
}
const secretValues = Object.entries(process.env)
  .filter(([name, value]) => SECRET_ENV.test(name) && value && value.length >= 12)
  .map(([name, value]) => [name, value]);
if (secretValues.length > 0 && existsSync(distDir)) {
  const walk = (dir) =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
  for (const file of walk(distDir).filter((p) => /\.(js|mjs|html|json|map|css)$/.test(p))) {
    const text = readFileSync(file, 'utf8');
    for (const [name] of secretValues.filter(([, v]) => text.includes(v))) fail(`The value of ${name} appears in ${file}: a private key would ship to the browser.`);
  }
}

if (errors.length > 0) {
  console.error('✖ Preview deploy stopped (scripts/check-preview-config.mjs):');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('✔ Preview config is isolated from production: deploying the Preview.');
