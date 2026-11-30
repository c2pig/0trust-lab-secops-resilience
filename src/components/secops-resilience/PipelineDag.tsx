import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Workflow,
  XCircle
} from 'lucide-react';
import type {
  GitHubJobRun,
  GitHubWorkflowRunSummary,
  SupplyChainGate,
  SupplyChainGateId
} from '../../contracts/secopsContract';

export interface PipelineDagProps {
  gates: SupplyChainGate[];
  bomVerificationStatus:
    | 'IDLE'
    | 'AI_BOM_ATTESTED'
    | 'AI_BOM_HASH_MISMATCH'
    | 'AI_BOM_TAG_ONLY_BYPASS';
  githubRun?: GitHubWorkflowRunSummary | null;
  refreshingRun?: boolean;
  onRefreshRun?: () => void;
}

const NODE_WIDTH = 176;
const NODE_HEIGHT = 70;

const DAG_POSITIONS: Record<SupplyChainGateId, { x: number; y: number }> = {
  signed_commit: { x: 16, y: 66 },
  cyclonedx_aibom: { x: 232, y: 66 },
  ephemeral_oidc_build: { x: 452, y: 16 },
  sigstore_cosign: { x: 452, y: 116 },
  runtime_admission: { x: 672, y: 66 }
};

const DAG_EDGES: Array<{ from: SupplyChainGateId; to: SupplyChainGateId }> = [
  { from: 'signed_commit', to: 'cyclonedx_aibom' },
  { from: 'cyclonedx_aibom', to: 'ephemeral_oidc_build' },
  { from: 'cyclonedx_aibom', to: 'sigstore_cosign' },
  { from: 'ephemeral_oidc_build', to: 'runtime_admission' },
  { from: 'sigstore_cosign', to: 'runtime_admission' }
];

function matchGitHubJob(
  gateId: SupplyChainGateId,
  githubRun?: GitHubWorkflowRunSummary | null
): GitHubJobRun | undefined {
  if (!githubRun?.jobs || githubRun.jobs.length === 0) return undefined;
  const matchers: Record<SupplyChainGateId, string[]> = {
    signed_commit: ['signed commit', 'signed-commit'],
    cyclonedx_aibom: ['cyclonedx', 'ai-bom', 'aibom'],
    ephemeral_oidc_build: ['ephemeral oidc', 'oidc build', 'ephemeral-oidc'],
    sigstore_cosign: ['sigstore', 'cosign', 'slsa'],
    runtime_admission: ['runtime admission', 'runtime-admission', 'admission']
  };
  const needles = matchers[gateId];
  return githubRun.jobs.find((j) =>
    needles.some((n) => j.name.toLowerCase().includes(n))
  );
}

function getEffectiveVisualState(
  gate: SupplyChainGate,
  isBypassed: boolean,
  ghJob?: GitHubJobRun
): 'PASS' | 'BLOCK' | 'BYPASS' | 'CHECKING' | 'WAITING' {
  if (gate.status === 'CHECKING') return 'CHECKING';
  if (gate.status === 'BLOCK') return 'BLOCK';
  if (gate.status === 'PASS') {
    if (isBypassed && (gate.id === 'cyclonedx_aibom' || gate.id === 'runtime_admission')) {
      return 'BYPASS';
    }
    return 'PASS';
  }
  // If local simulation hasn't run yet (WAITING), reflect live GitHub Actions job status
  if (ghJob) {
    if (ghJob.status === 'in_progress' || ghJob.status === 'queued') return 'CHECKING';
    if (ghJob.conclusion === 'success') return 'PASS';
    if (ghJob.conclusion === 'failure') return 'BLOCK';
  }
  return 'WAITING';
}

