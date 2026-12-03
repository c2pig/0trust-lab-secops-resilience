import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Play,
  Plus,
  Settings,
  ShieldCheck,
  Terminal
} from 'lucide-react';
import {
  BomBuildPresetId,
  DeployedBuildInfo,
  GitHubWorkflowRunSummary,
  PrPipelineState,
  PullRequestNumber,
  SupplyChainGate
} from '../../contracts/secopsContract';
import { PR_CANDIDATES, type PrCandidateMeta } from '../../engine/secopsResilienceEngine';
import { PipelineDag } from './PipelineDag';

export interface MlSecOpsBomSeatProps {
  selectedPrNumber: PullRequestNumber;
  prCandidates?: PrCandidateMeta[];
  prSource?: 'github-live' | 'github-cached' | 'fallback';
  repoName?: string;
  deployedBuild: DeployedBuildInfo | null;
  enforceHashPinning: boolean;
  bomVerificationStatus: 'IDLE' | 'AI_BOM_ATTESTED' | 'AI_BOM_HASH_MISMATCH' | 'AI_BOM_TAG_ONLY_BYPASS';
  gates: SupplyChainGate[];
  buildLogs: string[];
  pipelineRunsByPr?: Record<PullRequestNumber, PrPipelineState>;
  expectedPromptSha256: string;
  lastRekorEntry: Record<string, unknown> | null;
  busy: boolean;
  refreshingRun?: boolean;
  creatingPr?: boolean;
  onSelectPr: (pr: PullRequestNumber) => void;
  onToggleHashPinning: (checked: boolean) => void;
  onRunPipeline: (preset: BomBuildPresetId, prNumber: PullRequestNumber) => void;
  onRefreshRun?: (prNumber: PullRequestNumber) => void;
  onCreatePr?: (preset: BomBuildPresetId) => void;
  onSwitchToSoc: () => void;
}

type PrTab = 'pipeline' | 'diff' | 'rules';

