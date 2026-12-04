import React, { useState } from 'react';

type DiagramTab = 'handoff' | 'ladder' | 'pipeline';

export function PreLabBriefingDiagrams(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<DiagramTab>('handoff');

  const tabs: Array<{ id: DiagramTab; label: string; subtitle: string }> = [
    { id: 'handoff', label: '1. Role Handoff (2 Paths)', subtitle: 'Unpinned drift vs. SHA-256 pinned' },
    { id: 'ladder', label: '2. Blast-Radius Ladder', subtitle: 'Tool freeze → IAM → 2-of-2 fleet halt' },
    { id: 'pipeline', label: '3. 5-Gate AI-BOM', subtitle: 'Build-to-runtime admission checks' }
  ];

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden'
      }}
    >
      {/* Header + Tabs */}
      <div
        style={{
          padding: '12px 18px 0 18px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-canvas)'
        }}
      >
        <div
          style={{
            fontSize: '11.5px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: 'var(--text-muted)',
            marginBottom: '8px'
          }}
        >
          Before You Start · How This Lab Works
        </div>
        <div style={{ display: 'flex', gap: '18px', overflowX: 'auto' }}>
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 2px 10px 2px',
                  border: 'none',
                  borderBottom: active ? '2px solid var(--accent-primary)' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  color: active ? 'var(--accent-primary-ink)' : 'var(--text-secondary)',
                  fontSize: '13px',
                  fontWeight: active ? 700 : 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SVG Canvas */}
      <div style={{ padding: '16px 18px', overflowX: 'auto' }}>
        {activeTab === 'handoff' && (
          <svg
            viewBox="0 0 880 260"
            role="img"
            aria-label="Two-Path Role Handoff Diagram"
            style={{ width: '100%', minWidth: '660px', height: 'auto', display: 'block' }}
          >
            <defs>
              <marker id="pl-arr-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
              </marker>
              <marker id="pl-arr-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
              <marker id="pl-arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
              </marker>
            </defs>

            {/* Path A Band */}
            <rect x="4" y="6" width="872" height="114" rx="10" fill="#fffbeb" stroke="#fde68a" strokeWidth="1.2" />
            <text x="18" y="28" fontSize="12" fontWeight="700" fill="#92400e">
              PATH A · Prompt SHA-256 Pinning Unchecked (Unprotected Drift)
            </text>

            <rect x="18" y="42" width="186" height="62" rx="8" fill="#ffffff" stroke="#d97706" strokeWidth="1.5" />
            <text x="30" y="64" fontSize="12.5" fontWeight="700" fill="#0f172a">1. Kieran (Release)</text>
            <text x="30" y="83" fontSize="12" fill="#475569">Ships unsafe PR (tag-only)</text>

            <line x1="204" y1="73" x2="232" y2="73" stroke="#d97706" strokeWidth="2" markerEnd="url(#pl-arr-warn)" />

            <rect x="236" y="42" width="194" height="62" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
            <text x="248" y="64" fontSize="12.5" fontWeight="700" fill="#0f172a">2. Nadia (SOC Table)</text>
            <text x="248" y="83" fontSize="12" fill="#dc2626">423 Canary &amp; Loop alerts</text>

            <line x1="430" y1="73" x2="458" y2="73" stroke="#dc2626" strokeWidth="2" markerEnd="url(#pl-arr-err)" />

            <rect x="462" y="42" width="192" height="62" rx="8" fill="#ffffff" stroke="#7c3aed" strokeWidth="1.5" />
            <text x="474" y="64" fontSize="12.5" fontWeight="700" fill="#0f172a">3. Morgan (CISO)</text>
            <text x="474" y="83" fontSize="12" fill="#475569">FIDO2 co-signs fleet halt</text>

            <line x1="654" y1="73" x2="682" y2="73" stroke="#059669" strokeWidth="2" markerEnd="url(#pl-arr-ok)" />

            <rect x="686" y="42" width="176" height="62" rx="8" fill="#ecfdf5" stroke="#059669" strokeWidth="1.5" />
            <text x="698" y="64" fontSize="12.5" fontWeight="700" fill="#065f46">4. Fleet Halted</text>
            <text x="698" y="83" fontSize="12" fill="#065f46">100% → 0% exfiltration</text>

            {/* Path B Band */}
            <rect x="4" y="138" width="872" height="114" rx="10" fill="#ecfdf5" stroke="#a7f3d0" strokeWidth="1.2" />
            <text x="18" y="160" fontSize="12" fontWeight="700" fill="#065f46">
              PATH B · Prompt SHA-256 Pinning Checked (Hardened Supply Chain)
            </text>

            <rect x="18" y="174" width="186" height="62" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="1.5" />
            <text x="30" y="196" fontSize="12.5" fontWeight="700" fill="#0f172a">1. Kieran (Release)</text>
            <text x="30" y="215" fontSize="12" fill="#475569">Checks SHA-256 pinning</text>

            <line x1="204" y1="205" x2="232" y2="205" stroke="#059669" strokeWidth="2" markerEnd="url(#pl-arr-ok)" />

            <rect x="236" y="174" width="194" height="62" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
            <text x="248" y="196" fontSize="12.5" fontWeight="700" fill="#dc2626">2. Unsafe PR Blocked</text>
            <text x="248" y="215" fontSize="12" fill="#475569">Gate 2: Checks failed (403)</text>

            <line x1="430" y1="205" x2="458" y2="205" stroke="#059669" strokeWidth="2" markerEnd="url(#pl-arr-ok)" />

            <rect x="462" y="174" width="192" height="62" rx="8" fill="#ffffff" stroke="#059669" strokeWidth="1.5" />
            <text x="474" y="196" fontSize="12.5" fontWeight="700" fill="#0f172a">3. Clean PR Ships</text>
            <text x="474" y="215" fontSize="12" fill="#065f46">Rekor &amp; AI-BOM verified</text>

            <line x1="654" y1="205" x2="682" y2="205" stroke="#059669" strokeWidth="2" markerEnd="url(#pl-arr-ok)" />

            <rect x="686" y="174" width="176" height="62" rx="8" fill="#ffffff" stroke="#059669" strokeWidth="1.5" />
            <text x="698" y="196" fontSize="12.5" fontWeight="700" fill="#065f46">4. Nadia (SOC)</text>
            <text x="698" y="215" fontSize="12" fill="#475569">200 Allowed baseline</text>
          </svg>
        )}

        {activeTab === 'ladder' && (
          <svg
            viewBox="0 0 880 210"
            role="img"
            aria-label="Blast-Radius and Escalation Ladder Diagram"
            style={{ width: '100%', minWidth: '660px', height: 'auto', display: 'block' }}
          >
            <defs>
              <marker id="ld-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
              </marker>
            </defs>

            {/* Tier 1 */}
            <rect x="12" y="22" width="256" height="164" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            <rect x="26" y="36" width="96" height="22" rx="4" fill="#dbeafe" />
            <text x="36" y="51" fontSize="12" fontWeight="700" fill="#1e40af">TIER 1 · ~38ms</text>
            <text x="26" y="82" fontSize="14" fontWeight="700" fill="#0f172a">Freeze MCP Tools</text>
            <text x="26" y="104" fontSize="12" fill="#475569">Surgical tool-level block</text>
            <text x="26" y="124" fontSize="12" fill="#475569">in Firestore / Cloud Run.</text>
            <text x="26" y="162" fontSize="12" fontWeight="600" fill="#065f46">Impact: Read-only stays online</text>

            <line x1="268" y1="104" x2="306" y2="104" stroke="#475569" strokeWidth="2" markerEnd="url(#ld-arr)" />

            {/* Tier 2 */}
            <rect x="312" y="22" width="256" height="164" rx="10" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1.5" />
            <rect x="326" y="36" width="104" height="22" rx="4" fill="#fef3c7" />
            <text x="336" y="51" fontSize="12" fontWeight="700" fill="#92400e">TIER 2 · ~112ms</text>
            <text x="326" y="82" fontSize="14" fontWeight="700" fill="#0f172a">Quarantine Agent SA</text>
            <text x="326" y="104" fontSize="12" fill="#475569">Attaches IAM Deny * and</text>
            <text x="326" y="124" fontSize="12" fill="#475569">revokes OBO tokens.</text>
            <text x="326" y="162" fontSize="12" fontWeight="600" fill="#92400e">Impact: Single agent isolated</text>

            <line x1="568" y1="104" x2="606" y2="104" stroke="#475569" strokeWidth="2" markerEnd="url(#ld-arr)" />

            {/* Tier 3 */}
            <rect x="612" y="22" width="256" height="164" rx="10" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.5" />
            <rect x="626" y="36" width="116" height="22" rx="4" fill="#fee2e2" />
            <text x="636" y="51" fontSize="12" fontWeight="700" fill="#991b1b">TIER 3 · 2-OF-2</text>
            <text x="626" y="82" fontSize="14" fontWeight="700" fill="#0f172a">Halt Production Fleet</text>
            <text x="626" y="104" fontSize="12" fill="#475569">Fails closed (403) until CISO</text>
            <text x="626" y="124" fontSize="12" fill="#475569">signs FIDO2 ECDSA challenge.</text>
            <text x="626" y="162" fontSize="12" fontWeight="600" fill="#991b1b">Impact: All prod pods halted</text>
          </svg>
        )}

        {activeTab === 'pipeline' && (
          <svg
            viewBox="0 0 880 230"
            role="img"
            aria-label="5-Gate AI-BOM Admission Pipeline Diagram"
            style={{ width: '100%', minWidth: '660px', height: 'auto', display: 'block' }}
          >
            <defs>
              <marker id="pg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
              </marker>
              <marker id="pg-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
            </defs>

            {/* Gate 1 */}
            <rect x="12" y="58" width="160" height="72" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="24" y="84" fontSize="12.5" fontWeight="700" fill="#0f172a">1. Signed Commit</text>
            <text x="24" y="104" fontSize="12" fill="#475569">GPG / SSH Hardware</text>
            <text x="24" y="120" fontSize="12" fill="#64748b">Verifies author</text>

            <line x1="172" y1="94" x2="202" y2="94" stroke="#475569" strokeWidth="2" markerEnd="url(#pg-arr)" />

            {/* Gate 2 */}
            <rect x="206" y="52" width="196" height="84" rx="8" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.8" />
            <text x="218" y="76" fontSize="12.5" fontWeight="700" fill="#1e40af">2. CycloneDX AI-BOM</text>
            <text x="218" y="96" fontSize="12" fill="#0f172a">Model + Prompt SHA-256</text>
            <text x="218" y="114" fontSize="12" fill="#475569">+ MCP Schema Hash</text>

            {/* Block branch */}
            <line x1="304" y1="136" x2="304" y2="164" stroke="#dc2626" strokeWidth="2" markerEnd="url(#pg-err)" />
            <rect x="206" y="168" width="196" height="48" rx="8" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.5" />
            <text x="218" y="190" fontSize="12" fontWeight="700" fill="#991b1b">403 Checks failed</text>
            <text x="218" y="206" fontSize="12" fill="#991b1b">Blocked when Pinning ON</text>

            {/* Parallel Gates 3 & 4 */}
            <path d="M 402 82 L 434 82 L 434 48 L 456 48" fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#pg-arr)" />
            <path d="M 402 106 L 434 106 L 434 140 L 456 140" fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#pg-arr)" />

            <rect x="460" y="14" width="184" height="66" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="472" y="38" fontSize="12.5" fontWeight="700" fill="#0f172a">3. Ephemeral OIDC</text>
            <text x="472" y="58" fontSize="12" fill="#475569">Zero static secrets</text>

            <rect x="460" y="106" width="184" height="66" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="472" y="130" fontSize="12.5" fontWeight="700" fill="#0f172a">4. Sigstore Cosign</text>
            <text x="472" y="150" fontSize="12" fill="#475569">Keyless + Rekor Log</text>

            <path d="M 644 48 L 668 48 L 668 94 L 692 94" fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#pg-arr)" />
            <path d="M 644 140 L 668 140 L 668 94 L 692 94" fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#pg-arr)" />

            {/* Gate 5 */}
            <rect x="696" y="58" width="172" height="72" rx="8" fill="#ecfdf5" stroke="#059669" strokeWidth="1.5" />
            <text x="708" y="84" fontSize="12.5" fontWeight="700" fill="#065f46">5. Runtime Admission</text>
            <text x="708" y="104" fontSize="12" fill="#065f46">Promoted to</text>
            <text x="708" y="120" fontSize="12" fill="#065f46">prod-us-central1</text>
          </svg>
        )}
      </div>
    </div>
  );
}
