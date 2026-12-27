import { Button, ConfirmDialog } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// Deterministic stand-in for your delete request: the first call fails.
function createFlakyRequest() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

export default function ConfirmBeforeDeleteExample() {
  const removeFile = useRef(createFlakyRequest()).current;
  const [deleted, setDeleted] = useState(false);

  return (
    <>
      {/* ConfirmDialog builds the title, description, Cancel and confirm structure and blocks double runs while pending. */}
      <ConfirmDialog
        trigger={<Button variant="outline">Delete report.pdf</Button>}
        title="Delete report.pdf?"
        description="The file is deleted permanently and cannot be restored."
        cancelLabel="Cancel"
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        confirmErrorMessage="The file could not be deleted. Try again."
        variant="destructive"
        onConfirm={async () => {
          await removeFile();
          setDeleted(true);
        }}
      />
      <p role="status">{deleted ? 'report.pdf was deleted.' : ''}</p>
    </>
  );
}
