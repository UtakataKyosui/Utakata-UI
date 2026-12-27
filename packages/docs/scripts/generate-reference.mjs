import { execFileSync } from 'node:child_process';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentManifest } from '@utakata-ui/react/manifest';
import { auditRecipes, coverageProgress } from './recipe-coverage.mjs';
import {
  loadRecipeCode,
  recipePath,
  recipes,
  recipesFor,
  unregisteredRecipeFiles,
} from './recipes.mjs';
import {
  auditDictionary,
  categories,
  exportsByFile,
  isProse,
  partRows,
  propRows,
  sharedTranslatableStrings,
  slugOf,
  sourceKey,
  translatableStrings,
} from './reference-model.mjs';

const docsRoot = new URL('../', import.meta.url);
const repoRoot = new URL('../../../', import.meta.url);
const manifest = componentManifest;

const text = {
  ja: {
    group: 'コンポーネント',
    indexTitle: 'コンポーネント一覧',
    indexDescription:
      '用途別のコンポーネント一覧と、各ページで確認できる内容です。',
    indexIntro:
      '各コンポーネントのページでは、操作できるプレビュー、インポート方法、使い方、Props、パーツ構成、アクセシビリティを確認できます。導入手順は[導入方法](/getting-started)を参照してください。',
    preview: 'プレビュー',
    import: 'インポート',
    importNote:
      'スタイルはアプリのエントリーで `@utakata-ui/react/styles.css` を 1 度だけ読み込みます。詳しくは[導入方法](/getting-started)を参照してください。',
    usage: '使い方',
    examples: '使用例',
    responsibilities: '利用者の責任',
    props: 'Props',
    lism: 'Lism の共通 Props',
    lismNote:
      'DOM を描画する部品・パーツは `p`、`g`、`w`、`fz`、`bgc`、`layout` とレスポンシブ値を受け取ります。既存の `size`・`variant`・ARIA と名前の型制約が優先します。状態管理だけの Root・Provider・Portal・Collection は対象外です。[Lism CSS を使う](/lism)を参照してください。',
    propsCaption: (name) => `${name} の Props`,
    propsNote:
      '「—」は型の要約がなく、既定値だけを記載している Props です。基になる Base UI の型を参照してください。',
    parts: 'パーツ',
    partsCaption: (name) => `${name} のパーツ`,
    accessibility: 'アクセシビリティ',
    avoid: '避けること',
    required: '必須',
    none: 'なし',
    target: ({ name, version, formatVersion, commit }) =>
      `> 対象版: \`${name}\` ${version}（manifest 形式 ${formatVersion}${commit ? `、生成元コミット \`${commit}\`` : ''}）。インストール済みの版が異なる場合は、インストール済みの \`${name}/manifest\` と型定義を優先してください。この版の仕様が公開されていない場合は、この版を公開したリリースのコミットのソースを参照してください。`,
  },
  en: {
    group: 'Components',
    indexTitle: 'Components',
    indexDescription:
      'Components grouped by purpose, and what each component page covers.',
    indexIntro:
      'Each component page has an interactive preview, the import statement, usage, props, parts and accessibility notes. See [Installation](/en/getting-started) to install the package.',
    preview: 'Preview',
    import: 'Import',
    importNote:
      'Import `@utakata-ui/react/styles.css` once in the application entry. See [Installation](/en/getting-started) for details.',
    usage: 'Usage',
    examples: 'Examples',
    responsibilities: 'Your responsibilities',
    props: 'Props',
    lism: 'Shared Lism Props',
    lismNote:
      'DOM-rendering components and parts accept `p`, `g`, `w`, `fz`, `bgc`, `layout` and responsive values. Existing `size`, `variant`, ARIA and name constraints take precedence. State-only roots, providers, portals and collections are excluded. See [Using Lism CSS](/en/lism).',
    propsCaption: (name) => `${name} props`,
    propsNote:
      'A "—" type means the manifest records only the default value; see the underlying Base UI type.',
    parts: 'Parts',
    partsCaption: (name) => `${name} parts`,
    accessibility: 'Accessibility',
    avoid: 'Avoid',
    required: 'Required',
    none: 'None',
    target: ({ name, version, formatVersion, commit }) =>
      `> Target version: \`${name}\` ${version} (manifest format ${formatVersion}${commit ? `, source commit \`${commit}\`` : ''}). If your installed version differs, prefer the installed \`${name}/manifest\` and type declarations. If this version's documentation is not published, read the source at the commit of the release that published it.`,
  },
};

