import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Fingerprint, KeyRound, ShieldCheck, XCircle } from 'lucide-react';
import { ContainmentTimelineEvent, KillSwitchTierId } from '../../contracts/secopsContract';

export interface CisoDualCustodySeatProps {
  cisoCosignVerified: boolean;
  cisoCosignRequested: boolean;
  fido2AssertionId: string | null;
  enforceHashPinning: boolean;
  activeKillSwitchTier: KillSwitchTierId;
  containmentClockMs: number | null;
  timeline: ContainmentTimelineEvent[];
  busy: boolean;
  onCisoCosign: () => Promise<void> | void;
  onCisoDeny?: () => void;
  onSwitchToSoc: () => void;
}

export function CisoDualCustodySeat({
  cisoCosignVerified,
  cisoCosignRequested,
  fido2AssertionId,
  activeKillSwitchTier,
  containmentClockMs,
  timeline,
  busy,
  onCisoCosign,
  onCisoDeny,
  onSwitchToSoc
}: CisoDualCustodySeatProps): React.ReactElement {
  const [signing, setSigning] = useState(false);

  const handleSignClick = async () => {
    setSigning(true);
    try {
      await onCisoCosign();
    } finally {
      setSigning(false);
    }
  };

  const pendingCount = cisoCosignRequested && !cisoCosignVerified ? 1 : 0;

  return (
    <section
      aria-label="Break-Glass Approvals"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden'
      }}
    >
      {/* Top Bar */}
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
              backgroundColor: '#7c3aed',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <KeyRound size={15} />
          </span>
          <span style={{ fontSize: '15px', fontWeight: 700 }}>Break-Glass Approvals</span>
          <span
            className="mono"
            style={{
              fontSize: '12px',
              color: '#cbd5e1',
              borderLeft: '1px solid #334155',
              paddingLeft: '10px'
            }}
          >
            prod-us-central1 · erp-agents
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px', color: '#e2e8f0' }}>Morgan Vance · CISO</span>
        </div>
      </div>

      {/* Main Workspace */}
      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Pending Approval Requests (#tour-ciso-cosign) */}
        <div id="tour-ciso-cosign" className="secops-pane">
          <div className="secops-pane-header">
            <span style={{ fontSize: '12.5px', fontWeight: 700 }}>
              Pending Approval Requests ({pendingCount})
            </span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              FIDO2 / ECDSA P-256
            </span>
          </div>

          <div style={{ padding: '14px' }}>
            {cisoCosignVerified ? (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--accent-emerald-border)',
                  backgroundColor: 'var(--accent-emerald-dim)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <CheckCircle2 size={18} style={{ color: 'var(--accent-emerald-ink)', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-emerald-ink)' }}>
                      {activeKillSwitchTier === 'TIER_3_GLOBAL_BREAKER'
                        ? `Production Agent Fleet Halted (${containmentClockMs ?? 0}ms)`
                        : 'Approved: Halt Production Agent Fleet'}
                    </div>
                    <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Security key assertion: {fido2AssertionId}
                    </div>
                  </div>
                </div>
                {activeKillSwitchTier !== 'TIER_3_GLOBAL_BREAKER' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-emerald"
                    onClick={onSwitchToSoc}
                  >
                    <ArrowLeft size={13} />
                    <span>Return to Nadia to Halt Fleet</span>
                  </button>
                )}
              </div>
            ) : cisoCosignRequested ? (
              <div
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--accent-amber-border)',
                  backgroundColor: 'var(--bg-canvas)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Halt Production Agent Fleet
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Requested by <strong>Nadia Morales (SOC Lead)</strong> · Requires CISO hardware-key approval
                    </div>
                  </div>
                  <span className="badge badge-amber mono">Approval required</span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                    fontSize: '12px'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>TARGET CLUSTER</div>
                    <div className="mono" style={{ fontWeight: 600, marginTop: '2px' }}>prod-us-central1 (erp-agents)</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>BLAST RADIUS</div>
                    <div style={{ fontWeight: 600, marginTop: '2px' }}>3 active agent workloads</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>POLICY GATE</div>
                    <div className="mono" style={{ fontWeight: 600, marginTop: '2px' }}>403 · 2-of-2 Sign-Off</div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <button
                    type="button"
                    disabled={busy || signing}
                    className="btn btn-primary"
                    onClick={() => void handleSignClick()}
                  >
                    <Fingerprint size={14} />
                    <span>{signing ? 'Verifying Security Key…' : 'Approve with Security Key'}</span>
                  </button>
                  {onCisoDeny && (
                    <button
                      type="button"
                      disabled={busy || signing}
                      className="btn"
                      onClick={onCisoDeny}
                    >
                      <XCircle size={14} />
                      <span>Deny</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '20px 14px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '12.5px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <ShieldCheck size={20} style={{ color: 'var(--text-muted)' }} />
                <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>No pending approval requests</div>
                <div>
                  High-impact containment escalations from SOC requiring CISO sign-off will appear here automatically.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Approval & Audit History Table */}
        <div className="secops-pane">
          <div className="secops-pane-header">
            <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Audit History</span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {timeline.length} events
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            {timeline.length === 0 ? (
              <div style={{ padding: '14px', fontSize: '12px', color: 'var(--text-muted)' }}>
                No audit events recorded yet.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                <thead>
                  <tr
                    className="mono"
                    style={{
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      borderBottom: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-canvas)'
                    }}
                  >
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>OFFSET</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>ACTOR</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>EVENT</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>DETAIL</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>OUTCOME</th>
                  </tr>
                </thead>
                <tbody>
                  {timeline.slice(-8).reverse().map((evt) => (
                    <tr key={evt.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td className="mono" style={{ padding: '9px 12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        T+{evt.tPlusMs}ms
                      </td>
                      <td style={{ padding: '9px 12px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {evt.actor}
                      </td>
                      <td className="mono" style={{ padding: '9px 12px', whiteSpace: 'nowrap' }}>
                        {evt.action}
                      </td>
                      <td style={{ padding: '9px 12px', color: 'var(--text-secondary)' }}>
                        {evt.detail}
                      </td>
                      <td style={{ padding: '9px 12px', whiteSpace: 'nowrap' }}>
                        <span
                          className={`badge ${
                            evt.outcome === 'DETECTED'
                              ? 'badge-crimson'
                              : evt.outcome === 'BLOCKED'
                                ? 'badge-amber'
                                : evt.outcome === 'RESET'
                                  ? 'badge-slate'
                                  : 'badge-emerald'
                          }`}
                        >
                          {evt.outcome}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

