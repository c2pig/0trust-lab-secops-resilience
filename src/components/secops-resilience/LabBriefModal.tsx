import React, { useEffect, useState } from 'react';
import { LayoutGrid, X } from 'lucide-react';

export interface LabBriefModalProps {
  open: boolean;
  onClose: () => void;
}

type BriefTab = 'scenarios' | 'objective';

export function LabBriefModal({ open, onClose }: LabBriefModalProps): React.ReactElement | null {
  const [activeTab, setActiveTab] = useState<BriefTab>('scenarios');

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
        </div>

        {/* SVG Diagram Body */}
        <div style={{ padding: '18px', overflowX: 'auto' }}>
          {activeTab === 'scenarios' ? (
            <svg
              viewBox="0 0 880 264"
              role="img"
              aria-label="Lab Scenarios Diagram"
              style={{ width: '100%', minWidth: '660px', height: 'auto', display: 'block' }}
            >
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
              <text x="248" y="64" fontSize="12.5" fontWeight="700" fill="#0f172a">2. Nadia (SOC Table)</text>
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
          ) : (
            <svg
              viewBox="0 0 880 310"
              role="img"
              aria-label="Unified Security Objective Diagram"
              style={{ width: '100%', minWidth: '660px', height: 'auto', display: 'block' }}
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
          )}
        </div>
      </div>
    </div>
  );
}
