const icons = {
  home: 'M3 10l9-7 9 7v10h-6v-6H9v6H3z',
  table: 'M3 4h18v16H3z M3 9h18 M9 9v11 M15 9v11',
  board: 'M4 3h16v18H4z M8 8h8 M8 12h8 M8 16h5',
  chat: 'M21 12a8 8 0 0 1-8 8H5l-3 2 1-7a8 8 0 1 1 18-3z',
  campus: 'M2 9l10-6 10 6-10 6z M6 12v5q6 5 12 0v-5',
  calendar: 'M4 6h16v15H4z M4 11h16 M8 3v5 M16 3v5',
  work: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h5',
  exam: 'M3 17L16 4l4 4L7 21H3z M14 6l4 4',
  notice: 'M3 10l15-5v14L3 14z M6 15l2 6h3l-2-5',
  class: 'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1z M12 5v15',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  close: 'M5 5l14 14 M19 5L5 19',
  lock: 'M5 11h14v10H5z M8 11V8a4 4 0 0 1 8 0v3',
  check: 'M4 12l5 5L20 6',
  food: 'M5 3v6q2 4 5 0V3 M7.5 12v9 M18 3q-5 4-4 10h4v8 M18 3v10',
  book: 'M4 4h16v16H6q-2 0-2-2z M4 16h16',
  pin: 'M12 22s8-8 8-13A8 8 0 1 0 4 9c0 5 8 13 8 13z M10 9a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v7l4 2'
};
function icon(k) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[k] + '"/></svg>';
}
const goBtn = (route, label, cls = '') => `<button class="${cls}" data-go="${esc(route)}">${label}</button>`;
const act = (action, label, cls = '') => `<button class="${cls}" data-action="${action}">${label}</button>`;
const empty = t => `<p class="empty">${t}</p>`;
function title(t, back = false) {
  return `<div class="heading">${back ? act('back', icon('back') + ' 뒤로', 'back') : ''}<h1>${esc(t)}</h1></div>`;
}
const dateLabel = e => fmt(e.date) + ' · ' + e.time;
function due(e) {
  const n = Math.round((dateObj(e.date) - dateObj(TODAY)) / 86400000);
  return n === 0 ? '오늘' : n < 0 ? '지난 일정' : 'D−' + n;
}
function badge(e) {
  return `<span class="badge ${e.type}">${TYPES[e.type]}</span>`;
}
function row(e, showDue = true) {
  return goBtn('event/' + e.id, `<span class="tile ${e.type}">${icon(e.type)}</span><span class="grow"><strong>${esc(e.title)}</strong><small>${TYPES[e.type]} · ${dateLabel(e)}${showDue ? '' : ' · ' + esc(e.source)}</small></span><span class="status">${e.type === 'work' ? submissionLabel(e) : e.done ? '✓ 완료' : showDue ? due(e) : icon('next')}</span>`, 'item ' + ((e.type === 'work' ? e.submission : e.done) ? 'completed' : ''));
}
function upcoming() {
  // 접속 요약은 제출함 마감을 기준으로 한다. 캘린더는 수강생의 공유 일정을 표시한다.
  return state.events.filter(e => e.type !== 'class' && !(e.type === 'work' ? e.submission : e.done))
    .map(e => {
      if (e.type !== 'work') return e;
      const [date, time] = assignmentRules[e.id].deadline.split('T');
      return {...e, date, time};
    })
    .filter(e => (e.date+'T'+e.time) >= nowLocal())
    .sort(byDate);
}
function overdueTasks() {
  return state.events.filter(e => e.type === 'work' && !e.submission && locked(e));
}
function highlights() {
  const list = upcoming();
  return ['work', 'exam', 'notice'].map(t => list.find(e => e.type === t && (t !== 'notice' || e.source === '학과 공지')) || list.find(e => e.type === t)).filter(Boolean).sort(byDate);
}
function summaryHTML() {
  const list = highlights();
  const extra = upcoming().filter(e => !list.some(v => v.id === e.id) && e.date <= shift(TODAY, 7));
  return `<div class="modal-top"><span class="date-tag">${icon('calendar')} ${demoDateText()}</span><button data-action="close" aria-label="팝업 닫기">${icon('close')}</button></div><h2 id="dialog-title">오늘의 학업 일정</h2><p class="sub">마감이 가까운 과제와 시험, 주요 공지를 확인하세요.</p>${overdueTasks().length ? `<p class="urgent-notice">마감 지난 미제출 과제 ${overdueTasks().length}건 · ${goBtn('assignments','과제함 확인','link')}</p>` : ''}<div class="summary-list">${list.map(e => `<div class="summary-row">${row(e)}${e.type === 'work' && !locked(e) ? goBtn('submit/'+e.id,'파일 제출','quick') : ''}</div>`).join('') || empty('예정된 주요 일정이 없어요.')}</div>${extra.length ? `<p class="summary-more">이 외에 다가오는 일정 ${extra.length}건이 더 있어요. 전체 일정은 캘린더에서 확인할 수 있어요.</p>` : ''}<div class="summary-actions">${act('open-cal', '통합 캘린더 보기', 'primary wide')}${act('close', requestedRouteOnFirstVisit ? '요청한 화면으로 이동' : '닫고 홈 보기', 'text wide')}</div>`;
}
let previewDate = TODAY;

