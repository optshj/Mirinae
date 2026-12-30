// 홈페이지 기능 소개(Mirinae_Page /docs)용 데모 클립 녹화.
// npm run demo:record            전체 녹화
// npm run demo:record -- 일정추가  골라서 녹화 (--list로 목록)
// 결과: demo-videos/*.mp4 → Mirinae_Page/public/demo/에 복사해서 쓴다. ffmpeg(PATH)와 npx playwright-core install ffmpeg 필요.
// 일정·할 일은 fakeHttp()의 가짜 데이터다: 로그인된 계정의 일정·할 일은 화면에 나오지도, 바뀌지도 않는다.
// 단, 앱이 로그인 상태(할 일 권한 포함)여야 화면이 열리므로 아무 계정으로든 로그인은 되어 있어야 한다.
// dev 앱(localhost 렌더러)으로 찍으므로 localStorage가 실사용 앱(mirinae://app)과 섞이지 않는다.
// 앱 코드엔 녹화용 분기를 두지 않는다: 뷰포트 고정·흰 배경·가짜 커서는 아래 prepare()가 밖에서 처리한다.
// 실행 중인 미리내(배포판·npm run dev)는 먼저 종료할 것(단일 인스턴스).
import { chromium } from 'playwright-core';
import { execFileSync, spawn } from 'child_process';
import { mkdirSync, unlinkSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'demo-videos');
const SIZE = { width: 1200, height: 1032 };

// HangulInput은 OS IME 대신 영문 keydown을 직접 조합하므로 한글은 두벌식 키 시퀀스로 쳐야 한다
const CHO = 'rRseEfaqQtTdwWczxvg';
const JUNG = ['k', 'o', 'i', 'O', 'j', 'p', 'u', 'P', 'h', 'hk', 'ho', 'hl', 'y', 'n', 'nj', 'np', 'nl', 'b', 'm', 'ml', 'l'];
const JONG = ['', 'r', 'R', 'rt', 's', 'sw', 'sg', 'e', 'f', 'fr', 'fa', 'fq', 'ft', 'fx', 'fv', 'fg', 'a', 'q', 'qt', 't', 'T', 'd', 'w', 'c', 'z', 'x', 'v', 'g'];
const toKeystrokes = (text) =>
  [...text]
    .map((ch) => {
      const code = ch.charCodeAt(0) - 0xac00;
      if (code < 0 || code > 11171) return ch;
      return CHO[Math.floor(code / 588)] + JUNG[Math.floor((code % 588) / 28)] + JONG[code % 28];
    })
    .join('');

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const thisMonth = (day) => ymd(new Date(new Date().getFullYear(), new Date().getMonth(), day));
// 미니뷰에선 달력이 따로 그려지고 원래 달력은 숨겨지므로 보이는 칸만 고른다
const cell = (day) => `[data-date="${thisMonth(day)}"]:visible`;
const settings = 'div:has(> svg.lucide-settings)';

