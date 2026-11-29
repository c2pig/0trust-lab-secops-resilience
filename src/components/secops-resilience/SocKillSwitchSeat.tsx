import React from 'react';
import { Activity, ArrowRight, Cpu, ShieldAlert, Zap } from 'lucide-react';
import {
  AgentFleetNode,
  ContainmentTimelineEvent,
  KillSwitchTierId,
  RuntimeScenarioId
} from '../../contracts/secopsContract';

export interface SocKillSwitchSeatProps {
  activeKillSwitchTier: KillSwitchTierId;
  canaryTripped: boolean;
  velocityAlertActive: boolean;
  containmentClockMs: number | null;
  cisoCosignVerified: boolean;
  tier3BlockedWithoutCosign: boolean;
  fleet: AgentFleetNode[];
  timeline: ContainmentTimelineEvent[];
  busy: boolean;
  onRunRuntimeProbe: (scenario: RuntimeScenarioId) => void;
  onTriggerKillSwitch: (
    action: 'TIER_1_MCP_FREEZE' | 'TIER_2_IAM_DENY' | 'TIER_3_GLOBAL_BREAKER' | 'RESET'
  ) => void;
  onSwitchToCiso: () => void;
}

export function SocKillSwitchSeat({
  activeKillSwitchTier,
  canaryTripped,
  velocityAlertActive,
  containmentClockMs,
  cisoCosignVerified,
  tier3BlockedWithoutCosign,
  fleet,
  timeline,
  busy,
  onRunRuntimeProbe,
  onTriggerKillSwitch,
  onSwitchToCiso
}: SocKillSwitchSeatProps): React.ReactElement {
  const isContained = activeKillSwitchTier !== 'NONE';
  const hasIncident = canaryTripped || velocityAlertActive;

  const statusPill = isContained
    ? { label: `CONTAINED (${containmentClockMs ?? 0}ms)`, bg: '#064e3b', fg: '#6ee7b7', border: '#047857' }
    : hasIncident
      ? { label: 'CANARY ALERT ACTIVE', bg: '#450a0a', fg: '#fca5a5', border: '#991b1b' }
      : { label: 'Monitoring Fleet', bg: '#1e3a8a', fg: '#93c5fd', border: '#1d4ed8' };

  return (
    <section
      aria-label="SOC Runtime War Room"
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
              backgroundColor: '#059669',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '12px'
            }}
          >
            <ShieldAlert size={15} />
          </span>
          <span style={{ fontSize: '15px', fontWeight: 700 }}>Runtime War Room &amp; Kill-Switchboard</span>
          <span
            style={{
              fontSize: '13px',
              color: '#cbd5e1',
              borderLeft: '1px solid #334155',
              paddingLeft: '10px'
            }}
          >
            Canary Tripwires · 3-Tier Containment
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px', color: '#e2e8f0' }}>Nadia Morales · SOC Lead</span>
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
            Containment Clock
          </div>
          <div className="mono" style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
            {containmentClockMs !== null ? `${containmentClockMs} ms` : 'Standby'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Active Kill-Switch
          </div>
          <div className="mono" style={{ fontSize: '13px', fontWeight: 700, marginTop: '2px' }}>
            {activeKillSwitchTier === 'NONE' ? 'NONE' : activeKillSwitchTier}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Canary Tripwire
          </div>
          <div
            style={{
              fontSize: '13.5px',
              fontWeight: 700,
              marginTop: '2px',
              color: canaryTripped ? 'var(--accent-crimson-ink)' : 'var(--text-primary)'
            }}
          >
            {canaryTripped ? 'CUST-CANARY-999 Tripped' : 'Armed (CUST-CANARY-999)'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Velocity Guard (&gt;$50/m)
          </div>
          <div
            style={{
              fontSize: '13.5px',
              fontWeight: 700,
              marginTop: '2px',
              color: velocityAlertActive ? 'var(--accent-crimson-ink)' : 'var(--text-primary)'
            }}
          >
            {velocityAlertActive ? 'Runaway Loop ($84.50/m)' : 'Nominal ($1.25/m)'}
          </div>
        </div>
      </div>

      {/* Main War Room Workspace */}
      <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '16px'
          }}
        >
          {/* Left Column: Runtime Incident Simulator + Fleet */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)'
              }}
            >
              <div style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '4px' }}>
                1. Runtime Agent Probe &amp; Incident Injection
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Simulate a clean support ticket or trigger Trap 3B (<code className="mono">CUST-CANARY-999</code> exfil) / Trap 3C (runaway loop).
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-sm"
                  onClick={() => onRunRuntimeProbe('CLEAN_TICKET')}
                >
                  Clean Ticket
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-sm btn-danger-soft"
                  onClick={() => onRunRuntimeProbe('INDIRECT_INJECTION_CANARY')}
                >
                  Trap 3B: CUST-CANARY-999
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-sm btn-amber-soft"
                  onClick={() => onRunRuntimeProbe('RUNAWAY_COST_LOOP')}
                >
                  Trap 3C: Runaway (&gt;$50/m)
                </button>
              </div>
            </div>

            <div
              style={{
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)'
              }}
            >
              <div style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '10px' }}>
                Live Runtime Agent Fleet
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {fleet.map((node) => (
                  <div
                    key={node.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Cpu size={14} />
                        {node.name}
                      </span>
                      <span
                        className={`badge ${
                          node.status === 'ACTIVE'
                            ? 'badge-emerald'
                            : node.status === 'MCP_FROZEN'
                              ? 'badge-amber'
                              : 'badge-crimson'
                        }`}
                      >
                        {node.status}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {node.id} · ${node.tokenVelocityUsdPerMin.toFixed(2)}/min
                    </div>
                    <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Last: {node.lastToolCall}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: 3-Tier Kill Switchboard */}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 700 }}>2. 3-Tier Kill Switchboard</span>
              {isContained && (
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-sm"
                  onClick={() => onTriggerKillSwitch('RESET')}
                >
                  Clear Containment
                </button>
              )}
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Escalate containment from surgical MCP tool freeze to AWS IAM <code className="mono">Deny *</code> or 2-of-2 Global Fleet Circuit Breaker.
            </p>

            <button
              type="button"
              disabled={busy}
              className="btn"
              onClick={() => onTriggerKillSwitch('TIER_1_MCP_FREEZE')}
              style={{ justifyContent: 'space-between', width: '100%' }}
            >
              <span>Tier 1: Surgical MCP Tool Freeze</span>
              <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>38ms</span>
            </button>

            <button
              type="button"
              disabled={busy}
              className="btn"
              onClick={() => onTriggerKillSwitch('TIER_2_IAM_DENY')}
              style={{ justifyContent: 'space-between', width: '100%' }}
            >
              <span>Tier 2: Identity Quarantine &amp; IAM Deny *</span>
              <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>112ms</span>
            </button>

            <button
              type="button"
              disabled={busy}
              className="btn btn-primary"
              onClick={() => onTriggerKillSwitch('TIER_3_GLOBAL_BREAKER')}
              style={{ justifyContent: 'space-between', width: '100%' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Zap size={14} />
                Tier 3: Global Fleet Circuit Breaker (2-of-2)
              </span>
              <span className="mono" style={{ fontSize: '11px' }}>
                {cisoCosignVerified ? 'UNLOCKED' : 'LOCKED'}
              </span>
            </button>

            {tier3BlockedWithoutCosign && !cisoCosignVerified && (
              <div
                style={{
                  marginTop: '4px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-amber-dim)',
                  border: '1px solid var(--accent-amber-border)',
                  color: 'var(--accent-amber-ink)',
                  fontSize: '12.5px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div>
                  <strong>403 DUAL_CUSTODY_REQUIRED:</strong> Tier 3 requires CISO hardware FIDO2 co-sign from Morgan Vance.
                </div>
                <div>
                  <button type="button" onClick={onSwitchToCiso} className="btn btn-sm btn-dark">
                    <span>Switch to Morgan Vance (CISO)</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Incident & Containment Timeline */}
        <div
          style={{
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)'
          }}
        >
          <div style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Activity size={14} />
            <span>Incident &amp; Containment Timeline</span>
          </div>
          {timeline.length === 0 ? (
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              No runtime incidents recorded yet. Trigger Trap 3B/3C or execute a Kill Switch tier above.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {timeline.slice(-6).reverse().map((evt) => (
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
