// 앱 날짜는 언제나 이용자 기기의 로컬 날짜. 발표용 시계 모드는 사용하지 않는다.
// 아래 일정은 2026-12-10 발표에 맞춘 실제 달력상의 고정 예시 데이터다.
const TODAY = iso(new Date());
const SAMPLE_DATES = Object.freeze({
  report: '2026-12-10', quiz: '2026-12-11', expo: '2026-12-14',
  concept: '2026-12-16', read: '2026-12-10', git: '2026-12-09',
  help: '2026-11-30', designCheck: '2026-12-04'
});
const semesterLabel = [3,4,5,6].includes(Number(TODAY.slice(5,7))) ? '1학기' : [9,10,11,12].includes(Number(TODAY.slice(5,7))) ? '2학기' : '방학 기간';
const demoDateText = () => fmt(TODAY, {year:'numeric', month:'long', day:'numeric', weekday:'long'});
const TYPES = {
  class: '시간표',
  work: '과제',
  exam: '시험',
  notice: '공지·학과 일정'
};
const courses = [{
  id: 'hci',
  name: '인간컴퓨터상호작용',
  short: 'HCI',
  day: 2,
  time: '10:00',
  end: '11:30',
  place: '미래관 302호'
}, {
  id: 'os',
  name: '운영체제',
  short: '운영체제',
  day: 3,
  time: '13:00',
  end: '15:00',
  place: '공학관 205호'
}, {
  id: 'game',
  name: '게임기획',
  short: '게임기획',
  day: 4,
  time: '11:00',
  end: '13:00',
  place: '콘텐츠관 401호'
}, {
  id: 'sw',
  name: '오픈소스 SW',
  short: '오픈소스',
  day: 1,
  time: '09:00',
  end: '11:00',
  place: '공학관 201호'
}, {
  id: 'design',
  name: '컬러와 디자인',
  short: '디자인',
  day: 5,
  time: '14:00',
  end: '16:00',
  place: '디자인관 102호'
}];
const boards = ['자유게시판', '정보게시판'];
const posts = [['p1', 0, '학술제 포스터 출력 어디서 하세요?', '교내에서 A3 컬러 출력 가능한 곳 아시는 분 계신가요?', '익명', '14:10'], ['p2', 0, '오늘 학생식당 카레 맛있네요', '점심 메뉴 고민하시는 분들께 추천해요.', '익명', '12:21'], ['p3', 1, '기말고사 기간 도서관 연장 운영', '중앙도서관 열람실은 12월 7일부터 18일까지 자정까지 운영합니다.', '도서관 서포터즈', '09:30'], ['p4', 1, '학과 전시 참가 신청 안내', '학생회실에서 14일까지 작품 소개서를 접수합니다.', '학생회', '어제']];
function dateObj(s) {
  return new Date(s + 'T12:00:00');
}
function iso(d) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
function shift(s, n) {
  let d = dateObj(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
function weekStart(s) {
  return shift(s, -((dateObj(s).getDay() + 6) % 7));
}
function fmt(s, opts = {
  month: 'long',
  day: 'numeric',
  weekday: 'short'
}) {
  return dateObj(s).toLocaleDateString('ko-KR', opts);
}
function seed() {
  const events = [];
  function add(id, type, title, course, date, time, place, description, source) {
    events.push({
      id,
      type,
      title,
      course,
      date,
      time,
      place,
      description,
      source,
      done: false,
      memo: '',
      comments: [],
      history: []
    });
  }
  add('report', 'work', '사용성 평가 계획서 제출', 'hci', SAMPLE_DATES.report, '23:59', '러닝X 과제함', '팀별로 평가 과업 3개와 관찰 항목을 정리해 PDF 한 부를 제출하세요.', '러닝X');
  add('quiz', 'exam', '운영체제 쪽지시험', 'os', SAMPLE_DATES.quiz, '13:00', '공학관 205호', '범위는 프로세스 동기화와 교착 상태입니다. 학생증을 지참하세요.', '러닝X');
  add('expo', 'notice', '학과 전시 참가 신청', '', SAMPLE_DATES.expo, '17:00', '학생회실', '작품 소개서와 팀 명단을 학생회실로 제출하세요.', '학과 공지');
  add('concept', 'work', '게임 콘셉트 문서 제출', 'game', SAMPLE_DATES.concept, '18:00', '러닝X 과제함', '플레이 목표와 핵심 규칙을 한 페이지로 정리하세요.', '러닝X');
  add('read', 'notice', '실습 자료 배포', 'hci', SAMPLE_DATES.read, '09:00', '러닝X 자료실', '수업에서 사용할 관찰 기록지를 확인하세요.', '러닝X');
  add('git', 'work', '브랜치 실습 기록', 'sw', SAMPLE_DATES.git, '18:00', '러닝X 과제함', '브랜치 병합 과정을 기록하세요.', '러닝X');
  // 발표 전 사용성 점검에서도 날짜에 따라 실제로 찾을 내용이 있도록 사전 공지·평가를 배치.
  add('help', 'notice', '기말 프로젝트 상담 신청', '', SAMPLE_DATES.help, '17:00', '학과 사무실', '기말 프로젝트 상담 희망자는 신청서를 작성하세요.', '학과 공지');
  add('design-check', 'exam', '컬러와 디자인 실습 평가', 'design', SAMPLE_DATES.designCheck, '15:00', '디자인관 102호', '색상 대비와 색채 계획 실습 결과를 준비하세요.', '러닝X');
  events.at(-1).done = true;
  events[0].memo = '제출 전에 팀원 이름 확인하기';
  events[0].comments = [{
    id: 'seed',
    author: '수강생 1',
    body: '교수님께서 팀 대표 한 명만 제출하면 된다고 하셨어요.'
  }];
  for (let date = '2026-09-01'; date <= '2026-12-18'; date = shift(date, 1)) {
    for (const c of courses.filter(c => c.day === dateObj(date).getDay())) add(c.id + date, 'class', c.name, c.id, date, c.time, c.place, '정규 수업 · ' + c.time + '–' + c.end, '에브리타임 시간표');
  }
  return {
    version: 1,
    seen: false,
    seenDate: null,
    events,
    notes: {},
    userPosts: [],
    messages: {
      team: ['팀원|오늘 평가 과업 같이 정리할까요?'],
      dept: ['학생회|학술제 참가 신청을 받고 있어요.']
    }
  };
}

const OFFICIAL_ORIGINALS = new Map(seed().events.map(e => [e.id, {
  title: e.title, date: e.date, time: e.time, place: e.place, source: e.source
}]));
const isOfficialEvent = e => Boolean(e && OFFICIAL_ORIGINALS.has(e.id));
