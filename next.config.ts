import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { NextConfig } from 'next';

/** Reads the checked-out commit from `.git` without needing git installed. */
function commitFromGitFiles() {
  const head = readFileSync('.git/HEAD', 'utf8').trim();
  // A detached HEAD holds the commit itself instead of a branch.
  if (!head.startsWith('ref: ')) return head;

  const ref = head.slice('ref: '.length);
  if (existsSync(`.git/${ref}`)) return readFileSync(`.git/${ref}`, 'utf8').trim();

  // Git moves branch refs into this file when it cleans up the repository.
  const packed = readFileSync('.git/packed-refs', 'utf8')
    .split('\n')
    .find((line) => line.endsWith(` ${ref}`));
  return packed?.split(' ')[0] ?? '';
}

/**
 * The commit this bundle was built from: `BUILD_COMMIT` if set, else whatever
 * git reports, else the files in `.git` (the Docker build image has no git).
 */
function buildCommit() {
  if (process.env.BUILD_COMMIT) {
    return process.env.BUILD_COMMIT.slice(0, 7);
  }

  try {
    return execSync('git rev-parse HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .slice(0, 7);
  } catch {
    // Git is missing or refuses to run here.
  }

  try {
    return commitFromGitFiles().slice(0, 7);
  } catch {
    // No repository, no argument — the page simply omits the commit.
    return '';
  }
}

const nextConfig: NextConfig = {
  output: 'standalone',
  env: {
    NEXT_PUBLIC_BUILD_COMMIT: buildCommit(),
    NEXT_PUBLIC_BUILD_TIME: process.env.BUILD_TIME || new Date().toISOString(),
  },
};

export default nextConfig;
