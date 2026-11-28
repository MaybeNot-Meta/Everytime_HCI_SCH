// v1.3.2 날짜·샘플 데이터·공식 마감·저장 일관성 계약 검사 (외부 패키지 불필요)
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function clock(iso, store = new Map(), query='') {
  const at = new Date(iso+'T12:00:00');
  class MockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [at.getTime()])); }
    static now() {return at.getTime();}
  }
  const doc={querySelector:()=>({textContent:''}),addEventListener:()=>{}};
  const loc={search:query};
  const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  const ctx=vm.createContext({Date:MockDate,String,Number,Array,Object,Math,URLSearchParams,location:loc,localStorage,document:doc,clearTimeout,setTimeout});
  for (const file of ['js/data.js','js/state.js','js/submission.js','js/ui.js']) vm.runInContext(read(file),ctx,{filename:file});
  return {ctx,store};
}
const a=clock('2026-11-28');
const b=clock('2026-12-10');
const c=clock('2026-12-11');
const get=(test,js)=>vm.runInContext(js,test.ctx);
assert.equal(get(a,'TODAY'),'2026-11-28');
assert.equal(get(a,'weekStart(TODAY)'),'2026-11-23');
assert.equal(get(b,'TODAY'),'2026-12-10');
assert.equal(get(b,'weekStart(TODAY)'),'2026-12-07');
assert.equal(get(c,'TODAY'),'2026-12-11');
for (const sample of [a,b,c]) {
  const fixed=get(sample,`[eventBy('report').date,eventBy('quiz').date,eventBy('expo').date,eventBy('concept').date,eventBy('design-check').date,assignmentRules.report.deadline,assignmentRules.concept.deadline,assignmentRules.git.deadline]`);
  assert.deepEqual(Array.from(fixed),['2026-12-10','2026-12-11','2026-12-14','2026-12-16','2026-12-04','2026-12-10T23:59','2026-12-16T18:00','2026-12-09T18:00']);
  assert.equal(get(sample,'KEY'),'hanbit.everytime.hci.demo.20261210');
  assert.ok(get(sample,`OFFICIAL_ORIGINALS.has('quiz') && OFFICIAL_ORIGINALS.has('hci2026-12-08')`));
  assert.ok(get(sample,`home().includes('week-next') && home().includes('week-prev') && calendar().includes('calendar-day-result')`));
}
assert.equal(get(a,`locked(eventBy('report'))`),false,'before Dec10 due should be open');
assert.equal(get(b,`locked(eventBy('report'))`),false,'Dec10 noon due is not yet passed');
assert.equal(get(c,`locked(eventBy('report'))`),true,'Dec11 report should be closed');
assert.equal(get(a,`weekStrip(TODAY).includes('11')`),true);
assert.equal(get(b,`weekStrip(TODAY).includes('12')`),true);
const qBefore=get(a,`new URLSearchParams(location.search).get('clock')`);
assert.equal(qBefore,null);
const withOldClock=clock('2026-11-28', new Map(), '?clock=live');
assert.equal(get(withOldClock,'TODAY'),'2026-11-28','obsolete query parameter must have no effect');
assert.equal(get(withOldClock,'KEY'),get(a,'KEY'));
// 저장 데이터가 날짜 변동으로 분리되거나 초기화되지 않는지 검사.
vm.runInContext(`state.events.find(e=>e.id==='report').memo='날짜가 바뀌어도 유지되는 메모';state.userPosts.push(['p-demo',0,'보존','내용','나','방금']);state.events.find(e=>e.id==='report').comments.push({id:'c-demo',author:'나',body:'댓글 보존'});save();`,a.ctx);
const after=clock('2026-12-10',a.store);
assert.equal(get(after,`eventBy('report').memo`),'날짜가 바뀌어도 유지되는 메모');
assert.equal(get(after,`state.userPosts.at(-1)[2]`),'보존');
assert.equal(get(after,`eventBy('report').comments.at(-1).body`),'댓글 보존');
// 날짜 전환 UI, 실시간 고정 시계, 상호 충돌하는 저장 공간 재도입 방지
for (const f of ['js/data.js','js/app.js','js/state.js','js/submission.js','index.html','presenter.html']) {
  const s=read(f);
  assert.doesNotMatch(s,/CLOCK_MODE|PRESENTATION_DATE|clock-presentation|clock-live|clock=live/);
}
assert.match(read('js/app.js'),/refreshWhenDayChanges/);
assert.match(read('js/app.js'),/state\.seenDate !== TODAY/,'popup should reappear on a new day');
assert.match(read('js/app.js'),/state\.seenDate = TODAY/,'popup dismissal date should persist');
console.log('PASS: clock follows local date, sample deadlines fixed on Dec10, daily storage stable, official dates immutable, week follows calendar, presenter has no clock modes.');
