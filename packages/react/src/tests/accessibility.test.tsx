import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';
import { Button } from '../components/Button.js';
import { Dialog } from '../components/Dialog.js';
import { Field } from '../components/Field.js';
import { componentManifest } from '../metadata/manifest.js';
import {
  evaluateQuality,
  formatQualityReport,
  type QualityCheck,
  type QualityRule,
} from '../metadata/quality.js';
import { audit } from './audit.js';
import { accordionChecks } from './quality/Accordion.checks.js';
import { actionButtonChecks } from './quality/ActionButton.checks.js';
import { alertChecks } from './quality/Alert.checks.js';
import { alertDialogChecks } from './quality/AlertDialog.checks.js';
import { avatarChecks } from './quality/Avatar.checks.js';
import { badgeChecks } from './quality/Badge.checks.js';
import { breadcrumbChecks } from './quality/Breadcrumb.checks.js';
import { buttonGroupChecks } from './quality/ButtonGroup.checks.js';
import { calendarChecks } from './quality/Calendar.checks.js';
import { cardChecks } from './quality/Card.checks.js';
import { carouselChecks } from './quality/Carousel.checks.js';
import { chartChecks } from './quality/Chart.checks.js';
import { checkboxChecks } from './quality/Checkbox.checks.js';
import { collapsibleChecks } from './quality/Collapsible.checks.js';
import { comboboxChecks } from './quality/Combobox.checks.js';
import { commandChecks } from './quality/Command.checks.js';
import { confirmDialogChecks } from './quality/ConfirmDialog.checks.js';
import { contextMenuChecks } from './quality/ContextMenu.checks.js';
import { datePickerChecks } from './quality/DatePicker.checks.js';
import { drawerChecks } from './quality/Drawer.checks.js';
import { dropdownMenuChecks } from './quality/DropdownMenu.checks.js';
import { emptyChecks } from './quality/Empty.checks.js';
import { hoverCardChecks } from './quality/HoverCard.checks.js';
import { iconButtonChecks } from './quality/IconButton.checks.js';
import { inputChecks } from './quality/Input.checks.js';
import { inputGroupChecks } from './quality/InputGroup.checks.js';
import { inputOTPChecks } from './quality/InputOTP.checks.js';
import { itemChecks } from './quality/Item.checks.js';
import { kbdChecks } from './quality/Kbd.checks.js';
import { linkButtonChecks } from './quality/LinkButton.checks.js';
import { menubarChecks } from './quality/Menubar.checks.js';
import { nativeSelectChecks } from './quality/NativeSelect.checks.js';
import { navigationMenuChecks } from './quality/NavigationMenu.checks.js';
import { paginationChecks } from './quality/Pagination.checks.js';
import { popoverChecks } from './quality/Popover.checks.js';
import { progressChecks } from './quality/Progress.checks.js';
import { radioGroupChecks } from './quality/RadioGroup.checks.js';
import { resizableChecks } from './quality/Resizable.checks.js';
import { scrollAreaChecks } from './quality/ScrollArea.checks.js';
import { selectChecks } from './quality/Select.checks.js';
import { separatorChecks } from './quality/Separator.checks.js';
import { sheetChecks } from './quality/Sheet.checks.js';
import { sidebarChecks } from './quality/Sidebar.checks.js';
import { skeletonChecks } from './quality/Skeleton.checks.js';
import { sliderChecks } from './quality/Slider.checks.js';
import { spinnerChecks } from './quality/Spinner.checks.js';
import { switchChecks } from './quality/Switch.checks.js';
import { tableChecks } from './quality/Table.checks.js';
import { tabsChecks } from './quality/Tabs.checks.js';
import { textareaChecks } from './quality/Textarea.checks.js';
import { textareaFieldChecks } from './quality/TextareaField.checks.js';
import { textFieldChecks } from './quality/TextField.checks.js';
import { titledDialogChecks } from './quality/TitledDialog.checks.js';
import { toastChecks } from './quality/Toast.checks.js';
import { toggleChecks } from './quality/Toggle.checks.js';
import { toggleGroupChecks } from './quality/ToggleGroup.checks.js';
import { tooltipChecks } from './quality/Tooltip.checks.js';
import { isolateChecks } from './quality-helpers.js';