// 녹화 드라이버: 커서를 눈에 보이게 천천히 움직이고, 동작마다 마지막 인자(ms)만큼 보여준다
// 사람처럼 보이도록 커서가 도착한 뒤 누르기 전에 잠깐 멈춘다
const ARRIVE_PAUSE = 450;
const driver = (page) => {
  const at = (target) => (typeof target === 'string' ? page.locator(target).first() : target);
  const center = async (target) => {
    const box = await at(target).boundingBox();
    if (!box) throw new Error(`안 보임: ${target}`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const d = {
    wait: (ms) => page.waitForTimeout(ms),
    async move(target, wait = 300) {
      const { x, y } = await center(target);
      await page.mouse.move(x, y, { steps: 25 });
      await d.wait(wait);
    },
    async click(target, wait = 800) {
      await d.move(target, ARRIVE_PAUSE);
      await page.mouse.down();
      await page.mouse.up();
      await d.wait(wait);
    },
    async drag(from, to, wait = 1200) {
      await d.move(from, ARRIVE_PAUSE);
      await page.mouse.down();
      const { x, y } = await center(to);
      await page.mouse.move(x, y, { steps: 40 });
      await d.wait(ARRIVE_PAUSE);
      await page.mouse.up();
      await d.wait(wait);
    },
    // 한글 IME가 켜진 것처럼 영문 자판을 key: 'Process'로 보낸다 (입력칸이 이 keydown만 한글로 조합한다)
    async type(text, wait = 600) {
      const cdp = await page.context().newCDPSession(page);
      for (const ch of toKeystrokes(text)) {
        if (/[a-zA-Z]/.test(ch)) {
          const key = { key: 'Process', code: `Key${ch.toUpperCase()}`, windowsVirtualKeyCode: 229, modifiers: ch === ch.toUpperCase() ? 8 : 0 };
          await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key });
          await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
        } else {
          await page.keyboard.type(ch);
        }
        await d.wait(70);
      }
      await cdp.detach();
      await d.wait(wait);
    },
    async press(key, wait = 600) {
      await page.keyboard.press(key);
      await d.wait(wait);
    },
    // 날짜 모달 안 일정 한 줄 (완료 버튼이 첫 번째, 삭제 버튼이 마지막 button)
    dialog: (text) => page.getByRole('dialog').locator('div.rounded-xl.p-3', { hasText: text }).first(),
    text: (text) => page.getByText(text, { exact: true }).first(),
    tab: (name) => page.getByRole('tab', { name }).first(),
    button: (name) => page.getByRole('button', { name, exact: true }).first(),
    settingsTab: (label) => page.getByRole('menu').getByText(label, { exact: true }).first()
  };
  return d;
};

