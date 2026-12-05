import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { assets } from './verify.mjs';

const repository = 'lyq2010/lees-phantom-release';

export function missingReleaseAssets(release, expected) {
  const remaining = new Map(expected);
  for (const asset of release.assets) {
    const wanted = remaining.get(asset.name);
    if (!wanted || asset.state !== 'uploaded' || asset.size !== wanted.size || asset.digest !== wanted.digest) {
      throw new Error(`Existing GitHub asset differs: ${asset.name}`);
    }
    remaining.delete(asset.name);
  }
  if (!release.draft && remaining.size > 0) throw new Error('Published GitHub release is missing verified assets');
  return [...remaining.values()].map(({ file }) => file);
}

async function getReleaseMetadata(path) {
  const token = process.env.GH_TOKEN;
  if (!token) throw new Error('Missing GH_TOKEN');
  const response = await fetch(`https://api.github.com/repos/${repository}/releases${path}`, {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok && response.status !== 404) throw new Error(`GitHub release lookup failed (${response.status})`);
  return response.status === 404 ? null : response.json();
}

async function findRelease(tag) {
  const published = await getReleaseMetadata(`/tags/${tag}`);
  if (published) return published;

  // The tag endpoint can omit drafts. Look for a previous interrupted upload.
  for (let page = 1; ; page += 1) {
    const releases = await getReleaseMetadata(`?per_page=100&page=${page}`);
    if (!Array.isArray(releases)) throw new Error('Unable to enumerate GitHub releases');
    const found = releases.find(release => release.tag_name === tag);
    if (found || releases.length < 100) return found;
  }
}

export async function waitForCreatedRelease(lookup, pause = wait) {
  for (const delay of [0, 250, 500, 1_000, 2_000, 4_000]) {
    if (delay) await pause(delay);
    const release = await lookup();
    if (release) return release;
  }
  throw new Error('GitHub did not make the new draft visible; retry with the same verified assets');
}

function runReleaseCommand(args) {
  const result = spawnSync('gh', ['release', ...args, '--repo', repository], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('GitHub release operation failed; retry with the same verified assets');
}

async function publish(root) {
  const verified = assets(root);
  const { releaseId, version, notes } = verified.payload;
  const title = `Phantom ${version}`;
  const expected = new Map([...verified.files].map(([name, file]) => {
    const bytes = readFileSync(file);
    return [name, { file, size: bytes.length, digest: 'sha256:' + createHash('sha256').update(bytes).digest('hex') }];
  }));

  let release = await findRelease(releaseId);
  if (!release) {
    const notesPath = join(root, 'release-notes.txt');
    writeFileSync(notesPath, notes + '\n');
    runReleaseCommand(['create', releaseId, '--draft', '--title', title, '--notes-file', notesPath]);
    release = await waitForCreatedRelease(() => findRelease(releaseId));
  }
  if (release?.tag_name !== releaseId || release.prerelease || release.name !== title || (release.body ?? '').trim() !== notes.trim()) {
    throw new Error('Existing GitHub release identity or notes differ');
  }
  const missing = missingReleaseAssets(release, expected);
  if (!release.draft) return;

  if (missing.length > 0) runReleaseCommand(['upload', releaseId, ...missing]);
  const complete = await findRelease(releaseId);
  if (!complete?.draft || missingReleaseAssets(complete, expected).length > 0) {
    throw new Error('GitHub draft is missing verified assets');
  }
  runReleaseCommand(['edit', releaseId, '--draft=false', '--latest']);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await publish(process.argv[2]);
}
