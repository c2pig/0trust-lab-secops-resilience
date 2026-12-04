import React, { useState } from 'react';
import { LabLeaseGuard } from './shell';
import { SecOpsResiliencePage } from './pages/SecOpsResiliencePage';
import { LabFlowModal } from './components/secops-resilience/LabFlowModal';
import { PreLabBriefingDiagrams } from './components/secops-resilience/PreLabBriefingDiagrams';

export default function App(): React.ReactElement {
  const [showLabFlow, setShowLabFlow] = useState(false);

  return (
    <>
      <LabLeaseGuard
        labSlug="secops-resilience"
        labTitle="AI Supply Chain & Runtime Kill Switch"
        onOpenLabFlow={() => setShowLabFlow(true)}
        preLabBriefing={<PreLabBriefingDiagrams />}
      >
        <SecOpsResiliencePage
          onOpenLabFlow={() => setShowLabFlow(true)}
          onBack={() => {
            window.location.href =
              window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
                ? 'http://localhost:5173/'
                : 'https://0trust.dev/';
          }}
        />
      </LabLeaseGuard>

      <LabFlowModal open={showLabFlow} onClose={() => setShowLabFlow(false)} />
    </>
  );
}
