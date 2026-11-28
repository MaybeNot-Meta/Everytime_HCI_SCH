// v1.2.2 홈 화면 구조와 기존 내비게이션 보존을 위한 무설치 정적 회귀 검사
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const ui=fs.readFileSync(path.join(root,'js/ui.js'),'utf8');
const css=fs.readFileSync(path.join(root,'css/styles.css'),'utf8');
const app=fs.readFileSync(path.join(root,'js/app.js'),'utf8');
assert.match(ui,/class="hero-body"/,'홈: 내용/장식 분리');
assert.match(ui,/class="hero-actions"/,'홈: 버튼 묶음');
assert.match(ui,/class="hero-overdue"/,'마감 지난 미제출 경고 유지');
assert.doesNotMatch(ui.slice(ui.indexOf('function home()'),ui.indexOf('let cal =')),/과제함 확인/,'홈 중복 과제함 버튼 제거');
assert.match(ui,/goBtn\('assignments', '내 과제함'/,'내 과제함 진입 유지');
assert.match(ui,/goBtn\('calendar', '통합 캘린더 보기'/,'통합 캘린더 진입 유지');
assert.match(css,/\.hero-actions\s*\{/,'버튼 반응형 레이아웃');
assert.match(css,/\.hero-body\s*\{/,'정보/장식 반응형 레이아웃');
assert.match(app,/r\.startsWith\('event\/'\)/,'상세 진입 시 탭 정보 갱신');
for (const label of ['calendar','table','board','chat','campus','assignments']) assert.ok(app.includes(label),`이동 경로 보존: ${label}`);
console.log('PASS: 홈 CTA 중복 제거, 반응형 레이아웃, 상세 내비게이션, 기존 메뉴 경로 정적 검사.');
