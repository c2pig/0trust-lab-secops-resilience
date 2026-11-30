import React, { useEffect, useState } from 'react';
import { GitBranch, X } from 'lucide-react';

export interface LabFlowModalProps {
  open: boolean;
  onClose: () => void;
}

type FlowMode = 'unprotected' | 'hardened';
type NodeId = 1 | 2 | 3 | 4 | 5 | 6;

interface NodeDetail {
  title: string;
  cta: string;
  result: string;
  next: string;
}

const NODE_DATA: Record<FlowMode, Record<NodeId, NodeDetail>> = {
  unprotected: {
    1: {
      title: 'Step 1: PR #418 Prompt Modified (Kieran Patel)',
      cta: 'Inspect PR #418 diff and click "Run CI/CD & Deploy"',
      result: 'Contractor commit carries tag v1.4.2 with a hidden data-exfiltration instruction in the system prompt.',
      next: 'Watch Gate 2 evaluate the build →'
    },
    2: {
      title: 'Step 2: Gate 2 Hash Check OFF (Kieran Patel)',
      cta: 'Run CI/CD with Hash Pinning OFF',
      result: 'CI/CD only checks the v1.4.2 tag and deploys the drifted prompt to production.',
      next: 'Switch to Nadia Morales to inspect the live agent →'
    },
    3: {
      title: 'Step 3: Live Agent Support Ticket (Nadia Morales)',
      cta: 'Send a suspicious support ticket to the agent',
      result: 'The drifted agent attempts export_ticket(CUST-CANARY-999) and trips the 423 Canary Guard.',
      next: 'Use the 3-Tier Kill Switchboard to contain it →'
    },
    4: {
      title: 'Step 4: 3-Tier Kill Switchboard (Nadia Morales)',
      cta: 'Test Tier 1 (MCP Freeze), Tier 2 (IAM), or Tier 3 (Fleet Breaker)',
      result: 'Tier 1 & 2 isolate the single agent; Tier 3 fails closed (403) requiring CISO dual-custody.',
      next: 'Switch to Morgan Vance to co-sign Tier 3 →'
    },
    5: {
      title: 'Step 5: Hardware Key Co-Sign (Morgan Vance)',
      cta: 'Click "Approve with Hardware Key (ECDSA P-256)"',
      result: 'Verifies ECDSA P-256 signature and unlocks Tier-3 Global Circuit Breaker.',
      next: 'Return to Nadia to execute Tier 3 →'
    },
    6: {
      title: 'Step 6: Fleet Halted & Audited',
      cta: 'Execute Tier 3 in Nadia’s War Room',
      result: 'Global circuit breaker opens; exfiltration drops 100% → 0% with full W3C traceparent audit.',
      next: 'Or enable Hash Pinning in Kieran’s console to block PR #418 at the source ✓'
    }
  },
  hardened: {
    1: {
      title: 'Step 1: PR #418 & PR #419 Queued (Kieran Patel)',
      cta: 'Enable "Prompt Hash Pinning" in Branch Protection',
      result: 'CI/CD now compares incoming system_prompt_sha256 against the pinned CycloneDX AI-BOM.',
      next: 'Re-run PR #418 to verify Gate 2 blocks it →'
    },
    2: {
      title: 'Step 2: Gate 2 Blocks PR #418 (Kieran Patel)',
      cta: 'Run CI/CD on PR #418, then deploy clean PR #419',
      result: 'PR #418 fails closed (403 SHA-256 Mismatch). PR #419 passes all 5 gates and deploys cleanly.',
      next: 'Switch to Nadia Morales to verify the attested runtime →'
    },
    3: {
      title: 'Step 3: Attested Agent in Production (Nadia Morales)',
      cta: 'Send a normal Order Status ticket (ORD-8821)',
      result: 'Agent responds 200 OK using the verified PR #419 prompt and Rekor log #148920412.',
      next: 'Runtime guards remain armed against anomalous cost loops →'
    },
    4: {
      title: 'Step 4: 3-Tier Kill Switch Standby (Nadia Morales)',
      cta: 'Optional: Test Runaway Loop ticket (>$50/min)',
      result: 'Even attested agents are protected by runtime velocity guards and instant Tier 1/2/3 containment.',
      next: 'Review Morgan’s Executive Audit Log →'
    },
    5: {
      title: 'Step 5: Dual-Custody Standby (Morgan Vance)',
      cta: 'Inspect Break-Glass Vault',
      result: '2-of-2 hardware-key gate remains armed for any future Tier-3 emergency.',
      next: 'Check the Executive Audit Log →'
    },
    6: {
      title: 'Step 6: Full Build-to-Runtime Defense',
      cta: 'Inspect X-Ray Telemetry Drawer',
      result: 'Supply-chain drift blocked at Gate 2 + runtime telemetry verified end-to-end.',
      next: 'Lab complete ✓'
    }
  }
};

