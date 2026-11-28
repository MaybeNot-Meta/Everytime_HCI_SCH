// 날짜와 무관하게 같은 저장 공간을 사용하여 날짜가 바뀌어도 작성 내용이 유지된다.
// 종전 발표용 저장 키를 유지하여 v1.3.1에 저장된 댓글·메모·제출 정보도 보존한다.
const KEY = 'hanbit.everytime.hci.demo.20261210';
let persistent = true;
function warn() {
  document.querySelector('#warning').textContent = '저장 공간을 사용할 수 없어 이번 화면에서만 변경 사항을 유지해요.';
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data.version === 1 && Array.isArray(data.events) && data.messages && data.notes) return data;
    }
  } catch {
    persistent = false;
    warn();
  }
  return seed();
}
let state = load();
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    persistent = true;
    document.querySelector('#warning').textContent = '';
  } catch {
    persistent = false;
    warn();
  }
}
function notice(message) {
  const el = document.querySelector('#feedback');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => el.classList.remove('show'), 2400);
}
function commit(message) {
  save();
  if (message) notice(persistent ? message : '이번 실행에 반영했어요. 새로고침하면 사라질 수 있어요.');
}
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[c]);
const byDate = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
function allPosts() { return [...posts, ...(state.userPosts || [])]; }
const courseName = id => courses.find(c => c.id === id)?.name || '메타버스·게임학과';
const eventBy = id => state.events.find(e => e.id === id);
