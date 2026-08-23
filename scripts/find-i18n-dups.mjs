import fs from 'fs';

function fixDuplicates(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  
  // Find all top-level keys (lines that start with "  key: {" at 2-space indent)
  const topKeyMap = {};
  lines.forEach((line, i) => {
    const m = line.match(/^  (\w+): \{/);
    if (m) {
      const key = m[1];
      if (!topKeyMap[key]) topKeyMap[key] = [];
      topKeyMap[key].push(i + 1); // 1-indexed
    }
  });
  
  // Report duplicates
  const duplicates = Object.entries(topKeyMap).filter(([, lns]) => lns.length > 1);
  console.log(`${filePath}: duplicate top-level keys:`, duplicates.map(([k, lns]) => `${k} at lines ${lns.join(', ')}`));
  
  return duplicates;
}

const enDups = fixDuplicates('src/i18n/en/common.ts');
const arDups = fixDuplicates('src/i18n/ar/common.ts');
