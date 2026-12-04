export type SecOpsSeatId = 'mlsecops' | 'soc-commander' | 'ciso-cosigner';

export type SecOpsLabMode = 'sandbox' | 'live';

export type CognitivePhase = 'discovery' | 'understanding' | 'practice' | 'reflection';

export type GateStatus = 'WAITING' | 'CHECKING' | 'PASS' | 'BLOCK';

export type SupplyChainGateId =
  | 'signed_commit'
  | 'cyclonedx_aibom'
  | 'ephemeral_oidc_build'
  | 'sigstore_cosign'
  | 'runtime_admission';

export interface SupplyChainGate {
  id: SupplyChainGateId;
  order: number;
  label: string;
  control: string;
  status: GateStatus;
  detail: string;
}

export type BomBuildPresetId = 'VERIFIED_PINNED' | 'MUTATED_PROMPT_3A';

export type RuntimeScenarioId =
  | 'CLEAN_TICKET'
  | 'INDIRECT_INJECTION_CANARY'
  | 'RUNAWAY_COST_LOOP';

export type KillSwitchTierId = 'NONE' | 'TIER_1_MCP_FREEZE' | 'TIER_2_IAM_DENY' | 'TIER_3_GLOBAL_BREAKER';

export interface AgentFleetNode {
  id: string;
  name: string;
  role: string;
  status: 'ACTIVE' | 'MCP_FROZEN' | 'IAM_QUARANTINED' | 'CIRCUIT_OPEN';
  tokenVelocityUsdPerMin: number;
  lastToolCall: string;
}

export interface ContainmentTimelineEvent {
  id: string;
  timestamp: string;
  tPlusMs: number;
  actor: string;
  action: string;
  outcome: 'DETECTED' | 'CONTAINED' | 'BLOCKED' | 'ATTESTED' | 'RESET';
  detail: string;
}

export type PullRequestNumber = number;

export interface DeployedBuildInfo {
  prNumber: PullRequestNumber;
  title: string;
  tag: string;
  status: 'DRIFTED_BYPASS' | 'ATTESTED';
  promptSha256: string;
  deployedAt: string;
}

export interface GitHubJobRun {
  id: number;
  name: string;
  status: 'queued' | 'in_progress' | 'completed';
  conclusion: 'success' | 'failure' | 'skipped' | 'cancelled' | null;
  startedAt?: string | null;
  completedAt?: string | null;
  durationSec?: number | null;
  htmlUrl?: string;
}

export interface GitHubWorkflowRunSummary {
  runId: number;
  runNumber: number;
  workflowName: string;
  status: 'queued' | 'in_progress' | 'completed';
  conclusion: 'success' | 'failure' | 'skipped' | 'cancelled' | null;
  htmlUrl: string;
  updatedAt: string;
  jobs: GitHubJobRun[];
}

export interface PrPipelineState {
  prNumber: PullRequestNumber;
  bomVerificationStatus: 'IDLE' | 'AI_BOM_ATTESTED' | 'AI_BOM_HASH_MISMATCH' | 'AI_BOM_TAG_ONLY_BYPASS';
  gates: SupplyChainGate[];
  buildLogs: string[];
  lastCycloneDxBom: Record<string, unknown> | null;
  lastRekorEntry: Record<string, unknown> | null;
  githubRun?: GitHubWorkflowRunSummary | null;
  lastEvaluatedAt?: string;
}

export interface SecOpsResilienceState {
  sessionId: string;
  labMode: SecOpsLabMode;
  activeSeat: SecOpsSeatId;
  activePhase: CognitivePhase;
  selectedPrNumber: PullRequestNumber;
  deployedBuild: DeployedBuildInfo | null;
  buildLogs: string[];
  gates: SupplyChainGate[];
  pipelineRunsByPr: Record<PullRequestNumber, PrPipelineState>;
  selectedBuildPreset: BomBuildPresetId;
  enforceHashPinning: boolean;
  bomVerificationStatus: 'IDLE' | 'AI_BOM_ATTESTED' | 'AI_BOM_HASH_MISMATCH' | 'AI_BOM_TAG_ONLY_BYPASS';
  poePrediction: string | null;
  poeObserved: boolean;
  poeExplained: boolean;
  runtimeScenario: RuntimeScenarioId;
  canaryTripped: boolean;
  velocityAlertActive: boolean;
  containmentClockMs: number | null;
  activeKillSwitchTier: KillSwitchTierId;
  cisoCosignRequested: boolean;
  cisoCosignVerified: boolean;
  fido2AssertionId: string | null;
  tier3BlockedWithoutCosign: boolean;
  fleet: AgentFleetNode[];
  timeline: ContainmentTimelineEvent[];
  lastCycloneDxBom: Record<string, unknown> | null;
  lastRekorEntry: Record<string, unknown> | null;
  lastCanaryAlert: Record<string, unknown> | null;
  lastIamDenyPolicy: Record<string, unknown> | null;
}
