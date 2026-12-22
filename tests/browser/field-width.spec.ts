import { expect, type Page, test } from '@playwright/test';

async function measure(page: Page) {
  return page.evaluate(() => {
    const width = (node: Element) => node.getBoundingClientRect().width;
    const spills: string[] = [];
    for (const box of document.querySelectorAll('[data-narrow]')) {
      const name = box.getAttribute('data-narrow') ?? '';
      if (name === 'consumer widths') continue;
      for (const child of box.querySelectorAll('*'))
        if (
          child.getBoundingClientRect().right >
          box.getBoundingClientRect().right + 0.5
        )
          spills.push(`${name}: ${child.tagName} ${width(child)}`);
    }
    const consumer = Object.fromEntries(
      [...document.querySelectorAll('[data-width]')].map((node) => [
        node.getAttribute('data-width') ?? '',
        width(node),
      ]),
    );
    // With room to spare, inline and flex use keep the intrinsic width. Compare
    // with the same control without the shrink floor, so no font-dependent
    // pixel value is assumed.
    const flows = ['inline', 'row', 'row-control'].map((flow) => {
      const node = document.querySelector<HTMLElement>(
        `[data-flow="${flow}"] input`,
      );
      if (!node) throw new Error(`Missing ${flow}`);
      const actual = width(node);
      node.style.minInlineSize = 'auto';
      const intrinsic = width(node);
      node.style.minInlineSize = '';
      return { flow, actual, intrinsic };
    });
    return { spills, consumer, flows };
  });
}

test('form controls shrink to a narrow container and keep consumer widths', async ({
  page,
}) => {
  await page.goto('/?field-width');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const result = await measure(page);
  await test.info().attach('field-width', {
    body: JSON.stringify(result),
    contentType: 'application/json',
  });
  expect(result.consumer).toEqual({
    class: 240,
    style: 240,
    lism: 240,
    small: 80,
  });
  expect(result.spills).toEqual([]);
  for (const { flow, actual, intrinsic } of result.flows)
    expect(actual, `${flow} width`).toBe(intrinsic);
});

test('the narrow container check detects an unshrinkable control', async ({
  page,
}) => {
  await page.goto('/?field-width');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.addStyleTag({
    content: '.ui-field__control { min-inline-size: 200px !important; }',
  });
  expect((await measure(page)).spills.join()).toMatch(/Field\.Control: INPUT/);
});
