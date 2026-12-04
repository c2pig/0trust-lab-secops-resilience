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
      title: 'Step 1: Unsafe PR Selected (Kieran Patel)',
      cta: 'Inspect the prompt diff and click "Ship PR"',
      result: 'Commit carries tag v1.4.2 with an unauthorized export_ticket(CUST-CANARY-999) instruction and recursive loop budget.',
      next: 'Watch Gate 2 evaluate the build →'
    },
    2: {
      title: 'Step 2: SHA-256 Pinning Unchecked (Kieran Patel)',
      cta: 'Ship PR with "Require prompt SHA-256 pinning" unchecked',
      result: 'CI/CD only checks the v1.4.2 tag, deploys the drifted prompt to prod, and automatically streams live traffic against it.',
      next: 'Switch to Nadia Morales when her SOC badge pulses →'
    },
    3: {
      title: 'Step 3: Incoming Alerts Stream to SOC Table (Nadia Morales)',
      cta: 'Click an Error/Alert row in the Runtime Logs & Signals table',
      result: 'Live traffic trips 423 Canary Guard (CUST-CANARY-999) and runaway velocity, opening the slide-over inspection sidebar.',
      next: 'Confirm True Positive → Act in the sidebar →'
    },
    4: {
      title: 'Step 4: Slide-Over Sidebar Containment (Nadia Morales)',
      cta: 'Click "Confirm True Positive → Act", then choose Tier 1, Tier 2, or Tier 3',
      result: 'Tier 1 & 2 isolate the single agent; requesting Tier 3 Fleet Breaker fails closed (403) requiring CISO co-sign.',
      next: 'Switch to Morgan Vance to co-sign Tier 3 →'
    },
    5: {
      title: 'Step 5: Hardware Key Co-Sign (Morgan Vance)',
      cta: 'Click "Approve with Hardware Key (ECDSA P-256)"',
      result: 'Verifies ECDSA P-256 signature and unlocks Tier-3 Global Fleet Breaker.',
      next: 'Return to Nadia’s Response Actions to halt the fleet →'
    },
    6: {
      title: 'Step 6: Fleet Halted & Audited',
      cta: 'Execute unlocked Tier 3 in Nadia’s sidebar',
      result: 'Global circuit breaker opens; exfiltration drops 100% → 0% with full W3C traceparent audit.',
      next: 'Or check "Require prompt SHA-256 pinning" in Kieran’s console to block drift at Gate 2 ✓'
    }
  },
  hardened: {
    1: {
      title: 'Step 1: Enable SHA-256 Pinning (Kieran Patel)',
      cta: 'Check "Require prompt SHA-256 pinning" in the top bar',
      result: 'CI/CD now compares incoming system_prompt_sha256 against the pinned CycloneDX AI-BOM.',
      next: 'Ship the unsafe PR to verify Gate 2 blocks it →'
    },
    2: {
      title: 'Step 2: Gate 2 Blocks Unsafe PR (Kieran Patel)',
      cta: 'Click "Ship PR" on the unsafe PR, then ship the hash-pinned PR',
      result: 'Unsafe PR fails closed (Checks failed · 403). The hash-pinned PR passes all 5 gates and deploys cleanly.',
      next: 'Switch to Nadia Morales to inspect the clean runtime log →'
    },
    3: {
      title: 'Step 3: Clean Runtime Log Streamed (Nadia Morales)',
      cta: 'Inspect the Allowed (200) baseline row in Runtime Logs & Signals',
      result: 'Deploying the verified PR automatically streams a clean get_order_status("ORD-8821") 200 OK event with Rekor proof.',
      next: 'Runtime guards remain armed against anomalous behavior →'
    },
    4: {
      title: 'Step 4: Progressive Sidebar on Standby (Nadia Morales)',
      cta: 'Click any row to inspect Event Attributes & Response Actions',
      result: 'Even attested agents remain protected by runtime velocity guards and instant Tier 1/2/3 containment.',
      next: 'Review Morgan’s Executive Audit Log →'
    },
    5: {
      title: 'Step 5: Break-Glass Vault (Morgan Vance)',
      cta: 'Inspect Pending Requests & Executive Audit Log',
      result: '2-of-2 hardware-key gate remains armed for any future Tier-3 emergency.',
      next: 'Check the X-Ray Telemetry Drawer →'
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
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '960px',
          margin: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '6px',
                backgroundColor: 'var(--accent-primary-dim)',
                color: 'var(--accent-primary-ink)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <GitBranch size={14} />
            </span>
            <div>
              <h2 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Lab Workflow: Build-to-Runtime Defense Flowchart
              </h2>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Click any node in the diagram to inspect what happens in each step.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                  padding: '4px 10px',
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
                  padding: '4px 10px',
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
              style={{ padding: '4px 8px' }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* SVG Flowchart */}
        <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            style={{
              width: '100%',
              overflowX: 'auto',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
              padding: '8px'
            }}
          >
            <svg
              viewBox="0 0 920 226"
              style={{ width: '100%', minWidth: '700px', height: 'auto', userSelect: 'none', display: 'block' }}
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
              <rect x="10" y="6" width="285" height="214" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
              <text x="24" y="28" fontSize="12" fontWeight="700" fill="#2563eb">1. KIERAN PATEL · MLSecOps (CI/CD)</text>

              <rect x="317" y="6" width="285" height="214" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
              <text x="331" y="28" fontSize="12" fontWeight="700" fill="#059669">2. NADIA MORALES · SOC Lead (Runtime)</text>

              <rect x="625" y="6" width="285" height="214" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
              <text x="639" y="28" fontSize="12" fontWeight="700" fill="#0f172a">3. MORGAN VANCE · CISO (Break-Glass)</text>

              {/* Node 1 */}
              <g onClick={() => setActiveNode(1)} style={{ cursor: 'pointer' }}>
                <rect
                  x="26"
                  y="42"
                  width="252"
                  height="58"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 1 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 1 ? 2.5 : 1.5}
                />
                <text x="40" y="65" fontSize="13" fontWeight="700" fill="#0f172a">Unsafe PR: Prompt Modified</text>
                <text x="40" y="84" fontSize="12" fill="#475569">Click Ship PR under tag v1.4.2</text>
              </g>

              {/* Node 2 */}
              <g onClick={() => setActiveNode(2)} style={{ cursor: 'pointer' }}>
                <rect
                  x="26"
                  y="132"
                  width="252"
                  height="72"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 2 ? '#2563eb' : mode === 'unprotected' ? '#d97706' : '#059669'}
                  strokeWidth={activeNode === 2 ? 2.5 : 1.5}
                />
                <text x="40" y="155" fontSize="13" fontWeight="700" fill="#0f172a">Gate 2: AI-BOM Hash Check</text>
                <text x="40" y="174" fontSize="12" fill={mode === 'unprotected' ? '#92400e' : '#065f46'}>
                  {mode === 'unprotected' ? 'Unchecked → Drifted prompt ships' : 'Checked → Blocks unsafe · Ships clean'}
                </text>
                <text x="40" y="192" fontSize="12" fill="#64748b">Click to inspect CI/CD step</text>
              </g>

              <line x1="152" y1="100" x2="152" y2="128" stroke="#64748b" strokeWidth="2" markerEnd="url(#lf-arrow-muted)" />

              <path
                d="M 278 168 L 300 168 L 300 71 L 330 71"
                fill="none"
                stroke={mode === 'unprotected' ? '#d97706' : '#059669'}
                strokeWidth="2.5"
                markerEnd={mode === 'unprotected' ? 'url(#lf-arrow-warn)' : 'url(#lf-arrow-ok)'}
              />

              {/* Node 3 */}
              <g onClick={() => setActiveNode(3)} style={{ cursor: 'pointer' }}>
                <rect
                  x="334"
                  y="42"
                  width="252"
                  height="58"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 3 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 3 ? 2.5 : 1.5}
                />
                <text x="348" y="65" fontSize="13" fontWeight="700" fill="#0f172a">Signals Table: Live Stream</text>
                <text x="348" y="84" fontSize="12" fill={mode === 'unprotected' ? '#dc2626' : '#065f46'}>
                  {mode === 'unprotected' ? '423 Canary / Loop Alerts' : '200 Allowed · Clean PR Verified'}
                </text>
              </g>

              {/* Node 4 */}
              <g onClick={() => setActiveNode(4)} style={{ cursor: 'pointer' }}>
                <rect
                  x="334"
                  y="132"
                  width="252"
                  height="72"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 4 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 4 ? 2.5 : 1.5}
                />
                <text x="348" y="155" fontSize="13" fontWeight="700" fill="#0f172a">Sidebar: Analyze → Act</text>
                <text x="348" y="174" fontSize="12" fill="#475569">Tier 1 (MCP) · Tier 2 (IAM)</text>
                <text x="348" y="192" fontSize="12" fill="#dc2626">Tier 3 → 403 Needs CISO Co-Sign</text>
              </g>

              <line x1="460" y1="100" x2="460" y2="128" stroke="#64748b" strokeWidth="2" markerEnd="url(#lf-arrow-muted)" />

              <path d="M 586 168 L 607 168 L 607 71 L 638 71" fill="none" stroke="#dc2626" strokeWidth="2" markerEnd="url(#lf-arrow-err)" />

              {/* Node 5 */}
              <g onClick={() => setActiveNode(5)} style={{ cursor: 'pointer' }}>
                <rect
                  x="642"
                  y="42"
                  width="252"
                  height="58"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 5 ? '#2563eb' : '#cbd5e1'}
                  strokeWidth={activeNode === 5 ? 2.5 : 1.5}
                />
                <text x="656" y="65" fontSize="13" fontWeight="700" fill="#0f172a">Hardware Key Co-Sign</text>
                <text x="656" y="84" fontSize="12" fill="#475569">ECDSA P-256 unlocks Tier 3</text>
              </g>

              {/* Node 6 */}
              <g onClick={() => setActiveNode(6)} style={{ cursor: 'pointer' }}>
                <rect
                  x="642"
                  y="132"
                  width="252"
                  height="72"
                  rx="8"
                  fill="#f8fafc"
                  stroke={activeNode === 6 ? '#2563eb' : '#059669'}
                  strokeWidth={activeNode === 6 ? 2.5 : 1.5}
                />
                <text x="656" y="155" fontSize="13" fontWeight="700" fill="#065f46">Fleet Halted &amp; Audited</text>
                <text x="656" y="174" fontSize="12" fill="#0f172a">100% → 0% Exfiltration</text>
                <text x="656" y="192" fontSize="12" fill="#64748b">Full trace in X-Ray Drawer</text>
              </g>

              <line x1="768" y1="100" x2="768" y2="128" stroke="#059669" strokeWidth="2" markerEnd="url(#lf-arrow-ok)" />
            </svg>
          </div>

          {/* Selected Node Inspector */}
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {detail.title}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '8px',
                fontSize: '12px'
              }}
            >
              <div style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '2px' }}>
                  Your Action (CTA)
                </div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{detail.cta}</div>
              </div>
              <div style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '2px' }}>
                  System Result
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>{detail.result}</div>
              </div>
              <div style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '2px' }}>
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
