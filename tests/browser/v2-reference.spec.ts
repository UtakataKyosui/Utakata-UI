import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { horizontalOverflow } from './v2-overflow.js';

test.use({ viewport: { width: 320, height: 800 } });

for (const version of ['current', 'candidate']) {
  test.describe(version, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/?v2-reference=${version}`);
    });

    test('settings retains the name and associates validation with the field', async ({
      page,
    }) => {
      const settings = page.getByRole('region', {
        name: 'ワークスペースの設定',
      });
      const name = settings.getByRole('textbox', { name: '表示名' });
      await name.fill('A');
      await name.press('Enter');
      await expect(name).toHaveValue('A');
      await expect(name).toHaveAttribute('aria-invalid', 'true');
      await expect(name).toHaveAccessibleDescription(/2文字以上/);
      await name.fill('Utakata');
      await name.press('Enter');
      await expect(settings.getByRole('status')).toHaveText(
        '設定を保存しました。',
      );
      await expect(name).not.toHaveAttribute('aria-invalid', 'true');
      const result = await new AxeBuilder({ page }).include('main').analyze();
      expect(result.violations).toEqual([]);
      expect(result.incomplete).toEqual([]);
      expect(await horizontalOverflow(page)).toEqual([]);
    });

    test('search, validation, cancellation and save preserve keyboard focus', async ({
      page,
    }) => {
      const query = page.getByRole('textbox', { name: 'メンバー名で検索' });
      await query.fill('missing');
      await expect(
        page.getByText('一致するメンバーはいません。'),
      ).toBeVisible();
      await query.fill('aka');
      await expect(page.getByRole('listitem')).toHaveCount(1);
      const trigger = page.getByRole('button', { name: 'Akari を編集' });
      await trigger.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'メンバー名を編集' });
      const name = dialog.getByRole('textbox', { name: 'メンバー名' });
      await expect(name).toBeFocused();
      await name.press('Escape');
      await expect(trigger).toBeFocused();
      await trigger.press('Enter');
      await name.fill('A');
      await name.press('Enter');
      await expect(name).toHaveAccessibleDescription(/2文字以上/);
      await name.fill('Akari Updated');
      await name.press('Enter');
      await expect(dialog).toBeHidden();
      await expect(
        page.getByRole('button', { name: 'Akari Updated を編集' }),
      ).toBeFocused();
      await expect(
        page.getByRole('status').filter({ hasText: 'Akari Updated' }),
      ).toHaveText('Akari Updated を保存しました。');
    });
  });
}
