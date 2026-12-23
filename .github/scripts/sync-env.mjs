#!/usr/bin/env node

const TARGET = process.env.TARGET;

async function syncRender() {
  const apiKey = process.env.RENDER_API_KEY;
  const serviceId = process.env.RENDER_SERVICE_ID;
  if (!apiKey || !serviceId) {
    console.log('  → Skipped Render: missing RENDER_API_KEY or RENDER_SERVICE_ID');
    return;
  }

  const vars = [];
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith('ENV_RENDER_')) {
      vars.push({ key: key.replace('ENV_RENDER_', ''), value });
    }
  }
  if (!vars.length) { console.log('  → No ENV_RENDER_* variables to sync'); return; }

  console.log(`  Syncing ${vars.length} env var(s) to Render...`);
  const res = await fetch(`https://api.render.com/v1/services/${serviceId}/env-vars`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ envVars: vars }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Render API error (${res.status}): ${text}`);
  }
  console.log('  ✅ Render env vars updated successfully');
}

async function syncVercel() {
  const token = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_ORG_ID;
  if (!token || !projectId) {
    console.log('  → Skipped Vercel: missing VERCEL_TOKEN or VERCEL_PROJECT_ID');
    return;
  }

  const vars = [];
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith('ENV_VERCEL_')) {
      vars.push({ key: key.replace('ENV_VERCEL_', ''), value });
    }
  }
  if (!vars.length) { console.log('  → No ENV_VERCEL_* variables to sync'); return; }

  const qs = teamId ? `?teamId=${teamId}` : '';
  const base = `https://api.vercel.com/v10/projects/${projectId}/env`;

  // 1. Fetch existing env vars (to know which ones to delete)
  console.log('  Fetching existing Vercel env vars...');
  const listRes = await fetch(base + qs, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!listRes.ok) {
    const text = await listRes.text();
    throw new Error(`Vercel list API error (${listRes.status}): ${text}`);
  }

  const { envs: existing } = await listRes.json();
  const existingByKey = {};
  for (const e of existing) {
    if (e.target?.includes('production')) {
      existingByKey[e.key] = e.id;
    }
  }

  // 2. Delete old + create new
  console.log(`  Syncing ${vars.length} env var(s) to Vercel...`);

  for (const { key, value } of vars) {
    // Delete if exists (production target)
    if (existingByKey[key]) {
      const delRes = await fetch(`${base}/${existingByKey[key]}${qs}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!delRes.ok) {
        console.warn(`  ⚠️  ${key}: failed to delete old var, skipping`);
        continue;
      }
    }

    // Create new
    const body = {
      type: 'encrypted',
      key,
      value,
      target: ['production'],
    };

    const createRes = await fetch(base + qs, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!createRes.ok) {
      const text = await createRes.text();
      console.warn(`  ⚠️  ${key}: create failed (${createRes.status}) — ${text.trim()}`);
    } else {
      console.log(`  ✅ ${key}`);
    }
  }
}

async function main() {
  // Render's PUT replaces the whole list, so an unset secret would wipe the live value.
  if (!process.env.ENV_RENDER_SERVER_API_KEY) {
    throw new Error('SERVER_API_KEY secret is not set: syncing now would break every premium page');
  }

  console.log('\n  ── Environment Variable Sync ──\n');

  if (TARGET === 'backend' || TARGET === 'both') {
    console.log('  [Render]');
    await syncRender();
    console.log();
  }
  if (TARGET === 'frontend' || TARGET === 'both') {
    console.log('  [Vercel]');
    await syncVercel();
    console.log();
  }

  console.log('  Done.');
}

main().catch((err) => {
  console.error(`\n  ❌ Sync failed: ${err.message}`);
  process.exit(1);
});
