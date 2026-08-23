import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT = process.cwd();

// Get files with conflict markers
const files = execSync('git grep -rl "<<<<<<< HEAD" -- "app/**/*.tsx" "app/**/*.ts" "app/*.tsx" "app/*.ts"', {
  encoding: 'utf8',
  cwd: ROOT,
}).trim().split('\n').filter(Boolean);

console.log('Files to resolve:', files.length);

function resolveAllTakeTheirs(content) {
  // Take THEIRS side (after =======) for every conflict
  return content.replace(
    /<<<<<<< HEAD\r?\n[\s\S]*?=======\r?\n([\s\S]*?)>>>>>>> [^\r\n]*\r?\n/g,
    (_, theirs) => theirs
  );
}

function resolveAllTakeHead(content) {
  return content.replace(
    /<<<<<<< HEAD\r?\n([\s\S]*?)=======\r?\n[\s\S]*?>>>>>>> [^\r\n]*\r?\n/g,
    (_, head) => head
  );
}

// Files where we want HEAD (Prompt 31, customer app) because THEIRS wrongly removed things
const takeHeadFiles = new Set([
  // none — all app screens should take THEIRS (Prompt 32)
]);

let resolved = 0;
let errors = 0;

for (const relPath of files) {
  const absPath = path.join(ROOT, relPath);
  try {
    let content = fs.readFileSync(absPath, 'utf8');
    const before = (content.match(/<<<<<<</g) || []).length;
    
    if (takeHeadFiles.has(relPath)) {
      content = resolveAllTakeHead(content);
    } else {
      content = resolveAllTakeTheirs(content);
    }
    
    const after = (content.match(/<<<<<<</g) || []).length;
    fs.writeFileSync(absPath, content);
    console.log(`  ${relPath}: ${before} conflicts → ${after} remaining`);
    resolved++;
  } catch (e) {
    console.error(`  ERROR ${relPath}:`, e.message);
    errors++;
  }
}

console.log(`\nDone: ${resolved} files resolved, ${errors} errors`);
