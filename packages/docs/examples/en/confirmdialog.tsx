import { Button, ConfirmDialog } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// A deterministic mock standing in for the delete request. The first attempt fails.
function createFlakyRequest() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

export default function ConfirmDialogExample() {
  const removeFile = useRef(createFlakyRequest()).current;
  const [deleted, setDeleted] = useState(false);
  return (
    <>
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
          // Returning a Promise keeps the dialog open and blocks a second run until it settles.
          await removeFile();
          setDeleted(true);
        }}
      />
      <p role="status">{deleted ? 'report.pdf was deleted.' : ''}</p>
    </>
  );
}
