import { nvda } from '@guidepup/guidepup';
import type { ScreenReaderPlaywright } from '@guidepup/playwright';
import { expect, type Page } from '@playwright/test';
import { labels } from '../../packages/docs/recipes/effect/operations.js';
import {
  enterWebContent,
  expectSpeech,
  markSpeech,
  pressAndCapture,
  recordAndStop,
  speechDuring,
  speechText,
  tabToControl,
  test,
  waitForSpeech,
} from './reader.js';

// #219: the published Effect save recipe announces each status update through
// the OS screen reader. Steps and expectations follow
// design/v2/effect-save-screen-reader.md. The reader's own output is the
// evidence (NVDA: its log, VoiceOver: captured phrases); DOM text checks only
// locate the controls and guard the scenario.

// VoiceOver records speech only while a command captures it, so release the
// response shortly before a capturing key press. NVDA's log needs no command.
async function deliverSlowSaves(
  page: Page,
  screenReader: ScreenReaderPlaywright,
) {
  const released = await page.evaluate(
    () => window.deliverSlowSaves?.(300) ?? 0,
  );
  if (screenReader.name !== nvda.name)
    await pressAndCapture(screenReader, 'Shift');
  return released;
}

for (const locale of ['en', 'ja'] as const) {
  const copy = labels[locale];

  test.describe(locale, () => {
    test.use({ fixturePath: `/?effect-save-reader=${locale}` });

    test.beforeEach(async ({ page, screenReader }) => {
      const heading = page.getByRole('heading', {
        name: copy.save.title,
        exact: true,
      });
      await enterWebContent(page, screenReader, heading, copy.save.title);
    });

    test.afterEach(recordAndStop);

    test(`[assistive.effect-save-status] ${locale}: keyboard submit announces saving, success and an unexpected failure`, async ({
      page,
      screenReader,
    }) => {
      const name = page.getByLabel(copy.save.label, { exact: true });
      const status = page.getByRole('status');
      const reached = await tabToControl(screenReader, name);
      expect(speechText(reached)).toContain(speechText(copy.save.label));

      await name.fill('slow');
      let since = await markSpeech(screenReader);
      await pressAndCapture(screenReader, 'Enter');
      await expect(status).toHaveText(copy.save.pending);
      await expectSpeech(page, screenReader, since, copy.save.pending);

      since = await markSpeech(screenReader);
      expect(await deliverSlowSaves(page, screenReader)).toBe(1);
      await expect(status).toHaveText(copy.save.success);
      await expectSpeech(page, screenReader, since, copy.save.success);
      await expect(name).toBeFocused();

      await name.fill('offline');
      since = await markSpeech(screenReader);
      await pressAndCapture(screenReader, 'Enter');
      await expect(status).toHaveText(copy.failed);
      await expectSpeech(page, screenReader, since, copy.failed);
      await expect(name).toHaveValue('offline');
    });

    test(`[assistive.effect-save-error] ${locale}: a typed failure keeps the input and its error is read again on return`, async ({
      page,
      screenReader,
    }) => {
      const name = page.getByLabel(copy.save.label, { exact: true });
      const status = page.getByRole('status');
      await tabToControl(screenReader, name);

      await name.fill('admin');
      let since = await markSpeech(screenReader);
      await pressAndCapture(screenReader, 'Enter');
      await expect(status).toHaveText(copy.errors.ReservedName);
      await expectSpeech(page, screenReader, since, copy.errors.ReservedName);
      await expect(name).toHaveValue('admin');
      await expect(name).toHaveAttribute('aria-invalid', 'true');

      // Leave the field, then come back with the keyboard: the field's name
      // and its associated error must be in what the reader says on return.
      const submit = page.getByRole('button', {
        name: copy.save.submit,
        exact: true,
      });
      await tabToControl(screenReader, submit);
      since = await markSpeech(screenReader);
      const back = await tabToControl(screenReader, name, 'Shift+Tab');
      expect(speechText(back)).toContain(speechText(copy.save.label));
      await expectSpeech(page, screenReader, since, copy.errors.ReservedName);
    });

    test(`[assistive.effect-save-status] ${locale}: cancelling announces the cancellation and a stale save never overwrites a newer result`, async ({
      page,
      screenReader,
    }) => {
      const name = page.getByLabel(copy.save.label, { exact: true });
      const status = page.getByRole('status');
      const cancel = page.getByRole('button', {
        name: copy.save.cancel,
        exact: true,
      });
      await tabToControl(screenReader, name);

      await name.fill('slow');
      await pressAndCapture(screenReader, 'Enter');
      await expect(status).toHaveText(copy.save.pending);
      await tabToControl(screenReader, cancel);
      let since = await markSpeech(screenReader);
      await pressAndCapture(screenReader, 'Enter');
      await expect(status).toHaveText(copy.save.cancelled);
      await expectSpeech(page, screenReader, since, copy.save.cancelled);

      // Resubmit right after cancelling, then let the cancelled save finish.
      await tabToControl(screenReader, name, 'Shift+Tab');
      await name.fill('admin');
      since = await markSpeech(screenReader);
      await pressAndCapture(screenReader, 'Enter');
      await expect(status).toHaveText(copy.errors.ReservedName);
      await expectSpeech(page, screenReader, since, copy.errors.ReservedName);

      since = await markSpeech(screenReader);
      expect(await deliverSlowSaves(page, screenReader)).toBe(1);
      // The released transport response belongs to the cancelled save. Give
      // the reader time to speak anything it would cause, then check nothing
      // older replaced the newer error on screen or in speech.
      const after = await speechDuring(screenReader, since, 3_000);
      await expect(status).toHaveText(copy.errors.ReservedName);
      expect(speechText(after)).not.toContain(speechText(copy.save.success));
      expect(speechText(after)).not.toContain(speechText(copy.save.cancelled));
    });
  });
}

test.describe('detector', () => {
  test.use({ fixturePath: '/?effect-save-reader=en' });

  test.beforeEach(async ({ page, screenReader }) => {
    const heading = page.getByRole('heading', {
      name: labels.en.save.title,
      exact: true,
    });
    await enterWebContent(page, screenReader, heading, labels.en.save.title);
  });

  test.afterEach(recordAndStop);

  test('output detector does not hear a status update once the live region is removed', async ({
    page,
    screenReader,
  }) => {
    const name = page.getByLabel(labels.en.save.label, { exact: true });
    const status = page.getByRole('status');
    await tabToControl(screenReader, name);
    await status.evaluate((node) => {
      node.removeAttribute('role');
      node.setAttribute('aria-live', 'off');
    });
    await name.fill('offline');
    const since = await markSpeech(screenReader);
    await pressAndCapture(screenReader, 'Enter');
    await expect(page.getByText(labels.en.failed)).toBeVisible();
    await expect(
      waitForSpeech(screenReader, since, labels.en.failed, 6_000),
    ).rejects.toThrow('did not speak');
    // A log that stopped recording would also not have heard it.
    const spoken = await speechDuring(screenReader, since, 0);
    expect(speechText(spoken)).not.toContain(speechText(labels.en.failed));
  });
});
