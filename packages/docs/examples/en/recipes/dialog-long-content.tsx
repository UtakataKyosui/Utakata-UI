import { Button, Dialog, ScrollArea, Stack } from '@utakata-ui/react';
import { useRef } from 'react';

const updates = [
  ['Dec 18', 'Invoices can now be exported as PDF.'],
  ['Dec 11', 'Team invite links can now expire.'],
  ['Dec 4', 'Search results can be sorted by last update.'],
  ['Nov 27', 'You can choose when notification emails are sent.'],
  ['Nov 20', 'The dark theme colors were revised for easier reading.'],
  ['Nov 13', 'The attachment limit was raised to 25 MB.'],
  ['Nov 6', 'Items can now be reordered with the keyboard alone.'],
  ['Oct 30', 'Duplicating a project now copies its settings too.'],
] as const;

export default function DialogLongContentExample() {
  const body = useRef<HTMLElement>(null);

  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="outline" />}>
        Show release notes
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        {/* Focus the start of the body on open so arrow keys scroll it right away. */}
        <Dialog.Popup initialFocus={body}>
          <Stack g="1rem">
            <Dialog.Title>Release notes</Dialog.Title>
            <Dialog.Description>
              Newest first. The list scrolls.
            </Dialog.Description>
            {/* Only the body scrolls; the title and the Close button stay visible. */}
            <ScrollArea
              ref={body}
              aria-label="Release notes list"
              style={{ maxBlockSize: 'min(50vh, 16rem)' }}
            >
              <ul>
                {updates.map(([date, text]) => (
                  <li key={date}>
                    {date}: {text}
                  </li>
                ))}
              </ul>
            </ScrollArea>
            <Dialog.Close render={<Button />}>Close</Dialog.Close>
          </Stack>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
