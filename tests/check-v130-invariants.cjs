// 기존 v1.3.0 보존 기능과 v1.3.2 날짜 수정의 회귀 계약
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const app=read('js/app.js'),ui=read('js/ui.js'),data=read('js/data.js'),state=read('js/state.js'),sub=read('js/submission.js');
for(const [name,re,src] of [
 ['공식 일정 원본',/OFFICIAL_ORIGINALS\.get\(e\.id\)/,app],
 ['정정 제안',/e\.proposal=\{\.\.\.pending\}/,app],
 ['변경 제안 이력',/proposalHistory/,app],
 ['주간 이동',/week-next/,app],
 ['주간 날짜 표시',/week-dots/,ui],
 ['캘린더 선택 건수 피드백',/calendar-day-result/,ui],
 ['과제 공식 마감',/assignmentRules/,sub],
 ['마감 실시간 판정',/deadline < nowLocal\(\)/,sub],
 ['댓글·메모',/kind === 'memo'/,app],
 ['게시판 작성',/write-post/,app],
 ['제출 데이터 보존',/state\.events/,state],
 ['발표일 데이터 고정',/report: '2026-12-10'/,data],
 ['저장소 키 날짜 불변',/const KEY = 'hanbit\.everytime\.hci\.demo\.20261210'/,state]
]) assert.match(src,re,name);
for(const route of ['table','board','chat','campus','calendar','assignments']) assert.ok(app.includes(route),route);
assert.doesNotMatch(ui,/시연 기준일/);
console.log('PASS: official originals, correction history, week/calendar, submission deadline, memo/comment/board, stable persisted data and routes.');
