/**
 * טופס 101 למנחה – גב ללוחם · גרסה 2
 * השרת: שומר קורסים, סימונים ותבניות (צ'קליסט לכל תוכנית) בגיליון.
 * האתר עצמו יושב ב-GitHub (programs.gavla.org.il/tofes101) ומדבר עם הקוד הזה.
 */

const PUBLIC_URL = 'https://programs.gavla.org.il/tofes101/';
const SH_COURSES = 'קורסים';
const SH_TEMPLATES = 'תבניות';
const SH_OLD = 'קורסים (גרסה 1)';
const DEFAULT_PROGRAM = 'פוקוס';
const PROGRAMS = ['פוקוס', 'טק', 'מדיק', 'עצמאים', 'בחזרה לחיים', 'אח לדרך', 'חיילים בודדים בשיתוף עם מייקל לוין', 'שארפ'];

// עמודות גיליון הקורסים
const COLS = ['קוד', 'תוכנית', 'עיר ושנה', 'מנחה', 'טלפון', 'תאריך פתיחה', 'נפתח', 'פעילות אחרונה', 'התקדמות', 'קישור אישי', 'סימונים (לא לגעת)'];
const C = { code: 0, program: 1, city: 2, fac: 3, phone: 4, start: 5, opened: 6, last: 7, progress: 8, url: 9, checks: 10 };

// ---------- תפריט בגיליון ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('טופס 101')
    .addItem('הגדרת סיסמת ניהול', 'setAdminPassword')
    .addItem('הכנת הגיליון (אם משהו חסר)', 'setup')
    .addToUi();
}

function setAdminPassword() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('סיסמת ניהול', 'סיסמה אחת לכל המנהלים (לעמוד הניהול באתר):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const pw = r.getResponseText().trim();
  if (pw.length < 4) { ui.alert('לפחות 4 תווים'); return; }
  PropertiesService.getScriptProperties().setProperty('ADMIN_PW', pw);
  ui.alert('נשמר.');
}

// ---------- API ----------
function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (x) {}
  return api_(body.api, body);
}
function doGet(e) {
  if (e && e.parameter && e.parameter.api) return api_(e.parameter.api, e.parameter);
  return HtmlService.createHtmlOutput('<meta http-equiv="refresh" content="0;url=' + PUBLIC_URL + '">');
}

function api_(action, p) {
  let out;
  try {
    ensure_();
    const A = {
      get: () => getCourse_(p.c),
      create: () => createCourse_(p),
      set: () => setChecks_(p.c, p.keys || [], !!p.value),
      byPhone: () => byPhone_(p.phone),
      setStart: () => setStart_(p.c, p.start),
      adminLogin: () => { admin_(p.pw); return { ok: true }; },
      adminData: () => { admin_(p.pw); return adminData_(); },
      adminSaveTemplate: () => { admin_(p.pw); return saveTemplate_(p.program, p.template); },
      adminDeleteTemplate: () => { admin_(p.pw); return deleteTemplate_(p.program); },
      adminDeleteCourse: () => { admin_(p.pw); return deleteCourse_(p.c); }
    };
    if (!A[action]) throw new Error('פעולה לא מוכרת');
    out = { ok: true, data: A[action]() };
  } catch (err) {
    out = { ok: false, error: err.message };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- קורסים ----------
function getCourse_(code) {
  if (!code) return { course: null };
  const sh = sheet_(SH_COURSES), r = findRow_(sh, code);
  if (!r) return { course: null };
  const row = sh.getRange(r, 1, 1, COLS.length).getValues()[0];
  const tpl = templateFor_(row[C.program]);
  return { course: courseOut_(row), template: tpl, checked: checks_(row) };
}

function courseOut_(row) {
  return {
    code: String(row[C.code]), program: row[C.program], city: row[C.city], fac: row[C.fac],
    phone: row[C.phone] ? String(row[C.phone]) : '', start: dateStr_(row[C.start]),
    name: row[C.program] + ' · ' + row[C.city]
  };
}

function createCourse_(p) {
  const program = clean_(p.program, 60), city = clean_(p.city, 60), fac = clean_(p.fac, 60);
  if (!program || !city || !fac) throw new Error('צריך למלא תוכנית, עיר ושנה ושם');
  const phone = normPhone_(p.phone);
  const start = /^\d{4}-\d{2}-\d{2}$/.test(p.start || '') ? p.start : '';
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  let code;
  try {
    const sh = sheet_(SH_COURSES);
    do { code = randomCode_(); } while (findRow_(sh, code));
    const row = new Array(COLS.length).fill('');
    row[C.code] = code; row[C.program] = program; row[C.city] = city; row[C.fac] = fac;
    row[C.start] = start ? toDate_(start) : '';
    row[C.opened] = new Date(); row[C.last] = new Date(); row[C.progress] = '0%';
    row[C.url] = PUBLIC_URL + '?c=' + code; row[C.checks] = '[]';
    sh.appendRow(row);
    const last = sh.getLastRow();
    sh.getRange(last, C.phone + 1).setNumberFormat('@').setValue(phone);
    sh.getRange(last, C.progress + 1).setNumberFormat('@').setValue('0%');
  } finally { lock.releaseLock(); }
  return getCourse_(code);
}

function setChecks_(code, keys, value) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = sheet_(SH_COURSES), r = findRow_(sh, code);
    if (!r) throw new Error('הקורס לא נמצא');
    const range = sh.getRange(r, 1, 1, COLS.length), row = range.getValues()[0];
    const set = new Set(checks_(row));
    keys.forEach(k => { k = String(k).slice(0, 40); value ? set.add(k) : set.delete(k); });
    const all = countable_(templateFor_(row[C.program]));
    const done = all.filter(k => set.has(k)).length;
    row[C.checks] = JSON.stringify(Array.from(set));
    row[C.last] = new Date();
    row[C.progress] = (all.length ? Math.round(done / all.length * 100) : 0) + '%';
    range.setValues([row]);
    return { done: done };
  } finally { lock.releaseLock(); }
}

