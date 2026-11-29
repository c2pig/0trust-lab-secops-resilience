import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, Clock, Compass, RotateCcw } from 'lucide-react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import {
  BomBuildPresetId,
  RuntimeScenarioId,
  SecOpsResilienceState,
  SecOpsSeatId
} from '../contracts/secopsContract';
import {
  callCanaryProbeApi,
  callKillSwitchApi,
  callVerifyBomApi,
  createInitialSecOpsState,
  EXPECTED_PROMPT_SHA256,
  MUTATED_PROMPT_SHA256
} from '../engine/secopsResilienceEngine';
import { buildSecOpsSeats, getGlobalStatusMeta } from '../engine/secopsResilienceSelectors';
import { RoleSeatItem, RoleSwitcherBar } from '../components/RoleSwitcherBar';
import { XRayDecodedProofSection, XRayTelemetryDrawer } from '../components/XRayTelemetryDrawer';
import { MlSecOpsBomSeat } from '../components/secops-resilience/MlSecOpsBomSeat';
import { SocKillSwitchSeat } from '../components/secops-resilience/SocKillSwitchSeat';
import { CisoDualCustodySeat } from '../components/secops-resilience/CisoDualCustodySeat';
import { ObservabilitySpan } from '../types';

export interface SecOpsResiliencePageProps {
  onBack: () => void;
}

