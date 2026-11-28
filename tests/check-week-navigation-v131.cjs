// v1.3.1 주 이동 UX 회귀 검사 — 항상 2개 화살표, 분리된 이번 주 복귀, 포커스 안정성
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const s=new Map();
const c=vm.createContext({ Date, String, Number, Array, Object, Math, URLSearchParams,
  location:{search:''},localStorage:{getItem:k=>s.get(k)||null,setItem:(k,v)=>s.set(k,String(v))},
  document:{querySelector:()=>({textContent:''}),addEventListener:()=>{}}, setTimeout,clearTimeout });
for(const f of ['js/data.js','js/state.js','js/submission.js','js/ui.js']) vm.runInContext(read(f),c,{filename:f});
const {now,later}=vm.runInContext(`({now:weekStrip(TODAY),later:weekStrip(shift(TODAY,7))})`,c);
const nav=html=>(html.match(/<div class="week-nav">([\s\S]*?)<\/div>/)||[])[1]||'';
assert.equal((nav(now).match(/class="week-arrow"/g)||[]).length,2);
assert.equal((nav(later).match(/class="week-arrow"/g)||[]).length,2);
assert.equal(nav(now),nav(later),'주간 이동 화살표 DOM은 이동 전후 동일해야 한다');
assert.doesNotMatch(now,/week-today/);
assert.match(later,/class="week-return" data-action="week-today"/);
assert.match(later,/이번 주로 돌아가기/);
assert.match(later,/aria-label="이전 주"/);
assert.match(later,/aria-label="다음 주"/);
assert.match(read('js/app.js'),/\[data-preview-day=\\?"' \+ TODAY/);
console.log('PASS: week arrows remain fixed, separate return action, correct labels and focus target.');