function byPhone_(phone) {
  const ph = normPhone_(phone);
  if (!ph || ph.length < 9) throw new Error('מספר טלפון לא תקין');
  const sh = sheet_(SH_COURSES), n = sh.getLastRow() - 1;
  if (n < 1) return { courses: [] };
  const rows = sh.getRange(2, 1, n, COLS.length).getValues();
  const list = rows.filter(r => r[C.code] && normPhone_(r[C.phone]) === ph)
    .map(r => ({ code: String(r[C.code]), name: r[C.program] + ' · ' + r[C.city], fac: r[C.fac], start: dateStr_(r[C.start]) }));
  return { courses: list.reverse() };
}

function setStart_(code, start) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start || '')) throw new Error('תאריך לא תקין');
  const sh = sheet_(SH_COURSES), r = findRow_(sh, code);
  if (!r) throw new Error('הקורס לא נמצא');
  sh.getRange(r, C.start + 1).setValue(toDate_(start));
  return { start: start };
}

function deleteCourse_(code) {
  const sh = sheet_(SH_COURSES), r = findRow_(sh, code);
  if (!r) throw new Error('הקורס לא נמצא');
  sh.deleteRow(r);
  return { deleted: code };
}

// ---------- תבניות ----------
// לכל תוכנית תבנית משלה (JSON בגיליון "תבניות"). תוכנית בלי תבנית מקבלת את של פוקוס.
function templates_() {
  const sh = sheet_(SH_TEMPLATES), n = sh.getLastRow() - 1, out = {};
  if (n < 1) return out;
  sh.getRange(2, 1, n, 2).getValues().forEach(r => { if (r[0] && r[1]) try { out[r[0]] = JSON.parse(r[1]); } catch (e) {} });
  return out;
}
function templateFor_(program) {
  const all = templates_();
  return all[program] || all[DEFAULT_PROGRAM] || DEFAULT_TEMPLATES[DEFAULT_PROGRAM];
}
function saveTemplate_(program, tpl) {
  program = clean_(program, 60);
  if (!program) throw new Error('חסר שם תוכנית');
  if (!tpl || !Array.isArray(tpl.stages)) throw new Error('תבנית לא תקינה');
  const json = JSON.stringify({ stages: tpl.stages });
  if (json.length > 45000) throw new Error('התבנית ארוכה מדי');
  const sh = sheet_(SH_TEMPLATES), n = sh.getLastRow() - 1;
  const names = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => r[0]) : [];
  const i = names.indexOf(program);
  if (i >= 0) sh.getRange(i + 2, 2, 1, 2).setValues([[json, new Date()]]);
  else sh.appendRow([program, json, new Date()]);
  return { saved: program };
}
function deleteTemplate_(program) {
  if (program === DEFAULT_PROGRAM) throw new Error('אי אפשר למחוק את תבנית ברירת המחדל');
  const sh = sheet_(SH_TEMPLATES), n = sh.getLastRow() - 1;
  const names = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => r[0]) : [];
  const i = names.indexOf(program);
  if (i >= 0) sh.deleteRow(i + 2);
  return { deleted: program };
}
// מפתחות שנספרים בהתקדמות (בלי קוביות תזכורת)
function countable_(tpl) {
  const k = [];
  tpl.stages.forEach(s => {
    if (s.kind === 'reminder') return;
    if (s.kind === 'grid') for (let r = 1; r <= (s.rows || 0); r++) s.tasks.forEach(t => k.push(t.id + '@' + r));
    else s.tasks.forEach(t => k.push(t.id));
  });
  return k;
}

