// v1.3.5: 기존 데이터·내비게이션 유지 + 게시판 XSS, 마감 후 피드백, 달력 요약, 첫 팝업 확인 시점 점검
// 실행: node tests/check-v135-regression.cjs (외부 패키지 없음)
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const app=read('js/app.js'),ui=read('js/ui.js'),sub=read('js/submission.js'),css=read('css/styles.css');
const tests=[];
function test(name,fn){fn();tests.push(name);console.log('PASS',name);}
function session(day){
 const fixed=new Date(day+'T12:00:00').getTime();
 class Clock extends Date{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}}
 const stored=new Map();const fake={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,String(v)),removeItem:k=>stored.delete(k)};
 const ctx=vm.createContext({Date:Clock,Math,JSON,Array,Object,Number,String,URLSearchParams,localStorage:fake,location:{search:'',hash:'#home'},document:{querySelector:()=>({textContent:''}),addEventListener:()=>{}},clearTimeout,setTimeout});
 for(const f of ['js/data.js','js/state.js','js/ui.js','js/sample-pdf.js','js/submission.js'])vm.runInContext(read(f),ctx,{filename:f});
 vm.runInContext('var requestedRouteOnFirstVisit = null;',ctx);
 return script=>vm.runInContext(script,ctx);
}
test('사용자 글 제목은 HTML이 아닌 일반 텍스트로만 출력',()=>{
 const run=session('2026-12-10');
 const injection='<b data-v135-xss="yes">제목</b>';
 run('state.userPosts.push(["test",0,'+JSON.stringify(injection)+',"본문","나","방금"])');
 const rows=run('postRows(state.userPosts)');
 assert.ok(rows.includes('&lt;b data-v135-xss=&quot;yes&quot;&gt;'));
 assert.ok(!rows.includes('<b data-v135-xss'));
 assert.ok(rows.includes('data-go="post/test"'));
});
test('정규 게시판 검색·수정·삭제 이벤트 유지',()=>{
 assert.match(ui,/function board\(/);assert.match(app,/kind === 'post' \|\| kind === 'post-edit'/);assert.match(app,/case 'apply-delete-post'/);
});
test('제출 후 마감 경과 시 접수 차단·원인 안내',()=>{
 assert.match(sub,/if \(locked\(e\)\) \{/);
 assert.match(sub,/제출 기한이 종료되어 접수할 수 없습니다/);
 assert.match(sub,/send.disabled = true/);
 assert.match(sub,/if \(!chosenFile\) return/);
 assert.match(sub,/const previous = e.submission/);
});
test('제출 마감 공식 원본과 PDF 접수·교체 보존',()=>{
 const run=session('2026-12-11');
 assert.equal(run('assignmentRules.report.deadline'),'2026-12-10T23:59');
 assert.equal(run('locked(eventBy("report"))'),true);
 assert.match(sub,/revision:\(previous\?\.revision \|\| 0\)\+1/);
 assert.match(sub,/e.submission = previous/);
});
test('캘린더는 스크롤 점프 없이 선택 결과를 달력 아래 제공',()=>{
 const run=session('2026-12-10'); const html=run('calendar()');
 assert.ok(html.indexOf('class="calendar-day-result"')>html.indexOf('class="grid"'));
 assert.ok(html.indexOf('class="calendar-day-result"')<html.indexOf('id="selected-day-events"'));
 assert.match(app,/notice\(`\$\{fmt\(cal.date\)\} · 일정 \$\{count\}건`\)/);
 assert.doesNotMatch(html,/data-action="today"/);
});
test('첫 팝업을 실제로 닫은 뒤 확인 기록 저장',()=>{
 assert.match(app,/let summaryAcknowledgementPending = false/);
 assert.match(app,/function acknowledgeSummary\(\)/);
 assert.match(app,/modal.addEventListener\('close',/);
 assert.match(app,/if \(state.seenDate !== TODAY\)[\s\S]*?summaryAcknowledgementPending = true;\s*summary\(\)/);
 assert.doesNotMatch(app,/if \(state.seenDate !== TODAY\)[\s\S]*?state.seenDate = TODAY;\s*save\(\);\s*summary\(\)/);
});
test('팝업의 나머지 일정 건수와 홈 범례 표시',()=>{
 const run=session('2026-12-10');
 assert.match(run('summaryHTML()'),/이 외에 다가오는 일정/);
 assert.match(run('weekStrip(TODAY)'),/week-legend/);
 assert.match(css,/\.week-legend/);
});
test('학기 종료 빈 수업 안내·기존 과목 목록 유지',()=>{
 const run=session('2026-12-21');const html=run('timetable()');
 assert.match(html,/tt-empty-note/);
 assert.match(html,/수강 과목/);
 assert.ok((html.match(/data-go="course\//g)||[]).length>=5);
});
test('시험·수업 원본 보호 및 개인 제안 보존',()=>{
 assert.match(app,/OFFICIAL_ORIGINALS.get\(e.id\)/);
 assert.match(app,/e.proposal=\{\.\.\.pending\}/);
 assert.match(ui,/공식 반영 전/);
 const run=session('2026-12-10');
 assert.equal(run('eventBy("quiz").date'),'2026-12-11');
 assert.equal(run('eventBy("report").date'),'2026-12-10');
});
test('기존 시간표·댓글·메모·채팅·페이지 이동 보존',()=>{
 const run=session('2026-12-10');
 assert.ok((run('timetable()').match(/class="tt-course"/g)||[]).length===5);
 for(const item of ['function chat(','function board(','function detail(','function course(','function home('])assert.match(ui,new RegExp(item.replace(/[()]/g,c=>'\\'+c)));
 for(const item of ['kind === \'memo\'','kind === \'comment\'','kind === \'message\'','case \'week-today\''])assert.ok(app.includes(item)||app.includes(item.replace('case ','')),item);
});
test('예시 PDF 정상 파일명 및 원본 유지',()=>{
 const f=path.join(root,'assets/hci-sample-assignment.pdf');
 assert.ok(fs.existsSync(f));
 assert.equal(fs.readFileSync(f).subarray(0,5).toString('ascii'),'%PDF-');
 assert.match(read('js/sample-pdf.js'),/SAMPLE_PDF/);
});
console.log(`PASS: v1.3.5 회귀 계약 ${tests.length}개, 주요 데이터/화면 함수/안전성/기존 기능 보존`);