const CLIPS = {
  일정추가: async (d) => {
    await d.click(cell(21));
    await d.click(d.button('일정 추가'));
    await d.type('가족 외식', 400);
    await d.click('[aria-label="6번 색상"]', 500);
    await d.click(d.button('추가'), 1500);
    await d.press('Escape', 1500);
  },
  일정수정: async (d, page) => {
    await d.click(cell(7));
    await d.click(d.dialog('토익 시험 준비'));
    await page.keyboard.press('Control+A');
    await d.type('자격증 공부하기', 400);
    await d.click('[aria-label="1번 색상"]', 500);
    await d.click(d.button('수정'), 1500);
    await d.press('Escape', 1500);
  },
  일정드래그로옮기기: async (d) => {
    await d.drag('[data-event="병원 진료"]', cell(23), 1800);
  },
  일정완료: async (d) => {
    await d.click(cell(new Date().getDate()));
    await d.click(d.dialog('헬스장').locator('button').first(), 1500);
    await d.press('Escape', 1500);
  },
  행동되돌리기: async (d) => {
    await d.click(cell(27));
    await d.click(d.dialog('농구 대회 결승!').locator('button').last(), 600);
    await d.press('Escape', 500);
    await d.click('[aria-label="실행 취소"]', 2500);
  },
  일정삭제: async (d) => {
    await d.click(cell(20));
    await d.click(d.dialog('친구랑 저녁 약속').locator('button').last(), 1500);
    await d.press('Escape', 1500);
  },
  색상필터: async (d) => {
    await d.click(settings);
    await d.click(d.settingsTab('캘린더'));
    await d.click('[role="menu"] [aria-label="9번 색상"]', 1000);
    await d.click('[role="menu"] [aria-label="4번 색상"]', 1500);
    await d.click(d.text('필터 초기화'), 1200);
    await d.press('Escape', 800);
  },
  캘린더접기: async (d) => {
    await d.click('div:has(> svg.lucide-fold-vertical)', 1500);
    await d.click('div:has(> svg.lucide-unfold-vertical)', 1500);
  },
  캘린더축소: async (d, page) => {
    await d.click('div:has(> svg.lucide-minimize-2)', 1500);
    await d.move(cell(new Date().getDate()), 1800);
    await page.mouse.move(400, 900, { steps: 15 });
    await d.click('div:has(> svg.lucide-maximize-2)', 1500);
  },
  캘린더요약보기: async (d) => {
    // 달력 아래 접기/펼치기 탭 (설정 메뉴의 화면 구성과 같은 동작)
    // 글자는 display: contents 안에 있어 위치가 없으므로 탭 자체를 누른다
    const tab = 'div.pointer-events-auto.rounded-full';
    await d.click(`${tab}:has-text("접기")`, 1500);
    await d.click(`${tab}:has-text("펼치기")`, 1500);
  },
  오늘로돌아가기: async (d) => {
    await d.click('svg.lucide-chevron-right', 700);
    await d.click('svg.lucide-chevron-right', 1200);
    await d.click(d.button('오늘로 돌아가기'), 1800);
  },
  표시할캘린더: async (d) => {
    await d.click('div:has(> svg[class*="calendar-check"])');
    const holiday = '[role="menuitemcheckbox"]:has-text("대한민국 공휴일")';
    await d.click(holiday, 1500);
    await d.click(holiday, 1200);
    const subscribed = '[role="menuitemcheckbox"]:has-text("학사일정")';
    await d.click(subscribed, 1500);
    await d.click(subscribed, 1200);
    await d.press('Escape', 1000);
  },
  다크모드: async (d) => {
    await d.click(settings);
    await d.click(d.settingsTab('화면'));
    await d.click(d.button('다크'), 1500);
    await d.click(d.button('라이트'), 1200);
    await d.press('Escape', 600);
  },
  투명도: async (d, page) => {
    // 실제로는 바탕화면이 비치지만 녹화엔 안 찍혀서 배경화면 대신 그라디언트를 깐다
    await page.evaluate(() => (document.documentElement.style.background = 'linear-gradient(135deg, #5b7fd6, #c48ad8 55%, #f2b39b)'));
    await d.click(settings);
    await d.click(d.settingsTab('화면'));
    // 한 번에 5%씩이라 커서를 한 번 올려 두고 빠르게 연타한다 (100% → 0% → 100%)
    const mash = async (target) => {
      await d.move(target, ARRIVE_PAUSE);
      for (let i = 0; i < 20; i++) {
        await page.mouse.down();
        await page.mouse.up();
        await d.wait(80);
      }
    };
    await mash('[role="menu"] button:has(svg.lucide-chevron-down)');
    await d.wait(1200);
    await mash('[role="menu"] button:has(svg.lucide-chevron-up)');
    await d.press('Escape', 800);
  },
  컬러팔레트: async (d) => {
    await d.click(settings);
    await d.click(d.settingsTab('캘린더'));
    await d.move(d.text('캘린더 팔레트'), 800); // 서브메뉴는 hover로 열리고, 클릭하면 도로 닫힌다
    await d.click(d.text('비비드'), 1300);
    await d.click(d.text('톤다운'), 1300);
    await d.click(d.text('파스텔'), 1000);
    await d.press('Escape', 300);
    await d.press('Escape', 600);
  },
  색상이름: async (d) => {
    await d.click(cell(14));
    await d.click(d.button('일정 추가'));
    await d.type('팀 주간 회의', 300);
    await d.click('[aria-label="9번 색상"]', 400);
    await d.click('input[placeholder="무슨 일정에 쓸 색인가요?"]', 300);
    await d.type('업무', 500);
    await d.click(d.button('추가'), 1500);
    await d.press('Escape', 1500);
  },
  할일추가: async (d) => {
    await d.click(cell(22));
    await d.click(d.tab('할 일'));
    await d.click('[role="dialog"] button:has-text("장보기")', 400);
    await d.click('input[aria-label="할 일을 입력하세요"]', 300);
    await d.type('우유랑 계란 사기', 500);
    await d.press('Enter', 1800);
    await d.press('Escape', 1500);
  },
  할일완료: async (d) => {
    await d.click(cell(16));
    await d.click(d.tab('할 일'));
    await d.click('[role="dialog"] [aria-label="할 일 완료하기"]', 1500);
    await d.press('Escape', 1800);
  },
  할일옮기기: async (d) => {
    await d.drag('[data-task="도서관 책 반납"]', cell(11), 1800);
  },
  나중에할일: async (d) => {
    await d.click('[aria-label="나중에 할 일 적기"]', 500);
    await d.type('사진 인화하기', 500);
    await d.press('Enter', 1500);
    await d.drag('[data-someday-task="사진 인화하기"]', cell(24), 2000);
  },
  할일표시: async (d) => {
    await d.click('div:has(> svg[class*="calendar-check"])');
    const tasks = '[role="menuitemcheckbox"]:has-text("할 일")';
    await d.click(tasks, 1800);
    await d.click(tasks, 1500);
    await d.press('Escape', 1000);
  },
  색약팔레트: async (d) => {
    await d.click(settings);
    await d.click(d.settingsTab('캘린더'));
    await d.move(d.text('캘린더 팔레트'), 800);
    await d.click(d.text('적록색약'), 1500);
    await d.click(d.text('청황색약'), 1500);
    await d.click(d.text('색약 공통'), 1500);
    await d.press('Escape', 300);
    await d.press('Escape', 1000);
  },
  창옮기기크기조절: async (d, page) => {
    // 위쪽 빈 곳을 끌어 옮긴다
    await page.mouse.move(500, 72, { steps: 25 });
    await d.wait(ARRIVE_PAUSE);
    await page.mouse.down();
    await page.mouse.move(610, 170, { steps: 60 });
    await d.wait(ARRIVE_PAUSE);
    await page.mouse.up();
    await d.wait(1200);
    // 오른쪽 아래 모서리를 끌어 키운다
    await page.mouse.move(1028, 796, { steps: 35 });
    await d.wait(ARRIVE_PAUSE);
    await page.mouse.down();
    await page.mouse.move(1168, 1000, { steps: 70 });
    await d.wait(ARRIVE_PAUSE);
    await page.mouse.up();
    await d.wait(700);
    await page.mouse.move(700, 600, { steps: 30 });
    await d.wait(1500);
  }
};