// ---------- ניהול ----------
function admin_(pw) {
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_PW');
  if (!real) throw new Error('עוד לא הוגדרה סיסמת ניהול (בגיליון: תפריט טופס 101 ← הגדרת סיסמת ניהול)');
  if (String(pw || '') !== real) { Utilities.sleep(800); throw new Error('סיסמה שגויה'); }
}
function adminData_() {
  const sh = sheet_(SH_COURSES), n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, COLS.length).getValues().filter(r => r[C.code]) : [];
  const tpls = templates_();
  const courses = rows.map(r => {
    const c = courseOut_(r);
    c.opened = dateStr_(r[C.opened]); c.last = dateStr_(r[C.last]);
    c.checked = checks_(r);
    return c;
  });
  return { programs: PROGRAMS, defaultProgram: DEFAULT_PROGRAM, templates: tpls, courses: courses };
}

// ---------- הכנה ----------
function ensure_() {
  const ss = SpreadsheetApp.getActive();
  let c = ss.getSheetByName(SH_COURSES);
  if (c && c.getRange(1, 3).getValue() !== COLS[2]) { c.setName(SH_OLD); c = null; } // גרסה 1 → נשמרת בצד
  if (!c) {
    c = ss.insertSheet(SH_COURSES, 0);
    c.getRange(1, 1, 1, COLS.length).setValues([COLS]);
    styleHeader_(c, COLS.length);
    c.setFrozenColumns(2);
    c.getRange('F:H').setNumberFormat('dd/MM/yyyy');
    c.getRange('E:E').setNumberFormat('@');
    c.getRange('I:I').setNumberFormat('@');
    c.setColumnWidth(11, 120);
  }
  let t = ss.getSheetByName(SH_TEMPLATES);
  if (!t) {
    t = ss.insertSheet(SH_TEMPLATES);
    t.getRange(1, 1, 1, 3).setValues([['תוכנית', 'תבנית (נערכת מעמוד הניהול)', 'עודכן']]);
    styleHeader_(t, 3);
    Object.keys(DEFAULT_TEMPLATES).forEach(k => t.appendRow([k, JSON.stringify(DEFAULT_TEMPLATES[k]), new Date()]));
    t.setColumnWidth(2, 300);
  }
}
function setup() { ensure_(); try { SpreadsheetApp.getUi().alert('הגיליון מוכן.'); } catch (e) {} }

// ---------- עזר ----------
function sheet_(name) {
  const s = SpreadsheetApp.getActive().getSheetByName(name);
  if (!s) throw new Error('חסר גיליון "' + name + '"');
  return s;
}
function checks_(row) { try { return JSON.parse(row[C.checks] || '[]'); } catch (e) { return []; } }
function findRow_(sh, code) {
  const n = sh.getLastRow() - 1;
  if (n < 1 || !code) return 0;
  const codes = sh.getRange(2, 1, n, 1).getValues();
  for (let i = 0; i < codes.length; i++) if (String(codes[i][0]) === String(code)) return i + 2;
  return 0;
}
function normPhone_(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.indexOf('972') === 0) d = '0' + d.slice(3);
  if (d && d[0] !== '0') d = '0' + d;
  return d.slice(0, 11);
}
function clean_(s, n) { return String(s || '').trim().slice(0, n); }
function toDate_(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
function dateStr_(d) {
  if (!d) return '';
  if (!(d instanceof Date)) return String(d);
  return Utilities.formatDate(d, 'Asia/Jerusalem', 'yyyy-MM-dd');
}
function randomCode_() {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 10; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}
function styleHeader_(s, n) {
  s.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#1546b0').setFontColor('#ffffff');
  s.setFrozenRows(1);
  s.setRightToLeft(true);
}
