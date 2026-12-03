import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Fingerprint, KeyRound, Lock } from 'lucide-react';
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
  onSwitchToSoc: () => void;
}

export function CisoDualCustodySeat({
  cisoCosignVerified,
  cisoCosignRequested,
  fido2AssertionId,
  enforceHashPinning,
  activeKillSwitchTier,
  containmentClockMs,
  timeline,
  busy,
  onCisoCosign,
  onSwitchToSoc
}: CisoDualCustodySeatProps): React.ReactElement {
  const [signing, setSigning] = useState(false);

  const statusPill = cisoCosignVerified
    ? { label: 'FIDO2 Co-Signed', bg: '#064e3b', fg: '#6ee7b7', border: '#047857' }
    : cisoCosignRequested
      ? { label: 'Co-Sign Requested', bg: '#451a03', fg: '#fcd34d', border: '#92400e' }
      : { label: 'Dual-Custody Standby', bg: '#1e293b', fg: '#cbd5e1', border: '#334155' };

  const handleSignClick = async () => {
    setSigning(true);
    try {
      await onCisoCosign();
    } finally {
      setSigning(false);
    }
  };

  return (
    <section
      aria-label="CISO Break-Glass Vault"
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
          <span style={{ fontSize: '15px', fontWeight: 700 }}>CISO Break-Glass Approval Vault</span>
          <span
            className="mono"
            style={{
              fontSize: '12px',
              color: '#cbd5e1',
              borderLeft: '1px solid #334155',
              paddingLeft: '10px'
            }}
          >
            2-of-2 WebCrypto ECDSA / FIDO2
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px', color: '#e2e8f0' }}>Morgan Vance · CISO</span>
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

      {/* Focused 3-Metric Custody Posture Strip */}
      <div className="secops-posture-strip">
        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Break-Glass Request
            </span>
            <span className={`badge mono ${cisoCosignVerified ? 'badge-emerald' : cisoCosignRequested ? 'badge-amber' : ''}`}>
              {cisoCosignVerified ? 'UNLOCKED' : cisoCosignRequested ? '403 PENDING' : 'STANDBY'}
            </span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700 }}>
            {cisoCosignVerified
              ? 'Tier 3 Authorized (2-of-2)'
              : cisoCosignRequested
                ? 'SOC Break-Glass Pending'
                : 'No Active Escalation'}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            Tier 3 Global Fleet Circuit Breaker
          </div>
        </div>

        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Target Blast Radius
            </span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {enforceHashPinning ? 'Pinning: ON' : 'Pinning: OFF'}
            </span>
          </div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: activeKillSwitchTier !== 'NONE' ? 'var(--accent-emerald-ink)' : 'var(--text-primary)'
            }}
          >
            {activeKillSwitchTier !== 'NONE'
              ? `100% → 0% Exfil (${containmentClockMs ?? 0}ms)`
              : 'All Production Agent Pods'}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            Requires 2-of-2 SOC + CISO quorum
          </div>
        </div>

        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Hardware Key Custody
            </span>
            <span className={`badge mono ${cisoCosignVerified ? 'badge-emerald' : 'badge-amber'}`}>
              {cisoCosignVerified ? 'VERIFIED' : 'LOCKED'}
            </span>
          </div>
          <div className="mono" style={{ fontSize: '13px', fontWeight: 700 }}>
            {fido2AssertionId ?? 'FIDO2 / ECDSA P-256'}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            {cisoCosignVerified ? 'Cryptographic assertion recorded' : 'Tap FIDO2 key to unlock Tier 3'}
          </div>
        </div>
      </div>

      {/* 2-Pane CISO Workspace: Escalation Context -> Hardware FIDO2 Vault */}
      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div className="secops-2pane">
          {/* Pane 1: Escalation Context & Audit Log */}
          <div className="secops-pane">
            <div className="secops-pane-header">
              <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Escalation Context &amp; Evidence</span>
              <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Quorum: 2-of-2</span>
            </div>
            <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
              <div
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${cisoCosignRequested && !cisoCosignVerified ? 'var(--accent-amber-border)' : 'var(--border-subtle)'}`,
                  backgroundColor: cisoCosignRequested && !cisoCosignVerified ? 'var(--accent-amber-dim)' : 'var(--bg-surface)',
                  fontSize: '12.5px',
                  color: 'var(--text-secondary)'
                }}
              >
                {cisoCosignRequested && !cisoCosignVerified
                  ? 'Nadia Morales (SOC Lead) requested Tier-3 Global Fleet Circuit Breaker. Verify the audit timeline below and sign the WebCrypto ECDSA P-256 hardware-key challenge to unlock 2-of-2 execution.'
                  : 'Tier 3 fails closed (403 DUAL_CUSTODY_REQUIRED) until Morgan Vance signs the cryptographic challenge, preventing unilateral fleet-wide outages.'}
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Executive Containment &amp; Attestation Audit Log
                </div>
                {timeline.length === 0 ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    No audit events recorded yet. Ship a release in Kieran’s console or trigger a canary detection in Nadia’s SOC console.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {timeline.slice(-5).reverse().map((evt) => (
                      <div
                        key={evt.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-surface)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          fontSize: '12px'
                        }}
                      >
                        <div>
                          <span className="mono" style={{ fontWeight: 700 }}>T+{evt.tPlusMs}ms</span> ·{' '}
                          <strong>{evt.actor}</strong> — {evt.action}
                          <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>{evt.detail}</div>
                        </div>
                        <span
                          className={`badge ${
                            evt.outcome === 'DETECTED'
                              ? 'badge-crimson'
                              : evt.outcome === 'BLOCKED'
                                ? 'badge-amber'
                                : 'badge-emerald'
                          }`}
                        >
                          {evt.outcome}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pane 2: Hardware FIDO2 Signing Vault (#tour-ciso-cosign) */}
          <div id="tour-ciso-cosign" className="secops-pane">
            <div className="secops-pane-header">
              <span style={{ fontSize: '12.5px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Fingerprint size={15} />
                <span>Hardware FIDO2 Co-Sign</span>
              </span>
              <span className={`badge mono ${cisoCosignVerified ? 'badge-emerald' : 'badge-amber'}`}>
                {cisoCosignVerified ? 'FIDO2 SIGNED' : cisoCosignRequested ? 'PENDING CO-SIGN' : 'STANDBY'}
              </span>
            </div>

            <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
              <div
                className="mono"
                style={{
                  backgroundColor: '#0f172a',
                  color: '#e2e8f0',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '11.5px',
                  lineHeight: 1.7
                }}
              >
                <div>
                  <span style={{ color: '#94a3b8' }}>ALGORITHM:</span> ECDSA P-256 (WebCrypto)
                </div>
                <div>
                  <span style={{ color: '#94a3b8' }}>TARGET:</span> Tier 3 Global Fleet Breaker
                </div>
                <div>
                  <span style={{ color: '#94a3b8' }}>ASSERTION:</span>{' '}
                  <span style={{ color: cisoCosignVerified ? '#6ee7b7' : '#fcd34d' }}>
                    {fido2AssertionId ?? 'Pending hardware signature'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  disabled={busy || signing || cisoCosignVerified}
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => void handleSignClick()}
                >
                  {cisoCosignVerified ? <CheckCircle2 size={14} /> : <Lock size={14} />}
                  <span>
                    {signing
                      ? 'Signing ECDSA P-256 Challenge…'
                      : cisoCosignVerified
                        ? `Co-Signed (${fido2AssertionId})`
                        : 'Approve with Hardware Key (ECDSA P-256)'}
                  </span>
                </button>

                {cisoCosignVerified && (
                  <button
                    type="button"
                    className="btn btn-emerald"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={onSwitchToSoc}
                  >
                    <ArrowLeft size={14} />
                    <span>Return to Nadia to Halt Fleet</span>
                  </button>
                )}
              </div>

              <div
                className="mono"
                style={{
                  marginTop: 'auto',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '11.5px',
                  color: 'var(--text-muted)'
                }}
              >
                <span>Tier 3 Circuit Breaker:</span>
                <strong style={{ color: cisoCosignVerified ? 'var(--accent-emerald-ink)' : 'var(--accent-amber-ink)' }}>
                  {cisoCosignVerified ? 'UNLOCKED (2-of-2)' : 'LOCKED (403)'}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
