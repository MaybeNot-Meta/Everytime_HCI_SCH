// 실행: node tests/check-source.cjs — 외부 패키지 불필요.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p),'utf8');
const app = read('js/app.js');
const ui = read('js/ui.js');
const sub = read('js/submission.js');
const css = read('css/styles.css');
const html = read('index.html');
for(const file of ['js/app.js','js/data.js','js/state.js','js/submission.js','js/ui.js','js/sample-pdf.js']) {
  require('node:child_process').execFileSync(process.execPath,['--check',path.join(root,file)]);
}
for(const reference of html.matchAll(/(?:src|href)="(js\/[^\"]+|css\/[^\"]+|assets\/[^\"]+)"/g))
  assert.ok(fs.existsSync(path.join(root,reference[1])),`Missing: ${reference[1]}`);
const tests = [
 ['first visit deep link protected',app.includes('requestedRouteOnFirstVisit = location.hash.slice(1)')],
 ['onboarding route restoration',app.includes("const target=requestedRouteOnFirstVisit")],
 ['official source events are protected',app.includes('if (isOfficialEvent(e))') && app.includes('e.proposal={...pending}')],
 ['legacy stored source dates migration',app.includes('OFFICIAL_ORIGINALS.get(e.id)') && app.includes('migrated=true')],
 ['comments and memos are retained',app.includes("kind === 'memo'") && app.includes("kind === 'comment'")],
 ['unsaved form drafts protected',app.includes('sessionStorage.setItem') && app.includes('restoreDrafts()')],
 ['modal footer sticky',css.includes('summary-dialog .summary-list') && css.includes('.summary-actions')],
 ['selected day immediate feedback',ui.includes('class="calendar-day-result"')],
 ['official deadline visible',ui.includes('공식 제출 마감:') && sub.includes('assignmentRules')],
 ['natural date displayed',ui.includes('demoDateText()') && !ui.includes('시연 기준일')],
 ['overdue tasks visible',ui.includes('overdueTasks()')],
 ['prototype sharing scope disclosed to presenter',html.includes('다른 사용자에게 전송되지 않습니다')],
 ['timetable preserved',ui.includes('function timetable()')],
 ['board and chat preserved',ui.includes('function board(') && ui.includes('function chat(')],
 ['PDF submission preserved',sub.includes('function choosePDF(') && sub.includes('function submitFile(')],
 ['home week navigation preserved',app.includes("ds.action === 'week-next'") && ui.includes('week-nav')],
 ['event corrections immutable',ui.includes('정정 제안') && app.includes('proposalHistory')],
 ['board editing flow',app.includes("kind === 'post'") && ui.includes('write-post')]
];
for(const [name, passed] of tests) { assert.ok(passed, name); console.log('PASS',name); }
console.log(`PASS: ${tests.length} static invariants + JS syntax + local asset references.`);