function getStrokeColor(
  fromState: ReturnType<typeof getEffectiveVisualState>,
  toState: ReturnType<typeof getEffectiveVisualState>
): { color: string; dashed: boolean } {
  if (fromState === 'BLOCK' || toState === 'BLOCK') {
    return { color: '#ef4444', dashed: true };
  }
  if (fromState === 'BYPASS' || toState === 'BYPASS') {
    return { color: '#f59e0b', dashed: false };
  }
  if (fromState === 'PASS' && (toState === 'PASS' || toState === 'CHECKING')) {
    return { color: '#10b981', dashed: false };
  }
  if (fromState === 'CHECKING' || toState === 'CHECKING') {
    return { color: '#3b82f6', dashed: false };
  }
  return { color: '#cbd5e1', dashed: true };
}

function buildBezierPath(
  from: { x: number; y: number },
  to: { x: number; y: number }
): string {
  const startX = from.x + NODE_WIDTH;
  const startY = from.y + NODE_HEIGHT / 2;
  const endX = to.x;
  const endY = to.y + NODE_HEIGHT / 2;
  const midX = (startX + endX) / 2;
  return `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
}

export function PipelineDag({
  gates,
  bomVerificationStatus,
  githubRun,
  refreshingRun = false,
  onRefreshRun
}: PipelineDagProps): React.ReactElement {
  const [selectedGateId, setSelectedGateId] = useState<SupplyChainGateId>('cyclonedx_aibom');
  const isBypassed = bomVerificationStatus === 'AI_BOM_TAG_ONLY_BYPASS';

  const gateMap = new Map<SupplyChainGateId, SupplyChainGate>();
  for (const g of gates) {
    gateMap.set(g.id, g);
  }

  const selectedGate = gateMap.get(selectedGateId) ?? gates[0];
  const selectedGhJob = selectedGate ? matchGitHubJob(selectedGate.id, githubRun) : undefined;

  return (
    <div
      style={{
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--bg-canvas)',
        overflow: 'hidden'
      }}
    >
      {/* DAG Toolbar */}
      <div
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 700
            }}
          >
            <Workflow size={14} style={{ color: 'var(--accent-primary-ink)' }} />
            <span>CircleCI-Style Workflow DAG</span>
          </span>

          {githubRun ? (
            <span
              className={`badge mono ${
                githubRun.conclusion === 'success'
                  ? 'badge-emerald'
                  : githubRun.conclusion === 'failure'
                    ? 'badge-crimson'
                    : ''
              }`}
              style={{ fontSize: '10.5px' }}
            >
              GHA #{githubRun.runNumber} · {githubRun.conclusion ?? githubRun.status}
            </span>
          ) : (
            <span className="badge mono" style={{ fontSize: '10.5px' }}>
              Local DAG Simulation
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {githubRun?.htmlUrl && (
            <a
              href={githubRun.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                color: 'var(--accent-primary-ink)',
                textDecoration: 'underline'
              }}
            >
              <span>View Actions Run</span>
              <ExternalLink size={11} />
            </a>
          )}
          {onRefreshRun && (
            <button
              type="button"
              className="btn btn-sm"
              disabled={refreshingRun}
              onClick={onRefreshRun}
              title="Fetch latest GitHub Actions DAG run & job statuses"
            >
              <RefreshCw size={12} className={refreshingRun ? 'animate-spin' : undefined} />
              <span>{refreshingRun ? 'Syncing…' : 'Sync GHA'}</span>
            </button>
          )}
        </div>
      </div>

      {/* DAG Canvas */}
      <div style={{ overflowX: 'auto', padding: '10px 8px' }}>
        <div style={{ position: 'relative', width: '864px', height: '202px', margin: '0 auto' }}>
          {/* SVG Bezier Connectors */}
          <svg
            width={864}
            height={202}
            viewBox="0 0 864 202"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            aria-hidden="true"
          >
            {DAG_EDGES.map(({ from, to }) => {
              const fromGate = gateMap.get(from);
              const toGate = gateMap.get(to);
              if (!fromGate || !toGate) return null;
              const fromState = getEffectiveVisualState(
                fromGate,
                isBypassed,
                matchGitHubJob(from, githubRun)
              );
              const toState = getEffectiveVisualState(
                toGate,
                isBypassed,
                matchGitHubJob(to, githubRun)
              );
              const stroke = getStrokeColor(fromState, toState);
              return (
                <path
                  key={`${from}->${to}`}
                  d={buildBezierPath(DAG_POSITIONS[from], DAG_POSITIONS[to])}
                  fill="none"
                  stroke={stroke.color}
                  strokeWidth={2}
                  strokeDasharray={stroke.dashed ? '4 4' : undefined}
                />
              );
            })}
          </svg>

          {/* DAG Job Nodes */}
          {gates.map((gate) => {
            const pos = DAG_POSITIONS[gate.id];
            const ghJob = matchGitHubJob(gate.id, githubRun);
            const visual = getEffectiveVisualState(gate, isBypassed, ghJob);
            const isSelected = selectedGateId === gate.id;

            const palette =
              visual === 'PASS'
                ? {
                    border: '#10b981',
                    bg: 'var(--bg-surface)',
                    icon: <CheckCircle2 size={15} color="#10b981" />,
                    pillBg: 'var(--accent-emerald-dim)',
                    pillFg: 'var(--accent-emerald-ink)',
                    pillLabel: 'PASS'
                  }
                : visual === 'BLOCK'
                  ? {
                      border: '#ef4444',
                      bg: 'var(--bg-surface)',
                      icon: <XCircle size={15} color="#ef4444" />,
                      pillBg: 'var(--accent-crimson-dim)',
                      pillFg: 'var(--accent-crimson-ink)',
                      pillLabel: 'BLOCK'
                    }
                  : visual === 'BYPASS'
                    ? {
                        border: '#f59e0b',
                        bg: 'var(--bg-surface)',
                        icon: <AlertTriangle size={15} color="#f59e0b" />,
                        pillBg: 'var(--accent-amber-dim)',
                        pillFg: 'var(--accent-amber-ink)',
                        pillLabel: 'BYPASS'
                      }
                    : visual === 'CHECKING'
                      ? {
                          border: '#3b82f6',
                          bg: 'var(--bg-surface)',
                          icon: <Loader2 size={15} color="#3b82f6" className="animate-spin" />,
                          pillBg: 'rgba(59, 130, 246, 0.14)',
                          pillFg: '#2563eb',
                          pillLabel: 'RUNNING'
                        }
                      : {
                          border: 'var(--border-subtle)',
                          bg: 'var(--bg-surface)',
                          icon: <Clock size={15} color="#94a3b8" />,
                          pillBg: 'var(--bg-elevated)',
                          pillFg: 'var(--text-muted)',
                          pillLabel: 'WAITING'
                        };

            const shortTitle = gate.label.replace(/^\d+\.\s*/, '');

            return (
              <button
                key={gate.id}
                type="button"
                onClick={() => setSelectedGateId(gate.id)}
                style={{
                  position: 'absolute',
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  width: `${NODE_WIDTH}px`,
                  height: `${NODE_HEIGHT}px`,
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: `1.5px solid ${palette.border}`,
                  boxShadow: isSelected ? '0 0 0 2px rgba(37, 99, 235, 0.25)' : 'var(--shadow-sm)',
                  backgroundColor: palette.bg,
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    {palette.icon}
                    <span
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {shortTitle}
                    </span>
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                  <span
                    className="mono"
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: '999px',
                      backgroundColor: palette.pillBg,
                      color: palette.pillFg
                    }}
                  >
                    {palette.pillLabel}
                  </span>
                  <span className="mono" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                    {ghJob?.durationSec ? `${ghJob.durationSec}s` : `step ${gate.order}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Node Detail Strip */}
      {selectedGate && (
        <div
          style={{
            padding: '8px 12px',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
            fontSize: '11.5px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{selectedGate.label}:</span>
            <span className="mono" style={{ color: 'var(--text-secondary)' }}>
              {selectedGate.detail}
            </span>
          </div>
          {selectedGhJob?.htmlUrl && (
            <a
              href={selectedGhJob.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                color: 'var(--accent-primary-ink)',
                textDecoration: 'underline'
              }}
            >
              <span>GitHub Job Log</span>
              <ExternalLink size={11} />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
