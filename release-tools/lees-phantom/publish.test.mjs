import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missingReleaseAssets, waitForCreatedRelease } from './publish.mjs';

const manifest = { file: 'release-manifest.json', size: 12, digest: 'sha256:manifest' };
const archive = { file: 'update.app.tar.gz', size: 24, digest: 'sha256:archive' };
const expected = new Map([[manifest.file, manifest], [archive.file, archive]]);
const uploaded = asset => ({ name: asset.file, size: asset.size, digest: asset.digest, state: 'uploaded' });

test('a partial draft only needs the remaining verified assets', () => {
  assert.deepEqual(missingReleaseAssets({ draft: true, assets: [uploaded(manifest)] }, expected), [archive.file]);
});

test('an already published release must match the entire verified asset set', () => {
  assert.deepEqual(missingReleaseAssets({ draft: false, assets: [uploaded(manifest), uploaded(archive)] }, expected), []);
  assert.throws(() => missingReleaseAssets({ draft: false, assets: [uploaded(manifest)] }, expected), /missing verified assets/);
  assert.throws(() => missingReleaseAssets({ draft: true, assets: [{ ...uploaded(manifest), digest: 'sha256:different' }] }, expected), /asset differs/);
});

test('a new draft may take several reads to appear after creation', async () => {
  const draft = { draft: true, assets: [] };
  const results = [null, undefined, draft];
  const delays = [];
  const found = await waitForCreatedRelease(async () => results.shift(), async delay => delays.push(delay));
  assert.equal(found, draft);
  assert.deepEqual(delays, [250, 500]);
});

test('a draft that stays invisible causes a bounded, recoverable failure', async () => {
  let count = 0;
  await assert.rejects(waitForCreatedRelease(async () => {
    count += 1;
    return null;
  }, async () => {}), /retry with the same verified assets/);
  assert.equal(count, 6);
});
