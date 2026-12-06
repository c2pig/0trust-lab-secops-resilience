import React, { useState } from 'react';
import { LabLeaseGuard } from '@c2pig/lab-shell';
import { SecOpsResiliencePage } from './pages/SecOpsResiliencePage';
import { LabBriefModal } from './components/secops-resilience/LabBriefModal';

export default function App(): React.ReactElement {
  const [showLabBrief, setShowLabBrief] = useState(false);

  return (
    <>
      <LabLeaseGuard
        labSlug="secops-resilience"
        labTitle="AI Supply Chain & Runtime Kill Switch"
        onOpenLabFlow={() => setShowLabBrief(true)}
      >
        <SecOpsResiliencePage
          onOpenLabFlow={() => setShowLabBrief(true)}
          onBack={() => {
            window.location.href =
              window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
                ? 'http://localhost:5173/'
                : 'https://0trust.dev/';
          }}
        />
      </LabLeaseGuard>

      <LabBriefModal open={showLabBrief} onClose={() => setShowLabBrief(false)} />
    </>
  );
}