export function SecOpsResiliencePage({ onBack }: SecOpsResiliencePageProps): React.ReactElement {
  const [state, setState] = useState<SecOpsResilienceState>(() => createInitialSecOpsState());
  const [spans, setSpans] = useState<ObservabilitySpan[]>([]);
  const [busy, setBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'info' | 'success' | 'warn' | 'error';
    text: string;
  } | null>(null);

  const tourLaunchedRef = useRef<boolean>(false);

  const appendSpan = useCallback((span: ObservabilitySpan) => {
    setSpans((prev) => [span, ...prev].slice(0, 40));
  }, []);

  const startLabTour = useCallback(() => {
    const driverObj = driver({
      showProgress: true,
      animate: true,
      allowClose: true,
      overlayOpacity: 0.5,
      steps: [
        {
          popover: {
            title: 'Lab Orientation: AI Supply Chain & Runtime Kill Switch',
            description:
              'Explore how CycloneDX AI-BOM hash pinning blocks prompt tampering before admission, while runtime canary tripwires and a 3-tier kill switch contain rogue agents in milliseconds.'
          }
        },
        {
          element: '#tour-role-switcher',
          popover: {
            title: 'Role Switcher',
            description:
              'Switch between Kieran Patel (MLSecOps), Nadia Morales (SOC Lead), and Morgan Vance (CISO). Pulsing dots highlight when another persona needs to act.'
          }
        },
        {
          element: '#tour-workspace',
          popover: {
            title: 'Persona Console',
            description:
              'Start as Kieran Patel to test Trap 3A (mutated prompt) and enable SHA-256 hash pinning, then switch to Nadia Morales for Trap 3B/3C & Kill Switches, and Morgan Vance for 2-of-2 Tier-3 FIDO2 co-signing.'
          }
        },
        {
          element: '.xray-drawer',
          popover: {
            title: 'X-Ray Telemetry Drawer',
            description:
              'Expand this bottom drawer anytime to inspect live W3C traceparent spans, CycloneDX AI-BOM payloads, Sigstore Rekor entries, and AWS IAM Deny * policies.'
          }
        },
        {
          element: '#tour-lab-controls',
          popover: {
            title: 'Lab Controls',
            description:
              'Use Lab Tour to replay this orientation, or Reset to restore the baseline sandbox state.'
          }
        }
      ]
    });
    driverObj.drive();
  }, []);

  useEffect(() => {
    if (tourLaunchedRef.current) return;
    tourLaunchedRef.current = true;
    const timer = window.setTimeout(() => {
      startLabTour();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [startLabTour]);

  const handleReset = useCallback(() => {
    setState(createInitialSecOpsState());
    setSpans([]);
    setStatusBanner({ tone: 'info', text: 'Sandbox reset to clean baseline ($0.00/mo · 1h TTL).' });
  }, []);

  const seats: RoleSeatItem<SecOpsSeatId>[] = useMemo(() => buildSecOpsSeats(state), [state]);
  const globalStatus = useMemo(() => getGlobalStatusMeta(state), [state]);

  const setActiveSeat = useCallback((seatId: SecOpsSeatId) => {
    setState((prev) => ({ ...prev, activeSeat: seatId }));
  }, []);

  const runSupplyChainPipeline = useCallback(
    async (presetOverride?: BomBuildPresetId, pinningOverride?: boolean) => {
      const preset = presetOverride ?? state.selectedBuildPreset;
      const enforce = pinningOverride ?? state.enforceHashPinning;
      setBusy(true);

      setState((prev) => ({
        ...prev,
        selectedBuildPreset: preset,
        enforceHashPinning: enforce,
        gates: prev.gates.map((g) => ({
          ...g,
          status: 'CHECKING',
          detail: 'Evaluating gate...'
        }))
      }));

      await new Promise((r) => setTimeout(r, 140));
      const res = await callVerifyBomApi({
        sessionId: state.sessionId,
        preset,
        enforceHashPinning: enforce
      });
      appendSpan(res.span);

      const blocked = res.status === 403;
      const bypassed = res.bomStatus === 'AI_BOM_TAG_ONLY_BYPASS';

      setState((prev) => ({
        ...prev,
        bomVerificationStatus: res.bomStatus,
        lastCycloneDxBom: res.cyclonedxBom,
        lastRekorEntry: res.rekorEntry,
        gates: prev.gates.map((g) => {
          if (g.id === 'signed_commit') {
            return { ...g, status: 'PASS', detail: 'GitHub GPG hardware key verified' };
          }
          if (g.id === 'cyclonedx_aibom') {
            return {
              ...g,
              status: blocked ? 'BLOCK' : 'PASS',
              detail: blocked
                ? 'Blocked Trap 3A: system_prompt_sha256 mismatch'
                : bypassed
                  ? 'Naive tag-only check passed despite mutated prompt!'
                  : 'Model, prompt SHA-256 & MCP schema pinned'
            };
          }
          if (g.id === 'ephemeral_oidc_build') {
            return {
              ...g,
              status: blocked ? 'WAITING' : 'PASS',
              detail: blocked ? 'Halted by Gate 2' : 'Ephemeral OIDC workload token issued'
            };
          }
          if (g.id === 'sigstore_cosign') {
            return {
              ...g,
              status: blocked ? 'WAITING' : 'PASS',
              detail: blocked ? 'Halted by Gate 2' : 'Rekor log #148920412 verified'
            };
          }
          return {
            ...g,
            status: blocked ? 'BLOCK' : 'PASS',
            detail: blocked
              ? 'Admission denied (403 AI_BOM_HASH_MISMATCH)'
              : bypassed
                ? 'Admitted with unpinned prompt drift!'
                : 'Admitted to Cloudflare Edge Runtime'
          };
        }),
        timeline: [
          ...prev.timeline,
          {
            id: `tl_${Date.now()}`,
            timestamp: new Date().toISOString(),
            tPlusMs: prev.timeline.length * 45 + 18,
            actor: 'Kieran Patel (MLSecOps)',
            action: `Verify AI-BOM (${preset}, pinning=${String(enforce)})`,
            outcome: blocked ? 'BLOCKED' : 'ATTESTED',
            detail: res.message
          }
        ]
      }));

      setStatusBanner({
        tone: blocked ? 'success' : bypassed ? 'warn' : 'success',
        text: res.message
      });
      setBusy(false);
    },
    [appendSpan, state.enforceHashPinning, state.selectedBuildPreset, state.sessionId]
  );

  const runRuntimeProbe = useCallback(
    async (scenario: RuntimeScenarioId) => {
      setBusy(true);
      const res = await callCanaryProbeApi({
        sessionId: state.sessionId,
        scenario
      });
      appendSpan(res.span);

      setState((prev) => ({
        ...prev,
        runtimeScenario: scenario,
        canaryTripped: res.canaryTriggered,
        velocityAlertActive: res.velocityExceeded,
        containmentClockMs: res.tripped ? res.containmentMs : prev.containmentClockMs,
        lastCanaryAlert: res.alertPayload,
        fleet: prev.fleet.map((node) =>
          node.id === 'agent-erp-support-01'
            ? {
                ...node,
                tokenVelocityUsdPerMin: res.velocityExceeded ? 84.5 : 1.25,
                lastToolCall: res.canaryTriggered
                  ? 'export_ticket(CUST-CANARY-999)'
                  : res.velocityExceeded
                    ? 'recursive_tool_loop(depth=47)'
                    : 'get_order_status(ORD-8821)'
              }
            : node
        ),
        timeline: [
          ...prev.timeline,
          {
            id: `tl_${Date.now()}`,
            timestamp: new Date().toISOString(),
            tPlusMs: prev.timeline.length * 45 + res.containmentMs,
            actor: 'Runtime Canary Guard',
            action: `Runtime Probe (${scenario})`,
            outcome: res.tripped ? 'DETECTED' : 'ATTESTED',
            detail: res.message
          }
        ]
      }));

      setStatusBanner({
        tone: res.tripped ? 'error' : 'success',
        text: res.message
      });
      setBusy(false);
    },
    [appendSpan, state.sessionId]
  );

  const triggerKillSwitch = useCallback(
    async (action: 'TIER_1_MCP_FREEZE' | 'TIER_2_IAM_DENY' | 'TIER_3_GLOBAL_BREAKER' | 'RESET') => {
      setBusy(true);
      const res = await callKillSwitchApi({
        sessionId: state.sessionId,
        action,
        cisoCosignVerified: state.cisoCosignVerified,
        fido2AssertionId: state.fido2AssertionId
      });
      appendSpan(res.span);

      if (!res.allowed) {
        setState((prev) => ({
          ...prev,
          tier3BlockedWithoutCosign: true,
          cisoCosignRequested: true,
          timeline: [
            ...prev.timeline,
            {
              id: `tl_${Date.now()}`,
              timestamp: new Date().toISOString(),
              tPlusMs: prev.timeline.length * 45 + 12,
              actor: 'Nadia Morales (SOC Lead)',
              action: 'Attempt Tier 3 Global Breaker',
              outcome: 'BLOCKED',
              detail: res.message
            }
          ]
        }));
        setStatusBanner({ tone: 'warn', text: res.message });
        setBusy(false);
        return;
      }

      const nextTier = action === 'RESET' ? 'NONE' : action;
      setState((prev) => ({
        ...prev,
        activeKillSwitchTier: nextTier,
        containmentClockMs: action === 'RESET' ? null : res.containmentMs,
        lastIamDenyPolicy: res.iamDenyPolicy ?? prev.lastIamDenyPolicy,
        canaryTripped: action === 'RESET' ? false : prev.canaryTripped,
        velocityAlertActive: action === 'RESET' ? false : prev.velocityAlertActive,
        fleet: prev.fleet.map((node) => {
          if (action === 'RESET') {
            return { ...node, status: 'ACTIVE', tokenVelocityUsdPerMin: 1.25 };
          }
          if (action === 'TIER_1_MCP_FREEZE') {
            return node.id === 'agent-erp-support-01' ? { ...node, status: 'MCP_FROZEN' } : node;
          }
          if (action === 'TIER_2_IAM_DENY') {
            return node.id === 'agent-erp-support-01'
              ? { ...node, status: 'IAM_QUARANTINED', tokenVelocityUsdPerMin: 0 }
              : node;
          }
          return { ...node, status: 'CIRCUIT_OPEN', tokenVelocityUsdPerMin: 0 };
        }),
        timeline: [
          ...prev.timeline,
          {
            id: `tl_${Date.now()}`,
            timestamp: new Date().toISOString(),
            tPlusMs: prev.timeline.length * 45 + res.containmentMs,
            actor:
              action === 'TIER_3_GLOBAL_BREAKER'
                ? 'Nadia Morales + Morgan Vance (2-of-2)'
                : 'Nadia Morales (SOC Lead)',
            action: `Kill Switch: ${action}`,
            outcome: 'CONTAINED',
            detail: res.message
          }
        ]
      }));

      setStatusBanner({ tone: 'success', text: res.message });
      setBusy(false);
    },
    [appendSpan, state.cisoCosignVerified, state.fido2AssertionId, state.sessionId]
  );

  const handleCisoCosign = useCallback(() => {
    const assertionId = `fido2-webauthn-${Math.random().toString(16).slice(2, 10)}`;
    setState((prev) => ({
      ...prev,
      cisoCosignVerified: true,
      cisoCosignRequested: false,
      fido2AssertionId: assertionId,
      timeline: [
        ...prev.timeline,
        {
          id: `tl_${Date.now()}`,
          timestamp: new Date().toISOString(),
          tPlusMs: prev.timeline.length * 45 + 95,
          actor: 'Morgan Vance (CISO)',
          action: 'Hardware FIDO2 Dual-Custody Co-Sign',
          outcome: 'ATTESTED',
          detail: `Signed Tier-3 Break-Glass challenge (${assertionId}).`
        }
      ]
    }));
    setStatusBanner({
      tone: 'success',
      text: `CISO FIDO2 dual-custody assertion recorded (${assertionId}). Tier 3 Global Circuit Breaker unlocked.`
    });
  }, []);

  const decodedProofSections: XRayDecodedProofSection[] = useMemo(() => {
    const sections: XRayDecodedProofSection[] = [
      {
        id: 'cyclonedx-aibom',
        label: 'CycloneDX AI-BOM (Model + Prompt SHA-256 + MCP Schema)',
        payload: state.lastCycloneDxBom
      },
      {
        id: 'sigstore-rekor',
        label: 'Sigstore Cosign Rekor Transparency Entry',
        payload: state.lastRekorEntry
      }
    ];
    if (state.lastCanaryAlert) {
      sections.push({
        id: 'canary-tripwire',
        label: 'Canary Tripwire Alert (CUST-CANARY-999)',
        payload: state.lastCanaryAlert
      });
    }
    if (state.lastIamDenyPolicy || state.timeline.length > 0) {
      sections.push({
        id: 'kill-switch-cascade',
        label: '3-Tier Kill Switch Cascade & AWS IAM Deny * Policy',
        payload: {
          active_tier: state.activeKillSwitchTier,
          containment_ms: state.containmentClockMs,
          ciso_fido2_assertion: state.fido2AssertionId,
          iam_deny_policy: state.lastIamDenyPolicy,
          cascade_events: state.timeline.slice(-5)
        }
      });
    }
    return sections;
  }, [state]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)'
      }}
    >
      {/* 1. Compact AppShell Top Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid var(--border-subtle)'
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 16px',
            height: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          {/* Left: Back + Title + Global Status Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <button
              type="button"
              onClick={onBack}
              className="btn btn-sm"
              style={{ padding: '5px 9px' }}
              title="All Labs"
            >
              <ArrowLeft size={13} />
              <span>All Labs</span>
            </button>
            <span
              style={{
                fontSize: '14px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap'
              }}
            >
              AI Supply Chain &amp; Runtime Kill Switch
            </span>
            <span
              className={`badge ${globalStatus.badgeClass}`}
              style={{ whiteSpace: 'nowrap', fontSize: '12px' }}
            >
              {globalStatus.label}
            </span>
          </div>

          {/* Right: Containment Clock + Dropdown Role Switcher + Lab Tour + Reset */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {state.containmentClockMs !== null && (
              <span className="badge badge-emerald mono" style={{ fontVariantNumeric: 'tabular-nums' }}>
                <Clock size={12} />
                <span>{state.containmentClockMs}ms</span>
              </span>
            )}

            <RoleSwitcherBar
              seats={seats}
              activeSeatId={state.activeSeat}
              onSelectSeat={setActiveSeat}
              variant="dropdown"
              ariaLabel="Switch workspace persona"
            />

            <div id="tour-lab-controls" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={startLabTour}
                className="btn btn-sm"
                style={{
                  backgroundColor: 'var(--accent-primary-dim)',
                  borderColor: 'var(--accent-primary-border)',
                  color: 'var(--accent-primary-ink)',
                  fontSize: '13px'
                }}
              >
                <Compass size={14} />
                <span>Lab Tour</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn btn-sm"
                style={{ fontSize: '13px' }}
              >
                <RotateCcw size={14} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Center Role Workspace */}
      <main id="tour-workspace" style={{ flex: 1, padding: '16px', paddingBottom: '88px' }}>
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          {statusBanner && (
            <div
              role="status"
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: '12.5px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor:
                  statusBanner.tone === 'error'
                    ? 'var(--accent-crimson-dim)'
                    : statusBanner.tone === 'warn'
                      ? 'var(--accent-amber-dim)'
                      : statusBanner.tone === 'success'
                        ? 'var(--accent-emerald-dim)'
                        : 'var(--accent-primary-dim)',
                border: `1px solid ${
                  statusBanner.tone === 'error'
                    ? 'var(--accent-crimson-border)'
                    : statusBanner.tone === 'warn'
                      ? 'var(--accent-amber-border)'
                      : statusBanner.tone === 'success'
                        ? 'var(--accent-emerald-border)'
                        : 'var(--accent-primary-border)'
                }`,
                color: 'var(--text-primary)'
              }}
            >
              <Activity size={15} />
              <span>{statusBanner.text}</span>
            </div>
          )}

          {/* Seat 1: Kieran Patel — Supply-Chain Admission Console */}
          {state.activeSeat === 'mlsecops' && (
            <MlSecOpsBomSeat
              enforceHashPinning={state.enforceHashPinning}
              bomVerificationStatus={state.bomVerificationStatus}
              gates={state.gates}
              expectedPromptSha256={EXPECTED_PROMPT_SHA256}
              mutatedPromptSha256={MUTATED_PROMPT_SHA256}
              lastRekorEntry={state.lastRekorEntry}
              busy={busy}
              onToggleHashPinning={(checked) =>
                setState((prev) => ({ ...prev, enforceHashPinning: checked }))
              }
              onRunPipeline={(preset) => void runSupplyChainPipeline(preset)}
              onSwitchToSoc={() => setActiveSeat('soc-commander')}
            />
          )}

          {/* Seat 2: Nadia Morales — Runtime War Room & Kill-Switchboard */}
          {state.activeSeat === 'soc-commander' && (
            <SocKillSwitchSeat
              activeKillSwitchTier={state.activeKillSwitchTier}
              canaryTripped={state.canaryTripped}
              velocityAlertActive={state.velocityAlertActive}
              containmentClockMs={state.containmentClockMs}
              cisoCosignVerified={state.cisoCosignVerified}
              tier3BlockedWithoutCosign={state.tier3BlockedWithoutCosign}
              fleet={state.fleet}
              timeline={state.timeline}
              busy={busy}
              onRunRuntimeProbe={(scenario) => void runRuntimeProbe(scenario)}
              onTriggerKillSwitch={(action) => void triggerKillSwitch(action)}
              onSwitchToCiso={() => setActiveSeat('ciso-cosigner')}
            />
          )}

          {/* Seat 3: Morgan Vance — CISO Break-Glass Vault */}
          {state.activeSeat === 'ciso-cosigner' && (
            <CisoDualCustodySeat
              cisoCosignVerified={state.cisoCosignVerified}
              cisoCosignRequested={state.cisoCosignRequested}
              fido2AssertionId={state.fido2AssertionId}
              enforceHashPinning={state.enforceHashPinning}
              activeKillSwitchTier={state.activeKillSwitchTier}
              containmentClockMs={state.containmentClockMs}
              timeline={state.timeline}
              busy={busy}
              onCisoCosign={handleCisoCosign}
              onSwitchToSoc={() => setActiveSeat('soc-commander')}
            />
          )}
        </div>
      </main>

      {/* 3. Sticky-Bottom X-Ray Telemetry Drawer */}
      <XRayTelemetryDrawer
        spans={spans}
        decodedProofSections={decodedProofSections}
        onClear={() => setSpans([])}
      />
    </div>
  );
}