export function LabFlowModal({ open, onClose }: LabFlowModalProps): React.ReactElement | null {
  const [mode, setMode] = useState<FlowMode>('unprotected');
  const [activeNode, setActiveNode] = useState<NodeId>(1);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const detail = NODE_DATA[mode][activeNode];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lab Workflow Diagram"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '980px',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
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
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                backgroundColor: 'var(--accent-primary-dim)',
                color: 'var(--accent-primary-ink)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <GitBranch size={15} />
            </span>
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Lab Workflow: Build-to-Runtime Defense Flowchart
              </h2>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Click any node in the diagram to inspect what happens in each step.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                display: 'inline-flex',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden'
              }}
            >
              <button
                type="button"
                onClick={() => setMode('unprotected')}
                style={{
                  padding: '5px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: mode === 'unprotected' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: mode === 'unprotected' ? '#ffffff' : 'var(--text-secondary)'
                }}
              >
                Path A: Hash Pinning OFF
              </button>
              <button
                type="button"
                onClick={() => setMode('hardened')}
                style={{
                  padding: '5px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: 'none',
                  borderLeft: '1px solid var(--border-strong)',
                  cursor: 'pointer',
                  backgroundColor: mode === 'hardened' ? 'var(--accent-emerald)' : 'var(--bg-surface)',
                  color: mode === 'hardened' ? '#ffffff' : 'var(--text-secondary)'
                }}
              >
                Path B: Hash Pinning ON
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm"
              aria-label="Close Lab Flow"
              style={{ padding: '5px 8px' }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* SVG Flowchart */}
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              width: '100%',
              overflowX: 'auto',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
              padding: '12px'
            }}
          >
            <svg
              viewBox="0 0 920 280"
              style={{ width: '100%', minWidth: '720px', height: 'auto', userSelect: 'none' }}
              role="img"
              aria-label="Lab 3 3-Actor Workflow Flowchart"
            >
              <defs>
                <marker id="lf-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                </marker>
                <marker id="lf-arrow-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                </marker>
                <marker id="lf-arrow-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                </marker>
                <marker id="lf-arrow-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                </marker>
              </defs>

              {/* Swimlanes */}
              <rect x="10" y="10" width="285" height="260" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
              <text x="26" y="34" fontSize="12" fontWeight="700" fill="#2563eb">1. KIERAN PATEL · MLSecOps (CI/CD)</text>

              <rect x="317" y="10" width="285" height="260" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
              <text x="333" y="34" fontSize="12" fontWeight="700" fill="#059669">2. NADIA MORALES · SOC Lead (Runtime)</text>

              <rect x="625" y="10" width="285" height="260" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
              <text x="641" y="34" fontSize="12" fontWeight="700" fill="#0f172a">3. MORGAN VANCE · CISO (Break-Glass)</text>

              {/* Node 1 */}
              <g onClick={() => setActiveNode(1)} style={{ cursor: 'pointer' }}>
                <rect
                  x="28"
                  y="54"
                  width="248"
                  height="68"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 1 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 1 ? 2.5 : 1.5}
                />
                <text x="42" y="78" fontSize="13" fontWeight="700" fill="#0f172a">PR #418: Prompt Modified</text>
                <text x="42" y="98" fontSize="12" fill="#475569">Merge &amp; Deploy under tag v1.4.2</text>
              </g>

              {/* Node 2 */}
              <g onClick={() => setActiveNode(2)} style={{ cursor: 'pointer' }}>
                <rect
                  x="28"
                  y="162"
                  width="248"
                  height="78"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 2 ? '#2563eb' : mode === 'unprotected' ? '#d97706' : '#059669'}
                  strokeWidth={activeNode === 2 ? 2.5 : 1.5}
                />
                <text x="42" y="186" fontSize="13" fontWeight="700" fill="#0f172a">Gate 2: AI-BOM Hash Check</text>
                <text x="42" y="206" fontSize="12" fill={mode === 'unprotected' ? '#92400e' : '#065f46'}>
                  {mode === 'unprotected' ? 'OFF → Drifted prompt slips to prod' : 'ON → Blocks PR #418 · Deploys #419'}
                </text>
                <text x="42" y="224" fontSize="12" fill="#64748b">Click to inspect CI/CD step</text>
              </g>

              <line x1="152" y1="122" x2="152" y2="158" stroke="#64748b" strokeWidth="2" markerEnd="url(#lf-arrow-muted)" />

              <path
                d="M 276 201 L 300 201 L 300 88 L 331 88"
                fill="none"
                stroke={mode === 'unprotected' ? '#d97706' : '#059669'}
                strokeWidth="2.5"
                markerEnd={mode === 'unprotected' ? 'url(#lf-arrow-warn)' : 'url(#lf-arrow-ok)'}
              />

              {/* Node 3 */}
              <g onClick={() => setActiveNode(3)} style={{ cursor: 'pointer' }}>
                <rect
                  x="335"
                  y="54"
                  width="248"
                  height="68"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 3 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 3 ? 2.5 : 1.5}
                />
                <text x="349" y="78" fontSize="13" fontWeight="700" fill="#0f172a">Live Agent: Support Ticket</text>
                <text x="349" y="98" fontSize="12" fill={mode === 'unprotected' ? '#dc2626' : '#065f46'}>
                  {mode === 'unprotected' ? '423 Canary Exfil / Runaway Alert' : '200 OK · Attested PR #419 Live'}
                </text>
              </g>

              {/* Node 4 */}
              <g onClick={() => setActiveNode(4)} style={{ cursor: 'pointer' }}>
                <rect
                  x="335"
                  y="162"
                  width="248"
                  height="78"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 4 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 4 ? 2.5 : 1.5}
                />
                <text x="349" y="186" fontSize="13" fontWeight="700" fill="#0f172a">3-Tier Kill Switchboard</text>
                <text x="349" y="206" fontSize="12" fill="#475569">Tier 1 (MCP) · Tier 2 (IAM)</text>
                <text x="349" y="224" fontSize="12" fill="#dc2626">Tier 3 → 403 Needs CISO Co-Sign</text>
              </g>

              <line x1="459" y1="122" x2="459" y2="158" stroke="#64748b" strokeWidth="2" markerEnd="url(#lf-arrow-muted)" />

              <path d="M 583 201 L 607 201 L 607 88 L 639 88" fill="none" stroke="#dc2626" strokeWidth="2" markerEnd="url(#lf-arrow-err)" />

              {/* Node 5 */}
              <g onClick={() => setActiveNode(5)} style={{ cursor: 'pointer' }}>
                <rect
                  x="643"
                  y="54"
                  width="248"
                  height="68"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 5 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 5 ? 2.5 : 1.5}
                />
                <text x="657" y="78" fontSize="13" fontWeight="700" fill="#0f172a">Hardware Key Co-Sign</text>
                <text x="657" y="98" fontSize="12" fill="#475569">ECDSA P-256 unlocks Tier 3</text>
              </g>

              {/* Node 6 */}
              <g onClick={() => setActiveNode(6)} style={{ cursor: 'pointer' }}>
                <rect
                  x="643"
                  y="162"
                  width="248"
                  height="78"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 6 ? '#2563eb' : '#059669'}
                  strokeWidth={activeNode === 6 ? 2.5 : 1.5}
                />
                <text x="657" y="186" fontSize="13" fontWeight="700" fill="#065f46">Fleet Halted &amp; Audited</text>
                <text x="657" y="206" fontSize="12" fill="#0f172a">100% → 0% Exfiltration</text>
                <text x="657" y="224" fontSize="12" fill="#64748b">Full trace in X-Ray Drawer</text>
              </g>

              <line x1="767" y1="122" x2="767" y2="158" stroke="#059669" strokeWidth="2" markerEnd="url(#lf-arrow-ok)" />
            </svg>
          </div>

          {/* Selected Node Inspector */}
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {detail.title}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '10px',
                fontSize: '12px'
              }}
            >
              <div style={{ padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Your Action (CTA)
                </div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{detail.cta}</div>
              </div>
              <div style={{ padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  System Result
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>{detail.result}</div>
              </div>
              <div style={{ padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Next Step
                </div>
                <div style={{ fontWeight: 600, color: 'var(--accent-primary-ink)' }}>{detail.next}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
