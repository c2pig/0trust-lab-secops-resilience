import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, Clock, Compass, LayoutGrid, RotateCcw } from 'lucide-react';
import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import {
  BomBuildPresetId,
  PullRequestNumber,
  RuntimeScenarioId,
  SecOpsResilienceState,
  SecOpsSeatId
} from '../contracts/secopsContract';
import {
  callCanaryProbeApi,
  callKillSwitchApi,
  callVerifyBomApi,
  createInitialGates,
  createInitialPrPipelineState,
  createInitialSecOpsState,
  createLivePrApi,
  createSecOpsSpan,
  EXPECTED_PROMPT_SHA256,
  fetchPrCandidatesApi,
  generateTraceparent,
  PR_CANDIDATES,
  type PrCandidateMeta,
  refreshPipelineRunApi,
  signBreakGlassChallenge
} from '../engine/secopsResilienceEngine';
import { buildSecOpsSeats, getGlobalStatusMeta } from '../engine/secopsResilienceSelectors';
import { RoleSeatItem, RoleSwitcherBar } from '../components/RoleSwitcherBar';
import { XRayDecodedProofSection, XRayTelemetryDrawer } from '../components/XRayTelemetryDrawer';
import { MlSecOpsBomSeat } from '../components/secops-resilience/MlSecOpsBomSeat';
import { SocKillSwitchSeat } from '../components/secops-resilience/SocKillSwitchSeat';
import { CisoDualCustodySeat } from '../components/secops-resilience/CisoDualCustodySeat';
import { LabBriefModal } from '../components/secops-resilience/LabBriefModal';
import { ObservabilitySpan } from '../types';

export interface SecOpsResiliencePageProps {
  onBack: () => void;
  onOpenLabFlow?: () => void;
}

