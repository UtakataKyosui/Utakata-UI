import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { componentManifest } from '@utakata-ui/react/manifest';
import { recipeFile, recipes, recipesFor } from './recipes.mjs';
import {
  isProse,
  partRows,
  propRows,
  slugOf,
  translate,
} from './reference-model.mjs';

// This is an information-preservation check, not an accessibility audit.
const normalized = (text) =>
  text
    .replace(/\\([|{}<>])/g, '$1')
    .replaceAll('`', '')
    .replace(/\s+/g, ' ')
    .trim();

function requireText(markdown, expected, context) {
  assert.ok(
    normalized(markdown).includes(normalized(expected)),
    `${context}: missing ${expected}`,
  );
}

function verifyProps(markdown, component, name, localize) {
  for (const row of propRows(component)) {
    requireText(markdown, `| \`${row.name}\` |`, `${name}.props`);
    if (row.type)
      requireText(markdown, localize(row.type), `${name}.${row.name}.type`);
    if (
      row.default !== undefined &&
      !['none', 'required'].includes(row.default)
    ) {
      const value =
        typeof row.default === 'string' && isProse(row.default)
          ? localize(row.default)
          : JSON.stringify(row.default);
      requireText(markdown, value, `${name}.${row.name}.default`);
    }
  }
}

// Every recipe published for the component must reach Markdown (and so MCP
// get_page) with its title, executable code and the consumer responsibilities.
function verifyRecipes(markdown, name, locale) {
  for (const recipe of recipesFor(name)) {
    const context = `${name}.recipe.${recipe.id}`;
    requireText(markdown, `### ${recipe.title[locale]}`, `${context}.title`);
    requireText(markdown, recipe.description[locale], `${context}.description`);
    requireText(
      markdown,
      readFileSync(recipeFile(locale, recipe.id), 'utf8').trim(),
      `${context}.code`,
    );
    for (const item of recipe.responsibilities[locale])
      requireText(markdown, item, `${context}.responsibility`);
  }
}

export function verifyPage(markdown, component, name, locale, dictionary = {}) {
  verifyRecipes(markdown, name, locale);
  const localize = (value) =>
    locale === 'ja' && isProse(value) ? translate(dictionary, value) : value;
  assert.doesNotMatch(
    markdown,
    /<(?:PropTable|PartTable|QualityRules|BadgeList)\b/,
    `${name}: unconverted reference component`,
  );
  // The page must name the exact package version it describes.
  requireText(
    markdown,
    `${componentManifest.package.name} ${componentManifest.package.version}`,
    `${name}.targetVersion`,
  );
  for (const field of ['description', 'composition', 'accessibility'])
    requireText(markdown, localize(component[field]), `${name}.${field}`);
  verifyProps(markdown, component, name, localize);
  for (const part of partRows(name, component)) {
    requireText(markdown, part.name, `${name}.parts`);
    if (part.props)
      requireText(markdown, localize(part.props), `${part.name}.props`);
  }
  for (const value of component.avoid ?? [])
    requireText(markdown, localize(value), `${name}.avoid`);
  assert.doesNotMatch(
    markdown,
    /(?:components\/quality|\[#quality\]|^#{1,6}\s+(?:品質要件|Quality requirements))/m,
    `${name}: removed quality requirements section`,
  );
}

export async function verifyPublishedVersion(root) {
  const published = JSON.parse(
    await readFile(new URL('version.json', root), 'utf8'),
  );
  assert.equal(published.name, componentManifest.package.name);
  assert.equal(
    published.version,
    componentManifest.package.version,
    'Published version.json differs from the manifest in this build',
  );
  assert.equal(published.formatVersion, componentManifest.version);
  return published;
}

// llms.txt must lead agents to every locale page that carries examples. Links
// are relative locally and absolute (with the deployment origin) on hosted builds.
async function verifyLlmsLinks(root) {
  const llms = await readFile(new URL('llms.txt', root), 'utf8');
  for (const name of new Set(recipes.flatMap((recipe) => recipe.components)))
    for (const prefix of ['', '/en']) {
      const path = `${prefix}/components/${slugOf(name)}`;
      assert.ok(
        new RegExp(`\\]\\((?:https?://[^/)\\s]+)?${path}\\)`).test(llms),
        `llms.txt does not link ${path}`,
      );
    }
}

export async function verifyAgentMarkdown(root) {
  await verifyPublishedVersion(root);
  await verifyLlmsLinks(root);
  let count = 0;
  for (const locale of ['ja', 'en']) {
    const prefix = locale === 'en' ? 'en/' : '';
    for (const [name, component] of Object.entries(
      componentManifest.components,
    )) {
      const dictionary =
        locale === 'ja'
          ? JSON.parse(
              await readFile(
                new URL(`../i18n/ja/components/${name}.json`, import.meta.url),
                'utf8',
              ),
            )
          : {};
      const markdown = await readFile(
        new URL(`${prefix}components/${slugOf(name)}.md`, root),
        'utf8',
      );
      verifyPage(markdown, component, name, locale, dictionary);
      count++;
    }
    const files = await readdir(new URL(`${prefix}components/`, root));
    assert.ok(
      !files.some((file) => /^quality(?:\.|$)/.test(file)),
      'Removed shared quality page is still published',
    );
  }
  return count;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const count = await verifyAgentMarkdown(
    new URL('../.vercel/output/static/', import.meta.url),
  );
  console.log(
    `Verified manifest content in ${count} agent Markdown pages (ja/en).`,
  );
}
