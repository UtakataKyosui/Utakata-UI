/// <reference types="vite/client" />
import type { ComponentType } from 'react';

// The published examples themselves, by "<locale>/<recipe id>".
const modules = {
  ...import.meta.glob<{ default: ComponentType }>(
    '../../packages/docs/examples/recipes/*.tsx',
    { eager: true },
  ),
  ...import.meta.glob<{ default: ComponentType }>(
    '../../packages/docs/examples/en/recipes/*.tsx',
    { eager: true },
  ),
};

export function UsageRecipeFixture({ name }: { name: string }) {
  const [locale, id] = name.split('/');
  const directory = locale === 'en' ? 'en/recipes' : 'recipes';
  const Recipe =
    modules[`../../packages/docs/examples/${directory}/${id}.tsx`]?.default;
  if (!Recipe) throw new Error(`Unknown usage recipe ${name}`);
  document.documentElement.lang = locale ?? '';
  return (
    <main aria-label={name} style={{ padding: '1rem' }}>
      <h1>Usage example</h1>
      <h2>{id}</h2>
      <Recipe />
    </main>
  );
}
