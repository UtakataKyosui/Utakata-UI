import { expect, test } from '@playwright/test';

for (const runtime of ['react', 'html']) {
  test.describe(runtime, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/?effect-recipes=${runtime}`);
    });

    test('guards double submit and supports cancellation and typed failures', async ({
      page,
    }) => {
      const save = page.getByRole('region', { name: 'Save profile' });
      const name = save.getByLabel('Display name');
      const status = save.getByRole('status');
      await status.evaluate((node) =>
        node.setAttribute('data-existing-region', ''),
      );
      const metrics = page.getByTestId('started');
      await name.fill('slow');
      await name.press('Enter');
      await name.press('Enter');
      await expect(status).toHaveText('Saving profile…');
      await expect(metrics).toHaveText('1');
      await save.getByRole('button', { name: 'Cancel save' }).click();
      await expect(status).toHaveText('Save cancelled.');
      await name.fill('admin');
      await name.press('Enter');
      await expect(status).toHaveText(
        'That name is reserved. Enter a different name.',
      );
      await expect(metrics).toHaveText('2');
      await expect(name).toHaveAttribute('aria-invalid', 'true');
      await expect(name).toHaveAccessibleDescription(/That name is reserved/);
      await expect(name).toHaveValue('admin');
      await expect(name).toBeFocused();
      await page
        .getByRole('button', { name: 'Deliver slow responses' })
        .click();
      await expect(page.getByTestId('responses')).toHaveText('admin, slow');
      await expect(status).toHaveText(
        'That name is reserved. Enter a different name.',
      );

      await name.fill('Alex');
      await save.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(status).toHaveText('Profile saved.');

      await name.fill('offline');
      const submit = save.getByRole('button', { name: 'Save', exact: true });
      await submit.press('Enter');
      await expect(status).toHaveText('Something went wrong. Try again.');
      await expect(status).toBeVisible();
      await expect(status).toHaveAttribute('data-existing-region', '');
      await expect(submit).toBeFocused();
      if (runtime === 'react') {
        await expect(status.locator('.ui-alert--destructive')).toBeVisible();
      }
      await expect(name).not.toHaveAttribute('aria-invalid', 'true');
      await expect(name).toHaveValue('offline');
    });

    test('discards reversed search responses and releases work on remount', async ({
      page,
    }) => {
      const search = page.getByRole('region', { name: 'Search cities' });
      const input = search.getByLabel('City name');
      const status = search.getByRole('status');
      const started = page.getByTestId('started');
      const responses = page.getByTestId('responses');
      const active = page.getByTestId('active');
      const setupsPerMount = process.env.NODE_ENV === 'development' ? 2 : 1;
      await expect(page.getByTestId('mounts')).toHaveText(
        String(setupsPerMount),
      );
      await input.fill('slow');
      await expect(started).toHaveText('1');
      await expect(status).toHaveText('Searching…');
      await input.fill('ky');
      await expect(status).toHaveText('1 matching city.');
      await expect(search.getByText('Kyoto', { exact: true })).toBeVisible();
      await page
        .getByRole('button', { name: 'Deliver slow responses' })
        .click();
      await expect(responses).toHaveText('ky, slow');
      await expect(status).toHaveText('1 matching city.');
      await expect(search.getByText('Oslo', { exact: true })).toHaveCount(0);

      await input.fill('blocked');
      await expect(status).toHaveText(
        'Search unavailable. Change the query or retry.',
      );
      await input.fill('slow');
      await expect(active).toHaveText('1');
      await search.getByRole('button', { name: 'Cancel search' }).click();
      await expect(status).toHaveText('Search cancelled.');
      await expect(active).toHaveText('0');
      await input.fill('slow ');
      await expect(active).toHaveText('1');
      await page.getByRole('button', { name: 'Remount recipes' }).click();
      await expect(active).toHaveText('0');
      await expect(input).toHaveValue('');
      await expect(page.getByTestId('mounts')).toHaveText(
        String(2 * setupsPerMount),
      );
      await page
        .getByRole('button', { name: 'Deliver slow responses' })
        .click();
      await expect(responses).toHaveText('ky, slow, blocked, slow, slow');
      await expect(status).toBeEmpty();
    });

    test('retries a failed search with the same query and keeps focus', async ({
      page,
    }) => {
      const search = page.getByRole('region', { name: 'Search cities' });
      const input = search.getByLabel('City name');
      const status = search.getByRole('status');
      const retry = search.getByRole('button', { name: 'Retry search' });
      const started = page.getByTestId('started');
      await status.evaluate((node) =>
        node.setAttribute('data-existing-region', ''),
      );
      await expect(retry).toHaveAttribute('aria-disabled', 'true');
      await input.fill('flaky');
      await expect(status).toHaveText(
        'Search unavailable. Change the query or retry.',
      );
      await expect(started).toHaveText('1');
      await expect(retry).not.toHaveAttribute('aria-disabled', 'true');
      await retry.focus();
      await retry.press('Enter');
      await expect(status).toHaveText('2 matching cities.');
      await expect(search.getByText('Tokyo', { exact: true })).toBeVisible();
      await expect(started).toHaveText('2');
      await expect(input).toHaveValue('flaky');
      await expect(retry).toBeFocused();
      await expect(retry).toHaveAttribute('aria-disabled', 'true');
      await retry.press('Enter');
      await retry.click({ force: true });
      await expect(started).toHaveText('2');
      await expect(status).toHaveText('2 matching cities.');
      await expect(status).toHaveAttribute('data-existing-region', '');
    });

    test('keeps Dialog focus and interrupts its work when closed', async ({
      page,
    }) => {
      const trigger = page.getByRole('button', { name: 'Edit profile' });
      await trigger.focus();
      await trigger.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Edit profile' });
      const input = dialog.getByLabel('Display name');
      await expect(input).toBeFocused();
      await input.fill('slow');
      await input.press('Enter');
      await expect(page.getByTestId('active')).toHaveText('1');
      await input.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(page.getByTestId('active')).toHaveText('0');
    });

    test('preserves a failed edit and closes only after a current save succeeds', async ({
      page,
    }) => {
      const trigger = page.getByRole('button', { name: 'Edit profile' });
      const dialog = page.getByRole('dialog', { name: 'Edit profile' });
      const input = dialog.getByLabel('Display name');
      const status = page.locator('[data-effect-dialog-status]');
      await trigger.press('Enter');
      await input.fill('slow');
      await input.press('Enter');
      await expect(page.getByTestId('active')).toHaveText('1');
      await input.press('Escape');
      await expect(trigger).toBeFocused();
      await trigger.press('Enter');
      await expect(input).toHaveValue('');

      await input.fill('admin');
      await input.press('Enter');
      await expect(input).toHaveAccessibleDescription(/That name is reserved/);
      await expect(input).toHaveValue('admin');
      await expect(input).toBeFocused();
      await page
        .getByTestId('deliver-slow-responses')
        .evaluate((button) => (button as HTMLButtonElement).click());
      await expect(page.getByTestId('responses')).toHaveText('admin, slow');
      await expect(dialog).toBeVisible();
      await expect(status).toBeEmpty();

      await input.fill('Alex');
      await input.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(status).toHaveText('Profile saved.');
    });
  });
}

test('checks hydration across separate hosts', async ({ page }) => {
  await page.goto('/?effect-recipes=html');
  await expect(page.getByTestId('hydration')).toHaveText(
    'React and Effect HTML adopted',
  );
});