function previewItems(date) {
  const items = state.events.filter(e => e.date === date).sort(byDate);
  const important = items.filter(e => (e.type === 'work' && !e.submission && !locked(e)) || (e.type === 'exam' && !e.done && (e.date+'T'+e.time) >= nowLocal()));
  const ordinary = items.filter(e => !important.includes(e));
  const renderEntry = e => goBtn('event/' + e.id,
    `<span class="tile ${e.type}">${icon(e.type)}</span><span class="grow"><strong>${esc(e.title)}</strong><small>${TYPES[e.type]} · ${e.time}${e.type === 'work' ? ' 마감' : ''}</small></span><span class="status">${e.type === 'work' ? submissionLabel(e) : e.done ? '✓ 완료' : icon('next')}</span>`,
    'item ' + ((e.type === 'work' ? e.submission : e.done) ? 'completed' : ''));
  const mainItems = important.length ? `<p class="preview-group-title">먼저 확인할 과제·시험</p>${important.map(renderEntry).join('')}` : '';
  const otherItems = ordinary.length ? `${important.length ? '<p class="preview-group-title other">그 외 일정 · 시간순</p>' : ''}${ordinary.map(renderEntry).join('')}` : '';
  return `<h3>${fmt(date)} 일정 <em>${items.length}건</em></h3>${mainItems}${otherItems || (important.length ? '' : empty('이날은 등록된 일정이 없어요.'))}`;
}
function weekStrip(selected) {
  const start = weekStart(selected), end = shift(start,6), current = weekStart(TODAY) === start;
  const range = `${fmt(start,{month:'numeric',day:'numeric'})} – ${fmt(end,{month:'numeric',day:'numeric'})}`;
  // 주 이동 화살표는 항상 고정된 위치에 두고, 돌아가기는 날짜 아래에 분리한다.
  const weekSubline = current ? '<small>과제·시험이 있는 날짜에 표시돼요</small>' : '<button type="button" class="week-return" data-action="week-today" aria-label="이번 주로 돌아가기">↩ 이번 주로 돌아가기</button>';
  const controls = `<div class="week-header"><div class="week-range"><b>${range}</b>${weekSubline}</div><div class="week-nav"><button type="button" class="week-arrow" data-action="week-prev" aria-label="이전 주">‹</button><button type="button" class="week-arrow" data-action="week-next" aria-label="다음 주">›</button></div></div>`;
  const strip = Array.from({length:7},(_,i) => {
    const d=shift(start,i);
    const entries=state.events.filter(e=>e.date===d && (e.type==='work'||e.type==='exam'));
    const categories=[...new Set(entries.map(e=>e.type))];
    const description=categories.map(t=>`${TYPES[t]} ${entries.filter(e=>e.type===t).length}건`).join(', ');
    return `<button data-preview-day="${d}" aria-controls="preview-items" aria-label="${fmt(d)} ${description||'주요 일정 없음'}" aria-pressed="${d===selected}" class="${d===selected?'selected ':''}${d===TODAY?'current-day':''}"><small>${'월화수목금토일'[i]}</small><b>${Number(d.slice(-2))}</b><span class="week-dots">${categories.map(t=>`<i class="${t}"></i>`).join('')}</span></button>`;
  }).join('');
  return controls + `<div class="weekstrip">${strip}</div><div class="week-legend" aria-label="일정 점의 의미"><span><i class="work"></i>과제</span><span><i class="exam"></i>시험</span></div>`;
}
function home() {
  const upcomingWeek = upcoming().filter(e => ['work','exam'].includes(e.type) && e.date <= shift(weekStart(TODAY), 6));
  const missed = overdueTasks().length;
  return `<div class="home-title"><p class="eyebrow">${TODAY.slice(0,4)}년 ${semesterLabel}</p><h1>캠퍼스 홈</h1></div><section class="hero"><div class="hero-body"><div class="hero-info"><span class="hero-date">오늘<b>${TODAY.replaceAll('-', '.')} (${ '일월화수목금토'[dateObj(TODAY).getDay()] })</b></span><h2>이번 주 학업 일정</h2><p>남은 과제·시험 <b>${upcomingWeek.length}건</b></p>${missed ? `<p class="hero-overdue">마감 지난 미제출 <b>${missed}건</b></p>` : ''}</div><div class="paper" aria-hidden="true"><i>${dateObj(TODAY).toLocaleDateString('en-US',{month:'short'}).toUpperCase()}</i><b>${Number(TODAY.slice(-2))}</b></div></div><div class="hero-actions">${goBtn('calendar', '통합 캘린더 보기', 'hero-button')}${goBtn('assignments', '내 과제함', 'hero-button inbox-button')}</div></section>
  <section class="card"><div class="cap"><h2>주간 일정 미리보기</h2>${act('summary', '일정 요약', 'link')}</div><div id="week-preview">${weekStrip(previewDate)}</div><div id="preview-items" aria-live="polite" aria-atomic="true">${previewItems(previewDate)}</div></section>
  <section><h2>캠퍼스 바로가기</h2><div class="shortcuts">${[['table', 'table', '시간표'], ['service/food', 'food', '학식'], ['service/book', 'book', '도서관'], ['campus', 'campus', '학교생활']].map(([r, i, t]) => goBtn(r, icon(i) + t)).join('')}</div></section><section class="card"><div class="cap"><h2>즐겨찾는 게시판</h2>${goBtn('board', '전체 보기', 'link')}</div>${boards.map((b, i) => goBtn('board/' + i, `<strong>${b}</strong><small>${esc(allPosts().find(p => p[1] === i)?.[2]||'게시글 보기')}</small>`, 'boardline')).join('')}</section>`;
}
let cal = {
  date: TODAY,
  mode: 'month',
  type: 'all'
};
function calendar() {
  const s = cal.date,
    d = dateObj(s),
    month = s.slice(0, 7),
    first = month + '-01',
    start = cal.mode === 'week' ? weekStart(s) : weekStart(first);
  const endMonth = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12));
  const count = cal.mode === 'week' ? 7 : Math.round((dateObj(shift(weekStart(endMonth), 7)) - dateObj(start)) / 86400000);
  const filtered = state.events.filter(e => cal.type === 'all' || e.type === cal.type).sort(byDate);
  const days = Array.from({
    length: count
  }, (_, i) => {
    const day = shift(start, i),
      entries = filtered.filter(e => e.date === day);
    return `<button data-day="${day}" aria-label="${fmt(day)} 일정 ${entries.length}건" aria-pressed="${day === s}" class="day ${day === s ? 'selected' : ''} ${day.slice(0, 7) !== month ? 'muted' : ''}"><b>${Number(day.slice(-2))}</b><span class="dots">${[...new Set(entries.map(e => e.type))].map(t => '<i class="' + t + '"></i>').join('')}</span></button>`;
  }).join('');
  const dayEvents = filtered.filter(e => e.date === s);
  const selectionText = `${fmt(s)} · ${dayEvents.length}건${dayEvents.length ? ' (' + Object.entries(TYPES).filter(([k])=>dayEvents.some(e=>e.type===k)).map(([k,v])=>v).join('·') + ')' : ' · 일정 없음'}`;
  const period = filtered.filter(e => e.date !== s && (cal.mode === 'week' ? weekStart(e.date) === start : e.date.startsWith(month)));
  return `${title('통합 캘린더')}<div class="seg">${['month', 'week'].map((m, i) => `<button data-mode="${m}" aria-pressed="${cal.mode === m}">${i ? '주간' : '월간'}</button>`).join('')}</div><div class="filters" aria-label="일정 필터">${Object.entries({
    all: '전체',
    ...TYPES
  }).map(([key, label]) => `<button data-filter="${key}" aria-pressed="${key === cal.type}">${label}</button>`).join('')}</div><section class="card calendar"><div class="cap"><h2>${cal.mode === 'week' ? fmt(start, {month:'numeric',day:'numeric'})+' – '+fmt(shift(start,6), {month:'numeric',day:'numeric'}) : fmt(s, {
    year: 'numeric',
    month: 'long'
  })}</h2><div class="calendar-month-controls">${act('prev', '‹', 'step')}${act('next', '›', 'step')}</div></div><div class="calendar-legend"><span><i class="work"></i>과제</span><span><i class="exam"></i>시험</span><span><i class="notice"></i>공지</span><span><i class="class"></i>수업</span></div><div class="grid">${[...'월화수목금토일'].map(c => '<small>' + c + '</small>').join('')}${days}</div><p class="calendar-day-result" role="status" aria-live="polite">${selectionText}</p></section><section class="card" id="selected-day-events"><h2>${fmt(s)} 일정 <em>${dayEvents.length}</em></h2>${dayEvents.map(e => row(e, false)).join('') || empty('선택한 날짜에 해당 일정이 없어요.')}</section>${cal.type !== 'all' && cal.type !== 'class' ? `<section class="card"><h2>이${cal.mode === 'week' ? '번 주' : '달'}의 다른 ${TYPES[cal.type]}</h2>${period.map(e => row(e)).join('') || empty('다른 일정이 없어요.')}</section>` : ''}`;
}
function detail(e) {
  const official=isOfficialEvent(e);
  const proposal=e.proposal;
  const records=e.proposalHistory||[];
  const officialText=e.type==='work' ? `공식 제출 마감: <strong>${shortDeadline(e)}</strong>` : `공식 일정: <strong>${dateLabel(e)}</strong>`;
  return title('일정 상세', true) + `<section class="card feature">${badge(e)}<h2>${esc(e.title)}</h2><p>${esc(courseName(e.course))}</p><dl><dt>${e.type === 'work' ? '공식 과제 일정' : '일시'}</dt><dd>${dateLabel(e)}</dd><dt>장소·제출</dt><dd>${esc(e.place)}</dd><dt>출처</dt><dd>${esc(e.source)}</dd></dl><p>${esc(e.description)}</p>${official ? `<p class="official-note">${officialText}</p>` : ''}${proposal ? `<p class="proposal-note">내 정정 제안 · <b>${esc(proposal.title)}</b> · ${dateLabel(proposal)} · ${esc(proposal.place)} <span class="proposal-status">내 정정 제안 · 공식 반영 전</span>${act('clear-proposal','제안 취소','link')}</p>` : ''}</section>${e.type==='work'?submissionCard(e):''}
  <section class="card personal-state"><button class="complete" data-complete="${e.id}" aria-pressed="${e.done}">${icon('check')} ${e.type==='work'?(e.done?'개인 준비 완료 · 취소':'개인 준비 완료로 표시'):(e.done?'완료됨 · 취소':'완료로 표시')}</button></section>
  <section class="card"><h2>${icon('lock')} 개인 메모</h2><form data-form="memo"><label for="memo">나만 볼 수 있는 메모</label><textarea id="memo" name="body" maxlength="1200">${esc(e.memo)}</textarea><p class="draft-hint" data-draft-status>작성 중인 내용은 현재 탭에서 임시 보관돼요. 저장을 누르면 확정됩니다.</p><button class="soft">메모 저장</button></form></section>
  <section class="card"><div class="cap"><h2>일정별 의견 공유</h2>${act('edit-event', official?'일정 정정 제안':'일정 수정', 'link')}</div><p class="sub">정정 제안은 공식 일정을 변경하지 않으며, 확인된 정보와 구분됩니다.</p>${records.length ? `<details><summary>정정 제안 기록 ${records.length}건</summary>${records.slice().reverse().map(h=>`<p>${esc(h.after?.title||'정정 제안')} · ${h.after?dateLabel(h.after):''}</p>`).join('')}${act('undo','이전 제안으로 되돌리기','soft')}</details>` : ''}${!official && e.history.length ? `<details><summary>수정 내역 ${e.history.length}건</summary>${e.history.slice().reverse().map(h=>`<p>${esc(h.title)} · ${dateLabel(h)}</p>`).join('')}${act('undo','최근 변경 되돌리기','soft')}</details>` : ''}<h3>댓글 <em>${e.comments.length}</em></h3><div>${e.comments.map(c=>`<article><b>${esc(c.author)}</b><p>${esc(c.body)}</p>${c.author==='나'?`<button data-edit-comment="${c.id}">수정</button> <button data-delete-comment="${c.id}">삭제</button>`:''}</article>`).join('')||empty('첫 댓글을 남겨보세요.')}</div><form data-form="comment"><label for="comment">댓글 작성</label><textarea required maxlength="600" name="body" id="comment"></textarea><p class="draft-hint" data-draft-status>작성 중인 댓글은 현재 탭에서 임시 보관돼요.</p><button class="primary">댓글 등록</button></form></section>`;
}
function timetable() {
  const start = weekStart(TODAY), end = shift(start, 4);
  const lessons = state.events.filter(e => e.type === 'class' && e.date >= start && e.date <= end);
  const weekDays = [...'월화수목금'].map((v, i) => `<b class="tt-day" style="grid-column:${i + 2};grid-row:1">${v}</b>`).join('');
  const hours = Array.from({length:10}, (_,i) => `<small class="tt-hour" style="grid-row:${2 + i * 2}">${9+i}</small>`).join('');
  // 원래의 간결한 과목 카드를 보존하고, 시간선·요일 구분만 뒤쪽에 더한다.
  const hourLines = Array.from({length:10}, (_,i) => `<i class="tt-hour-line" aria-hidden="true" style="grid-column:2 / -1;grid-row:${2+i*2}"></i>`).join('');
  const dayLines = Array.from({length:5}, (_,i) => `<i class="tt-day-line" aria-hidden="true" style="grid-column:${i+2};grid-row:2 / -1"></i>`).join('');
  const cards = lessons.map(e => {
    const c = courses.find(c => c.id === e.course);
    if (!c) return '';
    const [h,m] = e.time.split(':').map(Number), [eh,em] = c.end.split(':').map(Number);
    const row = 2 + 2*(h-9) + Math.floor(m/30);
    const span = Math.max(2, Math.round((eh*60+em-h*60-m)/30));
    return `<button class="tt-course" style="grid-column:${dateObj(e.date).getDay()+1};grid-row:${row} / span ${span}" data-go="course/${c.id}" aria-label="${esc(c.name)} ${'일월화수목금토'[c.day]}요일 ${c.time}부터 ${c.end}까지, 과목 상세 보기" title="${esc(c.name)} · ${c.time}–${c.end}">${esc(c.short)}</button>`;
  }).join('');
  return title('시간표') + `<section class="card"><div class="cap"><h2>${semesterLabel} 수업 시간표</h2>${goBtn('calendar', '통합 캘린더', 'link')}</div><p class="sub">${fmt(start,{month:'long',day:'numeric'})} – ${fmt(end,{month:'long',day:'numeric'})}</p><div class="tt" role="group" aria-label="월요일부터 금요일까지 수업 시간표"><i aria-hidden="true"></i>${weekDays}${dayLines}${hourLines}${hours}${cards}</div>${!lessons.length ? '<p class="tt-empty-note">이 주에는 정규 수업이 없어요. 아래에서 수강 과목 정보를 확인할 수 있어요.</p>' : ''}</section><section class="card"><h2>수강 과목</h2>${courses.map(c => goBtn('course/' + c.id, `<strong>${c.name}</strong><small>${c.place}</small>`, 'boardline')).join('')}</section>`;
}