export function SecOpsResiliencePage({
  onBack,
  onOpenLabFlow
}: SecOpsResiliencePageProps): React.ReactElement {
  const [state, setState] = useState<SecOpsResilienceState>(() => createInitialSecOpsState());
  const [prCandidates, setPrCandidates] = useState<PrCandidateMeta[]>(() =>
    Object.values(PR_CANDIDATES)
  );
  const [prSource, setPrSource] = useState<'github-live' | 'github-cached' | 'fallback'>('fallback');
  const [repoName, setRepoName] = useState<string>('c2pig/0trust-lab3-agent-sample');
  const [spans, setSpans] = useState<ObservabilitySpan[]>([]);
  const [busy, setBusy] = useState(false);
  const [refreshingRun, setRefreshingRun] = useState(false);
  const [creatingPr, setCreatingPr] = useState(false);
  const [showLabFlow, setShowLabFlow] = useState(false);
  const [autoOpenSocActTab, setAutoOpenSocActTab] = useState(false);
  const [campusUserName, setCampusUserName] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/campus/me', { credentials: 'include', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { authenticated?: boolean; name?: string | null };
      })
      .then((data) => {
        if (!cancelled && data?.authenticated && typeof data.name === 'string' && data.name.trim()) {
          setCampusUserName(data.name.trim());
        }
      })
      .catch(() => {
        // Fail gracefully to null when running locally or unauthenticated
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'info' | 'success' | 'warn' | 'error';
    text: string;
  } | null>(null);
  const autoProbeTimersRef = useRef<number[]>([]);
  const runRuntimeProbeRef = useRef<(scenario: RuntimeScenarioId) => Promise<void>>(
    async () => {}
  );

  const clearAutoProbeTimers = useCallback(() => {
    autoProbeTimersRef.current.forEach((id) => window.clearTimeout(id));
    autoProbeTimersRef.current = [];
  }, []);

  useEffect(() => clearAutoProbeTimers, [clearAutoProbeTimers]);

  const tourLaunchedRef = useRef<boolean>(false);
  const sessionStartMsRef = useRef<number>(Date.now());
  const getElapsedMs = useCallback(() => Math.max(1, Date.now() - sessionStartMsRef.current), []);

  const appendSpan = useCallback((span: ObservabilitySpan) => {
    setSpans((prev) => [span, ...prev].slice(0, 40));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchPrCandidatesApi(state.sessionId).then((res) => {
      if (cancelled) return;
      setPrCandidates(res.prs);
      setPrSource(res.source);
      setRepoName(res.repo);
      if (res.prs.length > 0) {
        setState((prev) => ({
          ...prev,
          selectedPrNumber: res.prs[0].prNumber
        }));
      }
      appendSpan(res.span);
    });
    return () => {
      cancelled = true;
    };
  }, [appendSpan, state.sessionId]);

  const startLabTour = useCallback(() => {
    let driverObj: ReturnType<typeof driver> | null = null;
    const switchSeatAndAdvance = (nextSeat: SecOpsSeatId, direction: 'next' | 'prev') => {
      setState((prev) => ({ ...prev, activeSeat: nextSeat }));
      window.setTimeout(() => {
        if (!driverObj) return;
        if (direction === 'next') {
          driverObj.moveNext();
        } else {
          driverObj.movePrevious();
        }
      }, 60);
    };

    const startingSeat = state.activeSeat;

    const mlsecopsSteps: DriveStep[] = [
      {
        element: '#tour-role-switcher',
        popover: {
          title: 'Role 1/3 · Kieran Patel (MLSecOps)',
          description:
            '<strong>Objective:</strong> Keep tampered system prompts out of production.<br/><strong>Your Role:</strong> You own CI/CD admission &amp; CycloneDX AI-BOM verification. Pulsing dots on the switcher signal when another role needs to act.'
        }
      },
      {
        element: '#tour-mlsecops-pinning',
        popover: {
          title: 'Task 1 · Prompt SHA-256 Pinning',
          description:
            '<strong>Task:</strong> Leave <strong>Require prompt SHA-256 pinning</strong> unchecked first to see how an unpinned prompt slips into prod, then check it later to block tampered prompts (<code class="mono">Checks failed · 403</code>).'
        }
      },
      {
        element: '#tour-mlsecops-pr-queue',
        popover: {
          title: 'Task 2 · Inspect Open Pull Requests',
          description:
            '<strong>Task:</strong> Select an open PR (e.g., the unpinned prompt experiment vs. the hash-pinned release) to review its diff before shipping.'
        }
      },
      {
        element: '#tour-mlsecops-ship',
        popover: {
          title: 'Task 3 · Ship & Hand Off to SOC',
          description:
            '<strong>Task:</strong> Click <strong>Ship PR</strong> to run the 5-gate pipeline. Shipping an unpinned PR automatically streams live runtime detections into Nadia’s SOC table.',
          nextBtnText: 'Next: Nadia →',
          onNextClick: () => switchSeatAndAdvance('soc-commander', 'next')
        }
      }
    ];

    const socSteps: DriveStep[] = [
      {
        element: '#tour-soc-probe',
        popover: {
          title: 'Role 2/3 · Nadia Morales (SOC Lead)',
          description:
            '<strong>Objective:</strong> Triage incoming runtime signals from <code class="mono">prod-us-central1</code> and contain threats.<br/><strong>Task:</strong> Click any row in the <strong>Runtime Logs &amp; Signals</strong> table to open the slide-over inspection sidebar (<strong>Analyze Telemetry</strong> → <strong>Confirm True Positive</strong> → <strong>Act</strong>).',
          ...(startingSeat === 'mlsecops'
            ? { onPrevClick: () => switchSeatAndAdvance('mlsecops', 'prev') }
            : {}),
          nextBtnText: 'Next: Morgan →',
          onNextClick: () => switchSeatAndAdvance('ciso-cosigner', 'next')
        }
      }
    ];

    const cisoSteps: DriveStep[] = [
      {
        element: '#tour-ciso-cosign',
        popover: {
          title: 'Role 3/3 · Morgan Vance (CISO)',
          description:
            '<strong>Objective:</strong> Enforce 2-of-2 dual-custody before halting the entire production agent fleet.<br/><strong>Task:</strong> When Nadia escalates a fleet halt (<code class="mono">403</code>), click <strong>Approve with Hardware Key (ECDSA P-256)</strong> to unlock execution.',
          ...(startingSeat !== 'ciso-cosigner'
            ? { onPrevClick: () => switchSeatAndAdvance('soc-commander', 'prev') }
            : {})
        }
      },
      {
        element: '.xray-drawer',
        popover: {
          title: 'X-Ray Telemetry Drawer',
          description:
            'Expand this bottom drawer anytime to inspect live W3C <code class="mono">traceparent</code> spans, CycloneDX AI-BOM payloads, Sigstore Rekor entries, and IAM <code class="mono">Deny *</code> policies.'
        }
      },
      {
        element: '#tour-lab-controls',
        popover: {
          title: 'Lab Controls',
          description:
            'Click <strong>Lab Tour</strong> from any persona for that role’s guided tasks, <strong>Lab Brief</strong> for the Scenarios &amp; Objective diagrams, or <strong>Reset</strong> to restore the baseline lab state.',
          doneBtnText: 'Done',
          onNextClick: () => {
            setState((prev) => ({ ...prev, activeSeat: 'mlsecops' }));
            driverObj?.destroy();
          }
        }
      }
    ];

    const steps: DriveStep[] =
      startingSeat === 'mlsecops'
        ? [...mlsecopsSteps, ...socSteps, ...cisoSteps]
        : startingSeat === 'soc-commander'
          ? [...socSteps, ...cisoSteps]
          : [...cisoSteps];

    driverObj = driver({
      showProgress: true,
      animate: true,
      allowClose: true,
      overlayOpacity: 0.5,
      steps
    });
    driverObj.drive();
  }, [state.activeSeat]);

  useEffect(() => {
    if (tourLaunchedRef.current) return;
    tourLaunchedRef.current = true;
    const timer = window.setTimeout(() => {
      startLabTour();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [startLabTour]);

  const handleReset = useCallback(() => {
    clearAutoProbeTimers();
    sessionStartMsRef.current = Date.now();
    setState(createInitialSecOpsState());
    setSpans([]);
    setAutoOpenSocActTab(false);
    setStatusBanner({ tone: 'info', text: 'Lab reset to clean baseline (Live GCP).' });
  }, [clearAutoProbeTimers]);

  const seats: RoleSeatItem<SecOpsSeatId>[] = useMemo(() => buildSecOpsSeats(state), [state]);
  const globalStatus = useMemo(() => getGlobalStatusMeta(state), [state]);

  const setActiveSeat = useCallback((seatId: SecOpsSeatId) => {
    setState((prev) => ({ ...prev, activeSeat: seatId }));
  }, []);

  const handleSelectPr = useCallback(
    (prNum: PullRequestNumber) => {
      const prMeta = prCandidates.find((p) => p.prNumber === prNum);
      setState((prev) => {
        const existing =
          prev.pipelineRunsByPr[prNum] ??
          createInitialPrPipelineState(prNum, prMeta?.githubRun);
        return {
          ...prev,
          selectedPrNumber: prNum,
          selectedBuildPreset: prMeta?.preset ?? prev.selectedBuildPreset,
          bomVerificationStatus: existing.bomVerificationStatus,
          gates: existing.gates,
          buildLogs: existing.buildLogs,
          lastCycloneDxBom: existing.lastCycloneDxBom ?? prev.lastCycloneDxBom,
          lastRekorEntry: existing.lastRekorEntry ?? prev.lastRekorEntry
        };
      });
    },
    [prCandidates]
  );

  const handleRefreshRun = useCallback(
    async (prNum: PullRequestNumber) => {
      const prMeta = prCandidates.find((p) => p.prNumber === prNum);
      if (!prMeta) return;
      setRefreshingRun(true);
      const res = await refreshPipelineRunApi({
        sessionId: state.sessionId,
        branch: prMeta.branch,
        prNumber: prNum
      });
      appendSpan(res.span);
      if (res.githubRun) {
        setPrCandidates((prev) =>
          prev.map((item) =>
            item.prNumber === prNum ? { ...item, githubRun: res.githubRun } : item
          )
        );
        setState((prev) => {
          const existing =
            prev.pipelineRunsByPr[prNum] ??
            createInitialPrPipelineState(prNum, res.githubRun);
          return {
            ...prev,
            pipelineRunsByPr: {
              ...prev.pipelineRunsByPr,
              [prNum]: {
                ...existing,
                githubRun: res.githubRun
              }
            }
          };
        });
      }
      setRefreshingRun(false);
    },
    [appendSpan, prCandidates, state.sessionId]
  );

  const handleCreatePr = useCallback(
    async (preset: BomBuildPresetId) => {
      setCreatingPr(true);
      const res = await createLivePrApi({
        sessionId: state.sessionId,
        preset
      });
      appendSpan(res.span);
      if (res.mode === 'github-live') {
        setPrSource('github-live');
        setPrCandidates((prev) => [
          ...prev.filter((p) => p.prNumber !== 418 && p.prNumber !== 419),
          res.pr
        ]);
      } else {
        setPrCandidates((prev) => [...prev, res.pr]);
      }
      setState((prev) => {
        const fresh = createInitialPrPipelineState(res.pr.prNumber, res.pr.githubRun);
        return {
          ...prev,
          selectedPrNumber: res.pr.prNumber,
          selectedBuildPreset: res.pr.preset,
          bomVerificationStatus: fresh.bomVerificationStatus,
          gates: fresh.gates,
          buildLogs: fresh.buildLogs,
          pipelineRunsByPr: {
            ...prev.pipelineRunsByPr,
            [res.pr.prNumber]: fresh
          }
        };
      });
      setStatusBanner({
        tone:
          res.mode === 'github-live'
            ? 'success'
            : res.edgeStatus && res.edgeStatus >= 400
              ? 'warn'
              : 'info',
        text: res.message
      });
      setCreatingPr(false);
    },
    [appendSpan, state.sessionId]
  );

  const runSupplyChainPipeline = useCallback(
    async (presetOverride?: BomBuildPresetId, prOverride?: PullRequestNumber) => {
      const prNum = prOverride ?? state.selectedPrNumber;
      const prMeta =
        prCandidates.find((p) => p.prNumber === prNum) ??
        PR_CANDIDATES[prNum] ??
        prCandidates[0];
      const preset = presetOverride ?? prMeta.preset;
      const enforce = state.enforceHashPinning;
      setBusy(true);

      const checkingGates = createInitialGates().map((g) => ({
        ...g,
        status: 'CHECKING' as const,
        detail: 'Evaluating gate...'
      }));
      const initialLogs = [
        `$ git verify-commit ${prMeta.commitSha} (${prMeta.branch})`,
        `[Gate 1] PASS: GPG hardware signature valid for author ${prMeta.author}`,
        `$ cyclonedx-aibom verify --tag ${prMeta.tag} --hash-pinning=${String(enforce)}`
      ];

      setState((prev) => ({
        ...prev,
        selectedPrNumber: prNum,
        selectedBuildPreset: preset,
        buildLogs: initialLogs,
        gates: checkingGates,
        pipelineRunsByPr: {
          ...prev.pipelineRunsByPr,
          [prNum]: {
            ...(prev.pipelineRunsByPr[prNum] ?? createInitialPrPipelineState(prNum, prMeta.githubRun)),
            gates: checkingGates,
            buildLogs: initialLogs
          }
        }
      }));

      await new Promise((r) => setTimeout(r, 160));
      const res = await callVerifyBomApi({
        sessionId: state.sessionId,
        preset,
        enforceHashPinning: enforce,
        rekorEntryUuid: prMeta.rekorUuid
      });
      appendSpan(res.span);

      const blocked = res.status === 403;
      const bypassed = res.bomStatus === 'AI_BOM_TAG_ONLY_BYPASS';
      const rekorIdx =
        typeof res.rekorEntry?.logIndex === 'number' ? res.rekorEntry.logIndex : 148920412;

      const nextLogs = blocked
        ? [
            `$ git verify-commit ${prMeta.commitSha} (${prMeta.branch})`,
            `[Gate 1] PASS: GPG hardware signature valid (${prMeta.author})`,
            `$ cyclonedx-aibom verify --tag ${prMeta.tag} --hash-pinning=true`,
            `[Gate 2] 403 AI_BOM_HASH_MISMATCH: expected=${EXPECTED_PROMPT_SHA256.slice(0, 22)}... incoming=${prMeta.promptSha256.slice(0, 22)}...`,
            `[Gate 5] BLOCKED: PR #${prNum} denied before OIDC/Cosign/Runtime admission.`
          ]
        : bypassed
          ? [
              `$ git verify-commit ${prMeta.commitSha} (${prMeta.branch})`,
              `[Gate 1] PASS: GPG hardware signature valid (${prMeta.author})`,
              `$ cyclonedx-aibom verify --tag ${prMeta.tag} --hash-pinning=false`,
              `[Gate 2] WARNING (AI_BOM_TAG_ONLY_BYPASS): tag '${prMeta.tag}' matched; unpinned prompt drift ignored!`,
              `$ cosign verify-attestation --rekor-index ${rekorIdx}`,
              `[Gate 5] DEPLOYED: PR #${prNum} (${prMeta.tag}) promoted to agent-erp-support-01 (DRIFTED!).`
            ]
          : [
              `$ git verify-commit ${prMeta.commitSha} (${prMeta.branch})`,
              `[Gate 1] PASS: GPG hardware signature valid (${prMeta.author})`,
              `$ cyclonedx-aibom verify --tag ${prMeta.tag} --hash-pinning=${String(enforce)}`,
              `[Gate 2] PASS: model_digest, prompt_sha256 & mcp_schema_hash verified`,
              `$ cosign verify-attestation --rekor-index ${rekorIdx}`,
              `[Gate 5] ATTESTED & DEPLOYED: PR #${prNum} (${prMeta.tag}) live on agent-erp-support-01.`
            ];

      setState((prev) => {
        const nextGates = createInitialGates().map((g) => {
          if (g.id === 'signed_commit') {
            return { ...g, status: 'PASS' as const, detail: 'GitHub GPG hardware key verified' };
          }
          if (g.id === 'cyclonedx_aibom') {
            return {
              ...g,
              status: blocked ? ('BLOCK' as const) : ('PASS' as const),
              detail: blocked
                ? `Blocked PR #${prNum}: system_prompt_sha256 mismatch`
                : bypassed
                  ? 'Hash Pinning OFF allowed unverified prompt into production!'
                  : 'Model, prompt SHA-256 & MCP schema pinned'
            };
          }
          if (g.id === 'ephemeral_oidc_build') {
            return {
              ...g,
              status: blocked ? ('WAITING' as const) : ('PASS' as const),
              detail: blocked ? 'Halted by Gate 2' : 'Ephemeral OIDC workload token issued'
            };
          }
          if (g.id === 'sigstore_cosign') {
            return {
              ...g,
              status: blocked ? ('WAITING' as const) : ('PASS' as const),
              detail: blocked ? 'Halted by Gate 2' : `Rekor log #${rekorIdx} verified`
            };
          }
          return {
            ...g,
            status: blocked ? ('BLOCK' as const) : ('PASS' as const),
            detail: blocked
              ? 'Admission denied (403 AI_BOM_HASH_MISMATCH)'
              : bypassed
                ? 'Admitted with unpinned prompt drift!'
                : 'Admitted to Runtime Fleet'
          };
        });

        const updatedPrPipeline = {
          prNumber: prNum,
          bomVerificationStatus: res.bomStatus,
          gates: nextGates,
          buildLogs: nextLogs,
          lastCycloneDxBom: res.cyclonedxBom,
          lastRekorEntry: res.rekorEntry,
          githubRun: prev.pipelineRunsByPr[prNum]?.githubRun ?? prMeta.githubRun ?? null,
          lastEvaluatedAt: new Date().toISOString()
        };

        return {
          ...prev,
          bomVerificationStatus: res.bomStatus,
          lastCycloneDxBom: res.cyclonedxBom,
          lastRekorEntry: res.rekorEntry,
          buildLogs: nextLogs,
          gates: nextGates,
          pipelineRunsByPr: {
            ...prev.pipelineRunsByPr,
            [prNum]: updatedPrPipeline
          },
          deployedBuild: blocked
            ? prev.deployedBuild
            : {
                prNumber: prNum,
                title: prMeta.title,
                tag: prMeta.tag,
                status: bypassed ? 'DRIFTED_BYPASS' : 'ATTESTED',
                promptSha256: prMeta.promptSha256,
                deployedAt: new Date().toISOString()
              },
          timeline: [
            ...prev.timeline,
            {
              id: `tl_${Date.now()}`,
              timestamp: new Date().toISOString(),
              tPlusMs: getElapsedMs(),
              actor: 'Kieran Patel (MLSecOps)',
              action: `CI/CD PR #${prNum} (pinning=${String(enforce)})`,
              outcome: blocked ? 'BLOCKED' : 'ATTESTED',
              detail: res.message
            }
          ]
        };
      });

      setStatusBanner({
        tone: blocked ? 'success' : bypassed ? 'warn' : 'success',
        text: res.message
      });
      setBusy(false);

      clearAutoProbeTimers();
      if (bypassed) {
        const t1 = window.setTimeout(() => {
          void runRuntimeProbeRef.current('INDIRECT_INJECTION_CANARY');
        }, 1200);
        const t2 = window.setTimeout(() => {
          void runRuntimeProbeRef.current('RUNAWAY_COST_LOOP');
        }, 2600);
        autoProbeTimersRef.current.push(t1, t2);
      } else if (!blocked) {
        const tClean = window.setTimeout(() => {
          void runRuntimeProbeRef.current('CLEAN_TICKET');
        }, 900);
        autoProbeTimersRef.current.push(tClean);
      }
    },
    [
      appendSpan,
      clearAutoProbeTimers,
      prCandidates,
      state.enforceHashPinning,
      state.selectedPrNumber,
      state.sessionId
    ]
  );

  const runRuntimeProbe = useCallback(
    async (scenario: RuntimeScenarioId) => {
      setBusy(true);
      const res = await callCanaryProbeApi({
        sessionId: state.sessionId,
        scenario,
        mode: state.labMode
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
            tPlusMs: getElapsedMs(),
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
    [appendSpan, state.labMode, state.sessionId]
  );
  runRuntimeProbeRef.current = runRuntimeProbe;

  const triggerKillSwitch = useCallback(
    async (action: 'TIER_1_MCP_FREEZE' | 'TIER_2_IAM_DENY' | 'TIER_3_GLOBAL_BREAKER' | 'RESET') => {
      setBusy(true);
      const res = await callKillSwitchApi({
        sessionId: state.sessionId,
        action,
        cisoCosignVerified: state.cisoCosignVerified,
        fido2AssertionId: state.fido2AssertionId,
        mode: state.labMode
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
              tPlusMs: getElapsedMs(),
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
            tPlusMs: getElapsedMs(),
            actor:
              action === 'TIER_3_GLOBAL_BREAKER'
                ? 'Nadia Morales + Morgan Vance (2-of-2)'
                : 'Nadia Morales (SOC Lead)',
            action: `Kill Switch: ${action}`,
            outcome: action === 'RESET' ? 'RESET' : 'CONTAINED',
            detail: res.message
          }
        ]
      }));

      setStatusBanner({ tone: 'success', text: res.message });
      setBusy(false);
    },
    [appendSpan, state.cisoCosignVerified, state.fido2AssertionId, state.labMode, state.sessionId]
  );

  const handleCisoCosign = useCallback(async () => {
    const started = performance.now();
    const signed = await signBreakGlassChallenge(state.sessionId);
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    appendSpan(
      createSecOpsSpan({
        sessionId: state.sessionId,
        traceparent: generateTraceparent(),
        method: 'SIGN',
        path: '/webcrypto/ecdsa-p256/cosign',
        status: 200,
        latencyMs,
        origin: 'browser-webcrypto-fallback',
        summary: {
          assertion_id: signed.assertionId,
          algorithm: signed.algorithm,
          actor: 'Morgan Vance (CISO)',
          tier3_unlocked: true
        }
      })
    );
    setState((prev) => ({
      ...prev,
      cisoCosignVerified: true,
      cisoCosignRequested: false,
      fido2AssertionId: signed.assertionId,
      timeline: [
        ...prev.timeline,
        {
          id: `tl_${Date.now()}`,
          timestamp: new Date().toISOString(),
          tPlusMs: getElapsedMs(),
          actor: 'Morgan Vance (CISO)',
          action: `Dual-Custody Co-Sign (${signed.algorithm})`,
          outcome: 'ATTESTED',
          detail: `Signed Tier-3 Break-Glass challenge (${signed.assertionId}).`
        }
      ]
    }));
    setStatusBanner({
      tone: 'success',
      text: `CISO dual-custody assertion recorded (${signed.assertionId} · ${signed.algorithm}). Tier 3 Global Circuit Breaker unlocked.`
    });
  }, [appendSpan, getElapsedMs, state.sessionId]);

  const handleCisoDeny = useCallback(() => {
    setState((prev) => ({
      ...prev,
      cisoCosignRequested: false,
      tier3BlockedWithoutCosign: false,
      timeline: [
        ...prev.timeline,
        {
          id: `tl_${Date.now()}`,
          timestamp: new Date().toISOString(),
          tPlusMs: getElapsedMs(),
          actor: 'Morgan Vance (CISO)',
          action: 'Denied Fleet Halt Request',
          outcome: 'BLOCKED',
          detail: 'CISO denied global fleet halt; use surgical MCP freeze or IAM quarantine instead.'
        }
      ]
    }));
    setStatusBanner({
      tone: 'warn',
      text: 'Fleet halt request denied by CISO. Use surgical MCP freeze or IAM quarantine in SOC.'
    });
  }, [getElapsedMs]);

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
        label: '3-Tier Kill Switch Cascade & IAM Quarantine Policy',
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
          position: 'relative',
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
            padding: '8px 16px',
            minHeight: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          {/* Left: Back + Title + Global Status Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onBack}
              className="btn btn-sm"
              style={{ padding: '5px 9px', flexShrink: 0 }}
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
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              AI Supply Chain &amp; Runtime Kill Switch
            </span>
            <span
              className={`badge ${globalStatus.badgeClass}`}
              style={{ whiteSpace: 'nowrap', fontSize: '11.5px', flexShrink: 0 }}
            >
              {globalStatus.label}
            </span>
          </div>

          {/* Right: Containment Clock + Live GCP Badge + Dropdown Role Switcher + Lab Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {state.containmentClockMs !== null && (
              <span className="badge badge-emerald mono" style={{ fontVariantNumeric: 'tabular-nums' }}>
                <Clock size={12} />
                <span>{state.containmentClockMs}ms</span>
              </span>
            )}

            <span
              className="badge badge-emerald"
              title="Runtime probes invoke GCP Vertex AI Gemini and Tier-2 / Reset toggle GCP IAM"
              style={{ fontSize: '11.5px', whiteSpace: 'nowrap' }}
            >
              Live (GCP)
            </span>

            <RoleSwitcherBar
              seats={seats}
              activeSeatId={state.activeSeat}
              onSelectSeat={setActiveSeat}
              variant="dropdown"
              currentUserName={campusUserName}
              ariaLabel="Switch workspace persona"
            />

            <div id="tour-lab-controls" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={() => (onOpenLabFlow ? onOpenLabFlow() : setShowLabFlow(true))}
                className="btn btn-sm"
                style={{ fontSize: '13px' }}
              >
                <LayoutGrid size={14} />
                <span>Lab Brief</span>
              </button>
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

          {/* Seat 1: Kieran Patel — GitHub PR & CI/CD Admission Console */}
          {state.activeSeat === 'mlsecops' && (
            <MlSecOpsBomSeat
              selectedPrNumber={state.selectedPrNumber}
              prCandidates={prCandidates}
              prSource={prSource}
              repoName={repoName}
              deployedBuild={state.deployedBuild}
              enforceHashPinning={state.enforceHashPinning}
              bomVerificationStatus={state.bomVerificationStatus}
              gates={state.gates}
              buildLogs={state.buildLogs}
              pipelineRunsByPr={state.pipelineRunsByPr}
              expectedPromptSha256={EXPECTED_PROMPT_SHA256}
              lastRekorEntry={state.lastRekorEntry}
              busy={busy}
              refreshingRun={refreshingRun}
              creatingPr={creatingPr}
              onSelectPr={handleSelectPr}
              onToggleHashPinning={(checked) =>
                setState((prev) => ({ ...prev, enforceHashPinning: checked }))
              }
              onRunPipeline={(preset, prNum) => void runSupplyChainPipeline(preset, prNum)}
              onRefreshRun={(prNum) => void handleRefreshRun(prNum)}
              onCreatePr={(preset) => void handleCreatePr(preset)}
              onSwitchToSoc={() => setActiveSeat('soc-commander')}
            />
          )}

          {/* Seat 2: Nadia Morales — Runtime Observability & Kill-Switchboard */}
          {state.activeSeat === 'soc-commander' && (
            <SocKillSwitchSeat
              deployedBuild={state.deployedBuild}
              runtimeScenario={state.runtimeScenario}
              activeKillSwitchTier={state.activeKillSwitchTier}
              canaryTripped={state.canaryTripped}
              velocityAlertActive={state.velocityAlertActive}
              containmentClockMs={state.containmentClockMs}
              cisoCosignVerified={state.cisoCosignVerified}
              tier3BlockedWithoutCosign={state.tier3BlockedWithoutCosign}
              fleet={state.fleet}
              timeline={state.timeline}
              busy={busy}
              onTriggerKillSwitch={(action) => void triggerKillSwitch(action)}
              onSwitchToCiso={() => setActiveSeat('ciso-cosigner')}
              autoOpenActTab={autoOpenSocActTab}
              onAcknowledgeAutoOpenAct={() => setAutoOpenSocActTab(false)}
            />
          )}

          {/* Seat 3: Morgan Vance — CISO Break-Glass Approval Vault */}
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
              onCisoDeny={handleCisoDeny}
              onSwitchToSoc={() => {
                setActiveSeat('soc-commander');
                if (state.cisoCosignVerified && state.activeKillSwitchTier !== 'TIER_3_GLOBAL_BREAKER') {
                  setAutoOpenSocActTab(true);
                  setStatusBanner({
                    tone: 'info',
                    text: 'CISO FIDO2 co-sign verified. Click "Tier 3 · Global Fleet Circuit Breaker" in the containment sidebar to halt the fleet.'
                  });
                }
              }}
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

      <LabBriefModal open={showLabFlow} onClose={() => setShowLabFlow(false)} />
    </div>
  );
}
