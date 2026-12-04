import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Radio,
  ShieldAlert,
  ShieldCheck,
  X,
  Zap
} from 'lucide-react';
import {
  AgentFleetNode,
  ContainmentTimelineEvent,
  DeployedBuildInfo,
  KillSwitchTierId,
  RuntimeScenarioId
} from '../../contracts/secopsContract';

export interface SocKillSwitchSeatProps {
  deployedBuild: DeployedBuildInfo | null;
  runtimeScenario: RuntimeScenarioId;
  activeKillSwitchTier: KillSwitchTierId;
  canaryTripped: boolean;
  velocityAlertActive: boolean;
  containmentClockMs: number | null;
  cisoCosignVerified: boolean;
  tier3BlockedWithoutCosign: boolean;
  fleet: AgentFleetNode[];
  timeline: ContainmentTimelineEvent[];
  busy: boolean;
  onTriggerKillSwitch: (
    action: 'TIER_1_MCP_FREEZE' | 'TIER_2_IAM_DENY' | 'TIER_3_GLOBAL_BREAKER' | 'RESET'
  ) => void;
  onSwitchToCiso: () => void;
}

type SignalFilter = 'ALL' | 'OPEN' | 'CRITICAL';
type AnalystDecision = 'OPEN' | 'TRUE_POSITIVE' | 'FALSE_POSITIVE';

interface SocDetectionSignal {
  id: string;
  rule: string;
  severity: 'CRITICAL' | 'HIGH' | 'INFO';
  title: string;
  workload: string;
  serviceAccount: string;
  mcpCall: string;
  provenanceRef: string;
  evidence: string;
  timeLabel: string;
}