// 창 이동·크기 조절은 OS가 하는 일이라 녹화에 안 찍힌다. 바탕화면 색을 깔고, 창 크기를 정하는 달력 루트를 창처럼 끌리게 만든다.
const showAsWindow = (page) =>
  page.evaluate(() => {
    document.documentElement.style.background = '#475257';
    const calendar = document.querySelector('#root .h-screen');
    const bounds = { left: 40, top: 40, width: 880, height: 660 };
    const applyBounds = () => {
      const { left, top, width, height } = bounds;
      Object.assign(calendar.style, { transition: 'none', margin: '0', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    };
    applyBounds();

    const cursor = document.querySelector('#demo-cursor');
    const arrow = cursor.innerHTML;
    const resizeArrow =
      '<svg width="24" height="24" viewBox="0 0 24 24" style="transform:translate(-7px,-9px)"><path d="M4 4h7l-2.5 2.5l9 9l2.5-2.5v7h-7l2.5-2.5l-9-9l-2.5 2.5z" fill="#111" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    let action = null;
    const isOnCorner = (e) => Math.abs(e.clientX - bounds.left - bounds.width) < 8 && Math.abs(e.clientY - bounds.top - bounds.height) < 8;
    addEventListener('mousedown', (e) => (action = isOnCorner(e) ? 'resize' : 'move'), true);
    addEventListener('mouseup', () => (action = null), true);
    addEventListener(
      'mousemove',
      (e) => {
        if (action === 'move') {
          bounds.left += e.movementX;
          bounds.top += e.movementY;
        }
        if (action === 'resize') {
          bounds.width += e.movementX;
          bounds.height += e.movementY;
        }
        if (action) applyBounds();
        const shape = action === 'resize' || isOnCorner(e) ? resizeArrow : arrow;
        if (cursor.dataset.shape !== shape) {
          cursor.dataset.shape = shape;
          cursor.innerHTML = shape;
        }
      },
      true
    );
  });

const CDP_PORT = 9223;

// 클립이 전제하는 일정·할 일 (이번 달 기준)
const demoData = () => {
  const today = new Date();
  const timed = (summary, colorId, date, from, to) => ({
    summary,
    colorId,
    start: { dateTime: `${date}T${from}:00+09:00`, timeZone: 'Asia/Seoul' },
    end: { dateTime: `${date}T${to}:00+09:00`, timeZone: 'Asia/Seoul' }
  });
  const allDay = (summary, colorId, date, end = date) => {
    const next = new Date(end);
    next.setDate(next.getDate() + 1);
    return { summary, colorId, start: { date }, end: { date: ymd(next) } };
  };
  const plus = (days) => ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() + days));
  const task = (listId, title, date) => ({ listId, title, status: 'needsAction', ...(date && { due: `${date}T00:00:00.000Z` }) });
  const weekly = [1, 8, 15, 22, 29, 36].map((day) => ({ ...timed('영어 스터디', '3', thisMonth(day), '07:00', '08:00'), recurringEventId: 'english' }));
  const withId = (prefix) => (item, index) => ({ id: `${prefix}${index}`, position: String(index + 1).padStart(20, '0'), ...item });

  return {
    calendars: [
      { id: 'primary-demo', summary: '내 캘린더', primary: true, selected: true, accessRole: 'owner', colorId: '1', backgroundColor: '#a4bdfc' },
      { id: 'school', summary: '학사일정', selected: true, accessRole: 'reader', colorId: '7', backgroundColor: '#46d6db' }
    ],
    events: {
      primary: [
        allDay('엄마 생신', '11', thisMonth(3)),
        timed('토익 시험 준비', '9', thisMonth(7), '08:00', '10:00'),
        timed('사이드 프로젝트 회의', '6', thisMonth(13), '20:10', '21:00'),
        timed('병원 진료', '4', thisMonth(16), '10:30', '11:00'),
        allDay('제주도 2박 3일 여행', '7', thisMonth(17), thisMonth(19)),
        timed('친구랑 저녁 약속', '5', thisMonth(20), '18:30', '20:30'),
        timed('농구 대회 결승!', '5', thisMonth(27), '15:00', '18:00'),
        timed('팀 회의', '9', plus(0), '10:00', '11:00'),
        timed('헬스장', '2', plus(0), '19:00', '20:30'),
        timed('치과 예약', '4', plus(1), '14:00', '15:00'),
        allDay('보고서 마감', '11', plus(2)),
        ...weekly
      ].map(withId('event')),
      school: [allDay('수강신청 기간', '7', thisMonth(9), thisMonth(10))].map(withId('school'))
    },
    lists: [
      { id: 'todo', title: '내 할 일' },
      { id: 'shopping', title: '장보기' }
    ],
    tasks: [
      task('todo', '도서관 책 반납', thisMonth(8)),
      task('todo', '여행 짐 싸기', thisMonth(16)),
      task('todo', '택배 보내기', plus(0)),
      task('todo', '여권 갱신하기'),
      task('todo', '겨울 이불 세탁'),
      task('todo', '블로그 글 쓰기')
    ].map(withId('task'))
  };
};

