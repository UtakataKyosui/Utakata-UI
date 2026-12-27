import assert from 'node:assert/strict';
import test from 'node:test';
import { componentManifest } from '@utakata-ui/react/manifest';
import {
  auditRecipes,
  coverage,
  coverageProgress,
} from './recipe-coverage.mjs';
import {
  loadRecipeCode,
  recipes,
  unregisteredRecipeFiles,
} from './recipes.mjs';

const { components } = componentManifest;

// Each case must be reported for its own reason, not by accident.
const detects = (options, expected) =>
  assert.ok(
    auditRecipes(components, options).some((problem) =>
      problem.includes(expected),
    ),
    `not detected: ${expected}`,
  );

test('recipe metadata and the coverage table are consistent', () => {
  assert.deepEqual(auditRecipes(components), []);
});

test('every recipe has executable ja and en source, and every file a recipe', async () => {
  const code = await loadRecipeCode();
  assert.equal(Object.keys(code).length, recipes.length * 2);
  assert.deepEqual(await unregisteredRecipeFiles(), []);
  const [removed, ...rest] = recipes;
  assert.deepEqual(await unregisteredRecipeFiles(rest), [
    `recipes/${removed.id}.tsx is not registered`,
    `en/recipes/${removed.id}.tsx is not registered`,
  ]);
});

test('recipes import only the public package entry and React', async () => {
  for (const [id, source] of Object.entries(await loadRecipeCode()))
    for (const [, specifier] of source.matchAll(/from '([^']+)'/g))
      assert.ok(['@utakata-ui/react', 'react'].includes(specifier), id);
});

test('inconsistent metadata is detected', () => {
  const [first, ...rest] = recipes;
  const replaced = (change) => ({ list: [{ ...first, ...change }, ...rest] });
  detects({ list: [first, ...recipes] }, 'duplicate recipe id');
  detects(replaced({ components: ['NoSuch'] }), 'unknown component NoSuch');
  detects(replaced({ title: { ja: '', en: 'x' } }), 'ja title');
  detects(
    replaced({ responsibilities: { ja: ['x'], en: [] } }),
    'en responsibilities',
  );
});

test('an incomplete or inconsistent coverage table is detected', () => {
  const { Button, ...withoutButton } = coverage;
  const button = (change) => ({
    table: { ...coverage, Button: { ...Button, ...change } },
  });
  detects({ table: withoutButton }, 'Button has no coverage row');
  detects({ table: { ...coverage, NoSuch: Button } }, 'unknown component');
  detects(button({ variants: undefined }), 'Button.variants: list recipe ids');
  detects(button({ theme: 'pending' }), 'unknown coverage aspect theme');
  detects(button({ basic: ['no-such-recipe'] }), 'unknown recipe');
  detects(button({ basic: ['dialog-basic'] }), 'not published for Button');
  detects(button({ basic: [] }), 'Button.basic: list recipe ids');
  detects(button({ control: { na: ' ' } }), 'needs a reason');
  detects(button({ variants: { na: 'None.' } }), 'the manifest lists choices');
  detects(button({ states: { na: 'None.' } }), 'the manifest lists choices');
  detects(button({ variants: 'pending' }), 'a required example is missing');
});

test('a deleted example and an example no row cites are detected', () => {
  detects(
    { list: recipes.filter(({ id }) => id !== 'settings-form') },
    'TextField.basic: unknown recipe settings-form',
  );
  detects(
    { table: { ...coverage, Toast: { ...coverage.Toggle } } },
    'Toast: coverage row does not cite undo-notification',
  );
});

test('progress separates finished, started and untouched components', () => {
  const progress = coverageProgress();
  assert.equal(progress.Button, 'complete');
  assert.equal(progress.Textarea, 'partial');
  assert.equal(progress.Accordion, 'pending');
});
