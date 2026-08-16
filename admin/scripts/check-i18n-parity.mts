// Fails CI/local checks if src/i18n/en.ts and src/i18n/ar.ts ever drift out
// of key-parity. Same script as the mobile app's scripts/check-i18n-parity.mts,
// adapted for this package's flat en.ts/ar.ts (vs. src/i18n/en/common.ts).
import ar from '../src/i18n/ar.ts';
import en from '../src/i18n/en.ts';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (typeof obj !== 'object' || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([key, value]) =>
    collectKeys(value, prefix ? `${prefix}.${key}` : key),
  );
}

const enKeys = new Set(collectKeys(en));
const arKeys = new Set(collectKeys(ar));

const missingInAr = [...enKeys].filter((key) => !arKeys.has(key));
const missingInEn = [...arKeys].filter((key) => !enKeys.has(key));

if (missingInAr.length > 0 || missingInEn.length > 0) {
  if (missingInAr.length > 0) {
    console.error('Keys present in en.ts but missing from ar.ts:');
    missingInAr.forEach((key) => console.error(`  - ${key}`));
  }
  if (missingInEn.length > 0) {
    console.error('Keys present in ar.ts but missing from en.ts:');
    missingInEn.forEach((key) => console.error(`  - ${key}`));
  }
  process.exit(1);
}

console.log(`i18n parity OK (${enKeys.size} keys).`);
