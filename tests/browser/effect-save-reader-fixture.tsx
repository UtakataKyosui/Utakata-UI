import { Effect } from 'effect';
import { useId, useState } from 'react';
import {
  demoDirectory,
  type Locale,
  labels,
  type Run,
  request,
} from '../../packages/docs/recipes/effect/operations.js';
import { SaveRecipe } from '../../packages/docs/recipes/effect/recipes.js';

declare global {
  interface Window {
    /**
     * Releases every `slow` save that is still waiting for its response,
     * after `delay` ms. Returns how many saves will be released.
     */
    deliverSlowSaves?: (delay?: number) => number;
  }
}

const waiting: Array<() => void> = [];
window.deliverSlowSaves = (delay = 0) => {
  const released = waiting.splice(0);
  setTimeout(() => {
    for (const deliver of released) deliver();
  }, delay);
  return released.length;
};

// Only the published save recipe and its heading, so the screen reader reaches
// the field in a few Tab presses (#219). The `slow` response waits until the
// test releases it; the release is not a control, so it adds no Tab stop.
export function EffectSaveReaderFixture({ locale }: { locale: Locale }) {
  const headingId = useId();
  const [run] = useState((): Run => {
    const directory = demoDirectory((input) =>
      input === 'slow'
        ? Effect.promise(
            () => new Promise<void>((resolve) => waiting.push(resolve)),
          )
        : Effect.sleep(180),
    );
    return (operation, value) =>
      request(operation, value).pipe(Effect.provide(directory));
  });

  return (
    <main lang={locale}>
      <section aria-labelledby={headingId}>
        <h1 id={headingId} tabIndex={-1}>
          {labels[locale].save.title}
        </h1>
        <SaveRecipe locale={locale} run={run} />
      </section>
    </main>
  );
}
