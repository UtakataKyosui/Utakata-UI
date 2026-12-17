import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { componentManifest } from '../metadata/manifest.js';
import { packageName, packageVersion } from '../metadata/release.js';

describe('manifest release identification', () => {
  const metadata = JSON.parse(
    readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8'),
  ) as { name: string; version: string };

  it('declares the package name and version published with it', () => {
    expect(packageName).toBe(metadata.name);
    expect(packageVersion).toBe(metadata.version);
    expect(componentManifest.package).toEqual({
      name: metadata.name,
      version: metadata.version,
    });
  });

  it('keeps the existing manifest format version for current consumers', () => {
    expect(componentManifest.version).toBe(1);
    expect(componentManifest.framework).toBe('Utakata-UI');
  });
});
