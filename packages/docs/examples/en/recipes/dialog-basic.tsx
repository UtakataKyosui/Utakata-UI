import { Button, Dialog, Stack } from '@utakata-ui/react';

export default function DialogBasicExample() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="outline" />}>
        Shipping details
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Stack g="1rem">
            <Dialog.Title>Shipping details</Dialog.Title>
            <Dialog.Description>
              Orders arrive in 3–5 business days.
            </Dialog.Description>
            <ul>
              <li>Shipping is free on orders over $50.</li>
              <li>We email you a tracking number once your order ships.</li>
            </ul>
            <Dialog.Close render={<Button />}>Close</Dialog.Close>
          </Stack>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
