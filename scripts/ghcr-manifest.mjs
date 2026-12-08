const { IMAGE, VERSION, GITHUB_ACTOR, GHCR_TOKEN } = process.env;
if (!IMAGE?.startsWith('ghcr.io/') || !VERSION || !GITHUB_ACTOR || !GHCR_TOKEN) {
  throw new Error('The GHCR image, version, and workflow credentials are required.');
}

const repository = IMAGE.slice('ghcr.io/'.length);
const tokenUrl = new URL('https://ghcr.io/token');
// Request push scope so the registry can issue a token before the package exists.
tokenUrl.search = new URLSearchParams({ service: 'ghcr.io', scope: `repository:${repository}:pull,push` });
const credentials = Buffer.from(`${GITHUB_ACTOR}:${GHCR_TOKEN}`).toString('base64');
const response = await fetch(tokenUrl, {
  headers: { Authorization: `Basic ${credentials}` },
  redirect: 'error',
  signal: AbortSignal.timeout(15_000),
});
if (!response.ok) throw new Error(`GHCR token request failed (HTTP ${response.status}).`);
const { token } = await response.json();
if (typeof token !== 'string' || !token) throw new Error('GHCR did not return a registry token.');

const manifest = await fetch(`https://ghcr.io/v2/${repository}/manifests/${encodeURIComponent(VERSION)}`, {
  method: 'HEAD',
  headers: {
    Authorization: `Bearer ${token}`,
    Accept: [
      'application/vnd.oci.image.index.v1+json',
      'application/vnd.oci.image.manifest.v1+json',
      'application/vnd.docker.distribution.manifest.list.v2+json',
      'application/vnd.docker.distribution.manifest.v2+json',
    ].join(', '),
  },
  redirect: 'error',
  signal: AbortSignal.timeout(15_000),
});
if (manifest.status === 404) {
  console.log('missing');
} else {
  if (manifest.status !== 200) throw new Error(`GHCR manifest lookup failed (HTTP ${manifest.status}).`);
  const digest = manifest.headers.get('docker-content-digest');
  if (!/^sha256:[a-f0-9]{64}$/.test(digest)) throw new Error('GHCR did not return a valid image digest.');
  console.log(digest);
}
