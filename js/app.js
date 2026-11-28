const main = document.querySelector('main'),
  modal = document.querySelector('dialog');
const navItems = [['home', '홈'], ['table', '시간표'], ['board', '게시판'], ['chat', '채팅'], ['campus', '학교생활']];
let route,
  id,
  requestedRouteOnFirstVisit = null,
  originSection = 'home',
  returnFocus,
  depth = Number(history.state?.depth) || 0;
// 첫 팝업의 확인 기록은 실제 닫기·상세 이동·캘린더 이동 뒤에 남긴다.
let summaryAcknowledgementPending = false;
function acknowledgeSummary() {
  if (!summaryAcknowledgementPending) return;
  summaryAcknowledgementPending = false;
  state.seen = true;
  state.seenDate = TODAY;
  save();
}
const go = r => {
  // 첫 진입 팝업에서 다른 화면을 선택했다면 이전 상세 경로 예약을 해제한다.
  if (requestedRouteOnFirstVisit && r !== requestedRouteOnFirstVisit) requestedRouteOnFirstVisit = null;
  if (['home','table','board','chat','campus'].includes(r.split('/')[0])) originSection=r.split('/')[0];
  // 상세 화면은 이전에 방문한 무관한 탭이 아니라 현재 진입 경로를 반영한다.
  if (r.startsWith('event/')) originSection = (route === 'course' || route === 'table') ? 'table' : 'home';
  if (modal.open) {
    if (modal.classList.contains('summary-dialog')) acknowledgeSummary();
    modal.close();
  }
  if (location.hash === '#' + r) {
    render();
    return;
  }
  history.pushState({
    depth: ++depth
  }, '', '#' + r);
  render();
};
function render(focus = true) {
  [route, id] = (location.hash.slice(1) || 'home').split('/');
  let body;
  switch (route) {
    case 'assignments':
      body = assignmentInbox();
      break;
    case 'calendar':
      body = calendar();
      break;
    case 'event':
      body = eventBy(id) && detail(eventBy(id));
      break;
    case 'table':
      body = timetable();
      break;
    case 'course':
      {
        const c = courses.find(c => c.id === id);
        if (c) body = course(c);
        break;
      }
    case 'board':
      body = board(id);
      break;
    case 'post':
      {
        const p = allPosts().find(p => p[0] === id);
        if (p) body = title(boards[p[1]], true) + `<section class="card feature"><h2>${esc(p[2])}</h2><small>${esc(p[4])} · ${esc(p[5])}</small><p>${esc(p[3])}</p>${p[4]==='나' ? `<div class="actions">${act('edit-post','글 수정','soft')}${act('delete-post','삭제','soft')}</div>` : ''}</section>`;
        break;
      }
    case 'chat':
      body = chat(id);
      break;
    case 'campus':
      body = campus();
      break;
    case 'service':
      {
        const v = services[id];
        if (v) body = title(v[0], true) + `<section class="card"><p class="eyebrow">${v[1]}</p><h2>${v[2]}</h2><p>${v[3]}</p><p>${v[4]}</p>${goBtn('board/1', '정보게시판 보기', 'soft')}</section>`;
        break;
      }
    default:
      body = home();
      route = 'home';
  }
  main.innerHTML = body || title('화면을 찾을 수 없어요') + goBtn('home', '홈으로');
  const active = {
    post: 'board',
    course: 'table',
    service: 'campus',
    event: originSection,
    assignments: 'home',
    calendar: 'home'
  }[route] || route;
  document.querySelector('nav').innerHTML = navItems.map(([r, t]) => `<button data-go="${r}" ${active === r ? 'aria-current="page"' : ''}>${icon(r)}${t}</button>`).join('');
  document.title = (main.querySelector('h1')?.textContent || '홈') + ' · 에브리타임';
  const prev = main.querySelector('[data-action="prev"]'),
    next = main.querySelector('[data-action="next"]');
  if (prev) {
    prev.ariaLabel = '이전 ' + (cal.mode === 'week' ? '주' : '달');
    next.ariaLabel = '다음 ' + (cal.mode === 'week' ? '주' : '달');
  }
  restoreDrafts();
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({
      preventScroll: true
    });
  }
}
function dialog(html) {
  returnFocus = document.activeElement;
  modal.innerHTML = html;
  modal.classList.toggle('summary-dialog', html.includes('summary-list'));
  modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector('h2')?.setAttribute('tabindex','-1');
  modal.querySelector('h2')?.focus({preventScroll:true});
}
function confirmBox(name, description, action, label) {
  dialog(`<h2 id="dialog-title">${name}</h2><p>${description}</p><div class="actions">${act('close', '취소', 'soft')}${act(action, label, 'primary')}</div>`);
}
modal.addEventListener('close', () => {
  if (modal.open) return;
  acknowledgeSummary();
  if (returnFocus?.isConnected) returnFocus.focus({
    preventScroll: true
  });else main.focus({
    preventScroll: true
  });
});
// 작성 중 화면 이동·새로고침 시 내용이 사라지지 않도록 세션 임시저장.
// 서버에 전송되지 않으며 최종 저장과 구분한다.
const draftKey = (kind) => `hci-v121-draft:${location.hash}:${kind}`;
function restoreDrafts() {
  for (const form of main.querySelectorAll('form[data-form]')) {
    const kind=form.dataset.form;
    if (!['memo','course-note','comment','message'].includes(kind)) continue;
    const el=form.querySelector('[name="body"]');
    if (!el) continue;
    try {
      const previous=sessionStorage.getItem(draftKey(kind));
      if (previous !== null && previous !== el.value) {
        el.value=previous;
        const info=form.querySelector('[data-draft-status]');
        if (info) info.textContent='이전 작성 중이던 내용을 복원했어요. 최종 저장을 눌러 확정하세요.';
      }
    } catch { /* 저장소 제한 시 기본 입력과 명시적 저장은 계속 가능 */ }
  }
}
function recordDraft(form) {
  const kind=form?.dataset?.form;
  if (!['memo','course-note','comment','message'].includes(kind)) return;
  const el=form.querySelector('[name="body"]');
  if (!el) return;
  try { sessionStorage.setItem(draftKey(kind),el.value); } catch { /* 저장소 접근 제한 */ }
  const info=form.querySelector('[data-draft-status]');
  if (info) info.textContent='작성 중 · 현재 탭에서 임시 보관됨 (저장 전)';
}
function clearDraft(kind) { try {sessionStorage.removeItem(draftKey(kind));}catch{} }
window.addEventListener('popstate', () => {
  if (modal.open) modal.close();
  depth = history.state?.depth || 0;
  render();
});
function refresh(selector, savedForm) {
  // 한 카드에서 저장해도 같은 화면의 다른 입력 중인 내용은 유지한다.
  const drafts = [...main.querySelectorAll('form[data-form] [name="body"]')]
    .filter(field => field.form.dataset.form !== savedForm)
    .map(field => [field.form.dataset.form, field.value]);
  const y = scrollY;
  render(false);
  for (const [kind, value] of drafts) {
    const field = main.querySelector('[data-form="'+kind+'"] [name="body"]');
    if (field) field.value = value;
  }
  if (selector) main.querySelector(selector)?.focus({
    preventScroll: true
  });
  window.scrollTo(0, y);
}
function moveCal(n) {
  if (cal.mode === 'week') cal.date = shift(cal.date, 7 * n);else {
    const d = dateObj(cal.date),
      last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
    cal.date = iso(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last), 12));
  }
}
let pending = null;
function editor(e) {
  const official = isOfficialEvent(e);
  const displayed = official ? (e.proposal || e) : e;
  dialog(`<h2 id="dialog-title">${official?'일정 정정 제안':'일정 정보 수정'}</h2><p class="sub">${official ? '공식 일정은 그대로 유지됩니다. 변경할 내용은 별도의 정정 제안으로 보관돼요.' : '수정하면 일정에 반영됩니다.'}</p><form data-form="event"><label>제목<input required maxlength="80" name="title" value="${esc(displayed.title)}"></label><label>날짜<input required name="date" type="date" min="2000-01-01" max="2099-12-31" value="${displayed.date}"></label><label>시간<input required name="time" type="time" value="${displayed.time}"></label><label>장소·제출 위치<input required maxlength="100" name="place" value="${esc(displayed.place)}"></label><div class="actions"><button type="button" data-action="close">취소</button><button class="primary">변경 내용 확인</button></div></form>`);
}
function summary() {
  dialog(summaryHTML());
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  const ds = b.dataset,
    e = eventBy(id);
  if (ds.go?.startsWith('submit/')) {
    const taskId = ds.go.slice(7);
    go('event/' + taskId);
    submissionDialog(eventBy(taskId));
    return;
  }
  if (ds.go === 'calendar' && route === 'home') cal.date = previewDate;
  if (ds.go) return go(ds.go);
  if (ds.complete) {
    const item = eventBy(ds.complete);
    item.done = !item.done;
    commit(item.done ? '완료로 표시했어요.' : '미완료로 변경했어요.');
    if (modal.open) {
      modal.innerHTML = summaryHTML();
      modal.classList.add('summary-dialog');
      modal.querySelector('button').focus();
      render(false);
    } else refresh('[data-complete]');
    return;
  }
  if (ds.previewDay) {
    previewDate = ds.previewDay;
    for (const button of main.querySelectorAll('[data-preview-day]')) {
      const selected = button.dataset.previewDay === previewDate;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    main.querySelector('#preview-items').innerHTML = previewItems(previewDate);
    return;
  }
  if (ds.action === 'week-prev' || ds.action === 'week-next' || ds.action === 'week-today') {
    previewDate = ds.action === 'week-today' ? TODAY : shift(previewDate, ds.action === 'week-prev' ? -7 : 7);
    // 이번 주 복귀 후 사라지는 버튼 대신 오늘 날짜 버튼에 포커스를 되돌린다.
    return refresh(ds.action === 'week-today' ? '[data-preview-day="' + TODAY + '"]' : '[data-action="' + ds.action + '"]');
  }
  if (ds.day) {
    cal.date = ds.day;
    refresh('[data-day="' + ds.day + '"]');
    const count = state.events.filter(e => e.date === cal.date && (cal.type === 'all' || e.type === cal.type)).length;
    notice(`${fmt(cal.date)} · 일정 ${count}건`);
    return;
  }
  if (ds.filter || ds.mode) {
    if (ds.filter) cal.type = ds.filter;else cal.mode = ds.mode;
    return refresh(ds.filter ? '[data-filter="' + ds.filter + '"]' : '[data-mode="' + ds.mode + '"]');
  }
  if (ds.editComment || ds.deleteComment) {
    const c = e.comments.find(c => c.id === (ds.editComment || ds.deleteComment) && c.author === '나');
    if (!c) return;
    pending = c.id;
    if (ds.deleteComment) return confirmBox('댓글을 삭제할까요?', esc(c.body), 'remove-comment', '삭제');
    return dialog(`<h2 id="dialog-title">내 댓글 수정</h2><form data-form="edit-comment"><label>공개 댓글<textarea name="body" required maxlength="600">${esc(c.body)}</textarea></label><div class="actions"><button type="button" data-action="close">취소</button><button class="primary">수정 저장</button></div></form>`);
  }
  switch (ds.action) {
    case 'choose-file': return submissionDialog(e);
    case 'example-file': return exampleFile();
    case 'send-file': return submitFile(e);
    case 'back':
      return depth ? history.back() : go('home');
    case 'summary':
      return summary();
    case 'close':
      modal.close();
      if (requestedRouteOnFirstVisit) { const target=requestedRouteOnFirstVisit;requestedRouteOnFirstVisit=null;return go(target); }
      return;
    case 'open-cal':
      return go('calendar');
    case 'finish-first-summary':
      modal.close();
      if (requestedRouteOnFirstVisit) {const target=requestedRouteOnFirstVisit;requestedRouteOnFirstVisit=null;return go(target);}
      return;
    case 'prev':
    case 'next':
      moveCal(ds.action === 'prev' ? -1 : 1);
      return refresh('[data-action="' + ds.action + '"]');
    case 'edit-event':
      return editor(e);
    case 'apply-event': {
      if (!e || !pending) return;
      if (isOfficialEvent(e)) {
        (e.proposalHistory ||= []).push({before: e.proposal ? {...e.proposal} : null, after: {...pending}, at: Date.now()});
        e.proposal={...pending};
        modal.close();
        commit('정정 제안을 저장했어요. 공식 일정은 유지됩니다.');
        return refresh('[data-action="edit-event"]');
      }
      const before={};
      for (const k of Object.keys(pending)) before[k]=e[k];
      e.history.push({...before, after: pending.title + ' · ' + dateLabel(pending) + ' · ' + pending.place});
      Object.assign(e,pending);
      cal.date=e.date;
      modal.close();
      commit('일정 정보를 수정했어요.');
      return refresh('[data-action="edit-event"]');
    }
    case 'clear-proposal':
      return confirmBox('정정 제안을 취소할까요?', '공식 일정은 변경되지 않습니다.', 'apply-clear-proposal', '제안 취소');
    case 'apply-clear-proposal':
      if (!e || !e.proposal) return modal.close();
      (e.proposalHistory ||= []).push({before:{...e.proposal},after:null,at:Date.now()});
      delete e.proposal;
      modal.close();
      commit('정정 제안을 취소했어요.');
      return refresh();
    case 'undo':
      return confirmBox(isOfficialEvent(e) ? '이전 정정 제안으로 되돌릴까요?' : '최근 수정을 되돌릴까요?', '직전 상태를 복원해요.', 'apply-undo', '되돌리기');
    case 'apply-undo': {
      if (isOfficialEvent(e)) {
        const last=e?.proposalHistory?.pop();
        if (!last) return modal.close();
        if (last.before) e.proposal={...last.before}; else delete e.proposal;
      } else {
        const last=e?.history?.pop();
        if (!last) return modal.close();
        const {after,...previous}=last;
        Object.assign(e,previous);
        cal.date=e.date;
      }
      modal.close();
      commit('이전 상태로 되돌렸어요.');
      return refresh();
    }
    case 'write-post':
      return dialog(`<h2 id="dialog-title">게시글 작성</h2><form data-form="post"><label>게시판<select name="board" required><option value="0" ${route==='board' && id==='0'?'selected':''}>자유게시판</option><option value="1" ${route==='board' && id==='1'?'selected':''}>정보게시판</option></select></label><label>제목<input name="postTitle" maxlength="80" required placeholder="제목 입력"></label><label>내용<textarea name="body" maxlength="2000" required placeholder="내용을 작성하세요"></textarea></label><div class="actions">${act('close','취소','soft')}<button class="primary">등록</button></div></form>`);
    case 'edit-post': {
      const post=allPosts().find(p=>p[0]===id&&p[4]==='나');
      if (!post) return;
      return dialog(`<h2 id="dialog-title">내 게시글 수정</h2><form data-form="post-edit"><label>제목<input name="postTitle" maxlength="80" required value="${esc(post[2])}"></label><label>내용<textarea name="body" maxlength="2000" required>${esc(post[3])}</textarea></label><div class="actions">${act('close','취소','soft')}<button class="primary">저장</button></div></form>`);
    }
    case 'delete-post':
      return confirmBox('게시글을 삭제할까요?','삭제한 게시글은 복원할 수 없어요.','apply-delete-post','삭제');
    case 'apply-delete-post':
      state.userPosts=(state.userPosts||[]).filter(p=>p[0]!==id);
      modal.close();
      commit('게시글을 삭제했어요.');
      return go('board');
    case 'remove-comment':
      e.comments = e.comments.filter(c => c.id !== pending || c.author !== '나');
      modal.close();
      commit('댓글을 삭제했어요.');
      return refresh();
    case 'zoom':
      document.body.classList.toggle('zoom');
      return;
    case 'reset':
      return confirmBox('데모를 초기화할까요?', '제출 파일·메모·댓글·대화와 일정 변경을 지우고 첫 접속 상태를 재현해요.', 'apply-reset', '초기화');
    case 'apply-reset':
      modal.close();
      state = seed();
      try {Object.keys(sessionStorage).filter(k=>k.startsWith('hci-v121-draft:')).forEach(k=>sessionStorage.removeItem(k));}catch{}
      previewDate = TODAY;
      cal = {
        date: TODAY,
        mode: 'month',
        type: 'all'
      };
      history.replaceState({
        depth: 0
      }, '', '#home');
      depth = 0;
      document.querySelector('.presenter').open = false;
      document.body.classList.remove('zoom');
      render();
      state.seen = false;
      state.seenDate = null;
      commit('샘플 데이터를 복원했어요.');
      summaryAcknowledgementPending = true;
      return summary();
  }
});
document.addEventListener('input', ev => {
  if (ev.target.closest('form[data-form]')) recordDraft(ev.target.closest('form[data-form]'));
  if (ev.target.id === 'search') {
    const q = ev.target.value.trim().toLowerCase();
    document.querySelector('#posts').innerHTML = postRows(allPosts().filter(p => (id === undefined || p[1] === Number(id)) && (p[2] + p[3]).toLowerCase().includes(q)));
  } else if (ev.target.setCustomValidity) ev.target.setCustomValidity('');
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  const form = ev.target,
    f = new FormData(form),
    body = String(f.get('body') || '').trim(),
    e = eventBy(id),
    kind = form.dataset.form;
  if (['comment', 'edit-comment', 'message'].includes(kind) && !body) {
    form.elements.body.setCustomValidity('공백 이외의 내용을 입력하세요.');
    form.elements.body.reportValidity();
    return;
  }
  if (kind === 'post' || kind === 'post-edit') {
    const postTitle=String(f.get('postTitle')||'').trim();
    if (!postTitle || !body) {
      const field=!postTitle?form.elements.postTitle:form.elements.body;
      field.setCustomValidity('내용을 입력하세요.');field.reportValidity();return;
    }
    if (kind === 'post') {
      const group=Number(f.get('board'));
      if (![0,1].includes(group)) return;
      const post=['user-'+Date.now()+'-'+Math.random().toString(36).slice(2),group,postTitle,body,'나','방금'];
      (state.userPosts ||= []).unshift(post);
      modal.close();commit('게시글을 등록했어요.');
      return go('post/'+post[0]);
    }
    const post=(state.userPosts||[]).find(p=>p[0]===id);
    if (!post) return;
    post[2]=postTitle;post[3]=body;
    modal.close();commit('게시글을 수정했어요.');
    return refresh();
  }
  if (kind === 'event') {
    const fields = Object.fromEntries(Array.from(f, ([k, v]) => [k, v.trim()]));
    for (const [k, v] of Object.entries(fields)) if (!v) {
      form.elements[k].setCustomValidity('내용을 입력하세요.');
      form.elements[k].reportValidity();
      return;
    }
    pending = fields;
    modal.close();
    return confirmBox(isOfficialEvent(e)?'정정 제안을 저장할까요?':'변경 내용을 적용할까요?', `<b>${esc(e.title)}</b><br>${dateLabel(e)} · ${esc(e.place)}<hr><b>${esc(fields.title)}</b><br>${dateLabel(fields)} · ${esc(fields.place)}`, 'apply-event', isOfficialEvent(e)?'제안 저장':'수정 적용');
  }
  if (kind === 'memo') e.memo = body;
  if (kind === 'course-note') state.notes[id] = body;
  if (kind === 'comment') e.comments.push({
    id: 'c' + Date.now() + Math.random().toString(36).slice(2),
    author: '나',
    body
  });
  if (kind === 'edit-comment') {
    e.comments.find(c => c.id === pending).body = body;
    modal.close();
  }
  if (kind === 'message') (state.messages[id] ||= []).push('나|' + body);
  clearDraft(kind);
  commit({
    memo: '개인 메모를 저장했어요.',
    'course-note': '강의 메모를 저장했어요.',
    comment: '댓글을 등록했어요.',
    'edit-comment': '댓글을 수정했어요.',
    message: '메시지를 보냈어요.'
  }[kind]);
  refresh(kind === 'edit-comment' ? '#comment' : '[data-form="' + kind + '"] [name="body"]', kind);
});
// 오래된 저장본에서 공식 시험/수업/공지/과제 원본이 바뀌었어도 정정 제안으로 이동한다.
// 댓글·메모·완료·제출 및 사용자가 생성한 게시글은 변경하지 않는다.
let migrated=false;
// 기존 1.3.1 저장 데이터를 사용하더라도 신규 학사 샘플 공지는 누락 없이 추가한다.
// 기존 항목의 완료·댓글·메모·제출 정보와 ID는 절대 교체하지 않는다.
const savedIds = new Set(state.events.map(e => e.id));
for (const fixture of seed().events) {
  if (!savedIds.has(fixture.id)) { state.events.push(fixture); migrated=true; }
}
for (const e of state.events) {
  const original=OFFICIAL_ORIGINALS.get(e.id);
  if (!original) continue;
  const changed=['title','date','time','place','source'].some(k=>e[k]!==original[k]);
  if (changed) {
    if (!e.proposal) e.proposal={title:e.title,date:e.date,time:e.time,place:e.place};
    for (const k of ['title','date','time','place','source']) e[k]=original[k];
    migrated=true;
  }
  if (!Array.isArray(e.proposalHistory)) e.proposalHistory=[];
}
if (!Array.isArray(state.userPosts)) {state.userPosts=[];migrated=true;}
if (migrated) save();
const isPresenter = typeof location !== 'undefined' && new URLSearchParams(location.search).get('presenter') === '1';
document.body.classList.toggle('presenter-enabled',isPresenter);
// 밤사이 날짜가 바뀌었다면 다음 포커스/재진입 시 오늘·이번 주를 자동 갱신한다.
// 임의의 고정 날짜로 이동하거나 화면 상태를 강제로 초기화하지 않는다.
function refreshWhenDayChanges() {
  if (iso(new Date()) !== TODAY) location.reload();
}
window.addEventListener('focus', refreshWhenDayChanges);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshWhenDayChanges();
});
render(false);
// 날짜가 바뀐 날의 첫 진입에는 팝업을 다시 보여주되, 같은 날 반복 노출하지 않는다.
if (state.seenDate !== TODAY) {
  if (route !== 'home') {
    requestedRouteOnFirstVisit = location.hash.slice(1);
    // 팝업을 닫으면 원래 요청한 상세 주소를 그대로 이용한다.
  }
  summaryAcknowledgementPending = true;
  summary();
}
