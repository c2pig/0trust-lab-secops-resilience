import type {
  AgentFleetNode,
  GateStatus,
  KillSwitchTierId,
  SecOpsResilienceState,
  SecOpsSeatId,
  SupplyChainGate
} from '../contracts/secopsContract';

export interface SecOpsSeatBadge {
  text: string;
  tone: 'neutral' | 'blue' | 'amber' | 'emerald' | 'crimson';
  pulse?: boolean;
}

export interface SecOpsSeatItem {
  id: SecOpsSeatId;
  name: string;
  roleLabel: string;
  appLabel: string;
  avatarInitials: string;
  avatarColor: string;
  isAssignedSecurityRole?: boolean;
  badge?: SecOpsSeatBadge | null;
}

export type GateBadgeClass = 'badge-blue' | 'badge-emerald' | 'badge-crimson' | 'badge';

export interface GateBadgeMeta {
  className: GateBadgeClass;
  label: string;
}

export interface GlobalStatusMeta {
  label: string;
  badgeClass: 'badge-emerald' | 'badge-amber' | 'badge-crimson' | 'badge-blue';
}

export function getGateBadgeMeta(status: GateStatus): GateBadgeMeta {
  switch (status) {
    case 'CHECKING':
      return { className: 'badge-blue', label: 'CHECKING' };
    case 'PASS':
      return { className: 'badge-emerald', label: 'PASS' };
    case 'BLOCK':
      return { className: 'badge-crimson', label: 'BLOCK' };
    default:
      return { className: 'badge', label: 'WAITING' };
  }
}

export function countBlockedGates(gates: SupplyChainGate[]): number {
  return gates.filter((g) => g.status === 'BLOCK').length;
}

export function countQuarantinedNodes(fleet: AgentFleetNode[]): number {
  return fleet.filter((node) => node.status !== 'ACTIVE').length;
}

export function isKillSwitchEscalated(tier: KillSwitchTierId): boolean {
  return tier !== 'NONE';
}

export function isCisoCosignRequired(
  tier: KillSwitchTierId,
  cisoCosignVerified: boolean
): boolean {
  return tier === 'TIER_3_GLOBAL_BREAKER' && !cisoCosignVerified;
}

export function getGlobalStatusMeta(
  state: Pick<
    SecOpsResilienceState,
    | 'activeKillSwitchTier'
    | 'canaryTripped'
    | 'velocityAlertActive'
    | 'bomVerificationStatus'
    | 'enforceHashPinning'
  >
): GlobalStatusMeta {
  if (state.activeKillSwitchTier !== 'NONE') {
    return {
      label: `Contained · ${state.activeKillSwitchTier.replace(/_/g, ' ')}`,
      badgeClass: 'badge-emerald'
    };
  }
  if (state.canaryTripped || state.velocityAlertActive) {
    return { label: 'Canary Alert Active', badgeClass: 'badge-crimson' };
  }
  if (state.bomVerificationStatus === 'AI_BOM_TAG_ONLY_BYPASS') {
    return { label: 'Unverified Prompt Live', badgeClass: 'badge-amber' };
  }
  if (
    state.bomVerificationStatus === 'AI_BOM_ATTESTED' ||
    state.bomVerificationStatus === 'AI_BOM_HASH_MISMATCH'
  ) {
    return { label: 'AI-BOM Hardened', badgeClass: 'badge-emerald' };
  }
  if (state.enforceHashPinning) {
    return { label: 'Hash Pinning: ON', badgeClass: 'badge-blue' };
  }
  return { label: 'Hash Pinning: OFF', badgeClass: 'badge-amber' };
}

export function buildSecOpsSeats(
  state: Pick<
    SecOpsResilienceState,
    | 'bomVerificationStatus'
    | 'enforceHashPinning'
    | 'deployedBuild'
    | 'activeKillSwitchTier'
    | 'canaryTripped'
    | 'velocityAlertActive'
    | 'cisoCosignVerified'
    | 'cisoCosignRequested'
    | 'tier3BlockedWithoutCosign'
  >
): SecOpsSeatItem[] {
  const mlBadge =
    state.bomVerificationStatus === 'AI_BOM_HASH_MISMATCH'
      ? { text: 'Blocked PR #418', tone: 'emerald' as const }
      : state.bomVerificationStatus === 'AI_BOM_TAG_ONLY_BYPASS'
        ? { text: 'Unverified Live', tone: 'amber' as const, pulse: true }
        : state.bomVerificationStatus === 'AI_BOM_ATTESTED'
          ? { text: 'Verified', tone: 'emerald' as const }
          : state.enforceHashPinning
            ? { text: 'Pinning: ON', tone: 'blue' as const }
            : { text: 'Pinning: OFF', tone: 'amber' as const };

  const socBadge =
    state.activeKillSwitchTier !== 'NONE'
      ? { text: state.activeKillSwitchTier.replace(/_/g, ' '), tone: 'emerald' as const }
      : state.canaryTripped || state.velocityAlertActive
        ? { text: 'CANARY ALERT', tone: 'crimson' as const, pulse: true }
        : state.deployedBuild?.status === 'DRIFTED_BYPASS'
          ? { text: 'Drifted Build', tone: 'amber' as const, pulse: true }
          : { text: 'Monitoring', tone: 'blue' as const };

  const cisoBadge = state.cisoCosignVerified
    ? { text: 'FIDO2 Signed', tone: 'emerald' as const }
    : state.cisoCosignRequested || state.tier3BlockedWithoutCosign
      ? { text: 'Co-Sign Req', tone: 'amber' as const, pulse: true }
      : { text: 'Standby', tone: 'neutral' as const };

  return [
    {
      id: 'mlsecops',
      name: 'Kieran Patel',
      roleLabel: 'MLSecOps · CI/CD & AI-BOM Gate',
      appLabel: 'Supply-Chain Admission Console',
      avatarInitials: 'KP',
      avatarColor: '#2563eb',
      badge: mlBadge
    },
    {
      id: 'soc-commander',
      name: 'Nadia Morales',
      roleLabel: 'SOC Lead · Runtime War Room',
      appLabel: 'Canary & Kill-Switchboard',
      avatarInitials: 'NM',
      avatarColor: '#059669',
      isAssignedSecurityRole: true,
      badge: socBadge
    },
    {
      id: 'ciso-cosigner',
      name: 'Morgan Vance',
      roleLabel: 'CISO · Dual-Custody Co-Signer',
      appLabel: 'Tier-3 Break-Glass Vault',
      avatarInitials: 'MV',
      avatarColor: '#7c3aed',
      badge: cisoBadge
    }
  ];
}
