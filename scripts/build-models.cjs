#!/usr/bin/env node
// Run with Node 18+: node scripts/build-models.cjs [all|hero|grange|terrain|land_use|trees|furniture|barriers|imagery]
// Downloads each successful build into models/ and updates the URL manifest. Builds are submitted sequentially.
const fs = require('node:fs');
const path = require('node:path');
const { MAQUETTE_KEY } = require('./auth.js');
const manifestPath = path.join(__dirname, '../src/content/model-urls.json');
const API = 'https://api.flatwriter.com/maquette/v1';
const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${MAQUETTE_KEY}` };
const polygon = (ring) => ({ type: 'Polygon', coordinates: [ring] });
// Exact geometry from the existing hero's CDN build.json.
const hero = polygon([[-79.3844,43.649],[-79.37835,43.65035],[-79.37685,43.64705],[-79.38285,43.64545],[-79.3844,43.649]]);
// A roughly 259 m square centred on the original LARGE outline's bounding box;
// its side is half that box's longer (north-south) dimension.
const grange = polygon([[-79.393374,43.650815],[-79.390153,43.650815],[-79.390153,43.653145],[-79.393374,43.653145],[-79.393374,43.650815]]);
const builds = {
  hero: { name: 'landing-financial-district', outline: hero },
  grange: { name: 'landing-large', outline: grange },
  terrain: { name: 'landing-terrain', outline: grange, layers: { terrain: { max_error: 0.1 } } },
  land_use: { name: 'landing-land-use', outline: grange, layers: { land_use: { max_error: 0.1 } } },
  trees: { name: 'landing-trees', outline: grange, layers: { trees: true, canopy: true }, tree_lod: 1 },
  furniture: { name: 'landing-furniture', outline: grange, layers: { furniture: true } },
  barriers: { name: 'landing-barriers', outline: grange, layers: { barriers: true, infrastructure: true } },
  imagery: { name: 'landing-imagery', outline: grange, layers: { land_use: true, imagery: true } },
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function request(path, options = {}) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(`${API}${path}`, { ...options, headers, signal: AbortSignal.timeout(30000) });
    if ((response.status === 429 || response.status === 503) && attempt < 4) {
      const seconds = Number(response.headers.get('retry-after')) || 5;
      console.error(`API ${response.status}; retrying in ${seconds}s`);
      await sleep(seconds * 1000);
      continue;
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`API ${response.status}: ${data.error || response.statusText}`);
    return data;
  }
}
async function main() {
  const selection = process.argv[2] || 'all';
  if (process.argv.length > 3 || (selection !== 'all' && !Object.hasOwn(builds, selection))) {
    throw new Error(`Usage: node scripts/build-models.cjs [all|${Object.keys(builds).join('|')}]`);
  }
  const urls = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const results = {};
  for (const [key, config] of Object.entries(builds)) {
    if (selection !== 'all' && selection !== key) continue;
    const { tree_lod, ...body } = config;
    body.formats = { glb: { compression: 'meshopt', ...(tree_lod == null ? {} : { tree_lod }) } };
    console.error(`Starting ${key}...`);
    let build = await request('/builds', { method: 'POST', body: JSON.stringify(body) });
    if (!build.id) throw new Error(`${key}: API returned no build id`);
    const deadline = Date.now() + 20 * 60 * 1000;
    while (build.status === 'queued' || build.status === 'building') {
      if (Date.now() > deadline) throw new Error(`${key}: timed out waiting for ${build.id}`);
      await sleep(1000);
      build = await request(`/builds/${encodeURIComponent(build.id)}`);
    }
    if (build.status !== 'ready' || !build.files?.glb?.href) throw new Error(`${key}: ${build.error || `unexpected status ${build.status} or missing GLB`}`);
    results[key] = { glb: build.files.glb.href, ...(build.files.geotiff?.href ? { geotiff: build.files.geotiff.href } : {}), index: build.index };
    const response = await fetch(build.files.glb.href, { signal: AbortSignal.timeout(120000) });
    if (!response.ok) throw new Error(`${key}: GLB download failed (${response.status})`);
    const modelDir = path.join(__dirname, '../models');
    fs.mkdirSync(modelDir, { recursive: true });
    fs.writeFileSync(path.join(modelDir, `${config.name}.glb`), Buffer.from(await response.arrayBuffer()));
    // URLs are resolved relative to src/libs/city.js by createCity.
    urls[key] = `../../models/${config.name}.glb`;
    const temporary = `${manifestPath}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(temporary, `${JSON.stringify(urls, null, 2)}\n`);
      fs.renameSync(temporary, manifestPath);
    } finally {
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
    console.error(`${key}: ${results[key].glb}`);
  }
  console.log(JSON.stringify(results, null, 2));
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
