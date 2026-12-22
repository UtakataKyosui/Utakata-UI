import type { Page } from '@playwright/test';

// The shipped Lism reset sets `html { overflow-x: clip }`, so
// `documentElement.scrollWidth` never exceeds the viewport width even when
// content is cut off. Measure element and text geometry instead. Content inside
// a horizontal scroll container is reachable by scrolling and is checked by the
// container's own scrollWidth where a test needs it.
export function horizontalOverflow(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const scrolls = (element: Element) => {
      for (
        let current = element.parentElement;
        current && current !== document.body;
        current = current.parentElement
      )
        if (/auto|scroll/.test(getComputedStyle(current).overflowX))
          return true;
      return false;
    };
    const found: string[] = [];
    for (const element of document.body.querySelectorAll('*')) {
      if (scrolls(element)) continue;
      const boxes = [element.getBoundingClientRect()];
      for (const node of element.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim())
          continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        boxes.push(...range.getClientRects());
      }
      if (
        boxes.some(
          (box) =>
            box.width > 1 &&
            box.height > 1 &&
            (box.left < -1 || box.right > width + 1),
        )
      )
        found.push(
          `${element.tagName} ${element.textContent?.trim().slice(0, 30)}`,
        );
    }
    return found;
  });
}
