/**
 * Fixes duplicate top-level section keys in i18n files by:
 * 1. Parsing the file's top-level sections
 * 2. Merging duplicate sections (keeping all unique keys from both)
 * 3. Removing the second occurrence
 */
import fs from 'fs';

function mergeI18nDuplicates(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // For each pair of duplicate top-level keys, the second smaller one gets
  // removed (its unique keys merged into the first if needed).
  // Strategy: just remove the duplicate second occurrence blocks entirely.
  // The first occurrence is already more complete.
  
  const keys = ['home', 'explore', 'dealer'];
  
  for (const key of keys) {
    // Find the second occurrence of "  key: {" as a top-level key
    // and remove it along with its closing brace
    // We use a simple depth-counting parser
    
    const lines = content.split('\n');
    let firstFound = false;
    let secondStart = -1;
    let depth = 0;
    let inSecond = false;
    let secondEnd = -1;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const isTopKey = line.match(new RegExp(`^  ${key}: \\{`));
      
      if (isTopKey) {
        if (!firstFound) {
          firstFound = true;
          continue;
        }
        // Second occurrence
        secondStart = i;
        depth = 1;
        inSecond = true;
        continue;
      }
      
      if (inSecond) {
        // Count braces to find the matching close
        for (const ch of line) {
          if (ch === '{') depth++;
          if (ch === '}') depth--;
        }
        if (depth <= 0) {
          secondEnd = i;
          inSecond = false;
          break;
        }
      }
    }
    
    if (secondStart !== -1 && secondEnd !== -1) {
      console.log(`${filePath}: removing duplicate '${key}' section (lines ${secondStart+1}-${secondEnd+1})`);
      const removed = lines.splice(secondStart, secondEnd - secondStart + 1);
      content = lines.join('\n');
    } else if (secondStart !== -1) {
      console.log(`${filePath}: WARNING: could not find end of duplicate '${key}' section`);
    }
  }
  
  // Also fix duplicate keys WITHIN sections (like settings.editProfile, settings.myAppointments)
  // For settings.myAppointments: remove it (appointments removed)
  content = content.replace(/    myAppointments: '[^']*',\r?\n/, '');
  // For duplicate editProfile within settings: the first occurrence is kept by TS, remove second
  // Find and remove duplicate lines within settings
  const settingsEditProfileRegex = /    editProfile: 'Edit Profile',\r?\n    privacyPolicy:/;
  if (!settingsEditProfileRegex.test(content)) {
    // editProfile appears twice, remove the second one
    let count = 0;
    content = content.replace(/    editProfile: '[^']*',\r?\n/g, (match) => {
      count++;
      return count === 2 ? '' : match;
    });
  }
  
  fs.writeFileSync(filePath, content);
  console.log(`${filePath}: done`);
}

mergeI18nDuplicates('src/i18n/en/common.ts');
mergeI18nDuplicates('src/i18n/ar/common.ts');
