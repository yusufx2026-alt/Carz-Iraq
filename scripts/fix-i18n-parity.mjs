import fs from 'fs';

// Fix EN: add carRequest.homeCta (present in AR but missing from EN)
let en = fs.readFileSync('src/i18n/en/common.ts', 'utf8');
en = en.replace(
  /      withdrawBody: 'The customer will no longer see this offer\.',\r?\n    \},\r?\n  \},\r?\n  conversation:/,
  `      withdrawBody: 'The customer will no longer see this offer.',
    },
    homeCta: {
      title: "Can't find what you're looking for?",
      subtitle: 'Tell us what you need and dealers will contact you directly.',
      action: 'Request a Custom Car',
    },
  },
  conversation:`
);

fs.writeFileSync('src/i18n/en/common.ts', en);
console.log('EN homeCta added:', en.includes('homeCta'));

// Fix AR: remove notifications.tabs.appointments (present in AR, removed from EN)
let ar = fs.readFileSync('src/i18n/ar/common.ts', 'utf8');
const before = (ar.match(/appointments:/g) || []).length;
// Only remove from notifications.tabs section
ar = ar.replace(/(  notifications:[\s\S]*?tabs: \{[\s\S]*?)      appointments: '[^']*',\r?\n/, '$1');
const after = (ar.match(/appointments:/g) || []).length;
fs.writeFileSync('src/i18n/ar/common.ts', ar);
console.log(`AR notifications.tabs.appointments: ${before} → ${after}`);