async function readJson(url) {
  try {
    return JSON.parse(await readFile(url, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

async function loadDictionaries() {
  const dictionaries = {
    shared: await readJson(new URL('i18n/ja/shared.json', docsRoot)),
  };
  for (const name of Object.keys(manifest.components)) {
    dictionaries[name] = await readJson(
      new URL(`i18n/ja/components/${name}.json`, docsRoot),
    );
  }
  return dictionaries;
}

/** Fails when a Japanese translation is missing or its English source changed. */
export function auditTranslations(dictionaries) {
  const problems = [];
  const report = (scope, expected, dictionary) => {
    const { missing, stale } = auditDictionary(expected, dictionary);
    for (const source of missing)
      problems.push(
        `${scope}: missing ${sourceKey(source)} ${JSON.stringify(source)}`,
      );
    for (const key of stale) problems.push(`${scope}: stale ${key}`);
  };
  report('shared', sharedTranslatableStrings(manifest), dictionaries.shared);
  for (const [name, component] of Object.entries(manifest.components)) {
    report(name, translatableStrings(component), dictionaries[name] ?? {});
  }
  return problems;
}

/** Escapes MDX syntax outside `code` spans so prose renders as text. */
function prose(value) {
  return value
    .split(/(`[^`]+`)/)
    .map((segment) =>
      segment.startsWith('`')
        ? segment
        : segment.replace(/[{}<>]/g, (character) => `\\${character}`),
    )
    .join('');
}

function sourceCommit() {
  const fromEnvironment =
    process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (/^[0-9a-f]{40}$/.test(fromEnvironment ?? ''))
    return fromEnvironment.slice(0, 12);
  try {
    return execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], {
      cwd: fileURLToPath(repoRoot),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

export function releaseInfo(commit = sourceCommit()) {
  return {
    name: manifest.package.name,
    version: manifest.package.version,
    formatVersion: manifest.version,
    commit,
  };
}

function frontmatterString(value) {
  return JSON.stringify(value.replaceAll('`', ''));
}

function attribute(value) {
  return `{${JSON.stringify(value)}}`;
}

async function formatExamples() {
  {
    const directory = await mkdtemp(join(tmpdir(), 'utakata-examples-'));
    const names = Object.keys(manifest.components);
    for (const name of names) {
      await writeFile(
        join(directory, `${name}.tsx`),
        `${manifest.components[name].example};\n`,
      );
    }
    execFileSync(
      fileURLToPath(new URL('node_modules/.bin/biome', repoRoot)),
      [
        'format',
        '--write',
        `--config-path=${fileURLToPath(new URL('biome.json', repoRoot))}`,
        directory,
      ],
      { stdio: 'ignore' },
    );
    const formatted = {};
    for (const name of names) {
      formatted[name] = (await readFile(join(directory, `${name}.tsx`), 'utf8'))
        .trim()
        .replace(/;$/, '');
    }
    await rm(directory, { recursive: true, force: true });
    return formatted;
  }
}

function localizer(locale, dictionary) {
  return (value) => {
    if (locale === 'en' || !isProse(value)) return value;
    return dictionary[sourceKey(value)];
  };
}

function typeCell(value, localize) {
  if (value === undefined) return '—';
  return isProse(value) ? localize(value) : `\`${value}\``;
}

function defaultCell(value, localize, t) {
  if (value === undefined || value === 'none') return t.none;
  if (value === 'required') return t.required;
  if (typeof value === 'string')
    return isProse(value) ? localize(value) : `\`${JSON.stringify(value)}\``;
  return `\`${JSON.stringify(value)}\``;
}

/** Each locale has its own examples; the default locale's sit at the root. */
function examplePath(locale, slug) {
  return locale === 'ja' ? slug : `${locale}/${slug}`;
}

function componentPage({
  name,
  component,
  locale,
  localize,
  exportNames,
  example,
  release,
  recipeCode,
}) {
  const t = text[locale];
  const slug = slugOf(name);
  const description = localize(component.description);
  const props = propRows(component).map((row) => ({
    name: row.name,
    type: typeCell(row.type, localize),
    default: defaultCell(row.default, localize, t),
  }));
  const parts = partRows(name, component).map((row) => ({
    name: row.name,
    props: row.props
      ? isProse(row.props)
        ? localize(row.props)
        : `\`${row.props}\``
      : '—',
  }));
  const sections = [
    `---
title: ${name}
description: ${frontmatterString(description)}
---

${t.target(release)}

## ${t.preview} [#preview]

<Component path="${examplePath(locale, slug)}" />

## ${t.import} [#import]

\`\`\`tsx
import { ${exportNames.join(', ')} } from '@utakata-ui/react';
\`\`\`

${t.importNote}

## ${t.usage} [#usage]

${prose(localize(component.composition))}

\`\`\`tsx
${example}
\`\`\`
`,
  ];
  const recipeList = recipesFor(name);
  if (recipeList.length) {
    sections.push(`## ${t.examples} [#examples]

${recipeList
  .map(
    (recipe) => `### ${recipe.title[locale]} [#example-${recipe.id}]

${recipe.description[locale]}

<Component path="${recipePath(locale, recipe.id)}" />

\`\`\`tsx
${recipeCode[`${locale}/${recipe.id}`]}
\`\`\`

**${t.responsibilities}**

${recipe.responsibilities[locale].map((item) => `- ${item}`).join('\n')}
`,
  )
  .join('\n')}`);
  }
  sections.push(`## ${t.lism} [#lism]

${t.lismNote}
`);
  if (props.length) {
    sections.push(`## ${t.props} [#props]

<PropTable id="${slug}-props" locale="${locale}" caption=${attribute(t.propsCaption(name))} rows=${attribute(props)} />
${props.some((row) => row.type === '—') ? `\n${t.propsNote}\n` : ''}`);
  }
  if (parts.length) {
    sections.push(`## ${t.parts} [#parts]

<PartTable id="${slug}-parts" locale="${locale}" caption=${attribute(t.partsCaption(name))} rows=${attribute(parts)} />
`);
  }
  sections.push(`## ${t.accessibility} [#accessibility]

${prose(localize(component.accessibility))}
`);
  if (component.avoid?.length) {
    sections.push(`### ${t.avoid} [#avoid]

${component.avoid.map((item) => `- ${prose(localize(item))}`).join('\n')}
`);
  }
  return sections.join('\n');
}

function indexPage(locale, dictionaries, release) {
  const t = text[locale];
  const prefix = locale === 'ja' ? '' : `/${locale}`;
  const groups = categories.map((category) => {
    const items = category.components.map((name) => ({
      name,
      href: `${prefix}/components/${slugOf(name)}`,
      description: localizer(
        locale,
        dictionaries[name],
      )(manifest.components[name].description),
    }));
    return `## ${category.title[locale]} [#${category.slug}]

<ComponentGrid items=${attribute(items)} />
`;
  });
  return `---
title: ${t.indexTitle}
description: ${frontmatterString(t.indexDescription)}
---

${t.indexIntro}

${t.target(release)}

${groups.join('\n')}`;
}

function meta(fields) {
  return `import { defineMeta } from 'blume';

export default defineMeta(${JSON.stringify(fields, null, 2)});
`;
}

const handWritten = new Set(['preview.mdx']);

/** Removes previously generated entries and keeps hand-written pages. */
async function resetDirectory(directory) {
  await mkdir(directory, { recursive: true });
  for (const entry of await readdir(directory)) {
    if (!handWritten.has(entry)) {
      await rm(new URL(entry, directory), { recursive: true, force: true });
    }
  }
}

/**
 * theme.css layers Lism below Tailwind's base styles and the Utakata component
 * rules above them, so the library reset does not restyle Blume's chrome.
 */
async function writeSiteStyles() {
  const stylesUrl = new URL('packages/react/src/styles/styles.css', repoRoot);
  const styles = await readFile(stylesUrl, 'utf8');
  const lismImport = '@import "lism-css/main.css";\n';
  const importAt = styles.indexOf(lismImport);
  const layerOrder = styles.slice(0, importAt);
  if (importAt < 0 || !/^@layer[\w\s.,-]+;\s*$/.test(layerOrder)) {
    throw new Error(
      'styles.css must declare its layer order before the Lism import; update writeSiteStyles.',
    );
  }
  const react = createRequire(new URL('packages/react/package.json', repoRoot));
  const lism = await readFile(react.resolve('lism-css/base.css'), 'utf8');
  const styling = await Promise.all(
    [
      'trait.css',
      'primitives/layout.css',
      'primitives/atomic.css',
      'utility.css',
      'props.css',
    ].map((file) => readFile(react.resolve(`lism-css/${file}`), 'utf8')),
  );
  const generated = new URL('site/generated/', docsRoot);
  await mkdir(generated, { recursive: true });
  await writeFile(new URL('lism.css', generated), lism);
  await writeFile(new URL('lism-styling.css', generated), styling.join('\n'));
  await writeFile(
    new URL('utakata-components.css', generated),
    layerOrder + styles.slice(importAt + lismImport.length),
  );
}

async function generate() {
  const dictionaries = await loadDictionaries();
  const problems = auditTranslations(dictionaries);
  if (problems.length) {
    console.error(
      `Japanese reference translations are incomplete (${problems.length}). Update packages/docs/i18n/ja:\n${problems.join('\n')}`,
    );
    process.exit(1);
  }
  const uncategorized = Object.keys(manifest.components).filter(
    (name) =>
      !categories.some((category) => category.components.includes(name)),
  );
  if (uncategorized.length) {
    console.error(
      `Add these components to a docs category: ${uncategorized.join(', ')}`,
    );
    process.exit(1);
  }

  if (!manifest.package) {
    // Generate version metadata for builds whose manifest predates it.
    const { name, version } = JSON.parse(
      await readFile(new URL('packages/react/package.json', repoRoot), 'utf8'),
    );
    await mkdir(new URL('public/', docsRoot), { recursive: true });
    await writeFile(
      new URL('public/version.json', docsRoot),
      `${JSON.stringify({ name, version, formatVersion: manifest.version }, null, 2)}\n`,
    );
  }

  const exportNames = exportsByFile(
    await readFile(new URL('packages/react/src/index.ts', repoRoot), 'utf8'),
  );
  const examples = await formatExamples();
  const release = releaseInfo();
  // Served at /version.json so the same build can be checked over HTTP.
  await mkdir(new URL('public/', docsRoot), { recursive: true });
  await writeFile(
    new URL('public/version.json', docsRoot),
    `${JSON.stringify(release, null, 2)}\n`,
  );
  const recipeCode = await loadRecipeCode();
  const recipeProblems = [
    ...auditRecipes(manifest.components),
    ...(await unregisteredRecipeFiles()),
  ];
  if (recipeProblems.length) {
    console.error(
      `Recipe metadata is inconsistent:\n${recipeProblems.join('\n')}`,
    );
    process.exit(1);
  }
  const progress = Object.values(coverageProgress());
  console.log(
    `Usage examples: ${recipes.length} recipes; ${[
      'complete',
      'partial',
      'pending',
    ]
      .map(
        (status) =>
          `${progress.filter((value) => value === status).length} components ${status}`,
      )
      .join(', ')}.`,
  );

  // Output of the previous single-page generator.
  await rm(new URL('docs/components.md', docsRoot), { force: true });
  for (const locale of ['ja', 'en']) {
    const directory = new URL(
      locale === 'ja' ? 'docs/components/' : `docs/${locale}/components/`,
      docsRoot,
    );
    await resetDirectory(directory);
    await writeFile(
      new URL('index.mdx', directory),
      indexPage(locale, dictionaries, release),
    );
    await writeFile(
      new URL('meta.ts', directory),
      meta({
        title: text[locale].group,
        order: 2,
        pages: ['index', 'preview', ...categories.map(({ slug }) => slug)],
      }),
    );
    for (const category of categories) {
      const folder = new URL(`(${category.slug})/`, directory);
      await mkdir(folder, { recursive: true });
      await writeFile(
        new URL('meta.ts', folder),
        meta({
          title: category.title[locale],
          pages: category.components.map(slugOf),
        }),
      );
      for (const name of category.components) {
        const component = manifest.components[name];
        await writeFile(
          new URL(`${slugOf(name)}.mdx`, folder),
          componentPage({
            name,
            component,
            locale,
            localize: localizer(locale, dictionaries[name]),
            exportNames: exportNames.get(name) ?? [name],
            example: examples[name],
            release,
            recipeCode,
          }),
        );
      }
    }
  }

  await writeSiteStyles();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await generate();
}
