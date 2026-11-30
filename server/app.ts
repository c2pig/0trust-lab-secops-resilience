import type { Hono } from 'hono';
import { onRequestPost as canaryProbePost } from '../functions/api/secops-resilience/canary-probe';
import { onRequestPost as createPrPost } from '../functions/api/secops-resilience/create-pr';
import { onRequestPost as killSwitchPost } from '../functions/api/secops-resilience/kill-switch';
import {
  onRequestGet as pipelineRunsGet,
  onRequestPost as pipelineRunsPost
} from '../functions/api/secops-resilience/pipeline-runs';
import { onRequestGet as prsGet } from '../functions/api/secops-resilience/prs';
import {
  onRequestPost as verifyBomPost,
  type SecOpsEnv
} from '../functions/api/secops-resilience/verify-bom';
import type { KVNamespace } from './kvAdapter';
import {
  createBaseLabApp,
  verifyRouterSecret,
  type BaseCloudRunEnv
} from './runtime';

export { verifyRouterSecret };

export interface CloudRunEnv extends BaseCloudRunEnv, SecOpsEnv {}

export function createCloudRunApp(options?: {
  env?: CloudRunEnv;
  kv?: KVNamespace;
}): Hono {
  return createBaseLabApp<CloudRunEnv>({
    labSlug: 'secops-resilience',
    env: options?.env,
    kv: options?.kv,
    extraEnv: {
      GITHUB_TOKEN: process.env.GITHUB_TOKEN,
      GCP_PROJECT_ID: process.env.GCP_PROJECT_ID,
      GCP_REGION: process.env.GCP_REGION,
      VERTEX_MODEL: process.env.VERTEX_MODEL || 'gemini-2.5-flash-lite',
      AGENT_RUNTIME_SA_EMAIL: process.env.AGENT_RUNTIME_SA_EMAIL
    },
    registerRoutes(app, wrap) {
      app.get('/api/secops-resilience/prs', wrap(prsGet));
      app.get('/api/secops-resilience/pipeline-runs', wrap(pipelineRunsGet));
      app.post('/api/secops-resilience/pipeline-runs', wrap(pipelineRunsPost));
      app.post('/api/secops-resilience/create-pr', wrap(createPrPost));
      app.post('/api/secops-resilience/verify-bom', wrap(verifyBomPost));
      app.post('/api/secops-resilience/canary-probe', wrap(canaryProbePost));
      app.post('/api/secops-resilience/kill-switch', wrap(killSwitchPost));
    }
  });
}
