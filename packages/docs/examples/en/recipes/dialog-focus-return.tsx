import { Button, Dialog, Flex, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

export default function DialogFocusReturnExample() {
  const summary = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <Stack g="1rem" ai="start">
      <p ref={summary} tabIndex={-1}>
        {done
          ? 'Notifications are on. A summary arrives every Monday.'
          : 'Notifications are not set up yet.'}
      </p>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        {done ? null : (
          <Dialog.Trigger render={<Button />}>
            Set up notifications
          </Dialog.Trigger>
        )}
        <Dialog.Portal>
          <Dialog.Backdrop />
          {/* Confirming removes the trigger, so focus moves to the result text.
              Cancel and Escape return focus to the trigger as usual. */}
          <Dialog.Popup finalFocus={done ? summary : true}>
            <Stack g="1rem">
              <Dialog.Title>Get a weekly summary?</Dialog.Title>
              <Dialog.Description>
                We will email you a summary of updates every Monday.
              </Dialog.Description>
              <Flex g="0.75rem" fxw="wrap">
                <Dialog.Close render={<Button variant="outline" />}>
                  Cancel
                </Dialog.Close>
                <Button
                  onClick={() => {
                    setDone(true);
                    setOpen(false);
                  }}
                >
                  Turn on
                </Button>
              </Flex>
            </Stack>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </Stack>
  );
}
