import React, { useEffect, useState } from 'react';
import { LayoutGrid, X } from 'lucide-react';

export interface LabBriefModalProps {
  open: boolean;
  onClose: () => void;
  userName?: string | null;
}

type BriefTab = 'scenarios' | 'objective' | 'architecture';

function useCampusUserName(open: boolean, propUserName?: string | null): string | null {
  const [fetchedName, setFetchedName] = useState<string | null>(null);

  useEffect(() => {
    if (!open || propUserName !== undefined) return;
    let cancelled = false;
    fetch('/api/campus/me', { credentials: 'include', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { authenticated?: boolean; name?: string | null };
      })
      .then((data) => {
        if (!cancelled && data?.authenticated && typeof data.name === 'string' && data.name.trim()) {
          setFetchedName(data.name.trim());
        }
      })
      .catch(() => {
        // Ignore when running locally or unauthenticated
      });
    return () => {
      cancelled = true;
    };
  }, [open, propUserName]);

  return propUserName !== undefined ? propUserName : fetchedName;
}

export function LabBriefModal({ open, onClose, userName }: LabBriefModalProps): React.ReactElement | null {
  const [activeTab, setActiveTab] = useState<BriefTab>('scenarios');
  const resolvedUserName = useCampusUserName(open, userName);
  const defenderName = resolvedUserName || 'You';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lab Brief"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '20px 16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '940px',
          margin: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            backgroundColor: 'var(--bg-canvas)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                backgroundColor: 'var(--accent-primary-dim)',
                color: 'var(--accent-primary-ink)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <LayoutGrid size={15} />
            </span>
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Lab Brief · AI Supply Chain &amp; Runtime Kill Switch
              </h2>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Understand the 3-role scenarios and end-to-end security objective.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm"
            aria-label="Close Lab Brief"
            style={{ padding: '4px 8px' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '20px',
            padding: '0 18px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)'
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('scenarios')}
            style={{
              padding: '11px 2px',
              border: 'none',
              borderBottom: activeTab === 'scenarios' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              backgroundColor: 'transparent',
              color: activeTab === 'scenarios' ? 'var(--accent-primary-ink)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: activeTab === 'scenarios' ? 700 : 600,
              cursor: 'pointer'
            }}
          >
            1. Scenarios
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('objective')}
            style={{
              padding: '11px 2px',
              border: 'none',
              borderBottom: activeTab === 'objective' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              backgroundColor: 'transparent',
              color: activeTab === 'objective' ? 'var(--accent-primary-ink)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: activeTab === 'objective' ? 700 : 600,
              cursor: 'pointer'
            }}
          >
            2. Objective
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('architecture')}
            style={{
              padding: '11px 2px',
              border: 'none',
              borderBottom: activeTab === 'architecture' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              backgroundColor: 'transparent',
              color: activeTab === 'architecture' ? 'var(--accent-primary-ink)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: activeTab === 'architecture' ? 700 : 600,
              cursor: 'pointer'
            }}
          >
            3. Architecture
          </button>
        </div>

        {/* Concise TL;DR + SVG Diagram Body */}
        <div style={{ padding: '18px', overflowX: 'hidden', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
              fontSize: '12px',
              color: 'var(--text-secondary)'
            }}
          >
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>1. Supply Chain:</strong> Unpinned tags let prompt drift into prod; SHA-256 pinning blocks it (403).
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>2. Runtime Guard:</strong> Canary tripwires &amp; velocity guards catch exfil/loops (423) in milliseconds.
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>3. Kill Switch:</strong> Tier 1/2 isolate fast; Tier 3 fleet halt requires 2-of-2 CISO FIDO2 co-sign.
            </div>
          </div>

          {activeTab === 'scenarios' ? (
            <svg
              viewBox="0 0 880 264"
              role="img"
              aria-label="Lab Scenarios Diagram"
              style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}
            >
              <title>Lab Scenarios: Unprotected Drift vs. SHA-256 Pinned Admission</title>
              <desc>
                Scenario A shows an unpinned PR shipping prompt drift, triggering 423 canary/loop alerts in Nadia's SOC table, Morgan co-signing with FIDO2, and halting the fleet. Scenario B shows SHA-256 pinning blocking the unsafe PR (403) while shipping the pinned PR cleanly.
              </desc>
              <defs>
                <marker id="lb-arr-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                </marker>
                <marker id="lb-arr-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                </marker>
                <marker id="lb-arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                </marker>
              </defs>

              {/* Path A */}
              <rect x="4" y="6" width="872" height="116" rx="10" fill="#fffbeb" stroke="#fde68a" strokeWidth="1.2" />
              <text x="18" y="28" fontSize="12" fontWeight="700" fill="#92400e">
                SCENARIO A · Prompt SHA-256 Pinning Unchecked (Unprotected Drift)
              </text>

              <rect x="18" y="42" width="186" height="64" rx="8" fill="#ffffff" stroke="#d97706" strokeWidth="1.5" />
              <text x="30" y="64" fontSize="12.5" fontWeight="700" fill="#0f172a">1. Kieran (Release)</text>
              <text x="30" y="84" fontSize="12" fill="#475569">Ships unsafe PR (tag-only)</text>

              <line x1="204" y1="74" x2="232" y2="74" stroke="#d97706" strokeWidth="2" markerEnd="url(#lb-arr-warn)" />

              <rect x="236" y="42" width="194" height="64" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
              <text x="248" y="64" fontSize="12.5" fontWeight="700" fill="#0f172a">2. {defenderName} (SOC Table)</text>
              <text x="248" y="84" fontSize="12" fill="#dc2626">423 Canary &amp; Loop alerts</text>

              <line x1="430" y1="74" x2="458" y2="74" stroke="#dc2626" strokeWidth="2" markerEnd="url(#lb-arr-err)" />

              <rect x="462" y="42" width="192" height="64" rx="8" fill="#ffffff" stroke="#7c3aed" strokeWidth="1.5" />
              <text x="474" y="64" fontSize="12.5" fontWeight="700" fill="#0f172a">3. Morgan (CISO)</text>
              <text x="474" y="84" fontSize="12" fill="#475569">FIDO2 co-signs fleet halt</text>

              <line x1="654" y1="74" x2="682" y2="74" stroke="#059669" strokeWidth="2" markerEnd="url(#lb-arr-ok)" />

              <rect x="686" y="42" width="176" height="64" rx="8" fill="#ecfdf5" stroke="#059669" strokeWidth="1.5" />
              <text x="698" y="64" fontSize="12.5" fontWeight="700" fill="#065f46">4. Fleet Halted</text>
              <text x="698" y="84" fontSize="12" fill="#065f46">100% → 0% exfiltration</text>

              {/* Path B */}
              <rect x="4" y="140" width="872" height="116" rx="10" fill="#ecfdf5" stroke="#a7f3d0" strokeWidth="1.2" />
              <text x="18" y="162" fontSize="12" fontWeight="700" fill="#065f46">
                SCENARIO B · Prompt SHA-256 Pinning Checked (Hardened Supply Chain)
              </text>

              <rect x="18" y="176" width="186" height="64" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="1.5" />
              <text x="30" y="198" fontSize="12.5" fontWeight="700" fill="#0f172a">1. Kieran (Release)</text>
              <text x="30" y="218" fontSize="12" fill="#475569">Checks SHA-256 pinning</text>

              <line x1="204" y1="208" x2="232" y2="208" stroke="#059669" strokeWidth="2" markerEnd="url(#lb-arr-ok)" />

              <rect x="236" y="176" width="194" height="64" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
              <text x="248" y="198" fontSize="12.5" fontWeight="700" fill="#dc2626">2. Unsafe PR Blocked</text>
              <text x="248" y="218" fontSize="12" fill="#475569">Gate 2: Checks failed (403)</text>

              <line x1="430" y1="208" x2="458" y2="208" stroke="#059669" strokeWidth="2" markerEnd="url(#lb-arr-ok)" />

              <rect x="462" y="176" width="192" height="64" rx="8" fill="#ffffff" stroke="#059669" strokeWidth="1.5" />
              <text x="474" y="198" fontSize="12.5" fontWeight="700" fill="#0f172a">3. Clean PR Ships</text>
              <text x="474" y="218" fontSize="12" fill="#065f46">Rekor &amp; AI-BOM verified</text>

              <line x1="654" y1="208" x2="682" y2="208" stroke="#059669" strokeWidth="2" markerEnd="url(#lb-arr-ok)" />

              <rect x="686" y="176" width="176" height="64" rx="8" fill="#ffffff" stroke="#059669" strokeWidth="1.5" />
              <text x="698" y="198" fontSize="12.5" fontWeight="700" fill="#065f46">4. Nadia (SOC)</text>
              <text x="698" y="218" fontSize="12" fill="#475569">200 Allowed baseline</text>
            </svg>
          ) : activeTab === 'objective' ? (
            <svg
              viewBox="0 0 880 310"
              role="img"
              aria-label="Unified Security Objective Diagram"
              style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}
            >
              <defs>
                <marker id="obj-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                </marker>
                <marker id="obj-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                </marker>
              </defs>

              {/* Left Half: Objective 1 - Prevent at Build */}
              <rect x="4" y="6" width="424" height="296" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
              <text x="20" y="30" fontSize="12.5" fontWeight="700" fill="#1e40af">
                OBJECTIVE 1 · PREVENT DRIFT AT BUILD (5-GATE AI-BOM)
              </text>

              <rect x="20" y="48" width="176" height="54" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="32" y="70" fontSize="12" fontWeight="700" fill="#0f172a">1. Signed Commit</text>
              <text x="32" y="88" fontSize="12" fill="#475569">GPG / SSH Hardware Key</text>

              <line x1="196" y1="75" x2="226" y2="75" stroke="#475569" strokeWidth="2" markerEnd="url(#obj-arr)" />

              <rect x="230" y="48" width="182" height="54" rx="8" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.8" />
              <text x="242" y="70" fontSize="12" fontWeight="700" fill="#1e40af">2. CycloneDX AI-BOM</text>
              <text x="242" y="88" fontSize="12" fill="#0f172a">Model + Prompt SHA-256</text>

              {/* Block Branch */}
              <line x1="321" y1="102" x2="321" y2="128" stroke="#dc2626" strokeWidth="2" markerEnd="url(#obj-err)" />
              <rect x="230" y="132" width="182" height="48" rx="8" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.5" />
              <text x="242" y="152" fontSize="12" fontWeight="700" fill="#991b1b">403 Checks failed</text>
              <text x="242" y="169" fontSize="12" fill="#991b1b">Blocked if Pinning ON</text>

              {/* Gates 3 & 4 */}
              <rect x="20" y="132" width="176" height="66" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="32" y="154" fontSize="12" fontWeight="700" fill="#0f172a">3. OIDC + 4. Cosign</text>
              <text x="32" y="172" fontSize="12" fill="#475569">Zero static secrets</text>
              <text x="32" y="188" fontSize="12" fill="#475569">Rekor transparency log</text>

              <line x1="108" y1="198" x2="108" y2="224" stroke="#475569" strokeWidth="2" markerEnd="url(#obj-arr)" />

              <rect x="20" y="228" width="392" height="56" rx="8" fill="#ecfdf5" stroke="#059669" strokeWidth="1.5" />
              <text x="34" y="252" fontSize="12.5" fontWeight="700" fill="#065f46">5. Runtime Admission → prod-us-central1</text>
              <text x="34" y="270" fontSize="12" fill="#065f46">Attested build promoted; unpinned builds trigger runtime watch</text>

              {/* Bridge Arrow */}
              <line x1="428" y1="156" x2="450" y2="156" stroke="#475569" strokeWidth="2" markerEnd="url(#obj-arr)" />

              {/* Right Half: Objective 2 - Contain at Runtime */}
              <rect x="454" y="6" width="422" height="296" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
              <text x="470" y="30" fontSize="12.5" fontWeight="700" fill="#991b1b">
                OBJECTIVE 2 · CONTAIN AT RUNTIME (BLAST RADIUS)
              </text>

              {/* Tier 1 */}
              <rect x="470" y="48" width="390" height="68" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="484" y="72" fontSize="12.5" fontWeight="700" fill="#0f172a">Tier 1 · Freeze MCP Tools (~38ms)</text>
              <text x="484" y="92" fontSize="12" fill="#475569">Blocks export/refund in Firestore; read-only stays online</text>

              <line x1="665" y1="116" x2="665" y2="132" stroke="#475569" strokeWidth="2" markerEnd="url(#obj-arr)" />

              {/* Tier 2 */}
              <rect x="470" y="136" width="390" height="68" rx="8" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1.5" />
              <text x="484" y="160" fontSize="12.5" fontWeight="700" fill="#92400e">Tier 2 · Quarantine Agent SA (~112ms)</text>
              <text x="484" y="180" fontSize="12" fill="#475569">Attaches GCP IAM Deny * &amp; revokes delegated OBO tokens</text>

              <line x1="665" y1="204" x2="665" y2="220" stroke="#475569" strokeWidth="2" markerEnd="url(#obj-arr)" />

              {/* Tier 3 */}
              <rect x="470" y="224" width="390" height="62" rx="8" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.5" />
              <text x="484" y="246" fontSize="12.5" fontWeight="700" fill="#991b1b">Tier 3 · Halt Production Fleet (2-of-2 FIDO2)</text>
              <text x="484" y="266" fontSize="12" fill="#991b1b">Fails closed (403) until CISO signs ECDSA P-256 challenge</text>
            </svg>
          ) : (
            <svg
              viewBox="0 0 880 296"
              role="img"
              aria-label="Live GCP Architecture Diagram"
              style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}
            >
              <defs>
                <marker id="ar-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                </marker>
                <marker id="ar-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
                </marker>
                <marker id="ar-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                </marker>
                <marker id="ar-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                </marker>
              </defs>

              {/* Column 1: Browser + Edge */}
              <rect x="6" y="10" width="224" height="122" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="20" y="34" fontSize="12.5" fontWeight="700" fill="#0f172a">1. Browser SPA</text>
              <text x="20" y="54" fontSize="12" fill="#475569">• Kieran (Release Gate)</text>
              <text x="20" y="72" fontSize="12" fill="#475569">• Nadia (SOC Table + Sidebar)</text>
              <text x="20" y="90" fontSize="12" fill="#475569">• Morgan (FIDO2 Approvals)</text>
              <text x="20" y="114" fontSize="11.5" fontWeight="600" fill="#2563eb">Sandbox | Live (GCP)</text>

              <line x1="118" y1="132" x2="118" y2="160" stroke="#2563eb" strokeWidth="2" markerEnd="url(#ar-blue)" />

              <rect x="6" y="164" width="224" height="118" rx="10" fill="#fff7ed" stroke="#fdba74" strokeWidth="1.5" />
              <text x="20" y="188" fontSize="12.5" fontWeight="700" fill="#9a3412">2. Cloudflare Edge</text>
              <text x="20" y="208" fontSize="12" fill="#475569">• Static SPA hosting</text>
              <text x="20" y="226" fontSize="12" fill="#475569">• Turnstile + Session Lease</text>
              <text x="20" y="244" fontSize="12" fill="#475569">• Zero-trust API router</text>
              <text x="20" y="264" fontSize="11.5" fontWeight="600" fill="#9a3412">W3C traceparent injected</text>

              {/* Edge -> GCP Cloud Run */}
              <path d="M 230 223 L 260 223 L 260 148 L 282 148" fill="none" stroke="#2563eb" strokeWidth="2" markerEnd="url(#ar-blue)" />

              {/* Column 2: GCP Cloud Run */}
              <rect x="286" y="10" width="290" height="272" rx="10" fill="#f0fdf4" stroke="#4ade80" strokeWidth="1.6" />
              <text x="302" y="34" fontSize="12.5" fontWeight="700" fill="#166534">3. GCP Serverless Backend</text>

              <rect x="302" y="48" width="258" height="122" rx="8" fill="#ffffff" stroke="#059669" strokeWidth="1.8" />
              <text x="316" y="70" fontSize="12.5" fontWeight="700" fill="#0f172a">Cloud Run API (Node 22)</text>
              <text x="316" y="90" fontSize="12" fill="#475569">• Fail-closed origin guard</text>
              <text x="316" y="108" fontSize="12" fill="#475569">• AI-BOM &amp; Canary enforcement</text>
              <text x="316" y="126" fontSize="12" fill="#475569">• 3-Tier Kill Switch API</text>
              <text x="316" y="148" fontSize="11.5" fontWeight="600" fill="#065f46">Workload Identity (ADC)</text>

              <rect x="302" y="186" width="258" height="80" rx="8" fill="#ffffff" stroke="#16a34a" strokeWidth="1.5" />
              <text x="316" y="208" fontSize="12.5" fontWeight="700" fill="#0f172a">Firestore Native</text>
              <text x="316" y="228" fontSize="12" fill="#475569">• Ephemeral session state (1h TTL)</text>
              <text x="316" y="246" fontSize="12" fill="#475569">• Tier-1 MCP Freeze &amp; caches</text>

              <line x1="431" y1="170" x2="431" y2="182" stroke="#059669" strokeWidth="2" markerEnd="url(#ar-green)" />

              {/* Column 3: Live GCP Targets & External Trust */}
              <line x1="560" y1="74" x2="608" y2="52" stroke="#059669" strokeWidth="2" markerEnd="url(#ar-green)" />
              <line x1="560" y1="112" x2="608" y2="144" stroke="#dc2626" strokeWidth="2" markerEnd="url(#ar-red)" />
              <line x1="560" y1="148" x2="608" y2="236" stroke="#475569" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#ar-arr)" />

              <rect x="612" y="10" width="260" height="80" rx="8" fill="#ffffff" stroke="#059669" strokeWidth="1.5" />
              <text x="626" y="34" fontSize="12.5" fontWeight="700" fill="#065f46">Vertex AI Gemini (Live Mode)</text>
              <text x="626" y="54" fontSize="12" fill="#475569">Evaluates live agent prompts</text>
              <text x="626" y="72" fontSize="12" fill="#475569">&amp; inspects tool calls</text>

              <rect x="612" y="104" width="260" height="80" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
              <text x="626" y="128" fontSize="12.5" fontWeight="700" fill="#991b1b">GCP IAM API (Live Mode)</text>
              <text x="626" y="148" fontSize="12" fill="#475569">Tier 2 disables disposable</text>
              <text x="626" y="166" fontSize="12" fill="#475569">agent service account</text>

              <rect x="612" y="198" width="260" height="84" rx="8" fill="#faf5ff" stroke="#d8b4fe" strokeWidth="1.5" />
              <text x="626" y="222" fontSize="12.5" fontWeight="700" fill="#6b21a8">Supply Chain &amp; OTLP</text>
              <text x="626" y="242" fontSize="12" fill="#475569">• GitHub PRs &amp; Actions DAG</text>
              <text x="626" y="260" fontSize="12" fill="#475569">• Sigstore Rekor + Grafana OTLP</text>
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