// 렌더러의 shared/lib/http.ts 자리에 들어가는 가짜 구글 서버. 페이지 안에서 돌므로 바깥 변수를 쓰지 않는다.
// 페이지를 새로 열 때마다 data로 되돌아가서 클립끼리 영향을 주지 않는다.
const fakeHttp = (data) => {
  window.__fakeGoogle = true;
  let nextId = 1;
  const withoutEmpty = (item) => Object.fromEntries(Object.entries(item).filter(([, value]) => value !== null && value !== ''));

  const request = async (method, url, body, params) => {
    const [address] = url.split('?');
    // 공휴일은 공개 달력이라 진짜를 읽기만 한다
    if (method === 'GET' && address.includes('holiday')) return (await window.api.googleRequest(url, { method })).body ?? {};
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (address.endsWith('/calendarList')) return { items: data.calendars };
    if (method === 'GET' && address.endsWith('/users/@me/lists')) return { items: data.lists };

    const [, eventCalendarId, eventId] = address.match(/\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/) ?? [];
    const [, taskListId, taskId] = address.match(/\/lists\/([^/]+)\/tasks(?:\/([^/]+))?$/) ?? [];
    const items = eventCalendarId ? data.events[eventCalendarId] : taskListId && data.tasks;
    if (!items) throw new Error(`가짜 구글 서버에 없는 요청: ${method} ${url} ${JSON.stringify(params ?? {})}`);

    if (method === 'GET') return { items: items.filter((item) => item.status !== 'cancelled' && (!taskListId || item.listId === taskListId)) };
    if (method === 'POST') {
      const created = { status: taskListId ? 'needsAction' : 'confirmed', ...body, id: `new${nextId++}`, position: '', ...(taskListId && { listId: taskListId }) };
      items.push(created);
      return created;
    }
    const target = items.find((item) => item.id === (eventId ?? taskId));
    if (method === 'DELETE') {
      target.status = 'cancelled';
      return {};
    }
    // 실제 요청처럼 JSON으로 바꿔 값이 undefined인 필드는 뺀다 (안 그러면 제목이 지워진다)
    Object.assign(target, JSON.parse(JSON.stringify(body)));
    if (eventId) Object.assign(target, { start: withoutEmpty(target.start), end: withoutEmpty(target.end) });
    return target;
  };

  return {
    get: (url, options) => request('GET', url, undefined, options?.params),
    post: (url, body, options) => request('POST', url, body, options?.params),
    patch: (url, body, options) => request('PATCH', url, body, options?.params),
    put: (url, body, options) => request('PUT', url, body, options?.params),
    delete: (url, options) => request('DELETE', url, undefined, options?.params)
  };
};