function course(c) {
  const entries = state.events.filter(e => e.course === c.id && !['class', 'notice'].includes(e.type)).sort(byDate);
  return title(c.name, true) + `<section class="card"><h2>강의 정보</h2><p>${'일월화수목금토'[c.day]}요일 · ${c.time}–${c.end}<br>${c.place}</p>${goBtn('chat/'+ (c.id === 'hci' ? 'team' : c.id), '과목 대화', 'soft')} ${goBtn('calendar', '통합 캘린더', 'soft')}</section><section class="card"><h2>시험 정보 · 할 일</h2>${entries.map(e => row(e)).join('') || empty('등록된 시험·과제가 없어요.')}</section><section class="card"><h2>강의 메모</h2><form data-form="course-note"><label for="course-note">나의 수업 기록</label><textarea name="body" id="course-note">${esc(state.notes[c.id] || '')}</textarea><p class="draft-hint" data-draft-status>현재 탭에서 임시 보관돼요.</p><button class="soft">강의 메모 저장</button></form></section>`;
}
function postRows(list) {
  // 게시글은 사용자 작성 데이터이므로 HTML 문자열에 삽입할 때 반드시 이스케이프한다.
  return list.map(p => goBtn('post/' + p[0], `<small>${esc(boards[p[1]] || '게시판')} · ${esc(p[4])}</small><strong>${esc(p[2])}</strong><small>${esc(p[5])}</small>`, 'boardline')).join('') || empty('검색 결과가 없어요.');
}
function board(id) {
  const group = id === undefined ? null : Number(id);
  const list=allPosts().filter(p=>group===null||p[1]===group);
  return title(boards[group] || '게시판',group !== null) + `<section class="card"><div class="cap"><h2>게시글</h2>${act('write-post','글쓰기','soft')}</div><div class="filters">${boards.map((v,i)=>goBtn('board/'+i,v,i===group?'current':'')).join('')}</div><label for="search">게시글 검색</label><input id="search" type="search" placeholder="제목·내용 검색"><div id="posts">${postRows(list)}</div></section>`;
}
const rooms = {
  team: 'HCI 프로젝트 팀',
  dept: '학과 학생회',
  ...Object.fromEntries(courses.filter(c=>c.id!=='hci').map(c=>[c.id,c.name+' 수강생']))
};
function chat(id) {
  if (!rooms[id]) return title('채팅') + '<section class="card">' + Object.entries(rooms).map(([k, v]) => goBtn('chat/' + k, `<span class="tile class">${icon('chat')}</span><span class="grow"><strong>${v}</strong><small>${esc(state.messages[k]?.at(-1)?.split('|').slice(1).join('|') || '아직 대화가 없어요.')}</small></span>`, 'item')).join('') + '</section>';
  return title(rooms[id], true) + `<section class="card"><p class="sub">${esc(rooms[id])}의 대화 내용</p>${(state.messages[id] || []).map(msg => {
    const i = msg.indexOf('|');
    return `<div class="bubble ${msg.startsWith('나|') ? 'mine' : ''}"><small>${esc(msg.slice(0, i))}</small><p>${esc(msg.slice(i + 1))}</p></div>`;
  }).join('')}<form data-form="message"><label for="message">메시지</label><input id="message" name="body" required maxlength="600"><button class="primary">보내기</button></form></section>`;
}
const services = {
  food: ['오늘의 학식', '학생회관 1층 · 11:30–13:30', '점심 메뉴', '치킨 카레라이스 · 양배추 샐러드 · 맑은국', '학생 5,000원'],
  book: ['중앙도서관', '본관 동편 · 평일 09:00–21:00', '열람실 이용', '학생증으로 출입하고 입구 단말기에서 좌석을 선택하세요.', '기말 기간 연장 운영 안내는 정보게시판에서 확인하세요.']
};
function campus() {
  return title('학교생활') + '<section class="card"><h2>순천향대학교</h2><p class="sub">학식·도서관·학내 소식 등을 확인하세요.</p>' + Object.entries(services).map(([k, v]) => goBtn('service/' + k, `<span class="tile class">${icon(k)}</span><span><strong>${v[0]}</strong><small>${v[1]}</small></span>`, 'item')).join('') + goBtn('board/1', '학교 공지 · 정보게시판', 'boardline') + '</section>';
}
