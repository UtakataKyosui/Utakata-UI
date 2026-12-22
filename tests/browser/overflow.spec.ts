import { expect, test } from '@playwright/test';
import { horizontalOverflow } from './overflow.js';

// Known-invalid control for every spec that relies on horizontalOverflow.
test('the overflow helper detects what documentElement.scrollWidth cannot', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/?scroll-area');
  await expect(page.getByRole('region', { name: 'Updates' })).toBeVisible();
  expect(await horizontalOverflow(page)).toEqual([]);

  await page.evaluate(() => {
    const wide = document.createElement('div');
    wide.id = 'too-wide';
    wide.style.cssText = 'width: 200vw; height: 8px';
    const cut = document.createElement('p');
    cut.id = 'cut-text';
    cut.style.cssText = 'width: 100px; white-space: nowrap';
    cut.textContent = 'unbreakable '.repeat(12);
    document.body.append(wide, cut);
  });
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
    'the page scroll width is clipped by the reset',
  ).toBe(0);
  expect(await horizontalOverflow(page, '#too-wide')).toHaveLength(1);
  expect(await horizontalOverflow(page, '#cut-text')).toHaveLength(1);
  expect(await horizontalOverflow(page)).toHaveLength(2);
  await expect(horizontalOverflow(page, '#missing')).rejects.toThrow(
    /No element matches/,
  );
});
