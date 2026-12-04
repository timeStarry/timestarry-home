import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const rootDir = resolve(process.cwd());
loadEnvFile(join(rootDir, '.env.deploy.local'));

const host = process.env.DEPLOY_SSH_HOST;
const port = process.env.DEPLOY_SSH_PORT || '22';
const user = process.env.DEPLOY_SSH_USER;
const deployDir = process.env.DEPLOY_DIR;
const healthUrl = process.env.DEPLOY_HEALTHCHECK_URL || '';

if (!host || !user || !deployDir) {
  console.error(
    'Missing deployment config. Copy .env.deploy.example to .env.deploy.local and set DEPLOY_SSH_HOST, DEPLOY_SSH_USER, DEPLOY_DIR.'
  );
  process.exit(1);
}

const distDir = join(rootDir, 'dist');
if (!existsSync(join(distDir, 'index.html'))) {
  console.error('dist/index.html not found. Run `pnpm build` first.');
  process.exit(1);
}

let shortSha = 'local';
try {
  shortSha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
} catch {
  // Ignore when outside git repo
}

const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const releaseId = `${stamp}-${shortSha}`;
const localArchive = join(tmpdir(), `timestarry-home-${releaseId}.tar.gz`);
const remoteArchive = `/tmp/timestarry-home-${releaseId}.tar.gz`;

console.log(`[deploy] Packaging dist/ -> ${releaseId}`);
execFileSync('tar', ['-czf', localArchive, '-C', distDir, '.'], { stdio: 'inherit' });

try {
  console.log(`[deploy] Uploading archive to ${user}@${host}:${port}...`);
  execFileSync(
    'scp',
    ['-P', port, '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', localArchive, `${user}@${host}:${remoteArchive}`],
    { stdio: 'inherit' }
  );

  const remoteScript = [
    'set -euo pipefail',
    `DEPLOY_DIR='${deployDir}'`,
    `RELEASE_ID='${releaseId}'`,
    `REMOTE_ARCHIVE='${remoteArchive}'`,
    'SUDO=""',
    'if [ ! -w "$DEPLOY_DIR" ]; then SUDO="sudo"; fi',
    'RELEASE_PATH="${DEPLOY_DIR}/releases/${RELEASE_ID}"',
    '$SUDO mkdir -p "$RELEASE_PATH"',
    '$SUDO tar -xzf "$REMOTE_ARCHIVE" -C "$RELEASE_PATH"',
    'rm -f "$REMOTE_ARCHIVE"',
    '$SUDO test -f "${RELEASE_PATH}/index.html"',
    '$SUDO chmod -R a+rX "$RELEASE_PATH"',
    '$SUDO rm -rf "${DEPLOY_DIR}/index.next" "${DEPLOY_DIR}/index.prev"',
    '$SUDO cp -a "$RELEASE_PATH" "${DEPLOY_DIR}/index.next"',
    'if $SUDO test -d "${DEPLOY_DIR}/index"; then $SUDO mv "${DEPLOY_DIR}/index" "${DEPLOY_DIR}/index.prev"; fi',
    '$SUDO mv "${DEPLOY_DIR}/index.next" "${DEPLOY_DIR}/index"',
    '$SUDO rm -rf "${DEPLOY_DIR}/index.prev"',
    '$SUDO bash -c \'cd "$1/releases" && ls -1dt */ 2>/dev/null | tail -n +6 | xargs -r rm -rf\' _ "$DEPLOY_DIR"',
    'echo "[deploy] Atomic swap complete: ${RELEASE_ID} -> ${DEPLOY_DIR}/index"',
  ].join('\n');

  console.log('[deploy] Executing atomic release swap...');
  execFileSync(
    'ssh',
    ['-p', port, '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', `${user}@${host}`, 'bash -s'],
    {
      input: `${remoteScript}\n`,
      stdio: ['pipe', 'inherit', 'inherit'],
    }
  );

  if (healthUrl) {
    console.log(`[deploy] Checking ${healthUrl}...`);
    const res = await fetch(healthUrl, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Healthcheck failed: HTTP ${res.status}`);
    }
    const html = await res.text();
    if (!html.includes('aurora-canvas')) {
      throw new Error('Healthcheck response missing expected app marker (#aurora-canvas)');
    }
    console.log(`[deploy] Verified live HTTP ${res.status} (${healthUrl})`);
  }
} finally {
  if (existsSync(localArchive)) {
    unlinkSync(localArchive);
  }
}
