// Fails CI/local checks if src/i18n/en/common.ts, src/i18n/ar/common.ts, and src/i18n/ku/common.ts
// ever drift out of key-parity (a key added to one but not another means
// some screen will silently fall back to showing a raw i18next key).
import en from '../src/i18n/en/common.ts';
import ar from '../src/i18n/ar/common.ts';
import ku from '../src/i18n/ku/common.ts';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (typeof obj !== 'object' || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([key, value]) =>
    collectKeys(value, prefix ? `${prefix}.${key}` : key),
  );
}

const enKeys = new Set(collectKeys(en));
const arKeys = new Set(collectKeys(ar));
const kuKeys = new Set(collectKeys(ku));

const missingInAr = [...enKeys].filter((key) => !arKeys.has(key));
const missingInKu = [...enKeys].filter((key) => !kuKeys.has(key));
const missingInEn = [...arKeys].filter((key) => !enKeys.has(key));

if (missingInAr.length > 0 || missingInKu.length > 0 || missingInEn.length > 0) {
  if (missingInAr.length > 0) {
    console.error('Keys present in en/common.ts but missing from ar/common.ts:');
    missingInAr.forEach((key) => console.error(`  - ${key}`));
  }
  if (missingInKu.length > 0) {
    console.error('Keys present in en/common.ts but missing from ku/common.ts:');
    missingInKu.forEach((key) => console.error(`  - ${key}`));
  }
  if (missingInEn.length > 0) {
    console.error('Keys present in ar/common.ts but missing from en/common.ts:');
    missingInEn.forEach((key) => console.error(`  - ${key}`));
  }
  process.exit(1);
}

console.log(`i18n parity OK (${enKeys.size} keys across en, ar, ku).`);
