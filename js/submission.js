// 강의자가 설정한 제출 규칙은 학생들이 공유하는 일정 수정과 분리한다.
const assignmentRules = {
  report: {deadline: SAMPLE_DATES.report + 'T23:59', format: 'PDF'},
  concept: {deadline: SAMPLE_DATES.concept + 'T18:00', format: 'PDF'},
  git: {deadline: SAMPLE_DATES.git + 'T18:00', format: 'PDF'}
};
// 실제 기기 시간으로 마감 여부를 매번 확인해, 페이지를 오래 켜 두어도 잠금이 맞게 동작한다.
const nowLocal = () => { const d = new Date(); return iso(d) + 'T' + d.toTimeString().slice(0,5); };
const sizeLimit = 1024 * 1024;
const fileSize = n => n < 1024 ? n + ' B' : Math.ceil(n / 1024) + ' KB';
const locked = e => assignmentRules[e.id].deadline < nowLocal();
const officialDateTime = e => assignmentRules[e.id]?.deadline || (e.date+'T'+e.time);
const shortDeadline = e => {
  const [date,time] = assignmentRules[e.id].deadline.split('T');
  return fmt(date) + ' ' + time;
};
function submissionLabel(e) {
  if (e.submission) return '제출 완료';
  return locked(e) ? '마감 종료' : '미제출';
}
function submissionCard(e) {
  const receipt = e.submission;
  return `<section class="card handin" id="handin"><div class="cap"><h2>과제 제출함</h2>
    <span class="stamp ${receipt ? 'received' : ''}">${submissionLabel(e)}</span></div>
    <dl><dt>제출 마감</dt><dd>${shortDeadline(e)}</dd><dt>제출 형식</dt><dd>PDF 1개 · 최대 1 MB</dd></dl>
    ${receipt ? `<div class="receipt"><b>${esc(receipt.name)}</b><small>${fileSize(receipt.size)} · ${receipt.revision}차 제출</small><small>저장 시각 · ${esc(new Date(receipt.at).toLocaleString('ko-KR'))}</small><a class="file-link" href="data:application/pdf;base64,${receipt.bytes}" download="${esc(receipt.name)}">제출한 파일 내려받기</a></div>` : ''}
    ${locked(e) ? '<p>제출 기한이 지났어요.</p>' : act('choose-file',receipt?'파일 교체 제출':'과제 파일 제출','primary wide')}
    <small class="sim">선택한 제출 파일은 현재 브라우저에 보관됩니다. 공용 기기에서는 개인 파일을 사용하지 마세요.</small></section>`;
}
let chosenFile = null;
let readingTicket = 0;
function submissionDialog(e) {
  if (!e || locked(e)) {
    notice('제출 기한이 종료되어 접수할 수 없습니다.');
    return;
  }
  chosenFile = null;
  ++readingTicket;
  dialog(`<h2 id="dialog-title">${e.submission?'파일 교체 제출':'과제 파일 제출'}</h2>
    <p class="sub">${esc(e.title)} · ${shortDeadline(e)} 마감</p>
    <label class="picker">PDF 파일 선택<input id="upload-file" type="file" accept="application/pdf,.pdf"></label>
    <p class="sub">파일 1개 · 최대 1 MB</p>
    ${act('example-file','예시 PDF 선택','link')}
    <p id="file-review" role="status">제출할 파일을 선택하세요.</p>
    ${e.submission?'<p class="sub">교체를 확정하기 전까지 기존 제출본을 유지해요.</p>':''}
    <p class="sub">선택한 파일은 현재 브라우저에만 저장됩니다.</p>
    <div class="actions">${act('close','취소','soft')}<button class="primary" data-action="send-file" disabled>${e.submission?'교체 확정':'제출 확정'}</button></div>`);
}
async function choosePDF(file) {
  const ticket = ++readingTicket;
  const review = modal.querySelector('#file-review');
  const send = modal.querySelector('[data-action="send-file"]');
  chosenFile = null;
  send.disabled = true;
  if (!file) { review.textContent = '제출할 파일을 선택하세요.'; return; }
  try {
    if (!/\.pdf$/i.test(file.name)) throw Error('PDF 형식으로 저장한 파일을 선택하세요.');
    if (!file.size || file.size > sizeLimit) throw Error('내용이 있는 1 MB 이하의 PDF를 선택하세요.');
    review.textContent = '파일을 확인하고 있어요.';
    const buffer = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...buffer.slice(0,5)) !== '%PDF-') throw Error('PDF 문서로 인식할 수 없어요. 파일을 다시 확인하세요.');
    if (ticket !== readingTicket || !review.isConnected) return;
    const parts=[];
    for (let i=0;i<buffer.length;i+=8192) parts.push(String.fromCharCode(...buffer.subarray(i,i+8192)));
    chosenFile = {name:file.name, size:file.size, bytes:btoa(parts.join(''))};
    if (locked(eventBy(id))) {
      review.textContent = '제출 기한이 종료되어 접수할 수 없습니다.';
      review.setAttribute('role', 'alert');
      send.disabled = true;
      return;
    }
    review.textContent = file.name + ' · ' + fileSize(file.size) + ' · 제출 준비됨';
    send.disabled = false;
  } catch (err) {
    if (ticket === readingTicket && review.isConnected) review.textContent = err.message;
  }
}
function exampleFile() {
  modal.querySelector('#upload-file').value = '';
  const bytes = Uint8Array.from(atob(SAMPLE_PDF), c=>c.charCodeAt(0));
  return choosePDF(new File([bytes], '평가계획서_예시.pdf', {type:'application/pdf'}));
}
function submitFile(e) {
  if (!chosenFile) return;
  // 제출 화면을 열어 둔 사이 마감이 지난 경우에도 이유를 즉시 안내한다.
  if (locked(e)) {
    const review = modal.querySelector('#file-review');
    const send = modal.querySelector('[data-action="send-file"]');
    if (review) {
      review.textContent = '제출 기한이 종료되어 접수할 수 없습니다. 기존 제출 기록은 유지됩니다.';
      review.setAttribute('role', 'alert');
    }
    if (send) send.disabled = true;
    notice('제출 기한이 종료되어 접수할 수 없습니다.');
    return;
  }
  const previous = e.submission;
  e.submission = {...chosenFile, revision:(previous?.revision || 0)+1, at:Date.now()};
  // 파일과 접수 정보를 하나의 저장 작업으로 확정한다. 실패하면 기존 접수본을 복구한다.
  save();
  if (!persistent) {
    if (previous) e.submission = previous; else delete e.submission;
    modal.querySelector('#file-review').textContent = '저장하지 못했어요. 저장 공간 또는 브라우저 권한을 확인한 뒤 다시 제출하세요. 선택한 파일은 유지돼요.';
    return;
  }
  modal.close();
  chosenFile = null;
  main.querySelector('#handin').outerHTML = submissionCard(e);
  main.querySelector('#handin .file-link').focus();
  notice('과제 파일을 제출했어요.');
}
document.addEventListener('change', ev => {
  if (ev.target.id === 'upload-file') choosePDF(ev.target.files[0]);
});

function assignmentInbox() {
  const tasks = state.events.filter(e => e.type === 'work')
    .sort((a,b)=>assignmentRules[a.id].deadline.localeCompare(assignmentRules[b.id].deadline));
  const sections = ['미제출', '제출 완료', '마감 종료'];
  return title('내 과제함', true) + sections.map(label => {
    const matches = tasks.filter(e => submissionLabel(e) === label);
    return `<section class="card"><h2>${label} <em>${matches.length}건</em></h2>` +
      (matches.map(e=>goBtn('event/'+e.id,
        `<span class="tile work">${icon('work')}</span><span class="grow"><strong>${esc(e.title)}</strong><small>${esc(courseName(e.course))} · ${shortDeadline(e)} 마감</small></span>${icon('next')}`,
        'item')).join('') || empty(label+' 과제가 없어요.')) + '</section>';
  }).join('');
}