const installFakeGoogle = (page) =>
  page.route(/\/shared\/lib\/http\.ts/, (route) => route.fulfill({ contentType: 'text/javascript', body: `export const http = (${fakeHttp})(${JSON.stringify(demoData())});` }));

// npm run dev와 같은 dev 앱을 원격 디버깅 포트와 함께 띄우고 CDP로 붙는다
// (Playwright의 _electron.launch는 dev 서버와 함께 쓸 수 없다: electron-vite dev가 앱을 따로 띄워 단일 인스턴스 잠금에 걸린다)
const startApp = async () => {
  const dev = spawn('npx', ['electron-vite', 'dev', '--remoteDebuggingPort', String(CDP_PORT)], { cwd: ROOT, shell: true, stdio: 'ignore' });
  const stop = () => execFileSync('taskkill', ['/pid', String(dev.pid), '/t', '/f'], { stdio: 'ignore' });
  for (let i = 0; i < 120; i++) {
    if (dev.exitCode !== null) throw new Error('dev 앱이 바로 꺼졌어요. 실행 중인 미리내를 먼저 종료하세요(단일 인스턴스)');
    try {
      const browser = await chromium.connectOverCDP(`http://localhost:${CDP_PORT}`);
      const page = browser
        .contexts()[0]
        ?.pages()
        .find((p) => p.url().startsWith('http://localhost'));
      if (page) return { page, stop };
      await browser.close();
    } catch {
      // 아직 앱이 안 떴다
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  stop();
  throw new Error('dev 앱에 연결하지 못했어요');
};

const prepare = async (page) => {
  // 앞 클립이 바꾼 테마·미니뷰 등이 남지 않게 매번 비우고 시작한다 (dev 렌더러 localStorage라 실사용 앱과 무관)
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  // 실제 계정의 일정이 찍히거나 바뀌는 일이 없게, 가짜 서버가 안 붙었으면 녹화하지 않는다
  await page.waitForFunction(() => window.__fakeGoogle, undefined, { timeout: 15000 });
  // 창은 바탕화면에 부착된 채로 두고 뷰포트만 홈페이지 FeatureVideo 비율(1200:1032)로 맞춘다
  await page.setViewportSize(SIZE);
  // 일정이 들어오는 장면이 찍히지 않게, 일정이 뜬 뒤 공휴일·구독 캘린더까지 자리 잡을 시간을 더 준다
  await page.locator('[data-event]:visible').first().waitFor();
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const root = document.documentElement;
    // 투명 창이라 녹화에선 빈 곳이 검게 찍히므로 흰 배경을 깔고, dev에서만 뜨는 TanStack Query 개발 도구 버튼은 숨긴다
    root.style.background = '#fff';
    document.querySelectorAll('.tsqd-parent-container').forEach((el) => (el.style.display = 'none'));
    // 녹화엔 OS 커서가 안 찍혀서 페이지 안에 가짜 커서를 그린다
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.innerHTML =
      '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 3l0 16l4.5-4.2l3 6.2l2.6-1.2l-3-6.1l6.2-.2z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    Object.assign(cursor.style, { position: 'fixed', left: '0', top: '0', zIndex: '2147483647', pointerEvents: 'none', transform: 'translate(-50px,-50px)' });
    root.appendChild(cursor);
    addEventListener('mousemove', (e) => (cursor.style.transform = `translate(${e.clientX - 5}px,${e.clientY - 3}px)`), true);
  });
  await page.mouse.move(470, 600);
  await page.waitForTimeout(500);
};

