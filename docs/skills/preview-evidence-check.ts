// Reproducible preview structured-evidence collector.
// Probes a running preview endpoint and emits a single JSON object that binds
// the four required facts for the preview_http_200 check:
//   1. HTTP status code is 200
//   2. response body contains the workflow marker
//   3. release candidate SHA-256 (sha256 of the deployed bundle artifact)
//   4. matching git commit SHA
// The output is the exact shape the development work Activity writes into its
// frozen StageResult checks[] so an independent audit can re-verify it.
//
// Usage:
//   node --experimental-strip-types docs/skills/preview-evidence-check.ts \
//     --url http://127.0.0.1:4173/ \
//     --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
//     --sha256 <rc-sha256> \
//     --commit <git-commit-sha>
//
// Exits 0 only when HTTP 200 AND the marker is present in the body.

interface Args {
  url: string;
  marker: string;
  sha256: string;
  commit: string;
}

function parseArgs(argv: string[]): Args {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith('--')) {
      out[key.slice(2)] = argv[i + 1] ?? '';
      i++;
    }
  }
  return {
    url: out.url ?? 'http://127.0.0.1:4173/',
    marker: out.marker ?? 'f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b',
    sha256: out.sha256 ?? '',
    commit: out.commit ?? '',
  };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  let httpStatus = 0;
  let bodyHasMarker = false;
  let bodyBytes = 0;
  let error: string | null = null;

  try {
    const res = await fetch(args.url, { redirect: 'follow' });
    httpStatus = res.status;
    const text = await res.text();
    bodyBytes = Buffer.byteLength(text, 'utf8');
    bodyHasMarker = text.includes(args.marker);
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  const httpOk = httpStatus === 200;
  const passed = httpOk && bodyHasMarker && !error;

  const evidence = {
    check: 'preview_http_200',
    passed,
    url: args.url,
    http_status: httpStatus,
    workflow_marker: args.marker,
    body_has_marker: bodyHasMarker,
    body_bytes: bodyBytes,
    release_candidate_sha256: args.sha256,
    git_commit_sha: args.commit,
    error,
  };

  console.log(JSON.stringify(evidence, null, 2));
  process.exit(passed ? 0 : 1);
}

main();
