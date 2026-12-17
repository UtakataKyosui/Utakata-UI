import assert from 'node:assert/strict';
import test from 'node:test';
import { componentManifest } from '@utakata-ui/react/manifest';
import {
  auditRecipes,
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