describe('accessibility regression checks', () => {
  let warnings: MockInstance<typeof console.warn>;
  beforeEach(() => {
    warnings = vi.spyOn(console, 'warn');
  });
  afterEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    const diagnostics = warnings.mock.calls.filter(([message]) =>
      String(message).startsWith('[Utakata-UI a11y]'),
    );
    warnings.mockRestore();
    expect(
      diagnostics,
      'Valid accessibility fixtures must not emit development diagnostics',
    ).toEqual([]);
  });

  it('audits explicitly named icon-only buttons', async () => {
    const { container } = render(
      <Button isIconOnly aria-label="Close">
        <span aria-hidden="true">×</span>
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeVisible();
    expect((await audit(container)).violations).toEqual([]);
  });
  it('enforces all registered automatic quality rules and reports pending reviews', async () => {
    const checks: Record<string, QualityCheck> = {
      'button.accessible-name': async () => {
        for (const variant of componentManifest.components.Button.variants) {
          const { container, unmount } = render(
            <Button variant={variant}>Save</Button>,
          );
          expect(screen.getByRole('button', { name: 'Save' })).toBeVisible();
          expect((await audit(container)).violations).toEqual([]);
          unmount();
        }
      },
      'button.disabled': () => {
        let activations = 0;
        render(
          <Button disabled onClick={() => activations++}>
            Save
          </Button>,
        );
        const button = screen.getByRole('button', { name: 'Save' });
        expect(button).toBeDisabled();
        fireEvent.click(button);
        expect(activations).toBe(0);
      },
      'field.label-description': async () => {
        const { container } = render(
          <Field.Root>
            <Field.Label>Email</Field.Label>
            <Field.Control type="email" />
            <Field.Description>Contact email.</Field.Description>
          </Field.Root>,
        );
        expect(
          screen.getByRole('textbox', { name: 'Email' }),
        ).toHaveAccessibleDescription('Contact email.');
        expect((await audit(container)).violations).toEqual([]);
      },
      'dialog.accessible-name': async () => {
        await openQualityDialog();
        expect(
          screen.getByRole('dialog', { name: 'Settings' }),
        ).toHaveAccessibleDescription('Update preferences.');
        expect((await audit(document.body)).violations).toEqual([]);
      },
      'dialog.escape-focus-return': async () => {
        const trigger = await openQualityDialog();
        await waitFor(() =>
          expect(screen.getByRole('dialog')).toContainElement(
            document.activeElement as HTMLElement,
          ),
        );
        fireEvent.keyDown(document.activeElement ?? document.body, {
          key: 'Escape',
        });
        await waitFor(() =>
          expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
        );
        await waitFor(() => expect(trigger).toHaveFocus());
      },
      ...iconButtonChecks,
      ...linkButtonChecks,
      ...actionButtonChecks,
      ...itemChecks,
      ...kbdChecks,
      ...separatorChecks,
      ...sheetChecks,
      ...drawerChecks,
      ...badgeChecks,
      ...skeletonChecks,
      ...spinnerChecks,
      ...cardChecks,
      ...emptyChecks,
      ...carouselChecks,
      ...chartChecks,
      ...alertChecks,
      ...avatarChecks,
      ...progressChecks,
      ...tableChecks,
      ...breadcrumbChecks,
      ...paginationChecks,
      ...sidebarChecks,
      ...inputChecks,
      ...textareaChecks,
      ...textFieldChecks,
      ...textareaFieldChecks,
      ...nativeSelectChecks,
      ...checkboxChecks,
      ...switchChecks,
      ...radioGroupChecks,
      ...scrollAreaChecks,
      ...selectChecks,
      ...inputOTPChecks,
      ...comboboxChecks,
      ...commandChecks,
      ...sliderChecks,
      ...collapsibleChecks,
      ...accordionChecks,
      ...tabsChecks,
      ...toggleChecks,
      ...tooltipChecks,
      ...popoverChecks,
      ...hoverCardChecks,
      ...dropdownMenuChecks,
      ...contextMenuChecks,
      ...menubarChecks,
      ...navigationMenuChecks,
      ...alertDialogChecks,
      ...confirmDialogChecks,
      ...titledDialogChecks,
      ...toastChecks,
      ...inputGroupChecks,
      ...toggleGroupChecks,
      ...buttonGroupChecks,
      ...calendarChecks,
      ...datePickerChecks,
      ...resizableChecks,
    };
    const isolatedChecks = isolateChecks(checks);
    const rules = [
      ...Object.values(componentManifest.components).flatMap<QualityRule>(
        (component) => component.qualityRules,
      ),
      ...componentManifest.sharedQualityRules,
    ];
    // This is jsdom evidence only; browser rules are required by Playwright.
    const report = await evaluateQuality(
      rules.filter((rule) => rule.verification !== 'browser'),
      isolatedChecks,
    );
    const output = formatQualityReport(report.results);
    console.info(output);
    expect(report.automatedPassed, output).toBe(true);
    expect(report.complete).toBe(false);
    // Runs every registered component's checks (many axe audits) in sequence.
  }, 120_000);

  it('detects an unnamed button (audit harness control)', async () => {
    const { container } = render(<button type="button" />);
    const result = await audit(container);
    expect(result.violations.map(({ id }) => id)).toContain('button-name');
  });

  it.each(componentManifest.components.Button.variants)(
    'audits the %s button',
    async (variant) => {
      const { container } = render(<Button variant={variant}>Save</Button>);
      expect((await audit(container)).violations).toEqual([]);
    },
  );

  it('preserves field naming and instructions', async () => {
    const { container } = render(
      <Field.Root>
        <Field.Label>Email</Field.Label>
        <Field.Control type="email" required />
        <Field.Description>Enter your contact email.</Field.Description>
      </Field.Root>,
    );
    expect(
      screen.getByRole('textbox', { name: 'Email' }),
    ).toHaveAccessibleDescription('Enter your contact email.');
    expect((await audit(container)).violations).toEqual([]);
  });

  it('audits an open dialog including its portal', async () => {
    render(
      <Dialog.Root>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Dialog.Title>Settings</Dialog.Title>
            <Dialog.Description>Update preferences.</Dialog.Description>
            <Dialog.Close>Close</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = await screen.findByRole('dialog', { name: 'Settings' });
    expect(dialog).toHaveAccessibleDescription('Update preferences.');
    expect((await audit(document.body)).violations).toEqual([]);
  });
});

async function openQualityDialog() {
  render(
    <Dialog.Root>
      <Dialog.Trigger>Open settings</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>Settings</Dialog.Title>
          <Dialog.Description>Update preferences.</Dialog.Description>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>,
  );
  const trigger = screen.getByRole('button', { name: 'Open settings' });
  trigger.focus();
  fireEvent.click(trigger);
  await screen.findByRole('dialog', { name: 'Settings' });
  return trigger;
}
