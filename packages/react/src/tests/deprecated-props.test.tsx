import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  type ActionButtonProps,
  Button,
  type ButtonProps,
  ConfirmDialog,
  type ConfirmDialogProps,
  InputGroup,
  Pagination,
  Separator,
  Sidebar,
  Spinner,
  type SpinnerProps,
  TextareaField,
  TextField,
  Toggle,
  ToggleGroup,
} from '../index.js';

afterEach(cleanup);

// The names used up to 1.2. They stay until v2 (.ael/api-conventions.k).
// Type fixtures checked by pnpm typecheck without rendering invalid JSX.
const confirmation = {
  open: true,
  onOpenChange: () => {},
  title: 'Delete?',
  description: 'This cannot be undone.',
  confirmLabel: 'Delete',
  cancelLabel: 'Cancel',
  onConfirm: () => {
    throw new Error('failed');
  },
} as const;
// @ts-expect-error The old name also requires a name source.
const unnamedOld: ButtonProps = { iconOnly: true };
// @ts-expect-error The new name requires a name source even beside the old one.
const unnamedBoth: ButtonProps = { isIconOnly: true, iconOnly: false };
// @ts-expect-error A square needs an icon-only button under either name.
const squareText: ButtonProps = { square: true };
const squareWidth: ButtonProps = {
  iconOnly: true,
  'aria-label': 'Add',
  square: true,
  // @ts-expect-error A square target has no width intent.
  width: 'fill',
};
// @ts-expect-error A decorative Spinner has no label under either name.
const labelledOld: SpinnerProps = { decorative: true, label: 'Saving' };
// @ts-expect-error One of the two message names is required.
const withoutMessage: ConfirmDialogProps = confirmation;
// @ts-expect-error ActionButton rejects the old name too.
const iconAction: ActionButtonProps = { label: 'Add', iconOnly: true };
void [
  unnamedOld,
  unnamedBoth,
  squareText,
  squareWidth,
  labelledOld,
  withoutMessage,
  iconAction,
];

/** Markup without the ids that Base UI and React generate. */
const markup = (html: string) =>
  html.replace(/base-ui-[^" ]+|[:«_]r_?\w+[:»]?/g, 'id');

describe('deprecated prop names', () => {
  it.each([
    [
      'Button',
      <Button key="old" iconOnly square aria-label="Add" />,
      <Button key="new" isIconOnly isSquare aria-label="Add" />,
    ],
    [
      'InputGroup.Button',
      <InputGroup.Button key="old" iconOnly square aria-label="Add" />,
      <InputGroup.Button key="new" isIconOnly isSquare aria-label="Add" />,
    ],
    [
      'Sidebar.Trigger',
      <Sidebar.Provider key="old">
        <Sidebar.Trigger iconOnly square aria-label="Menu" />
      </Sidebar.Provider>,
      <Sidebar.Provider key="new">
        <Sidebar.Trigger isIconOnly isSquare aria-label="Menu" />
      </Sidebar.Provider>,
    ],
    [
      'Toggle',
      <Toggle key="old" iconOnly aria-label="Bold" />,
      <Toggle key="new" isIconOnly aria-label="Bold" />,
    ],
    [
      'ToggleGroup.Item',
      <ToggleGroup.Root key="old" aria-label="Format">
        <ToggleGroup.Item value="bold" iconOnly aria-label="Bold" />
      </ToggleGroup.Root>,
      <ToggleGroup.Root key="new" aria-label="Format">
        <ToggleGroup.Item value="bold" isIconOnly aria-label="Bold" />
      </ToggleGroup.Root>,
    ],
    [
      'Separator',
      <Separator key="old" decorative={false} />,
      <Separator key="new" isDecorative={false} />,
    ],
    [
      'Spinner',
      <Spinner key="old" decorative />,
      <Spinner key="new" isDecorative />,
    ],
    [
      'Pagination.Link',
      <Pagination.Link key="old" href="?page=1" active />,
      <Pagination.Link key="new" href="?page=1" isCurrent />,
    ],
    [
      'Sidebar.MenuButton',
      <Sidebar.MenuButton key="old" href="/" current />,
      <Sidebar.MenuButton key="new" href="/" isCurrent />,
    ],
    [
      'TextField',
      <TextField key="old" label="Name" error="Enter a name" />,
      <TextField key="new" label="Name" errorMessage="Enter a name" />,
    ],
    [
      'TextareaField',
      <TextareaField key="old" label="Note" error="Enter a note" />,
      <TextareaField key="new" label="Note" errorMessage="Enter a note" />,
    ],
  ])(
    'renders %s the same under the old and the new name',
    (_name, before, after) => {
      const old = render(before);
      const oldMarkup = markup(old.container.innerHTML);
      old.unmount();
      expect(oldMarkup).not.toBe('');
      expect(oldMarkup).toBe(markup(render(after).container.innerHTML));
      expect(oldMarkup).not.toMatch(
        / (icononly|square|decorative|active|current|error)=/i,
      );
    },
  );

  it('shows the message of a failed confirmation under the old name', async () => {
    render(<ConfirmDialog {...confirmation} errorMessage="Not deleted" />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Not deleted')).toBe(
      screen.getByRole('alert'),
    );
  });

  it('prefers the new name when both are passed', async () => {
    render(
      <>
        <Button isIconOnly isSquare={false} square aria-label="Add" />
        <Separator isDecorative={false} decorative data-testid="line" />
        <Pagination.Link href="?page=1" isCurrent={false} active>
          1
        </Pagination.Link>
        <Sidebar.MenuButton href="/" isCurrent={false} current>
          Home
        </Sidebar.MenuButton>
        <TextField label="Name" errorMessage="" error="Old" />
        <TextareaField label="Note" errorMessage="New" error="Old" />
      </>,
    );
    expect(screen.getByRole('button').className).not.toContain('square');
    expect(screen.getByTestId('line').getAttribute('role')).toBe('separator');
    for (const link of screen.getAllByRole('link'))
      expect(link.hasAttribute('aria-current')).toBe(false);
    expect(screen.queryByText('Old')).toBeNull();
    expect(screen.getByText('New')).toBeTruthy();
    cleanup();
    render(
      <ConfirmDialog
        {...confirmation}
        confirmErrorMessage="New"
        errorMessage="Old"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('New')).toBeTruthy();
    expect(screen.queryByText('Old')).toBeNull();
  });

  it('keeps square on Toggle without effect', () => {
    render(<Toggle iconOnly square aria-label="Bold" />);
    expect(screen.getByRole('button').className).not.toContain('square');
  });
});