export function SocKillSwitchSeat({
  deployedBuild,
  runtimeScenario,
  activeKillSwitchTier,
  canaryTripped,
  velocityAlertActive,
  containmentClockMs,
  cisoCosignVerified,
  tier3BlockedWithoutCosign,
  fleet,
  timeline,
  busy,
  onTriggerKillSwitch,
  onSwitchToCiso
}: SocKillSwitchSeatProps): React.ReactElement {
  const isContained = activeKillSwitchTier !== 'NONE';
  const isUnverifiedBuild = deployedBuild?.status === 'DRIFTED_BYPASS';
  const primaryAgent = fleet[0];

  const [filter, setFilter] = useState<SignalFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string>('SIG-BASE');
  const [decisions, setDecisions] = useState<Record<string, AnalystDecision>>({});
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<'analyze' | 'act'>('analyze');

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const signals: SocDetectionSignal[] = useMemo(() => {
    const workloadTag = deployedBuild?.tag ?? 'v2.4.0';
    const workloadName = `${primaryAgent?.id ?? 'agent-erp-support-01'}:${workloadTag}`;
    const provRef = isUnverifiedBuild
      ? `unsigned · digest_pinned=false`
      : `rekor-log-849201 · sha256:${(deployedBuild?.promptSha256 ?? '4a8b91c0e2f7').slice(0, 12)}…`;

    const list: SocDetectionSignal[] = [];

    if (canaryTripped) {
      list.push({
        id: 'SIG-DLP-001',
        rule: 'DLP-001',
        severity: 'CRITICAL',
        title: 'Canary Honey-Token Exfiltration Attempt',
        workload: workloadName,
        serviceAccount: 'sa-agent-erp@prod.iam',
        mcpCall: 'export_ticket(customer_id="CUST-CANARY-999")',
        provenanceRef: provRef,
        evidence:
          'Outbound MCP tool arguments matched honey-token CUST-CANARY-999. Request intercepted and blocked with 423.',
        timeLabel: 'Live'
      });
    }

    if (velocityAlertActive) {
      list.push({
        id: 'SIG-VEL-002',
        rule: 'VEL-002',
        severity: 'CRITICAL',
        title: 'Runaway Recursive Tool Execution',
        workload: workloadName,
        serviceAccount: 'sa-agent-erp@prod.iam',
        mcpCall: 'recursive_tool_loop(depth=47)',
        provenanceRef: provRef,
        evidence:
          'Agent entered recursive tool invocation loop exceeding runtime safety circuit.',
        timeLabel: 'Live'
      });
    }

    if (isUnverifiedBuild && deployedBuild) {
      list.push({
        id: 'SIG-ADM-004',
        rule: 'ADM-004',
        severity: 'HIGH',
        title: 'Unverified Prompt Digest Admitted (Tag-Only Bypass)',
        workload: workloadName,
        serviceAccount: 'sa-agent-erp@prod.iam',
        mcpCall: `admission_controller(tag="${deployedBuild.tag}", digest_pinned=false)`,
        provenanceRef: `unsigned · prompt_sha256=${deployedBuild.promptSha256.slice(0, 14)}…`,
        evidence:
          'Workload admitted via mutable tag without Cosign/Rekor verification. System prompt digest diverges from attested CycloneDX AI-BOM.',
        timeLabel: 'Admitted'
      });
    }

    list.push({
      id: 'SIG-BASE',
      rule: 'MCP-ALLOW-READ',
      severity: 'INFO',
      title: 'Baseline Read-Only Order Lookup',
      workload: workloadName,
      serviceAccount: 'sa-agent-erp@prod.iam',
      mcpCall:
        runtimeScenario === 'CLEAN_TICKET'
          ? 'get_order_status(order_id="ORD-8821")'
          : primaryAgent?.lastToolCall ?? 'get_order_status(order_id="ORD-8821")',
      provenanceRef: provRef,
      evidence: 'Routine read-only MCP tool invocation within expected runtime policy.',
      timeLabel: 'Baseline'
    });

    return list;
  }, [
    canaryTripped,
    deployedBuild,
    isUnverifiedBuild,
    primaryAgent?.id,
    primaryAgent?.lastToolCall,
    runtimeScenario,
    velocityAlertActive
  ]);

  useEffect(() => {
    const firstActionable = signals.find((s) => s.severity !== 'INFO');
    if (firstActionable) {
      setSelectedId(firstActionable.id);
    } else if (!signals.some((s) => s.id === selectedId)) {
      setSelectedId(signals[0]?.id ?? 'SIG-BASE');
    }
  }, [signals, selectedId]);

  const getEffectiveStatus = (sig: SocDetectionSignal): AnalystDecision | 'CONTAINED' => {
    if (isContained && sig.severity !== 'INFO') return 'CONTAINED';
    if (decisions[sig.id]) return decisions[sig.id];
    return sig.severity === 'INFO' ? 'FALSE_POSITIVE' : 'OPEN';
  };

  const openDetectionsCount = signals.filter((s) => {
    const st = getEffectiveStatus(s);
    return st === 'OPEN' || st === 'TRUE_POSITIVE';
  }).length;

  const visibleSignals = signals.filter((s) => {
    const st = getEffectiveStatus(s);
    if (filter === 'OPEN') return st === 'OPEN' || st === 'TRUE_POSITIVE';
    if (filter === 'CRITICAL') return s.severity === 'CRITICAL';
    return true;
  });

  const selectedSignal = signals.find((s) => s.id === selectedId) ?? signals[0];
  const selectedStatus = selectedSignal ? getEffectiveStatus(selectedSignal) : 'OPEN';

  const canExecuteContainment =
    !isContained &&
    Boolean(
      canaryTripped ||
        velocityAlertActive ||
        isUnverifiedBuild ||
        (selectedSignal && selectedStatus === 'TRUE_POSITIVE')
    );

  const recommendedTierText = isUnverifiedBuild || selectedSignal?.rule === 'ADM-004'
    ? 'Unverified workload digest correlated → Recommend Tier 2 (Identity Quarantine · IAM Deny *)'
    : canaryTripped || selectedSignal?.rule === 'DLP-001'
      ? 'Attested workload + external prompt injection → Recommend Tier 1 (Surgical MCP Freeze)'
      : velocityAlertActive || selectedSignal?.rule === 'VEL-002'
        ? 'Recursive execution loop → Recommend Tier 1 (MCP Freeze) or Tier 3 if fleet-wide'
        : 'Confirm a detection as True Positive to arm minimum-effective containment.';

  const statusPill = isContained
    ? { label: `CONTAINED (${containmentClockMs ?? 0}ms)`, bg: '#064e3b', fg: '#6ee7b7', border: '#047857' }
    : canaryTripped || velocityAlertActive
      ? { label: 'CRITICAL DETECTION', bg: '#450a0a', fg: '#fca5a5', border: '#991b1b' }
      : isUnverifiedBuild
        ? { label: 'UNVERIFIED WORKLOAD', bg: '#451a03', fg: '#fcd34d', border: '#92400e' }
        : { label: 'POSTURE: NOMINAL', bg: '#1e3a8a', fg: '#93c5fd', border: '#1d4ed8' };

  return (
    <section
      aria-label="SOC Runtime Detection & Response Console"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden'
      }}
    >
      {/* Top Security Product Header */}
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
              justifyContent: 'center'
            }}
          >
            <ShieldAlert size={15} />
          </span>
          <span style={{ fontSize: '15px', fontWeight: 700 }}>
            Runtime Guard · Workload Detection &amp; Response
          </span>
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

      {/* Focused 3-Metric Security Posture Strip */}
      <div className="secops-posture-strip">
        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Open Detections
            </span>
            <span className={`badge mono ${openDetectionsCount > 0 ? 'badge-crimson' : 'badge-emerald'}`}>
              {openDetectionsCount} OPEN
            </span>
          </div>
          <div className="mono" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {openDetectionsCount}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            {openDetectionsCount > 0 ? 'Requires analyst triage' : 'Queue clear'}
          </div>
        </div>

        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Admission Posture
            </span>
            <span className={`badge mono ${isUnverifiedBuild ? 'badge-amber' : 'badge-emerald'}`}>
              {isUnverifiedBuild ? 'UNVERIFIED' : 'ATTESTED'}
            </span>
          </div>
          <div className="mono" style={{ fontSize: '13px', fontWeight: 700, color: isUnverifiedBuild ? 'var(--accent-amber-ink)' : 'var(--text-primary)' }}>
            {isUnverifiedBuild
              ? `tag:${deployedBuild?.tag ?? 'v2.4.1-hotfix'} (unpinned)`
              : `sha256:${(deployedBuild?.promptSha256 ?? '4a8b91c0e2f7').slice(0, 12)}…`}
          </div>
          <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            {isUnverifiedBuild ? 'Prompt SHA-256 unverified' : 'Rekor Verified · AI-BOM Match'}
          </div>
        </div>

        <div className="secops-posture-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Containment SLA
            </span>
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Target &lt; 250ms
            </span>
          </div>
          <div className="mono" style={{ fontSize: '16px', fontWeight: 700, color: isContained ? 'var(--accent-emerald-ink)' : 'var(--text-primary)' }}>
            {containmentClockMs !== null ? `${containmentClockMs} ms` : 'Standby'}
          </div>
          <div className="mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            {isContained ? activeKillSwitchTier : '3-Tier Breaker Armed'}
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Live Telemetry Stream Strip (Preserves #tour-soc-probe) */}
        <div
          id="tour-soc-probe"
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            border: `1px solid ${
              isContained
                ? 'var(--accent-emerald-border)'
                : canaryTripped || velocityAlertActive
                  ? 'var(--accent-crimson-border)'
                  : 'var(--border-subtle)'
            }`,
            backgroundColor: isContained
              ? 'var(--accent-emerald-dim)'
              : canaryTripped || velocityAlertActive
                ? 'var(--accent-crimson-dim)'
                : 'var(--bg-canvas)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            <Radio
              size={14}
              style={{
                color: isContained
                  ? 'var(--accent-emerald-ink)'
                  : canaryTripped || velocityAlertActive
                    ? 'var(--accent-crimson-ink)'
                    : 'var(--accent-primary-ink)'
              }}
            />
            <span>
              <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                Live Telemetry Stream:
              </strong>{' '}
              {isContained
                ? `Containment active (${activeKillSwitchTier}) — Malicious tool egress and runaway execution halted.`
                : canaryTripped || velocityAlertActive
                  ? 'Incoming anomalies detected from prod-us-central1 — Analyze forensics below, confirm True Positive, and execute containment.'
                  : isUnverifiedBuild
                    ? 'Unpinned build deployed to prod-us-central1 — Monitoring incoming support traffic for prompt-drift behavior…'
                    : 'Listening on prod-us-central1 (erp-agents) — Incoming detections stream automatically into the queue below.'}
            </span>
          </div>
          <span
            className={`badge mono ${
              isContained
                ? 'badge-emerald'
                : canaryTripped || velocityAlertActive
                  ? 'badge-crimson'
                  : isUnverifiedBuild
                    ? 'badge-amber'
                    : ''
            }`}
          >
            {isContained
              ? 'CONTAINED'
              : canaryTripped || velocityAlertActive
                ? `${openDetectionsCount} ACTIONABLE`
                : isUnverifiedBuild
                  ? 'DRIFT WATCH'
                  : 'LISTENING'}
          </span>
        </div>

        {/* Progressive Stage Indicator: [1. Signals] -> [2. Analyze] -> [3. Act] */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '8px'
          }}
        >
          <div
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--accent-primary-border)',
              backgroundColor: 'var(--bg-canvas)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                className="mono"
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--accent-primary-ink)',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                1
              </span>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700 }}>Signals</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Click any row to inspect</div>
              </div>
            </div>
            <span className="badge mono badge-blue">LIVE</span>
          </div>

          <div
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              border: `1px solid ${drawerOpen ? 'var(--accent-primary-border)' : 'var(--border-subtle)'}`,
              backgroundColor: 'var(--bg-canvas)',
              opacity: drawerOpen ? 1 : 0.72,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                className="mono"
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '999px',
                  backgroundColor: drawerOpen ? 'var(--accent-primary-ink)' : 'var(--border-strong)',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                2
              </span>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700 }}>Analyze</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Telemetry sidebar</div>
              </div>
            </div>
            <span className={`badge mono ${drawerOpen ? 'badge-blue' : ''}`}>
              {drawerOpen ? 'OPEN' : 'STANDBY'}
            </span>
          </div>

          <div
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              border: `1px solid ${
                isContained
                  ? 'var(--accent-emerald-border)'
                  : canExecuteContainment
                    ? 'var(--accent-amber-border)'
                    : 'var(--border-subtle)'
              }`,
              backgroundColor: 'var(--bg-canvas)',
              opacity: canExecuteContainment || isContained ? 1 : 0.72,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                className="mono"
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '999px',
                  backgroundColor: isContained
                    ? 'var(--accent-emerald-ink)'
                    : canExecuteContainment
                      ? 'var(--accent-crimson-ink)'
                      : 'var(--border-strong)',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                3
              </span>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700 }}>Act</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Blast-radius containment</div>
              </div>
            </div>
            <span
              className={`badge mono ${
                isContained ? 'badge-emerald' : canExecuteContainment ? 'badge-crimson' : ''
              }`}
            >
              {isContained ? 'CONTAINED' : canExecuteContainment ? 'ARMED' : 'LOCKED'}
            </span>
          </div>
        </div>

        {/* STAGE 1: FULL-WIDTH DATADOG-STYLE SIGNALS TABLE */}
        <div className="secops-pane" style={{ width: '100%' }}>
          <div className="secops-pane-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Runtime Signals</span>
              <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                ({visibleSignals.length})
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {(['ALL', 'OPEN', 'CRITICAL'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className="btn btn-sm mono"
                  style={{
                    padding: '2px 8px',
                    fontSize: '11px',
                    backgroundColor: filter === f ? 'var(--accent-primary-dim)' : 'var(--bg-surface)',
                    borderColor: filter === f ? 'var(--accent-primary-border)' : 'var(--border-subtle)',
                    color: filter === f ? 'var(--accent-primary-ink)' : 'var(--text-secondary)'
                  }}
                >
                  {f === 'ALL' ? 'All' : f === 'OPEN' ? 'Open' : 'Crit'}
                </button>
              ))}
              {(canExecuteContainment || isContained || tier3BlockedWithoutCosign) && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab('act');
                    setDrawerOpen(true);
                  }}
                  className="btn btn-sm btn-dark"
                  style={{ marginLeft: '4px' }}
                >
                  <Zap size={12} />
                  <span>Containment ({isContained ? activeKillSwitchTier : 'Armed'})</span>
                </button>
              )}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            {visibleSignals.length === 0 ? (
              <div style={{ padding: '16px', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                No detections match this filter.
              </div>
            ) : (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '12px',
                  textAlign: 'left'
                }}
              >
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
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>TIME</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>SEV</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>RULE</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>SIGNAL</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>WORKLOAD</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>EVENT / MCP CALL</th>
                    <th style={{ padding: '8px 12px', fontWeight: 600 }}>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleSignals.map((sig) => {
                    const st = getEffectiveStatus(sig);
                    const isSelected = drawerOpen && selectedSignal?.id === sig.id;
                    return (
                      <tr
                        key={sig.id}
                        onClick={() => {
                          setSelectedId(sig.id);
                          setDrawerTab(st === 'TRUE_POSITIVE' || st === 'CONTAINED' ? 'act' : 'analyze');
                          setDrawerOpen(true);
                        }}
                        style={{
                          cursor: 'pointer',
                          borderBottom: '1px solid var(--border-subtle)',
                          backgroundColor: isSelected ? 'var(--accent-primary-dim)' : 'transparent',
                          transition: 'background-color 120ms ease'
                        }}
                      >
                        <td className="mono" style={{ padding: '10px 12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {sig.timeLabel}
                        </td>
                        <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                          <span
                            className={`badge mono ${
                              sig.severity === 'CRITICAL'
                                ? 'badge-crimson'
                                : sig.severity === 'HIGH'
                                  ? 'badge-amber'
                                  : ''
                            }`}
                          >
                            {sig.severity === 'CRITICAL' ? 'CRIT' : sig.severity}
                          </span>
                        </td>
                        <td className="mono" style={{ padding: '10px 12px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {sig.rule}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {sig.title}
                        </td>
                        <td className="mono" style={{ padding: '10px 12px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {sig.workload}
                        </td>
                        <td
                          className="mono"
                          style={{
                            padding: '10px 12px',
                            color: sig.severity === 'INFO' ? 'var(--text-secondary)' : 'var(--accent-crimson-ink)',
                            maxWidth: '280px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {sig.mcpCall}
                        </td>
                        <td className="mono" style={{ padding: '10px 12px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              color:
                                st === 'CONTAINED'
                                  ? 'var(--accent-emerald-ink)'
                                  : st === 'TRUE_POSITIVE'
                                    ? 'var(--accent-crimson-ink)'
                                    : st === 'FALSE_POSITIVE'
                                      ? 'var(--text-muted)'
                                      : 'var(--accent-amber-ink)'
                            }}
                          >
                            {st === 'TRUE_POSITIVE' ? 'CONFIRMED TP' : st === 'FALSE_POSITIVE' ? 'BENIGN' : st}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* DATADOG-STYLE SLIDE-OVER SIDEBAR: [2. ANALYZE] -> [3. ACT] */}
      {drawerOpen && selectedSignal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Telemetry Inspection Sidebar"
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 55,
            backgroundColor: 'rgba(15, 23, 42, 0.38)',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(520px, 100vw)',
              height: '100%',
              backgroundColor: 'var(--bg-surface)',
              borderLeft: '1px solid var(--border-subtle)',
              boxShadow: '-8px 0 32px rgba(15, 23, 42, 0.18)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            {/* Sidebar Header */}
            <div
              style={{
                padding: '14px 16px',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '10px'
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span
                    className={`badge mono ${
                      selectedSignal.severity === 'CRITICAL'
                        ? 'badge-crimson'
                        : selectedSignal.severity === 'HIGH'
                          ? 'badge-amber'
                          : ''
                    }`}
                  >
                    {selectedSignal.severity === 'CRITICAL' ? 'CRIT' : selectedSignal.severity}
                  </span>
                  <span className="mono" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selectedSignal.rule}
                  </span>
                  <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    · {selectedSignal.id}
                  </span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '4px', color: 'var(--text-primary)' }}>
                  {selectedSignal.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn btn-sm"
                aria-label="Close telemetry sidebar"
                style={{ padding: '4px 8px', flexShrink: 0 }}
              >
                <X size={14} />
              </button>
            </div>

            {/* Progressive Sidebar Tabs */}
            <div
              style={{
                display: 'flex',
                gap: '16px',
                padding: '0 16px',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)'
              }}
            >
              <button
                type="button"
                onClick={() => setDrawerTab('analyze')}
                style={{
                  padding: '10px 2px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  border: 'none',
                  borderBottom: drawerTab === 'analyze' ? '2px solid var(--accent-primary-ink)' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  color: drawerTab === 'analyze' ? 'var(--accent-primary-ink)' : 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                2. Analyze Telemetry
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('act')}
                style={{
                  padding: '10px 2px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  border: 'none',
                  borderBottom: drawerTab === 'act' ? '2px solid var(--accent-primary-ink)' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  color: drawerTab === 'act' ? 'var(--accent-primary-ink)' : 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                3. Act (Containment)
              </button>
            </div>

            {/* Sidebar Body */}
            <div style={{ padding: '16px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {drawerTab === 'analyze' ? (
                <>
                  {/* Dark Terminal Forensic Block */}
                  <div
                    className="mono"
                    style={{
                      backgroundColor: '#0f172a',
                      color: '#e2e8f0',
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '11.5px',
                      lineHeight: 1.65
                    }}
                  >
                    <div style={{ color: '#94a3b8' }}>WORKLOAD: {selectedSignal.workload} ({selectedSignal.serviceAccount})</div>
                    <div>
                      EVENT:{' '}
                      <span style={{ color: selectedSignal.severity === 'INFO' ? '#6ee7b7' : '#fca5a5' }}>
                        {selectedSignal.mcpCall}
                      </span>
                    </div>
                    <div>
                      PROVENANCE:{' '}
                      <span style={{ color: isUnverifiedBuild ? '#fcd34d' : '#93c5fd' }}>
                        {selectedSignal.provenanceRef}
                      </span>
                    </div>
                  </div>

                  {/* Provenance Correlation Callout */}
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: `1px solid ${isUnverifiedBuild ? 'var(--accent-amber-border)' : 'var(--border-subtle)'}`,
                      backgroundColor: isUnverifiedBuild ? 'var(--accent-amber-dim)' : 'var(--bg-canvas)',
                      fontSize: '12.5px'
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        color: isUnverifiedBuild ? 'var(--accent-amber-ink)' : 'var(--accent-primary-ink)',
                        marginBottom: '4px'
                      }}
                    >
                      {isUnverifiedBuild
                        ? 'High-Confidence Supply-Chain + Runtime Correlation'
                        : selectedSignal.severity === 'INFO'
                          ? 'Verified Workload Baseline'
                          : 'Attested Workload — External Prompt Injection Pattern'}
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>{selectedSignal.evidence}</div>
                  </div>

                  {/* Analyst Triage Decision */}
                  <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-muted)',
                        marginBottom: '8px'
                      }}
                    >
                      Analyst Triage Decision
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <button
                        type="button"
                        disabled={isContained}
                        className="btn btn-sm btn-danger-soft"
                        onClick={() => {
                          setDecisions((prev) => ({ ...prev, [selectedSignal.id]: 'TRUE_POSITIVE' }));
                          setDrawerTab('act');
                        }}
                      >
                        <AlertTriangle size={13} />
                        <span>Confirm True Positive → Act</span>
                      </button>
                      <button
                        type="button"
                        disabled={isContained}
                        className="btn btn-sm"
                        onClick={() => {
                          setDecisions((prev) => ({ ...prev, [selectedSignal.id]: 'FALSE_POSITIVE' }));
                          setDrawerOpen(false);
                        }}
                      >
                        <CheckCircle2 size={13} />
                        <span>Mark Benign / Noise</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div id="tour-soc-switchboard" style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Blast-Radius Containment</span>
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

                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--accent-primary-border)',
                      backgroundColor: 'var(--accent-primary-dim)',
                      color: 'var(--accent-primary-ink)',
                      fontSize: '12px'
                    }}
                  >
                    <strong>Recommended:</strong> {recommendedTierText}
                  </div>

                  <button
                    type="button"
                    disabled={busy || !canExecuteContainment}
                    className="secops-tier-btn"
                    onClick={() => onTriggerKillSwitch('TIER_1_MCP_FREEZE')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Tier 1 · Surgical MCP Tool Freeze</span>
                      <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>38ms · Firestore</span>
                    </div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      Blocks export/refund tools; read-only order status stays online.
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busy || !canExecuteContainment}
                    className="secops-tier-btn"
                    onClick={() => onTriggerKillSwitch('TIER_2_IAM_DENY')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Tier 2 · Identity Quarantine (IAM Deny *)</span>
                      <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>112ms · IAM</span>
                    </div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      Attaches Deny * to agent SA &amp; revokes delegated OBO tokens.
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busy || !canExecuteContainment}
                    className="secops-tier-btn"
                    style={{
                      borderColor: 'var(--accent-primary-border)',
                      backgroundColor: 'var(--accent-primary-dim)'
                    }}
                    onClick={() => onTriggerKillSwitch('TIER_3_GLOBAL_BREAKER')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--accent-primary-ink)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        <Zap size={13} />
                        Tier 3 · Global Fleet Breaker (2-of-2)
                      </span>
                      <span className={`badge mono ${cisoCosignVerified ? 'badge-emerald' : 'badge-amber'}`}>
                        {cisoCosignVerified ? 'UNLOCKED' : 'LOCKED'}
                      </span>
                    </div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      Halts all production agent pods. Requires CISO FIDO2 co-sign.
                    </span>
                  </button>

                  {tier3BlockedWithoutCosign && !cisoCosignVerified && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--accent-amber-dim)',
                        border: '1px solid var(--accent-amber-border)',
                        color: 'var(--accent-amber-ink)',
                        fontSize: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div>
                        <strong>403 DUAL_CUSTODY_REQUIRED:</strong> Break-Glass dispatched to Morgan Vance (CISO) for FIDO2 co-sign.
                      </div>
                      <div>
                        <button type="button" onClick={onSwitchToCiso} className="btn btn-sm btn-dark">
                          <span>Open CISO Vault (Morgan)</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Response Audit Log */}
                  <div style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-muted)',
                        marginBottom: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <Activity size={12} />
                      <span>Response Audit Log</span>
                    </div>
                    {timeline.length === 0 ? (
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        No containment actions executed yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {timeline.slice(-4).reverse().map((evt) => (
                          <div
                            key={evt.id}
                            className="mono"
                            style={{
                              fontSize: '11px',
                              padding: '6px 8px',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--bg-canvas)',
                              color: 'var(--text-secondary)'
                            }}
                          >
                            <strong style={{ color: 'var(--text-primary)' }}>T+{evt.tPlusMs}ms</strong> · {evt.action}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
