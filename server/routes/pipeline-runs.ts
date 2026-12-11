import {
  fetchLatestWorkflowRunForBranch,
  GITHUB_SAMPLE_REPO
} from './prs';
import type { SecOpsEnv } from './verify-bom';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestGet(context: {
  request: Request;
  env: SecOpsEnv;
}): Promise<Response> {
  const url = new URL(context.request.url);
  const branch = (url.searchParams.get('branch') || '').trim();
  if (!branch) {
    return jsonResponse(
      { error: 'MISSING_BRANCH', message: 'Query parameter "branch" is required.' },
      400
    );
  }

  const fetchImpl = context.env.FETCH_IMPL ?? globalThis.fetch;
  const githubRun = await fetchLatestWorkflowRunForBranch(
    fetchImpl,
    branch,
    context.env.GITHUB_TOKEN
  );

  return jsonResponse({
    source: githubRun ? 'github-live' : 'fallback',
    repo: GITHUB_SAMPLE_REPO,
    branch,
    githubRun,
    fetched_at: new Date().toISOString()
  });
}

export async function onRequestPost(context: {
  request: Request;
  env: SecOpsEnv;
}): Promise<Response> {
  let body: { run_id?: number; branch?: string } = {};
  try {
    const text = await context.request.text();
    if (new TextEncoder().encode(text).length > 64 * 1024) {
      return jsonResponse({ error: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds 64KB limit.' }, 413);
    }
    if (text.trim()) body = JSON.parse(text) as { run_id?: number; branch?: string };
  } catch {
    return jsonResponse({ error: 'INVALID_JSON', message: 'Request body must be valid JSON.' }, 400);
  }

  const githubToken = context.env.GITHUB_TOKEN?.trim() || '';
  if (!githubToken) {
    return jsonResponse({
      triggered: false,
      mode: 'read-only-public',
      message:
        'GITHUB_TOKEN is not configured on this edge runtime; displaying live public GitHub Actions run status without triggering a re-run.'
    });
  }

  const fetchImpl = context.env.FETCH_IMPL ?? globalThis.fetch;
  if (typeof body.run_id === 'number' && body.run_id > 0) {
    const res = await fetchImpl(
      `https://api.github.com/repos/${GITHUB_SAMPLE_REPO}/actions/runs/${body.run_id}/rerun`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${githubToken}`,
          'User-Agent': '0trust-lab-secops-resilience'
        }
      }
    );
    return jsonResponse(
      {
        triggered: res.ok,
        mode: 'github-live',
        http_status: res.status,
        message: res.ok
          ? `Triggered GitHub Actions re-run for run #${body.run_id}.`
          : `GitHub Actions re-run returned HTTP ${res.status}.`
      },
      res.ok ? 200 : 502
    );
  }

  return jsonResponse({
    triggered: false,
    mode: 'github-live',
    message: 'Provide run_id to trigger a GitHub Actions re-run.'
  });
}
