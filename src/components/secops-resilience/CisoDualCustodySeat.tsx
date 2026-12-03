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
      {/* Enterprise App Top Bar */}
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

      {/* Compact KPI Strip */}
      <div
        style={{
          padding: '12px 18px',
          backgroundColor: 'var(--bg-canvas)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '12px'
        }}
      >
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Dual-Custody Gate
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
            {cisoCosignVerified ? 'Unlocked (2-of-2)' : 'Locked (Fail-Closed 403)'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Cryptographic Assertion
          </div>
          <div className="mono" style={{ fontSize: '12.5px', fontWeight: 700, marginTop: '2px' }}>
            {fido2AssertionId ?? 'Pending Hardware Tap'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            AI-BOM Gate
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
            {enforceHashPinning ? 'Hash Pinning: ON' : 'Hash Pinning: OFF'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Blast-Radius Delta
          </div>
          <div
            style={{
              fontSize: '13.5px',
              fontWeight: 700,
              marginTop: '2px',
              color: activeKillSwitchTier !== 'NONE' ? 'var(--accent-emerald-ink)' : 'var(--text-secondary)'
            }}
          >
            {activeKillSwitchTier !== 'NONE'
              ? `100% → 0% Exfil (${containmentClockMs ?? 0}ms)`
              : 'Awaiting Containment'}
          </div>
        </div>
      </div>

      {/* Main Vault Body */}
      <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div
          id="tour-ciso-cosign"
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            border: `1px solid ${cisoCosignRequested && !cisoCosignVerified ? 'var(--accent-amber-border)' : 'var(--border-subtle)'}`,
            backgroundColor: 'var(--bg-canvas)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Fingerprint size={16} />
              <span>Break-Glass Ticket: Tier-3 Global Fleet Circuit Breaker</span>
            </h3>
            <span className={`badge ${cisoCosignVerified ? 'badge-emerald' : 'badge-amber'}`}>
              {cisoCosignVerified ? 'FIDO2 SIGNED' : cisoCosignRequested ? 'PENDING CO-SIGN' : 'STANDBY'}
            </span>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            {cisoCosignRequested && !cisoCosignVerified
              ? 'Nadia Morales (SOC Lead) requested Tier-3 Global Fleet Circuit Breaker. Sign the WebCrypto ECDSA P-256 hardware-key challenge below (no personal keychain clutter) to unlock 2-of-2 execution.'
              : 'Tier 3 fails closed (403 DUAL_CUSTODY_REQUIRED) until Morgan Vance signs the cryptographic challenge, preventing unilateral fleet-wide outages.'}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              disabled={busy || signing || cisoCosignVerified}
              className="btn btn-primary"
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
              <button type="button" className="btn btn-emerald" onClick={onSwitchToSoc}>
                <ArrowLeft size={14} />
                <span>Return to Nadia to Halt Fleet</span>
              </button>
            )}
          </div>
        </div>

        {/* Containment & Attestation Audit Log */}
        <div
          style={{
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)'
          }}
        >
          <h3 style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '8px' }}>
            Executive Containment &amp; Attestation Audit Log
          </h3>
          {timeline.length === 0 ? (
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              No audit events recorded yet. Run PR #418/#419 in Kieran’s console or trigger a canary probe in Nadia’s War Room.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {timeline.slice().reverse().map((evt) => (
                <div
                  key={evt.id}
                  style={{
                    padding: '8px 12px',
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
    </section>
  );
}
