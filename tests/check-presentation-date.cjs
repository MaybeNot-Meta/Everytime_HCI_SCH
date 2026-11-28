// 2026-12-10 발표 일정과 실제 기기 날짜의 독립성 확인. v1.3.2.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const data=fs.readFileSync(path.join(root,'js/data.js'),'utf8');
const submit=fs.readFileSync(path.join(root,'js/submission.js'),'utf8');
const state=fs.readFileSync(path.join(root,'js/state.js'),'utf8');
assert.match(data,/const TODAY = iso\(new Date\(\)\);/);
for(const entry of ['report: \'2026-12-10\'','quiz: \'2026-12-11\'','expo: \'2026-12-14\'','concept: \'2026-12-16\'','git: \'2026-12-09\'']) assert.ok(data.includes(entry),entry);
assert.match(data,/for \(let date = '2026-09-01'; date <= '2026-12-18'/);
assert.match(submit,/SAMPLE_DATES\.report/);
assert.match(submit,/SAMPLE_DATES\.concept/);
assert.match(submit,/nowLocal\(\)/);
assert.match(state,/const KEY = 'hanbit\.everytime\.hci\.demo\.20261210';/);
console.log('PASS: Dec10 fixtures remain real calendar dates, computer clock drives TODAY, one persistent storage namespace.');
