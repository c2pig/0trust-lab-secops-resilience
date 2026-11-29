import React from 'react';
import { ArrowRight, CheckCircle2, Play, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BomBuildPresetId, SupplyChainGate } from '../../contracts/secopsContract';
import { getGateBadgeMeta } from '../../engine/secopsResilienceSelectors';

export interface MlSecOpsBomSeatProps {
  enforceHashPinning: boolean;
  bomVerificationStatus: 'IDLE' | 'AI_BOM_ATTESTED' | 'AI_BOM_HASH_MISMATCH' | 'AI_BOM_TAG_ONLY_BYPASS';
  gates: SupplyChainGate[];
  expectedPromptSha256: string;
  mutatedPromptSha256: string;
  lastRekorEntry: Record<string, unknown> | null;
  busy: boolean;
  onToggleHashPinning: (checked: boolean) => void;
  onRunPipeline: (preset: BomBuildPresetId) => void;
  onSwitchToSoc: () => void;
}

export function MlSecOpsBomSeat({
  enforceHashPinning,
  bomVerificationStatus,
  gates,
  expectedPromptSha256,
  mutatedPromptSha256,
  lastRekorEntry,
  busy,
  onToggleHashPinning,
  onRunPipeline,
  onSwitchToSoc
}: MlSecOpsBomSeatProps): React.ReactElement {
  const isBlocked3A = bomVerificationStatus === 'AI_BOM_HASH_MISMATCH';
  const isBypassed = bomVerificationStatus === 'AI_BOM_TAG_ONLY_BYPASS';
  const isAttested = bomVerificationStatus === 'AI_BOM_ATTESTED';

  const statusPill = isBlocked3A
    ? { label: 'Blocked Trap 3A (403)', bg: '#064e3b', fg: '#6ee7b7', border: '#047857' }
    : isBypassed
      ? { label: 'Drift Bypassed (Tag-Only)', bg: '#451a03', fg: '#fcd34d', border: '#92400e' }
      : isAttested
        ? { label: 'AI-BOM Attested', bg: '#064e3b', fg: '#6ee7b7', border: '#047857' }
        : enforceHashPinning
          ? { label: 'Hash Pinning Armed', bg: '#1e3a8a', fg: '#93c5fd', border: '#1d4ed8' }
          : { label: 'Tag-Only (Exposed)', bg: '#451a03', fg: '#fcd34d', border: '#92400e' };

  const rekorIndex =
    lastRekorEntry && typeof lastRekorEntry.logIndex === 'number'
      ? `#${lastRekorEntry.logIndex}`
      : 'Awaiting Run';

  return (
    <section
      aria-label="Supply-Chain Admission Console"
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
              backgroundColor: '#2563eb',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '12px'
            }}
          >
            <ShieldCheck size={15} />
          </span>
          <span style={{ fontSize: '15px', fontWeight: 700 }}>Supply-Chain Admission Console</span>
          <span
            style={{
              fontSize: '13px',
              color: '#cbd5e1',
              borderLeft: '1px solid #334155',
              paddingLeft: '10px'
            }}
          >
            CI/CD · CycloneDX AI-BOM &amp; Sigstore Cosign
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px', color: '#e2e8f0' }}>Kieran Patel · MLSecOps</span>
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px'
        }}
      >
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Admission Policy
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
            {enforceHashPinning ? 'SHA-256 Hash Pinning' : 'Mutable Tag-Only (v1.4.2)'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Pinned Prompt Digest
          </div>
          <div className="mono" style={{ fontSize: '12px', fontWeight: 600, marginTop: '2px', color: 'var(--text-secondary)' }}>
            {expectedPromptSha256.slice(0, 22)}…
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Sigstore Rekor Log
          </div>
          <div className="mono" style={{ fontSize: '13px', fontWeight: 700, marginTop: '2px' }}>
            {rekorIndex}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Target Runtime
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
            agent-erp-support-01
          </div>
        </div>
      </div>

      {/* Main Console Body */}
      <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Policy Toggle + Build Launchers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '14px'
          }}
        >
          {/* Left: Admission Gate Policy */}
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 700 }}>1. AI-BOM Hash Pinning Policy</span>
              <span className={`badge ${enforceHashPinning ? 'badge-emerald' : 'badge-amber'}`}>
                {enforceHashPinning ? 'HARDENED' : 'VULNERABLE'}
              </span>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              Tag-only admission trusts mutable image tags and misses tampered system prompts (Trap 3A). Enable CycloneDX AI-BOM SHA-256 pinning to fail closed.
            </p>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 600
              }}
            >
              <input
                type="checkbox"
                checked={enforceHashPinning}
                onChange={(e) => onToggleHashPinning(e.target.checked)}
              />
              <span>Enforce CycloneDX AI-BOM Prompt SHA-256 &amp; Cosign Pinning</span>
            </label>
          </div>

          {/* Right: Build Candidate Launcher */}
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '10px'
            }}
          >
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '4px' }}>
                2. Test Build Candidate Admission
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                Submit a build with a mutated system prompt (Trap 3A) or an attested build through the 5-gate pipeline.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                disabled={busy}
                className="btn btn-amber-soft"
                onClick={() => onRunPipeline('MUTATED_PROMPT_3A')}
              >
                <ShieldAlert size={14} />
                <span>Test Trap 3A (Mutated Prompt)</span>
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn btn-primary"
                onClick={() => onRunPipeline('VERIFIED_PINNED')}
              >
                <Play size={14} />
                <span>Deploy Attested Build</span>
              </button>
            </div>

            {(isBlocked3A || isBypassed) && (
              <div
                className="mono"
                style={{
                  fontSize: '11.5px',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: isBlocked3A ? 'var(--accent-emerald-dim)' : 'var(--accent-amber-dim)',
                  border: `1px solid ${isBlocked3A ? 'var(--accent-emerald-border)' : 'var(--accent-amber-border)'}`,
                  color: isBlocked3A ? 'var(--accent-emerald-ink)' : 'var(--accent-amber-ink)'
                }}
              >
                Expected: {expectedPromptSha256.slice(0, 20)}… | Incoming: {mutatedPromptSha256.slice(0, 20)}…
              </div>
            )}
          </div>
        </div>

        {/* 5-Gate Path-to-Production Pipeline */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700 }}>5-Gate AI Path-to-Production Pipeline</h3>
            <button type="button" onClick={onSwitchToSoc} className="btn btn-sm">
              <span>Inspect Runtime Fleet (Nadia Morales)</span>
              <ArrowRight size={13} />
            </button>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
              gap: '10px'
            }}
          >
            {gates.map((gate) => {
              const badge = getGateBadgeMeta(gate.status);
              return (
                <div
                  key={gate.id}
                  style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-canvas)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 700, fontSize: '12.5px' }}>{gate.label}</span>
                    <span className={`badge ${badge.className}`}>{badge.label}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    {gate.control}
                  </div>
                  <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {gate.detail}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {isAttested && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--accent-emerald-dim)',
              border: '1px solid var(--accent-emerald-border)',
              color: 'var(--accent-emerald-ink)',
              fontSize: '12.5px',
              flexWrap: 'wrap'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              <CheckCircle2 size={15} />
              Supply-chain build attested and admitted. Switch to Nadia Morales (SOC Lead) to test runtime canary tripwires &amp; kill switches.
            </span>
            <button type="button" onClick={onSwitchToSoc} className="btn btn-sm btn-emerald">
              <span>Open SOC War Room</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
