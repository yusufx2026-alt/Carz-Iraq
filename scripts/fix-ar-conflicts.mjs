import fs from 'fs';

let ar = fs.readFileSync('src/i18n/ar/common.ts', 'utf8');

function resolveFirst(content, resolver) {
  return content.replace(
    /<<<<<<< HEAD\r?\n([\s\S]*?)=======\r?\n([\s\S]*?)>>>>>>> [^\r\n]*\r?\n/,
    resolver
  );
}

// Conflict 1 (line 42-72): common section — HEAD has all/active/completed.../location, THEIRS has photoPermission/weekdays
// Merge both
ar = resolveFirst(ar, (_, head, theirs) => head + theirs);

// AR has more conflicts than EN (8 vs 5). The extra ones are inside the appointment block.
// Since appointments are being removed, we'll keep THEIRS for all appointment-related conflicts.

// Conflict 2 (line 545-572): appointment title/book/tabs/type
// HEAD: title:'المواعيد', customerAppointmentsTitle, dealerAppointmentsTitle, scheduleFor, tabs, type:{full labels}
// THEIRS: title:'الموعد', book, scheduleFor, type:{short labels}
// Keep THEIRS (consistent with EN)
ar = resolveFirst(ar, (_, _head, theirs) => theirs);

// Conflict 3 (line 577-581): appointment status RESCHEDULED
// HEAD: 'تمت إعادة الجدولة'  THEIRS: 'بانتظار التأكيد'
// Keep THEIRS (consistent with EN 'Awaiting confirmation')
ar = resolveFirst(ar, (_, _head, theirs) => theirs);

// Conflict 4 (line 586-624): appointment status closing + booking/list/detail/actions sections
// HEAD: just empty (one blank line)  THEIRS: complete booking/list/detail/actions blocks
// Keep THEIRS
ar = resolveFirst(ar, (_, _head, theirs) => theirs);

// Remove the duplicate dealer-side actions + leftovers that appear right after
ar = ar.replace(
  /    actions: \{\r?\n      confirm: 'تأكيد الموعد',\r?\n      reject: '[^']*',\r?\n      reschedule: '[^']*',\r?\n      complete: '[^']*',\r?\n      cancel: '[^']*',\r?\n      book: '[^']*',\r?\n    \},\r?\n    bookTitle: '[^']*',\r?\n    selectDate: '[^']*',\r?\n    notesPlaceholder: '[^']*',\r?\n    emptyTitle: '[^']*',\r?\n    emptyDescription: '[^']*',\r?\n  \},\r?\n  carRequest/,
  '  carRequest'
);

// Conflict 5 (line 656-674): carRequest.fields minMileage/maxMileage/city/description + referenceImages/images
// HEAD: 'أدنى ممشى (كم)', 'أقصى ممشى (كم)', 'المدينة / المحافظة', 'متطلبات وملاحظات إضافية', placeholder
// THEIRS: 'أقل مسافة مقطوعة (كم)', ..., referenceImages, images block
// Keep THEIRS (includes images block)
ar = resolveFirst(ar, (_, _head, theirs) => theirs);

// Conflict 6 (line 714-721): carRequest homeCta section
// HEAD: homeCta: { title/subtitle/action }
// THEIRS: empty (just >>>)
// Appointments removed, homeCta can stay if not appointment-related — but HEAD has it, THEIRS doesn't
// Keep HEAD (homeCta is about car requests not appointments)
ar = resolveFirst(ar, (_, head, _theirs) => head);

// Conflict 7 (line 761-782): carRequest.respond section 
// HEAD: vehiclePlaceholder, message, messagePlaceholder, send, sentTitle, sentBody, myResponses, withdrawTitle, withdrawBody
// THEIRS: vehiclePlaceholder (shorter), matchingHint, message, messagePlaceholder (shorter), send (shorter), ...
// Keep THEIRS (consistent with EN THEIRS)
ar = resolveFirst(ar, (_, _head, theirs) => theirs);

// Conflict 8 (line 795-837): conversation+notifications
// HEAD: tiedToVehicle, unreadCount + old notifications 
// THEIRS: searchPlaceholder, noSearchResults, unknownShowroom/Customer + new notifications with tabs
// Merge: keep HEAD conversation additions + THEIRS notifications structure
ar = resolveFirst(ar, (_, head, theirs) => {
  const tiedLine = head.match(/    tiedToVehicle: [^\r\n]+\r?\n/)?.[0] ?? '';
  const unreadLine = head.match(/    unreadCount: [^\r\n]+\r?\n/)?.[0] ?? '';
  return tiedLine + unreadLine + theirs;
});

// Remove 'appointments' tab from notifications.tabs
ar = ar.replace(/      appointments: '[^']*',\r?\n/, '');

const remaining = (ar.match(/<<<<<<</g) || []).length;
console.log('Remaining AR conflicts:', remaining);
fs.writeFileSync('src/i18n/ar/common.ts', ar);
console.log('Written src/i18n/ar/common.ts');
