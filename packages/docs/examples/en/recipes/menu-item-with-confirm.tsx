import { Button, ConfirmDialog, DropdownMenu, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// Deterministic stand-in for your delete request.
const removeVersions = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 300));

export default function MenuItemWithConfirmExample() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <Stack g="1rem" ai="start">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          ref={trigger}
          render={<Button variant="outline" />}
        >
          Actions for report.pdf
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Positioner sideOffset={4}>
            <DropdownMenu.Popup>
              <DropdownMenu.Item
                onClick={() => setMessage('report.pdf was duplicated.')}
              >
                Duplicate
              </DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                onClick={() => {
                  setMessage('');
                  setConfirming(true);
                }}
              >
                Delete old versions…
              </DropdownMenu.Item>
            </DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {/* Menu items unmount when the menu closes, so the dialog lives outside it and opens from state. */}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete old versions of report.pdf?"
        description="Only the latest version stays. Old versions cannot be restored."
        cancelLabel="Cancel"
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        errorMessage="Old versions could not be deleted. Try again."
        variant="destructive"
        onConfirm={async () => {
          await removeVersions();
          setMessage('Old versions were deleted.');
        }}
      />
      <p role="status">{message}</p>
    </Stack>
  );
}