const record = async (page, name) => {
  // webm은 영문 이름으로 둔다: Node 24(Windows)의 rmSync가 없는 한글 경로를 지우려 하면 프로세스가 죽는다
  const webm = join(OUT, 'recording.webm');
  try {
    await prepare(page);
    if (name === '창옮기기크기조절') await showAsWindow(page);
    await page.screencast.start({ path: webm, size: SIZE });
    await page.waitForTimeout(500);
    await CLIPS[name](driver(page), page);
    await page.screencast.stop();
    execFileSync('ffmpeg', [
      '-y',
      '-loglevel',
      'error',
      '-i',
      webm,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'veryslow',
      '-tune',
      'animation',
      '-crf',
      '32',
      // 처음부터 반복 재생만 하므로 키프레임을 드물게 둬 용량을 줄인다
      '-g',
      '300',
      '-movflags',
      '+faststart',
      '-an',
      join(OUT, `${name}.mp4`)
    ]);
    unlinkSync(webm);
    console.log(`✓ ${name}`);
  } catch (error) {
    await page.screencast.stop().catch(() => {});
    await page.screenshot({ path: join(OUT, `failed-${Date.now()}.png`) }).catch(() => {});
    console.error(`✗ ${name}: ${error.message}`);
    process.exitCode = 1;
  }
};

const args = process.argv.slice(2);
if (args.includes('--list')) {
  console.log(Object.keys(CLIPS).join('\n'));
} else {
  mkdirSync(OUT, { recursive: true });
  const unknown = args.filter((name) => !CLIPS[name]);
  if (unknown.length) throw new Error(`없는 클립: ${unknown.join(', ')}`);
  const { page, stop } = await startApp();
  try {
    await installFakeGoogle(page);
    for (const name of args.length ? args : Object.keys(CLIPS)) await record(page, name);
  } finally {
    stop();
  }
}
