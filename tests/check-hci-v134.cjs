// v1.3.4: 날짜 실제 동기화, 고정 과제/시험, '오늘 점프' 제거, 간결한 시간표 그리드
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function appAt(ymd){
  const fixed=new Date(ymd+'T12:00:00').getTime();
  class MockDate extends Date {constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}}
  const map=new Map();
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
  const ctx=vm.createContext({Date:MockDate,String,Number,Array,Object,Math,URLSearchParams,location:{search:''},localStorage:storage,document:{querySelector:()=>({textContent:''}),addEventListener:()=>{}},clearTimeout,setTimeout});
  for(const f of ['js/data.js','js/state.js','js/submission.js','js/ui.js'])vm.runInContext(read(f),ctx,{filename:f});
  return expr=>vm.runInContext(expr,ctx);
}
for(const [day,week,locked] of [
  ['2026-11-28','2026-11-23',false],
  ['2026-12-10','2026-12-07',false],
  ['2026-12-11','2026-12-07',true]
]){
  const a=appAt(day);
  assert.equal(a('TODAY'),day);
  assert.equal(a('weekStart(TODAY)'),week);
  assert.equal(a("eventBy('report').date"),'2026-12-10');
  assert.equal(a("eventBy('quiz').date"),'2026-12-11');
  assert.equal(a("assignmentRules.report.deadline"),'2026-12-10T23:59');
  assert.equal(a("locked(eventBy('report'))"),locked);
  const html=a('timetable()');
  assert.equal((html.match(/class="tt-course"/g)||[]).length,5);
  assert.equal((html.match(/class="tt-hour-line"/g)||[]).length,10);
  assert.equal((html.match(/class="tt-day-line"/g)||[]).length,5);
  assert.ok(html.includes('data-go="course/hci"'));
  assert.match(html,/class="tt-course"/);
  assert.doesNotMatch(html,/class="tt-time"/);
  assert.match(html,/aria-label="인간컴퓨터상호작용/);
  const now=a('calendar()');
  assert.match(now,/class="calendar-month-controls"/);
  assert.match(now,/data-action="prev"/);
  assert.match(now,/data-action="next"/);
  assert.doesNotMatch(now,/data-action="today"/);
  const later=a('cal.date=shift(TODAY,7);calendar()');
  assert.doesNotMatch(later,/data-action="today"/);
  assert.doesNotMatch(later,/오늘 날짜로 이동/);
  const buttons=(later.match(/<div class="calendar-month-controls">([\s\S]*?)<\/div>/)||[])[1];
  assert.ok(buttons && !buttons.includes('data-action="today"'));
}
const ui=read('js/ui.js'),css=read('css/styles.css'),app=read('js/app.js');
assert.match(ui,/week-return/); // 홈의 이번 주 복귀는 그대로 보존한다
assert.match(css,/\.tt \.tt-hour-line/);
assert.match(css,/\.tt \.tt-day-line/);
assert.doesNotMatch(app,/case 'today':/);
assert.match(app,/case 'week-today':|week-today/);
console.log('PASS v1.3.4: 실제 날짜/고정 샘플/공식 마감, 캘린더 점프 제거, 5개 간결 수업 카드/시간 격자, 기존 홈 주간 복귀.');
