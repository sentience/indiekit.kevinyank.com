import { readFileSync, writeFileSync } from 'node:fs';

const composePath = new URL('../docker-compose.yml', import.meta.url);
const lockPath = new URL('../package-lock.json', import.meta.url);
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
  throw new Error('A release image requires a stable major.minor.patch package version.');
}

const compose = readFileSync(composePath, 'utf8');
const imageLine = /^    image: ghcr\.io\/sentience\/indiekit\.kevinyank\.com:[^\s]+$/m;
const currentImage = compose.match(imageLine)?.[0];
if (!currentImage) throw new Error('Expected the Indiekit image in docker-compose.yml.');

const releaseImage = `    image: ghcr.io/sentience/indiekit.kevinyank.com:${version}`;
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
if (process.argv[2] === '--write') {
  lock.version = version;
  lock.packages[''].version = version;
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
  writeFileSync(composePath, compose.replace(imageLine, releaseImage));
} else if (currentImage !== releaseImage || lock.version !== version || lock.packages[''].version !== version) {
  throw new Error('The Compose image tag and package lock must match package.json.');
}

process.stdout.write(`${version}\n`);
