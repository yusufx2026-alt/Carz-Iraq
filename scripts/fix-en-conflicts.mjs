import fs from 'fs';

let en = fs.readFileSync('src/i18n/en/common.ts', 'utf8');
const conflictRe = /<<<<<<< HEAD\r?\n([\s\S]*?)=======\r?\n([\s\S]*?)>>>>>>> [^\r\n]*\r?\n/g;

// Resolve conflict 1: common section -- merge both HEAD and THEIRS
en = en.replace(conflictRe, (_, head, theirs) => head + theirs);
// But that replaces ALL at once -- reset and do one at a time
en = fs.readFileSync('src/i18n/en/common.ts', 'utf8');

function resolveFirst(content, resolver) {
  return content.replace(/<<<<<<< HEAD\r?\n([\s\S]*?)=======\r?\n([\s\S]*?)>>>>>>> [^\r\n]*\r?\n/, resolver);
}

// Conflict 1 (lines 43-73): keep HEAD (all/active/completed...) + THEIRS (photoPermission/weekdays)
en = resolveFirst(en, (_, head, theirs) => head + theirs);

// Conflict 2 (lines 442-555): HEAD has transmission_/fuel_/body_ + partial appointment title block
//   THEIRS has features/actions + filters/sortOptions/explore/bodyTypes/fuelTypes/transmissionTypes/drivetrainTypes/dealer/showroom + appointment: { title: 'Appointment', book: ...
// We want: transmission_/fuel_/body_ from HEAD (they go inside the 'car' section), close car section,
// then all of THEIRS (which has features + the standalone sections + appointment starting)
en = resolveFirst(en, (_, head, theirs) => {
  // Extract transmission_/fuel_/body_ from HEAD 
  const parts = [];
  const tm = head.match(/    transmission_: \{[\s\S]*?\n    \},\n/);
  const fm = head.match(/    fuel_: \{[\s\S]*?\n    \},\n/);
  const bm = head.match(/    body_: \{[\s\S]*?\n    \},\n/);
  if (tm) parts.push(tm[0]);
  if (fm) parts.push(fm[0]);
  if (bm) parts.push(bm[0]);
  return parts.join('') + theirs;
});

// Remove lingering partial HEAD appointment block (title:'Appointments'...) that has no closing brace
// This was the rest of HEAD's appointment block that ended at '======='
en = en.replace(
  /  appointment: \{\r?\n    title: 'Appointments',\r?\n    customerAppointmentsTitle: 'My Appointments',\r?\n    dealerAppointmentsTitle: 'Showroom Appointments',\r?\n/,
  ''
);

// Conflict 3 (appointment type): keep THEIRS (cleaner labels)
en = resolveFirst(en, (_, _head, theirs) => theirs);

// Conflict 4 (appointment status+booking+actions): keep THEIRS (has complete structure)
en = resolveFirst(en, (_, _head, theirs) => theirs);

// Remove the duplicate dealer-side actions block + leftover from HEAD partial
en = en.replace(
  /    actions: \{\r?\n      confirm: 'Confirm',\r?\n      reject: 'Decline',\r?\n      reschedule: 'Reschedule',\r?\n      complete: 'Mark Complete',\r?\n      cancel: 'Cancel Appointment',\r?\n      book: 'Book Appointment',\r?\n    \},\r?\n    bookTitle: '[^']*',\r?\n    selectDate: '[^']*',\r?\n    notesPlaceholder: '[^']*',\r?\n    emptyTitle: '[^']*',\r?\n    emptyDescription: '[^']*',\r?\n  \},\r?\n  carRequest/,
  '  carRequest'
);

// Conflict 5 (conversation+notifications): merge HEAD conversation fields + THEIRS notifications
en = resolveFirst(en, (_, head, theirs) => {
  const tiedLine = head.match(/    tiedToVehicle: [^\r\n]+\r?\n/)?.[0] ?? '';
  const unreadLine = head.match(/    unreadCount: [^\r\n]+\r?\n/)?.[0] ?? '';
  return tiedLine + unreadLine + theirs;
});

// Remove 'appointments' tab from notifications (appointments removed)
en = en.replace(/      appointments: 'Appointments',\r?\n/, '');

const remaining = (en.match(/<<<<<<</g) || []).length;
console.log('Remaining conflicts:', remaining);
fs.writeFileSync('src/i18n/en/common.ts', en);
console.log('Written src/i18n/en/common.ts');
