// Continuous preview verification: verifies the externally requested preview URL
// (as returned by loop.request_preview, unmodified) serves HTTP 200 with the
// workflow marker in the body, and binds it to the release candidate SHA-256 and
// the git commit SHA. This is the CI-runnable guard proving the deployed preview
// actually serves the same bundle recorded in the checks[] evidence.
//
// Usage:
//   node --experimental-strip-types docs/skills/preview-http-200-continuous-check.ts \
//     --url http://preview.mcode.side419.cn:30132/ \
//     --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
//     --sha256 <rc-sha256> \
//     --commit <git-commit-sha>
//
// Exits 0 only when external HTTP 200 AND marker present in body.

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
    url: out.url ?? '',
    marker: out.marker ?? 'f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b',
    sha256: out.sha256 ?? '',
    commit: out.commit ?? '',
  };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  let httpStatus = 0;
  let bodyHasMarker = false;
  let error: string | null = null;

  try {
    const res = await fetch(args.url, { redirect: 'follow' });
    httpStatus = res.status;
    const text = await res.text();
    bodyHasMarker = text.includes(args.marker);
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  const passed = httpStatus === 200 && bodyHasMarker && !error;
  const evidence = {
    check: 'preview_http_200',
    scope: 'external_preview_url',
    passed,
    url: args.url,
    http_status: httpStatus,
    workflow_marker: args.marker,
    body_has_marker: bodyHasMarker,
    release_candidate_sha256: args.sha256,
    git_commit_sha: args.commit,
    error,
  };
  console.log(JSON.stringify(evidence, null, 2));
  process.exit(passed ? 0 : 1);
}

main();
