import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/?effect-form');
});

test('announces typed validation, unexpected failure, and successful keyboard submission', async ({
  page,
}) => {
  const name = page.getByRole('textbox', { name: 'Display name' });
  const status = page.getByRole('status');

  await name.fill('admin');
  await name.press('Enter');
  await expect(status).toHaveText('Saving profile…');
  await expect(status).toHaveText(
    'Profile could not be saved. Check the display name.',
  );
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAccessibleDescription(/That name is reserved/);
  await expect(name).toBeFocused();

  await name.fill('offline');
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');
  await name.press('Enter');
  await expect(status).toHaveText('Something went wrong. Try saving again.');

  await name.fill('Utakata');
  await name.press('Enter');
  await expect(status).toHaveText('Profile saved.');
  await expect(name).toHaveValue('Utakata');
});

test('cancels a pending submission and keeps the next result', async ({
  page,
}) => {
  await page.clock.install();
  const name = page.getByRole('textbox', { name: 'Display name' });
  const status = page.getByRole('status');
  const cancel = page.getByRole('button', { name: 'Cancel save' });

  await name.fill('admin');
  await name.press('Enter');
  await expect(status).toHaveText('Saving profile…');
  await expect(
    page.getByRole('button', { name: 'Save', exact: true }),
  ).toBeDisabled();
  await cancel.focus();
  await cancel.press('Enter');
  await expect(status).toHaveText('Save cancelled.');
  await expect(cancel).toBeFocused();

  await name.fill('Utakata');
  await name.press('Enter');
  await page.clock.runFor(800);
  await expect(status).toHaveText('Profile saved.');
});
