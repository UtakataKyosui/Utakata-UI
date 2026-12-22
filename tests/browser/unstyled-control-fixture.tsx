import type { ReactNode } from 'react';
import {
  AlertDialog,
  Button,
  Card,
  Dialog,
  Drawer,
  DropdownMenu,
  Popover,
  Sheet,
  Tooltip,
} from '../../packages/react/src/index.js';

/**
 * Buttons that ship without their own look, used without `render`. Each one
 * carries `data-control`, so a test can measure its rendered colors.
 */
function Controls() {
  return (
    <>
      <Dialog.Root>
        <Dialog.Trigger data-control="Dialog.Trigger">Dialog</Dialog.Trigger>
      </Dialog.Root>
      <AlertDialog.Root>
        <AlertDialog.Trigger data-control="AlertDialog.Trigger">
          Alert dialog
        </AlertDialog.Trigger>
      </AlertDialog.Root>
      <Sheet.Root>
        <Sheet.Trigger data-control="Sheet.Trigger">Sheet</Sheet.Trigger>
      </Sheet.Root>
      <Drawer.Root>
        <Drawer.Trigger data-control="Drawer.Trigger">Drawer</Drawer.Trigger>
      </Drawer.Root>
      <Popover.Root>
        <Popover.Trigger data-control="Popover.Trigger">
          Popover
        </Popover.Trigger>
      </Popover.Root>
      <Tooltip.Root>
        <Tooltip.Trigger data-control="Tooltip.Trigger">
          Tooltip
        </Tooltip.Trigger>
      </Tooltip.Root>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger data-control="DropdownMenu.Trigger">
          Menu
        </DropdownMenu.Trigger>
      </DropdownMenu.Root>
      <button type="button" data-control="native button">
        Native
      </button>
    </>
  );
}

/** Controls inside an open popup of each kind, including its Close part. */
function OpenDialog({
  kind,
  children,
}: {
  kind: 'dialog' | 'alert' | 'sheet' | 'drawer' | 'popover';
  children?: ReactNode;
}) {
  const body = (close: ReactNode) => (
    <>
      {close}
      <button type="button" data-control={`native button in ${kind}`}>
        Native
      </button>
      {children}
    </>
  );
  if (kind === 'dialog')
    return (
      <Dialog.Root>
        <Dialog.Trigger>Open {kind}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup>
            <Dialog.Title>Popup</Dialog.Title>
            {body(
              <Dialog.Close data-control="Dialog.Close">Close</Dialog.Close>,
            )}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );
  if (kind === 'alert')
    return (
      <AlertDialog.Root>
        <AlertDialog.Trigger>Open {kind}</AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Popup>
            <AlertDialog.Title>Popup</AlertDialog.Title>
            {body(
              <AlertDialog.Close data-control="AlertDialog.Close">
                Close
              </AlertDialog.Close>,
            )}
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    );
  if (kind === 'sheet')
    return (
      <Sheet.Root>
        <Sheet.Trigger>Open {kind}</Sheet.Trigger>
        <Sheet.Portal>
          <Sheet.Popup>
            <Sheet.Title>Popup</Sheet.Title>
            {body(<Sheet.Close data-control="Sheet.Close">Close</Sheet.Close>)}
          </Sheet.Popup>
        </Sheet.Portal>
      </Sheet.Root>
    );
  if (kind === 'drawer')
    return (
      <Drawer.Root>
        <Drawer.Trigger>Open {kind}</Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Popup>
            <Drawer.Title>Popup</Drawer.Title>
            {body(
              <Drawer.Close data-control="Drawer.Close">Close</Drawer.Close>,
            )}
          </Drawer.Popup>
        </Drawer.Portal>
      </Drawer.Root>
    );
  return (
    <Popover.Root>
      <Popover.Trigger>Open {kind}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <Popover.Title>Popup</Popover.Title>
            {body(
              <Popover.Close data-control="Popover.Close">Close</Popover.Close>,
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function UnstyledControlFixture() {
  return (
    <main>
      <section aria-label="On the page">
        <Controls />
      </section>
      <Card.Root>
        <Card.Content>
          <section aria-label="On a surface">
            <Controls />
          </section>
        </Card.Content>
      </Card.Root>
      <section aria-label="Popups">
        <OpenDialog kind="dialog" />
        <OpenDialog kind="alert" />
        <OpenDialog kind="sheet" />
        <OpenDialog kind="drawer" />
        <OpenDialog kind="popover" />
      </section>
      <section aria-label="Styled by the application">
        <Popover.Root>
          <Popover.Trigger render={<Button />} data-own="render Button">
            Button
          </Popover.Trigger>
        </Popover.Root>
        <Popover.Root>
          <Popover.Trigger className="consumer-fill" data-own="consumer class">
            Class
          </Popover.Trigger>
        </Popover.Root>
        <Popover.Root>
          <Popover.Trigger bgc="#ffdd00" c="#000000" data-own="Lism props">
            Lism
          </Popover.Trigger>
        </Popover.Root>
        <Dialog.Root>
          <Dialog.Trigger className="consumer-fill" data-own="consumer Dialog">
            Class
          </Dialog.Trigger>
        </Dialog.Root>
        <div className="consumer-variable">
          <Popover.Root>
            <Popover.Trigger data-own="Lism variable">Variable</Popover.Trigger>
          </Popover.Root>
        </div>
      </section>
    </main>
  );
}
