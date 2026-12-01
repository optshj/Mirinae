# CLAUDE.md

## 핵심 전제

미리내는 창을 바탕화면 아이콘 레이어 **위**에 자식 창으로 붙이는 위젯형 캘린더다. `src/main/wallpaper.ts`가 `koffi`로 user32를 불러 창에 `WS_CHILD`를 주고 `Progman`(또는 `SHELLDLL_DefView`를 담은 `WorkerW`)의 자식으로 넣는다. 바탕화면의 일부라서 Win+D에도 남고 Win+D 토글도 깨지지 않는다. 입력은 OS가 직접 준다. 대신 창이 덮은 자리의 아이콘은 가려진다. 관련 코드: `src/main/index.ts`, `wallpaper.ts`, `windowBounds.ts`, `ipcHandler.ts`, `tray.ts`.

**타겟 플랫폼은 Windows와 macOS 둘 다다.** 지금 코드는 Windows에서만 동작하지만, macOS 지원은 "여유 되면"이 아니라 확정된 목표다. Windows 전용 하드코딩을 새로 추가할 땐 macOS 이식을 항상 염두에 둘 것 (아래 "macOS 지원 현황" 참고).

## 제약사항

1. **입력 검증은 실제 OS 입력으로** — CDP `Input.dispatchMouseEvent`나 페이지 안 `dispatchEvent`는 창 활성화·포커스 획득을 건너뛰는 가짜 검증이다. 바탕화면이 다른 창에 가려져 있으면 실제 입력도 닿지 않으니 Win+D로 띄운 뒤 확인한다(`.claude/qa/os-click.ps1`). 실제 경로는 PowerShell `SetCursorPos` + `mouse_event`/`keybd_event`로 확인한다.
2. **이미지/WebGL/플러그인 비활성** (`main/index.ts`의 `images:false` 등) — `<img>`/WebGL 안 뜸. 아이콘·그래픽은 SVG/CSS만.
3. **CSP가 인라인 스타일 차단** (`vite-plugin-csp-guard`) — Radix/cmdk류가 콘솔에 `Refused to apply inline style` 경고를 낼 수 있음(대체로 비치명적). 새 외부 API 호출 시 `electron.vite.config.ts`의 `connect-src`도 갱신할 것.
4. **키보드 포커스는 `wallpaper.ts`가 클릭 때 가져온다** — 자식 창이라 클릭해도 포커스가 따라오지 않는다. `input-event`(mouseDown)에서 바탕화면을 포그라운드로 만들고 `SetFocus`한다. 포커스 관련 문제는 여기부터 볼 것.
5. **창 이동·크기 조절은 OS가 한다** — 창은 시작할 때 한 번 붙이고 떼지 않는다. 헤더는 `-webkit-app-region: drag`(안의 버튼·제목은 `no-drag`)라 빈 곳을 끌면 OS가 옮기고, 가장자리 5px는 Chromium이 OS 크기 조절 영역으로 잡는다. 자식 창이어도 둘 다 동작한다. 놓으면 메인이 `moved`/`resized`에서 저장한다. 이 영역들은 비클라이언트라 렌더러에 마우스 이벤트(호버 포함)가 오지 않는다. 부착 중엔 좌표계가 가상 화면 원점 기준이라 창 bounds는 `mainWindow.setBounds`/`getBounds`로 직접 다루지 말고 항상 `windowBounds.ts`를 거칠 것 (변환·저장을 여기서 한다).
6. **Explorer 재시작** — 부모(`Progman`)가 사라지면 자식인 창도 같이 파괴될 수 있다. 미검증.

## macOS 지원 현황 (목표 확정, 구현은 아직)

- `wallpaper.ts`는 Windows가 아니면 아무것도 하지 않는다(`user32.dll`은 부착할 때만 불러온다). mac에선 앱이 일반 창으로 뜬다. mac용 부착 구현을 `attachWallpaper`의 플랫폼 분기에 넣어야 한다 (`koffi`는 mac도 지원하므로 Objective-C 런타임 호출로 같은 파일 구조를 유지할 수 있다).
- `electron-builder.json`에 mac 타겟이 없다.
