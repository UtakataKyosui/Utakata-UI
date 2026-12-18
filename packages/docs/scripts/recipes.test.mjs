import assert from 'node:assert/strict';
import test from 'node:test';
import { componentManifest } from '@utakata-ui/react/manifest';
import {
  auditRecipes,
  coverage,
  coverageAspects,
  loadRecipeCode,
  pendingComponents,
  recipes,
} from './recipes.mjs';

const names = Object.keys(componentManifest.components);

test('recipe metadata and the coverage table are consistent', () => {
  assert.deepEqual(auditRecipes(names), []);
});

test('every recipe has executable ja and en source', async () => {
  const code = await loadRecipeCode();
  assert.equal(Object.keys(code).length, recipes.length * 2);
});

test('inconsistent metadata is detected', () => {
  const [first] = recipes;
  const cases = [
    { list: [first, first] },
    { list: [{ ...first, components: ['NoSuchComponent'] }] },
    { list: [{ ...first, title: { ja: '', en: 'x' } }] },
    { list: [{ ...first, responsibilities: { ja: [], en: ['x'] } }] },
    { pending: pendingComponents.slice(1) },
    { pending: [...pendingComponents, 'Button'] },
  ];
  for (const options of cases)
    assert.notDeepEqual(
      auditRecipes(names, options),
      [],
      JSON.stringify(options).slice(0, 60),
    );
});

test('an incomplete or inconsistent coverage table is detected', () => {
  const { Button, ...withoutButton } = coverage;
  const cases = [
    // A component with recipes but no row.
    { table: withoutButton },
    // A row for a component without recipes.
    { table: { ...coverage, Accordion: Button } },
    // A missing aspect, an unknown aspect and an unknown recipe id.
    { table: { ...coverage, Button: { ...Button, variants: undefined } } },
    { table: { ...coverage, Button: { ...Button, theme: 'pending' } } },
    {
      table: { ...coverage, Button: { ...Button, basic: ['no-such-recipe'] } },
    },
    // A recipe that is not published on the component's page.
    { table: { ...coverage, Button: { ...Button, basic: ['dialog-basic'] } } },
    // Not applicable without a reason, and an empty list.
    { table: { ...coverage, Button: { ...Button, control: { na: ' ' } } } },
    { table: { ...coverage, Button: { ...Button, basic: [] } } },
  ];
  for (const options of cases)
    assert.notDeepEqual(
      auditRecipes(names, options),
      [],
      JSON.stringify(options.table.Button ?? 'no Button row').slice(0, 80),
    );
});

test('every coverage row lists every aspect', () => {
  for (const [name, row] of Object.entries(coverage))
    assert.deepEqual(
      Object.keys(row).sort(),
      [...coverageAspects].sort(),
      name,
    );
});