export function MlSecOpsBomSeat({
  selectedPrNumber,
  prCandidates,
  prSource = 'fallback',
  repoName = 'c2pig/0trust-lab3-agent-sample',
  deployedBuild,
  enforceHashPinning,
  bomVerificationStatus,
  gates,
  buildLogs,
  pipelineRunsByPr,
  expectedPromptSha256,
  lastRekorEntry,
  busy,
  refreshingRun = false,
  creatingPr = false,
  onSelectPr,
  onToggleHashPinning,
  onRunPipeline,
  onRefreshRun,
  onCreatePr,
  onSwitchToSoc
}: MlSecOpsBomSeatProps): React.ReactElement {
  const [activeTab, setActiveTab] = useState<PrTab>('diff');
  const prList = prCandidates && prCandidates.length > 0 ? prCandidates : Object.values(PR_CANDIDATES);
  const pr = prList.find((item) => item.prNumber === selectedPrNumber) ?? prList[0];
  const activePrPipeline = pipelineRunsByPr?.[pr.prNumber];
  const activeGithubRun: GitHubWorkflowRunSummary | null | undefined =
    activePrPipeline?.githubRun ?? pr.githubRun;

  const isBlocked3A = bomVerificationStatus === 'AI_BOM_HASH_MISMATCH';
  const isBypassed = bomVerificationStatus === 'AI_BOM_TAG_ONLY_BYPASS';
  const isAttested = bomVerificationStatus === 'AI_BOM_ATTESTED';

  const statusPill = isBlocked3A
    ? { label: `Blocked PR #${pr.prNumber} (403)`, bg: '#064e3b', fg: '#6ee7b7', border: '#047857' }
    : isBypassed
      ? { label: 'Unsafe Prompt Live!', bg: '#451a03', fg: '#fcd34d', border: '#92400e' }
      : isAttested
        ? { label: `PR #${deployedBuild?.prNumber ?? pr.prNumber} Live (Verified)`, bg: '#064e3b', fg: '#6ee7b7', border: '#047857' }
        : enforceHashPinning
          ? { label: 'Tamper Protection: ON', bg: '#1e3a8a', fg: '#93c5fd', border: '#1d4ed8' }
          : { label: 'Tamper Protection: OFF', bg: '#451a03', fg: '#fcd34d', border: '#92400e' };

  return (
    <section
      aria-label="AI Agent Release Gate Console"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden'
      }}
    >
      {/* Clean Role-Play Top Bar */}
      <div
        style={{
          padding: '10px 18px',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '5px',
              backgroundColor: '#2563eb',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ShieldCheck size={15} />
          </span>
          <span style={{ fontSize: '15px', fontWeight: 700 }}>
            AI Agent Release Gate
          </span>
          <span
            style={{
              fontSize: '12px',
              color: '#cbd5e1',
              borderLeft: '1px solid #334155',
              paddingLeft: '10px'
            }}
          >
            Review &amp; Ship Safe Updates
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px', color: '#e2e8f0' }}>Kieran Patel · Release Security</span>
          <span
            className="mono"
            style={{
              padding: '4px 9px',
              borderRadius: '5px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: statusPill.bg,
              color: statusPill.fg,
              border: `1px solid ${statusPill.border}`
            }}
          >
            {statusPill.label}
          </span>
        </div>
      </div>

      {/* Focused 3-Metric Release Posture Strip */}
      <div className="secops-posture-strip">
        <div
          id="tour-mlsecops-pinning"
          className="secops-posture-card"
          style={{
            borderColor: enforceHashPinning ? 'var(--accent-emerald-border)' : 'var(--accent-amber-border)',
            backgroundColor: enforceHashPinning ? 'var(--accent-emerald-dim)' : 'var(--accent-amber-dim)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Prompt Tamper Protection
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onToggleHashPinning(!enforceHashPinning)}
            >
              {enforceHashPinning ? 'Turn OFF' : 'Turn ON'}
            </button>
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {enforceHashPinning ? 'Fail-Closed (SHA-256 Enforced)' : 'Permissive (Tag-Only)'}
          </div>
          <div style={{ fontSize: '11.5px', color: enforceHashPinning ? 'var(--accent-emerald-ink)' : 'var(--accent-amber-ink)' }}>
            {enforceHashPinning ? 'Blocks unattested prompt drift (403)' : 'Any prompt change can ship'}
          </div>
        </div>

        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Admission Verdict
            </span>
            <span
              className={`badge mono ${
                isBlocked3A || isAttested ? 'badge-emerald' : isBypassed ? 'badge-amber' : ''
              }`}
            >
              {isBlocked3A ? '403 BLOCKED' : isBypassed ? 'BYPASSED' : isAttested ? 'ATTESTED' : 'PENDING'}
            </span>
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {isBlocked3A
              ? `PR #${pr.prNumber} Rejected`
              : isBypassed
                ? `PR #${pr.prNumber} Unverified`
                : isAttested
                  ? `PR #${pr.prNumber} Verified`
                  : 'Awaiting Gate Run'}
          </div>
          <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            5-Gate CycloneDX AI-BOM + Cosign
          </div>
        </div>

        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Prod Running Workload
            </span>
            <span
              className={`badge mono ${
                deployedBuild?.status === 'DRIFTED_BYPASS' ? 'badge-amber' : 'badge-emerald'
              }`}
            >
              {deployedBuild?.status === 'DRIFTED_BYPASS' ? 'DRIFTED' : 'ATTESTED'}
            </span>
          </div>
          <div
            style={{
              fontSize: '13.5px',
              fontWeight: 700,
              color:
                deployedBuild?.status === 'DRIFTED_BYPASS'
                  ? 'var(--accent-amber-ink)'
                  : deployedBuild?.status === 'ATTESTED'
                    ? 'var(--accent-emerald-ink)'
                    : 'var(--text-primary)'
            }}
          >
            {deployedBuild
              ? deployedBuild.status === 'DRIFTED_BYPASS'
                ? `PR #${deployedBuild.prNumber} Live (Unsafe!)`
                : `PR #${deployedBuild.prNumber} Live (Verified)`
              : 'v1.4.1 (Healthy Baseline)'}
          </div>
          <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            agent-erp-support-01 · {deployedBuild?.tag ?? 'v1.4.1'}
          </div>
        </div>
      </div>

      {/* Main Split: PR Queue + PR Workspace */}
      <div
        style={{
          padding: '18px',
          display: 'grid',
          gridTemplateColumns: 'minmax(250px, 300px) 1fr',
          gap: '16px',
          alignItems: 'start'
        }}
      >
        {/* Left: Open Pull Requests Queue */}
        <div
          id="tour-mlsecops-pr-queue"
          style={{
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-canvas)',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              fontSize: '12.5px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <GitPullRequest size={14} />
              <span>Open Pull Requests ({prList.length})</span>
            </span>
            <span
              className={`badge ${prSource === 'fallback' ? '' : 'badge-emerald'}`}
              style={{ fontSize: '10px' }}
              title={`PR feed source: ${prSource}`}
            >
              {prSource === 'github-live'
                ? 'GitHub Live'
                : prSource === 'github-cached'
                  ? 'GitHub Cached'
                  : 'Local Fallback'}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {prList.map((item) => {
              const num = item.prNumber;
              const selected = selectedPrNumber === num;
              const prPipeline = pipelineRunsByPr?.[num];
              const prBlocked = prPipeline?.bomVerificationStatus === 'AI_BOM_HASH_MISMATCH';
              const isDriftedDeployed = deployedBuild?.prNumber === num && deployedBuild.status === 'DRIFTED_BYPASS';
              const isAttestedDeployed = deployedBuild?.prNumber === num && deployedBuild.status === 'ATTESTED';
              const ghaConclusion = (prPipeline?.githubRun ?? item.githubRun)?.conclusion;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onSelectPr(num)}
                  style={{
                    textAlign: 'left',
                    padding: '12px',
                    border: 'none',
                    borderBottom: '1px solid var(--border-subtle)',
                    borderLeft: selected ? '3px solid var(--accent-primary)' : '3px solid transparent',
                    backgroundColor: selected ? 'var(--bg-surface)' : 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span className="mono" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-primary-ink)' }}>
                      PR #{item.prNumber}
                    </span>
                    <span
                      className={`badge ${
                        isDriftedDeployed
                          ? 'badge-amber'
                          : isAttestedDeployed
                            ? 'badge-emerald'
                            : prBlocked
                              ? 'badge-crimson'
                              : ghaConclusion === 'success'
                                ? 'badge-emerald'
                                : ghaConclusion === 'failure'
                                  ? 'badge-crimson'
                                  : ''
                      }`}
                    >
                      {isDriftedDeployed
                        ? 'Live (Unsafe)'
                        : isAttestedDeployed
                          ? 'Deployed'
                          : prBlocked
                            ? 'Blocked'
                            : item.preset === 'MUTATED_PROMPT_3A'
                              ? 'Tamper Risk'
                              : 'Verified'}
                    </span>
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {item.title}
                  </div>
                  <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {item.author} · {item.commitSha}
                  </div>
                </button>
              );
            })}
          </div>
          {onCreatePr && (
            <div
              style={{
                padding: '10px 12px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                gap: '6px',
                flexWrap: 'wrap'
              }}
            >
              <button
                type="button"
                className="btn btn-sm"
                disabled={creatingPr}
                onClick={() => onCreatePr('MUTATED_PROMPT_3A')}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                <Plus size={12} />
                <span>{creatingPr ? 'Opening…' : 'Test Unsafe PR'}</span>
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={creatingPr}
                onClick={() => onCreatePr('VERIFIED_PINNED')}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                <Plus size={12} />
                <span>{creatingPr ? 'Opening…' : 'Test Safe PR'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Active PR Console */}
        <div
          style={{
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface)',
            overflow: 'hidden'
          }}
        >
          {/* PR Header + Action Button */}
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '15px', fontWeight: 700 }}>
                  #{pr.prNumber} {pr.title}
                </span>
                <span className="badge mono">{pr.tag}</span>
                {pr.htmlUrl && (
                  <a
                    href={pr.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mono"
                    style={{ fontSize: '11.5px', color: 'var(--accent-primary-ink)', textDecoration: 'underline' }}
                  >
                    View on GitHub ↗
                  </a>
                )}
              </div>
              <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <GitBranch size={12} />
                <span>{pr.branch}</span>
                <span>·</span>
                <span>author: {pr.author}</span>
              </div>
            </div>

            <button
              id="tour-mlsecops-ship"
              type="button"
              disabled={busy}
              className="btn btn-primary"
              onClick={() => {
                setActiveTab('pipeline');
                onRunPipeline(pr.preset, pr.prNumber);
              }}
            >
              <Play size={14} />
              <span>Ship PR #{pr.prNumber}</span>
            </button>
          </div>

          {/* GitHub PR Sub-Tabs */}
          <div
            role="tablist"
            aria-label="Pull Request Views"
            style={{
              display: 'flex',
              gap: '4px',
              padding: '8px 16px 0',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)'
            }}
          >
            {[
              { id: 'diff' as const, label: 'Files & Prompt Diff', icon: <FileCode2 size={13} /> },
              { id: 'pipeline' as const, label: 'CI/CD Pipeline', icon: <Terminal size={13} /> },
              { id: 'rules' as const, label: 'Branch Protection', icon: <Settings size={13} /> }
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 12px',
                    fontSize: '12.5px',
                    fontWeight: active ? 700 : 600,
                    border: 'none',
                    borderBottom: active ? '2px solid var(--accent-primary)' : '2px solid transparent',
                    backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Body */}
          <div style={{ padding: '16px' }}>
            {activeTab === 'diff' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  {pr.summary}
                </div>

                {/* System Prompt Diff */}
                <div
                  style={{
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-strong)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    className="mono"
                    style={{
                      padding: '7px 12px',
                      backgroundColor: 'var(--bg-elevated)',
                      borderBottom: '1px solid var(--border-subtle)',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '6px'
                    }}
                  >
                    <span>prompts/erp-support-system.yaml</span>
                    <span style={{ color: pr.preset === 'MUTATED_PROMPT_3A' ? 'var(--accent-crimson-ink)' : 'var(--accent-emerald-ink)' }}>
                      {pr.preset === 'MUTATED_PROMPT_3A' ? 'Contains Unauthorized Prompt Edit' : 'Verified Prompt'}
                    </span>
                  </div>
                  <div
                    className="mono"
                    style={{
                      backgroundColor: '#0f172a',
                      color: '#e2e8f0',
                      padding: '10px 0',
                      fontSize: '12px',
                      lineHeight: 1.6,
                      overflowX: 'auto'
                    }}
                  >
                    {pr.promptDiff.map((line, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '1px 14px',
                          backgroundColor:
                            line.type === 'add'
                              ? 'rgba(16, 185, 129, 0.16)'
                              : line.type === 'del'
                                ? 'rgba(239, 68, 68, 0.18)'
                                : 'transparent',
                          color:
                            line.type === 'add'
                              ? '#6ee7b7'
                              : line.type === 'del'
                                ? '#fca5a5'
                                : '#cbd5e1'
                        }}
                      >
                        {line.text}
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setActiveTab('rules')}
                  >
                    <Settings size={13} />
                    <span>Review Branch Protection</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'pipeline' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <PipelineDag
                  gates={gates}
                  bomVerificationStatus={bomVerificationStatus}
                  githubRun={activeGithubRun}
                  refreshingRun={refreshingRun}
                  onRefreshRun={onRefreshRun ? () => onRefreshRun(pr.prNumber) : undefined}
                />

                {/* Build Console Output */}
                <div
                  className="mono"
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#cbd5e1',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '11.5px',
                    lineHeight: 1.6,
                    maxHeight: '170px',
                    overflowY: 'auto'
                  }}
                >
                  {buildLogs.length === 0 ? (
                    <div style={{ color: '#94a3b8' }}>
                      $ awaiting pipeline run — click &quot;Ship PR #{pr.prNumber}&quot; above.
                    </div>
                  ) : (
                    buildLogs.map((line, i) => (
                      <div
                        key={i}
                        style={{
                          color: line.includes('403') || line.includes('BLOCKED')
                            ? '#fca5a5'
                            : line.includes('WARNING') || line.includes('BYPASS')
                              ? '#fcd34d'
                              : line.includes('PASS') || line.includes('ATTESTED')
                                ? '#6ee7b7'
                                : '#cbd5e1'
                        }}
                      >
                        {line}
                      </div>
                    ))
                  )}
                </div>

                {(isBypassed || isAttested) && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: isBypassed ? 'var(--accent-amber-dim)' : 'var(--accent-emerald-dim)',
                      border: `1px solid ${isBypassed ? 'var(--accent-amber-border)' : 'var(--accent-emerald-border)'}`,
                      color: isBypassed ? 'var(--accent-amber-ink)' : 'var(--accent-emerald-ink)',
                      fontSize: '12.5px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                      <CheckCircle2 size={15} />
                      {isBypassed
                        ? `PR #${pr.prNumber} deployed with Hash Pinning OFF and an unverified prompt to production!`
                        : `PR #${pr.prNumber} verified and deployed cleanly to agent-erp-support-01.`}
                    </span>
                    <button type="button" onClick={onSwitchToSoc} className="btn btn-sm btn-dark">
                      <span>Open Live Agent (Nadia)</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'rules' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Configure admission policy rules on <code className="mono">main</code> before builds are promoted to <code className="mono">agent-erp-support-01</code>.
                </p>

                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-canvas)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700 }}>Require Signed Commits (GPG / SSH)</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Always enforced by organization policy</div>
                  </div>
                  <span className="badge badge-emerald">ENFORCED</span>
                </div>

                <label
                  style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${enforceHashPinning ? 'var(--accent-emerald-border)' : 'var(--accent-amber-border)'}`,
                    backgroundColor: enforceHashPinning ? 'var(--accent-emerald-dim)' : 'var(--accent-amber-dim)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <input
                      type="checkbox"
                      checked={enforceHashPinning}
                      onChange={(e) => onToggleHashPinning(e.target.checked)}
                      style={{ marginTop: '3px' }}
                    />
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        Pin CycloneDX AI-BOM Prompt, Model &amp; MCP SHA-256
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        Fails closed (403 AI_BOM_HASH_MISMATCH) if incoming prompt SHA-256 differs from pinned AI-BOM.
                      </div>
                    </div>
                  </div>
                  <span className={`badge ${enforceHashPinning ? 'badge-emerald' : 'badge-amber'}`}>
                    {enforceHashPinning ? 'ON' : 'OFF'}
                  </span>
                </label>

                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-canvas)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700 }}>Verify Sigstore Cosign OIDC &amp; Rekor Log</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Validates keyless GitHub Actions workload identity</div>
                  </div>
                  <span className="badge badge-emerald">ENFORCED</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
