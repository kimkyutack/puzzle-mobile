# 길드 지도실 v109 검수

final result: passed

**Source / implementation evidence**

- 미가입: `output/design/guild-map-title-v106/concept.png`.
- 찾기·창설·가입 후: `output/design/guild-map-soft-blue-v108/find.png`, `create.png`, `joined.png`.
- 각 원본852×1846을390×844 CSS viewport/density1에 정규화했다. 실제 App390×844 브라우저 스크린샷과 같은 입력 안에 나란히 배치한 `output/verification/guild-map-v109/{entry,find,create,joined}-comparison-final.png`를 열어 비교했다. OS safe-area48px/22px, 실제 데이터/기존 푸터와 공용 네모 버튼 보존, 뒤로 화살표의 좌측 상단 배치는 명시적 제품 제약이다. 상단 safe-area에는 기기 UI를 합성하지 않았다.
- 확대 비교는 `header-detail.png`(화살표·간판·검색), `form-detail.png`(8문장·양식·창설 버튼). 실제 긴 이름/소개320×640은 `long-guild-final.png`. 최종4화면 모음은 `guild-pages-final.png`.

**Findings / comparison history**

1. 초기 `*-comparison-initial.png`: [P2] 목록 아이콘이 기존 grid track을 넘어 이름과 겹침, 헤더 문장과 live title 겹침, 창설 hero가 너무 작음, 선물함 버튼이 과도하게 넓음, 기본 화면에서 창설 버튼/대화 입력이 푸터에 걸림. 결과 blocked.
2. 목록을 명시적 flex로 정렬하고 전용 얕은 창설 hero를 제작했다. 간판/문장 간격, 공용 버튼의 고정 폭, 양식 세로 여백을 조정했다. 이미지 폭을 실제 content viewport에 제한해320px 가로 넘침을 제거했다. 기존 짝수 대화행의 padding/margin 간섭을 제거해3개의 예시 메시지와 입력이390px 기본 화면에 모두 들어온다. 긴 identity는 내용에 따라 배너가 늘어나고 이름/소개는 최대2줄로 표시한다.
3. 같은 상태/viewport로 다시 캡처한 최종4개 comparison 및 두 focused 비교를 열어 재검수했다. 미해결 P0/P1/P2 없음.

**Required fidelity surfaces**

- Fonts/typography: 기존 Jua/Lilita를 유지한다. heading/안내/필드/문장 caption/사용자 정보 계층, 한·영·일 줄바꿈을 확인했다. 시안의 재생성된 글꼴과 실제 공용 폰트의 glyph 차이는 보존 범위에 해당한다.
- Spacing/layout: 지도실→캐릭터/map→실제 목록/양식/탭/대화 구조를 비교했다. 찾기·창설의 뒤로는 upper-left44×44px이다. 고정 푸터 경계, 세로 스크롤,320/390/430/768px에서 가로 넘침을 검사했다. 긴 소개도 탭 위에서 끝난다.
- Colors/tokens: 미가입 입구만 밝은 민트, 나머지는 soft sky blue. navy 본문/금색 간판/초록·파랑 공용 버튼을 유지하며 꽃 장식·형광 본문을 추가하지 않는다.
- Image quality: 방/입구/찾기/창설/가입 후 캐릭터/간판/화살표를 실제 raster로 제작했다. 원본/프롬프트는 `packages/assets/guild-map-v109/source`, 투명 WebP는 runtime에 보존했다. 기존 길드 문장0–7/프로필/푸터 자산을 그대로 쓴다. CSS/SVG로 그림을 대체하지 않았다.
- Copy/content: title은 `길드`, 하위 제목/안내는 live 번역이다. API의 실제 길드명·인원·가입 조건·문장을 사용한다. 모의 샘플 인원/이름을 프로덕션에 넣지 않았다. 헤더 개인 레벨은 제거했다.

**Functional / preservation evidence**

- `functional.json`:20개 확인, 검색/오류 회복/가입 대기/가득 찬 길드/화살표/초안 유지/8문장 payload/대화/지원/관리/일반 멤버 권한/프로필. pageErrors0.
- `responsive-final.json`:4화면×5 viewport(320×568,320×640,390×844,430×932,768×1024),320px 영어·일본어 찾기/창설,level4 직접 진입 차단. 가로 넘침/푸터 겹침 없음. `final-check.json`에서 마지막4화면 및 긴 identity도 재검증했다.
- 같은 DOM에 새 skin만 on/off: footer390×93 픽셀 차이0; profile296×274 내부12px inset 차이0. 투명 모서리625픽셀은 뒤 배경에 따른 차이다.
- 타입 검사+production build 통과, 기존 i18n8건 통과, 변경 파일 diff check 통과. 기존 큰 bundle 안내는 남는다.

**Implementation checklist**

- [x] 미가입/찾기/창설/가입 후 지도실 연결 및 미가입만 mint.
- [x] 좌측 상단 arrow, live copy와 접근성 이름, 기존 routing/back/초안/API/gate 유지.
- [x] 기존 푸터·모달 보존, source/runtime·비교 이미지 보존.
- [x] 실제 App 브라우저 검수/재비교 및 빌드.

**Follow-up / limits**

P3: AI 참고 그림의 캐릭터 세부/아이콘 조형과 실제 원본 이미지에는 미세 차이가 있다. 기존 원본 폰트·문장·푸터·네모 공용 버튼 보존 요구를 우선했다. 운영 서버·실기기 WebView/키보드·native sync/deploy는 이번 검수 범위가 아니다. 세부 근거는 `docs/guild-map-v109.md`에 있다.

이전 작업 기록은 아래에 유지한다.

---

# 친구 페이지 1안 v102 검수

final result: passed

선택한 `output/design/friends-concepts-v101/concept-1.png`와 실제 App390×844를 정규화해 `output/verification/friends-sky-v102/first-comparison.png`에서 비교했다. 사용자의 명시적 변경인 헤더 레벨 제거와 기존 푸터·모달 보존을 함께 적용한다.

첫 비교의 P2: 꽃 장식과 제목 간격이 좁고, 친구 행 테두리가 시안보다 진했다. 꽃 라벨의 source nine-slice와 글자 여백을 보정하고, 옅은 전용 행 자산을 추가했다. 좁은 화면에서는 배경 상단의 정원 풍경을 유지한다. 보정 후 같은390×844 입력을 `final-comparison.png`, 명단 확대를 `detail-comparison.png`에서 다시 비교했다. 미해결 P0/P1/P2 없음.

- 글꼴: 기존 Jua/Lilita를 유지하고 이름·계수의 크기/굵기를 시안에 맞췄다. 긴 닉네임 말줄임과 한/영/일 문구 이탈을 확인했다.
- 간격/배치: header→4탭→단일 명단 패널, 요청의 세로2버튼, 친구3행 배치를 비교했다.320×568부터768×1024까지 실제 스크롤/푸터 경계를 검사했다.
- 색상: 밝은 azure 배경과 옅은 행, 기존 navy 글자·금색 장식 및 공용 초록/파랑 버튼을 사용한다. 크림색 본문이나 진한 파란 배경을 추가하지 않았다.
- 이미지: 배경/헤더/명단/라벨/행을 별도 원본 자산으로 제작하고 WebP로 내보냈다. raster nine-slice로 고정 모서리를 유지한다. 기존 아바타·푸터는 실제 앱 이미지를 유지한다.
- 내용: header 레벨 제거는 사용자 지정 변경이다. 실제 친구 정보/프로필/요청·하트/랭킹 기능을 유지한다. 모의 API는 검토 HTML에만 사용하며 운영 데이터 계약은 그대로다.
- 기능/보존:7개 크기·언어 조합×4탭, 수락/추가/하트/프로필/빈 목록/긴 목록/재시도 확인, pageErrors=[]. 같은 DOM에서 전용 CSS를 켜고 꺼 푸터 픽셀 차이0, 프로필 카드 내부 차이0을 확인했다. 반투명 모서리65픽셀은 뒤 배경색에 따른 정상 차이다.
- 검증: 빌드 및 변경 파일 diff check 통과. 실제 운영·네이티브 검증은 수행하지 않았다. 근거와 한계는 `docs/friends-sky-v102.md` 및 `output/verification/friends-sky-v102/verify.json`에 보존했다.

P3: AI가 다시 그린 아이콘/푸터와 실제 원본의 미세 조형 차이, 기존 글꼴의 glyph 차이는 공용 원본 보존 요구에 따라 유지한다. 각 참고이미지의 header 레벨이 남아 있는 부분은 원본 비교용이며 실제 header에는 없다.

이전 작업 기록은 아래에 유지한다.

---

# 열린 물길 v36 검수

final result: passed

## 현상과 수정

사용자 보고: 흙마개 위의 타일이 깨진 뒤 다른 타일들이 물길로 보충되고 다시 터짐. 전체 연쇄 후에야 길을 여는 규칙 순서가 원인이었습니다. 1.8 규칙은 타격 → 길 개방 → 보충 순서로 처리합니다. 타일 레이어에는 열린 칸 마스크도 적용했습니다. 기존 1.7 판의 재생 결과를 보존했습니다.

## 실제 시각 근거

- 기존 실제 게임의 화면·PNG·글꼴·색·레이아웃을 그대로 사용했습니다. 새 디자인 시안이나 임의의 UI 변경 없음.
- 390×844 브라우저 실제 App 50레벨에서 가로·세로 물길을 개방한 뒤 다음 교환/연쇄 중 빈 물길을 확인했습니다. `output/verification/water-v36/opened-path.png`, `second/contact-sheet.png`, `open-floor-preview.mp4`가 근거입니다.
- 바닥·수원·화단·발광 이펙트는 보이며, 일반 타일만 열린 물길에서 제외됩니다. 원본 타일은 타격 전에 사라지지 않고 제거 시점까지 표시됩니다.
- 마지막 물길 연결과 물 흐름 후 승리했습니다. 실제 화면 결과와 DOM의 연결 칸·타일 마스크를 함께 저장했습니다. 일반 판의 연쇄 후 잠금 해제도 확인했습니다.
- 초기 중첩 레이어 검사에서 진단 코드의 부모 참조 오류를 발견하고 수정 후 다시 확인했습니다. 수정 후 새 오류 없음. 수정 전 로그는 숨기거나 지우지 않고 별도 기록했습니다.

## 검증 범위

- 24개 변형의 모든 연쇄 프레임에서 열린 칸이 비어 있고, 개방 뒤 그 칸을 향한 보충/낙하 로그가 없는지 자동 검사했습니다. 기존 1.7 해시, 맵 seed·이동 횟수, 클립의 열린/닫힌 칸 알파 픽셀도 검증했습니다.
- 68개 파일 / 468개 자동 테스트, TypeScript, Worker dry-run, Release API 검증 통과. 네이티브 리소스 533개 해시 일치.
- 운영 배포 및 health의 1.8 협상 정보 확인. 실제 운영 사용자 데이터 변경 없음. 구 앱/기존 판에는 기존 규칙을 유지하므로 수정된 앱의 새 판부터 새 규칙을 사용합니다.
- 실물 Android/iOS FPS·접근성 인증은 별도 범위입니다.

이전 타격 검수는 `docs/design-qa-impact-v35.md`, 세부 내용은 `docs/water-floor-v36.ko.md`에 보존했습니다.

## 운영 콘솔 추가 검증

`/admin` 운영 콘솔과 게임 연동 검증은 [docs/design-qa-admin-console.md](docs/design-qa-admin-console.md)에 별도로 기록했습니다. 기존 퍼즐 디자인 검증 기록은 위에 보존합니다.

시작 아이템 무제한 시간 이벤트의 서버·실제 게임 화면 검증은 [docs/start-booster-rush.ko.md](docs/start-booster-rush.ko.md)에 기록했습니다.

잠금 아래 계단 낙하 수정과 전후 화면, 기존 판 호환성 및 새 맵 클리어 검증은 [docs/gravity-flow-v40.ko.md](docs/gravity-flow-v40.ko.md)에 기록했습니다.

초반 1~100레벨 난이도 완화의 범위와 실제 서버 데이터·화면 검증은 [docs/early-balance-v41.ko.md](docs/early-balance-v41.ko.md)에 기록했습니다.


## 2026-11-09 · 이벤트 UI v44

final result: passed

범위: 신규 이벤트 배너와 꽃빛축제 모달의 화면 구성 및 입장/재시도 흐름.

- 기존 화면과 변경 화면을 같은 390 × 844px 상태로 나란히 비교했다. 얇은 테두리/탭 바와 중첩 카드 대신 실제 꽃 프레임, 장소 이미지, 리본, 두루마리를 사용한다.
- 320px 영문 두 자리 목표, 390px 기본 상태, 540px 완료 상태에서 가로 넘침/누락 이미지가 없었다.
- 자동 입장, 이야기 전환, 복원 후 장식 표시, 배너 선택을 확인했다. 미지원 API/미확인 응답/20초 지연 후 재시도를 확인했다.
- 브라우저 데이터는 합성 상태다. 실기기 및 운영 계정의 실제 참여/보상 지급 검증은 포함하지 않는다.
- 웹 빌드, 관련 클라이언트/서버 테스트, Worker 패키징 검증 통과. 신규 이벤트 API를 운영에 배포하고 공개 기능 목록/상태 확인을 마쳤다.
- 증거: `output/verification/event-layout-v44/`. 상세: `docs/events-ui-v44.ko.md`.

## 2026-11-09 · 이벤트 아이콘 탭 v45

final result: passed

- 출석 선물을 첫 번째/기본 선택 탭으로 두고, 꽃빛축제와 구출 원정을 포함한 이벤트 아이콘을 가로로 배치했다. 320/390/540px에서 약 4.5개가 보인다.
- 선택한 이벤트 본문만 표시하고, 본문을 스크롤해도 아이콘 줄은 유지한다. 푸터 이벤트 재선택 및 페이지 재진입 시 출석으로 초기화한다.
- 실제 보상/플레이/재개 상태에 따라 빨간점을 표시한다. 출석 수령 후 점 제거와 완료/만료 조건을 확인했다.
- 이전 화면과 변경 후 출석/꽃빛축제 화면을 함께 비교했다. 본문 가로 넘침/누락 이미지 없음. 꽃빛축제 장면은 화면 폭에 맞고 구출 퍼즐은 전체 게임 영역에 표시된다.
- 웹 빌드 및 관련 31개 테스트 통과. 합성 브라우저 상태에서 검증했으며 실기기/운영 계정 검증, 서버 배포, 네이티브 동기화는 포함하지 않는다.
- 증거: `output/verification/event-tabs-v45/`. 상세: `docs/event-tabs-v45.ko.md`.

### 시즌 보상 알림 회귀 수정

- 출석을 포함한 전체 알림과 시즌 수령 가능 상태를 분리하고, 목표 미달 상태를 시즌 알림에서 제외했다.
- 합성 390×844px 브라우저에서 개인/길드 보상 모두 수령 시 점 없음, 마지막 보상 수령 즉시 점 제거, 목표 미달 시 점 없음을 확인했다. 출석 점은 독립적으로 유지됐다.
- TypeScript 검사와 관련 16개 테스트 통과. 상세와 화면 근거는 `docs/event-tabs-v45.ko.md`의 수정 기록에 보존했다.

## 2026-11-09 · 전체 메뉴 알림 v46

final result: passed

- 홈·푸터·이벤트 탭과 내부 수령 버튼의 수령/플레이 조건을 통일했다. 완료·만료·운영 중지, 가득 찬 하트, 미보유 프리미엄, 차단된 친구 요청, 정원이 가득 찬 길드 승인을 알림에서 제외했다.
- 실제 App을 사용하는 합성 390×844px 브라우저에서 완료 상태의 점 0개, 남은 콘텐츠 표시, 연속 보상 수령 후 제거, 친구/길드 처리, 공지/운영 보상 처리를 확인했다. 수령 전 지연 응답이 점을 다시 켜지 않음을 확인했다.
- 77개 관련 테스트, TypeScript/웹 빌드, Worker dry-run 통과. 운영 배포·네이티브 동기화·실기기 검사는 포함하지 않는다.
- 상세: `docs/attention-v46.ko.md`. 화면 및 상태 근거: `output/verification/attention-v46/`.

## 2026-11-09 · 구출 보상 및 원정 균형 v47

final result: passed

- 구출 성공 화면의 선물 이름·수량과 실제 수령 후 내역을 분명하게 표시했다. 5코스의 토끼 1마리도 함께 표시한다.
- 축제 제목은 원본 4:1 리본의 붉은 띠 중심에 정렬했다. 320px 영문/390px 한국어에서 넘침 없음.
- 난이도는 색상 5→6개, 흙마개 6→18개, 후반 통나무 6→12개로 단계적으로 구성했다. 재도전 배치 15개의 도구 없는 승리 기록을 검증했다. 기존 저장된 판은 유지한다.
- 합성 실제 컴포넌트 화면에서 보상/수령 내역 및 버튼 잘림 없음을 확인했다. 관련 49개 테스트, TypeScript/웹 빌드 및 Worker dry-run 통과. 배포·네이티브 동기화·실기기 검증은 포함하지 않는다.
- 상세: `docs/expedition-v47.ko.md`. 화면 및 상태 근거: `output/verification/expedition-v47/`.

## 2026-11-09 · 동물 구출 원정 일반전 화면 통일 v48

final result: passed

- Source visual truth: 일반전 `apps/client/src/App.tsx`, `PlayHud.tsx`, 공유 게임 CSS와 원본 PNG 자산. 동일 상태의 실제 일반전 HUD 캡처 `output/verification/expedition-header-v48/main-hud-reference.png` (390×164px). 최초 문제 화면은 사용자 첨부 `스크린샷 2026-11-09 오후 1.46.50.png` 및 `before-390.png`에 보존했다.
- 최종 구현: `normal-layout-390.png` (390×844px), `normal-layout-320.png` (320×658px), `normal-layout-540.png` (540×900px), `normal-victory-320.png`. 실제 CSS viewport와 캡처 픽셀 크기가 같고 devicePixelRatio=1, 확대/밀도 보정 없음. 최종 540px 상태의 근거는 `browser-proof.json`, 영문 표시도 200px 레벨판 내부 넘침 없음을 확인했다.
- 비교 이력: (1) 평평한 파란 막대와 작은 토끼/왼쪽 제목은 P1, blocked. (2) 별도 초상·번호 프레임은 일반전과 불필요하게 다른 구성이라는 사용자 피드백으로 폐기, blocked. (3) 공용 HUD만 재사용한 중간 구현은 별도 이벤트 표시 줄·X·배경·하단 배치가 남아 P1, blocked. (4) 전용 헤더/안내/통계 레이아웃을 제거하고 일반전의 전체 화면 구조·배경·HUD·레벨판 위치·푸터 및 결과 모달을 사용, passed.
- Full-view comparison: 최종 전체 화면을 일반전 구성에 맞춰 확인했다. 레벨판에 `동물 구출 원정 3`을 표시하며 플레이 중 상단 X는 없다. 나가기는 하단 설정에 배치했다. 이벤트 이름의 길이에 따른 레벨판 너비(200px)와 도구 미사용 규칙에 따른 슬롯 비활성화는 의도한 차이다.
- Focused comparison: `main-hud-reference.png`와 최종 `final-event-header.png` (각390×164px)를 같은 비교 입력에 함께 열었다. 목표판/루미/이동판의 자산·배치·크기 일치. 전체 화면은 `normal-layout-390.png`로 추가 확인했다.
- 필수 표면: 글꼴 Jua/Lilita One 및 계층은 본편 컴포넌트 그대로. 간격/정렬은 공유 board-area/play-footer CSS 그대로. 색/그림자는 본편 PNG 그대로. 이미지 모서리·비율 유지 및 깨진 이미지 0개. 문구는 레벨판의 이벤트명/실제 코스 번호 및 기존 보상 이름·수량으로 제한했다.
- 실제 인터랙션: 설정 열기와 입력 잠금, 계속 플레이, 진행 보관하고 나가기, 같은 코스 재개, 5코스 승리 모달에서 선물 수령 및 수령 내역 확인. 모든 API는 합성 계정으로 격리됐으며 운영 계정/재화는 변경하지 않았다.
- 콘솔 검토: 보드 종료 시 PixiJS textureSource/textureSampler 해제 경고가 관찰됐다. 이미지 누락·동작 차단은 관찰되지 않았으며 기존 렌더러 해제 경고는 별도 정리 대상으로 기록했다.
- 검증: TypeScript/웹 빌드 및 diff 검사 통과. 실기기/네이티브 동기화/운영 배포는 실행하지 않았다. 상세: `docs/expedition-layout-v48.ko.md`.

## 2026-11-09 · 강아지 원정과 이벤트 운영 v49

final result: passed

- 일반전 공용 배경·HUD·보드·레벨판을 유지하고 원정 하단을 재시도/나가기 두 버튼으로 변경했다. `play-320.png`, `play-390.png`, `play-540-en.png`에서 버튼 높이가 각각 56px로 같고 영역 넘침이 없음을 확인했다.
- 강아지 목표 아이콘과 보드 동물, imagegen으로 편집한 안내 포스터, 10단계 완료 보상 및 수령 내역을 확인했다. 일반전 토끼는 별도 기본값으로 유지한다. `final-reward-320.png`, `dog-receipt-320.png`, `menu-390.png`에 근거가 있다.
- 새 단계/재시도만 차감, 이어하기 무료, 소진 시 시작 비활성화와 빨간점 제거를 실제 컴포넌트 합성 API 화면으로 확인했다. KST 자정과 실제 서버 트랜잭션의 동시 요청/지급은 테스트로 별도 확인했다.
- 운영 콘솔은 기존 카드/폼/검토창/권한 체계를 재사용했다. `admin-events-default.png`에서 기본 3회·레벨20·10단계를 확인했고, `admin-browser-proof.json`에는 입력한 KST 일정의 UTC 값과 수정된 횟수 저장 및 조회 권한 차단을 기록했다. 처음 날짜 입력의 저장 누락을 발견해 네이티브 날짜 입력의 input 이벤트 처리를 보완하고 재검증했다.
- 폰트와 PNG 프레임은 기존 Jua/Lilita One 및 같은 이미지 자산을 사용한다. 안내 그림은 기존 루미/숲 구도에 참조 웰시코기를 적용했다. 이미지 누락 및 새 콘솔 오류 없음. 브라우저 검사는 밀도1의 320×658, 390×844, 540×900 CSS px이며 관리자 화면은 1280px 폭 전체 캡처다.
- 106개 테스트, TypeScript/웹/관리자 빌드와 Worker 드라이런 통과. 운영 배포·네이티브 동기화·실기기 검증은 포함하지 않는다. 상세: `docs/expedition-v49.ko.md`. 증거: `output/verification/expedition-v49/`.

## v50 동물 구출 원정 전용 보상과 운영 회차 (2026-11-09)

- 판다·여우·레서판다 투명 원화 48프레임과 공통 구출 포스터 신규 제작. 상점 판매를 제외하고 완주 보상으로만 지급.
- 운영 콘솔에 회차 ID·구출 동물 선택. 회차별 10단계, 이전 시도·보상 동물 고정, 회차 전체에서 하루 도전 사용량 공유.
- 기존 토끼·강아지 보상 보존. 구버전 앱에는 정원 응답 원화만 대체하고 정식 소유권은 유지.
- 11개 파일 111개 테스트 통과. 실제 SQLite 보상/중복/이전 회차 검증 및 관리자 인증·감사 API 저장 포함.
- 320/390/540px 격리 브라우저: 판다 목표·보드, 여우 완주 수량과 수령 후 빨간점 제거, 횟수 소진 후 이전 판다 이어하기, 영문 레서판다, 실제 정원 보행·수면·기지개, 운영 회차 변경 저장 확인. 최종 WebP 이미지 누락 0, 브라우저 오류 0.
- 타입 검사, 클라이언트·운영 콘솔 빌드, Worker production dry-run 통과. 기존 큰 청크 경고는 유지. 운영 배포·네이티브 동기화·앱 아카이브는 하지 않음.
- 근거: `output/verification/expedition-v50/{tests.log,client-build.log,admin-build.log,worker-dry-run.log,browser-proof.json,animals-garden-540.png}`.

## v51 홈 아이콘·실제 정원 꽃빛축제·카메라 전체 보기 (2026-11-09)

- 미션은 체크리스트·연필 원화, 순위는 금색 트로피 원화로 교체. 루미의 기록용 편지와 구별.
- 이벤트 전용 축제 광장을 제거하고 실제 정원 모델을 표시. 단계마다 아치 1·화단 4·분수 1·벤치 1·가로등 2개를 영구 지급하고 빈자리에 설치. 공간 부족 시 보관함 유지, 기존 이동/보관/배치 보존.
- 원래 분수 지급 ID를 보존하고 완료한 이전 단계의 누락 장식도 보충. 코인·도구·꽃잎 목표 유지.
- 공유 카메라 최소 배율 0.04, 홈·꾸미기 전체 보기. 320px에서 이벤트 아이콘이 버튼 입력을 가로채던 문제를 발견해 버튼을 중앙으로 이동하고 높이·문구 줄바꿈 고정.
- 12개 파일 128개 테스트 통과. 실제 SQLite/Worker 라우트로 설치 저장·중복/롤백·구버전 원화 대체 확인. 타입 검사·웹 빌드·운영 Worker dry-run 통과. 큰 청크 경고는 기존대로 유지.
- 격리 브라우저에서 320/390/540px 홈, 꾸미기, 실제 축제 정원, 보상 설치 후 홈의 동일 인스턴스/좌표/축제 변형 유지, 영문 완료 화면 검증. 새 축제 장식 9개, 이미지 누락 0, 브라우저 오류 0, 가로 넘침 없음, 완료 후 축제 빨간점 없음.
- 근거: `output/verification/garden-v51/{tests.log,typecheck.log,client-build.log,worker-dry-run.log,browser-proof.json}`와 해당 폴더의 스크린샷.
- 변경은 로컬 코드·원화에 반영. 운영 서버 배포·네이티브 동기화·앱 아카이브는 하지 않음.

### v51 후속 운영 배포 (2026-11-09 17:18 한국 시간)

사용자 요청으로 API·운영 콘솔 배포 완료. 버전 `9699522b-d9d6-4868-bf4a-e3041a7944a4`, 트래픽 100%. D1 미적용 마이그레이션 없음. 직전 타입 검사·관련 75개 테스트 통과. 공개 API 정상, 콘솔 파일 해시 일치, 비인증 관리 API 401 확인. 사용자 보상 변경 없는 읽기 전용 확인. 앱 빌드·네이티브 동기화 없음. 근거: `output/verification/garden-v51/production-verification.json`.

## 2026-11-17 · 레벨 시작 모달 1안

final result: passed

- 시안 원본은 `/Users/kimkyutack/.codex/generated_images/01a19a0c-6a0f-7292-88a9-af1911f52d1b/exec-9f3e67e6-d9a8-4fc9-b2bc-6ae3d89996b1.png`의 852×1846px 이미지다. 원본을 390×844px로 맞춘 뒤, 동일한 밀도 1의 실제 앱 캡처 `output/verification/start-level-modal/level-100-390.jpg`와 `comparison-390.png`에서 레벨 100 기본 상태를 비교했다.
- 보라색·금색 프레임, 하늘색 목표판, 초록 버튼을 시안에서 재제작했다. 토끼·길·집과 도구 아이콘은 게임 원화를 사용했다. 제목은 중앙, 목표와 그림 안내는 한 카드, 시작 도구는 한 줄, 플레이와 하트는 하단에 배치했다. 본문은 Jua와 기존 숫자 글꼴을 사용했다. 비교에서 목표 라벨의 공용 제목 여백을 발견해 보정했고, 최종 목표판은 300×181px이다.
- 390×844 및 320×568에서 스크롤 영역과 본문 높이가 일치한다. 영문 레벨 43의 다중 목표와 강화 무지개등, 일본어 레벨 170 물길 안내, 한국어 레벨 5946의 다중 목표를 320×568에서 확인했다. 화면의 목표 수량은 각 레벨 데이터에서 가져온다.
- 정원 홈에서 모달을 열고, 시간표 열기·닫기, 도구 선택, 꽃폭탄을 적용한 레벨 100 진입, 모달 닫기를 격리된 합성 계정으로 확인했다. 무제한 시간에는 세 도구 모두 ∞를 표시하고 시간표에 카운트다운이 보인다. 시간표를 열어도 플레이 버튼 위치가 유지된다. 보이는 모달 이미지 누락과 브라우저 콘솔 오류는 없었다. 측정 근거는 `output/verification/start-level-modal/browser-proof.json`에 있다.
- TypeScript, 클라이언트 빌드, 관련 테스트 28개가 통과했다. 전체 번역 검사에는 기존 `GardenGameMenu.tsx`의 `골드` 항목 누락 1건이 남아 있다. 검수 범위는 로컬 웹이다.

## 2026-11-20 · 이벤트 디자인 v62

final result: blocked

선택된 동물 구출 원정·도토리 핀볼·온실 물길 시안과 나머지 절제된 v3 이벤트 콘텐츠를 로컬 코드에 반영했다. 실제 보상/게임 규칙/기존 이벤트 헤더·탭·하단 메뉴는 보존했다. 390px 화면과 일부 320/430px 반응형, 나가기/시작/핀볼 발사/관 회전/출석/카드/패스 페이지를 격리된 합성 fixture에서 확인했다. 타입 검사·클라이언트 빌드·관련 53개 테스트와 diff 공백 검사는 통과했다.

마지막 작은 CSS·관 텍스처 여백 보정 이후 신규 캡처가 브라우저 연결 오류로 중단됐다. Chrome 앱 전체 접근 대안은 무관한 로그인 탭 노출 가능성으로 자동 승인 검토가 거절했으며 우회하지 않았다. 따라서 최종 픽셀 검수 통과나 운영/네이티브 검증 완료를 주장하지 않는다. 상세 근거와 잔여 게이트: [이벤트 디자인 검수](docs/design-qa-event-design-v62.md). 운영 배포·네이티브 동기화 없음.

## 2026-11-20 · 7일 출석선물 v63 재현 보정

final result: passed

출석선물 콘텐츠만 선택된 v3 시안과 재비교해 봉투 원화/날짜 라벨/수령 체크/7일차/하단 보상판과 버튼을 보정했다. 우리 잎사귀 코인 아이콘과 기존 망치·보상 수량·수령 handler 유지. 최종390px 한국어 캡처, 320px 수령 완료 상태와 영문390px 배치 확인. 시안/실제 동일 폭 전체 비교와 봉투/보상판 확대 비교 후 통과. 타입 검사·빌드·관련20개 테스트 및 공백 검사 통과. 이 결과는 출석선물에 한정하며 다른 이벤트의 앞선 검수 상태를 변경하지 않는다.

상세: [출석선물 v63 검수](docs/design-qa-attendance-v63.md). 최종 비교: `output/playwright/attendance-comparison/17-reference-final-aligned.jpg`. 로컬 반영, 운영/네이티브 미반영.

## 2026-11-20 · 꽃빛축제 v64 및 이벤트 본문 전체 채움

final result: passed

꽃빛축제를 선택 시안의 큰 화단/꽃잎 진행판/3보상 카드/초록 버튼으로 보정했다. 우리 코인과 실제5단계 보상·장식·복원 handler 유지. 사용자14:46 스크린샷 지시에 따라 일곱 이벤트 탭의 바깥 여백과 둥근 외곽을 제거하고 본문 배경을 하단 메뉴까지 채웠다.402×874 및320×694에서 꽃빛 장면/본문 경계 일치와 불필요한 스크롤 없음 확인. 출석선물 전체 채움과 나머지5탭도 직접 캡처·검토했다. 타입 검사·빌드·관련49개 테스트·공백 검사 통과. 상세: [꽃빛축제/전체 채움 검수](docs/design-qa-flowerlight-v64.md). 비교: `output/playwright/flowerlight-v64/full-bleed-before-after.jpg`. 로컬 반영, 운영/네이티브 미반영.

## 2026-11-20 · 시즌 이벤트·도구 축제 v65

final result: passed

선택 시안의 공중 정원2곳/진행·보상판, 작업실 도구판2×2/5단계 선물을 새 원화로 구성했다. 실제 우리 코인·도구 이름/아이콘·목표·수량·수령 처리와 본문 전체 채움을 유지. 제목/보상판 색, 노란 게이지 및 네 트랙 좌표, 영문 도구명/시간/길드 참여 문구를 반복 비교해 보정했다.402px 기본 상태,320px 영문/미가입/전체 완료/준비 중, 실제 컴포넌트의 합성 수령/시작/다음 단계 전환을 확인했다. 타입 검사·빌드·관련37개 테스트·공백 검사 통과. 범위는 두 이벤트 탭, 로컬 웹이다.

상세: [시즌·도구 축제 v65 검수](docs/design-qa-season-tools-v65.md). 전체 비교: `output/playwright/season-tools-v65/reference-implementation.jpg`. 운영/네이티브 미반영.

## 2026-11-20 · 시즌·도구 축제 시안 상세 보정 v66

final result: passed

15:32 사용자 상세 시안에 맞춰 v65의 보상/잠금/문구 차이를 수정했다. 시즌 개인200코인·길드 로켓2/복원3, 도구1/3/5단계 보상을 표시와 실제 지급에 함께 적용. 2/4단계 은색 자물쇠, 도달 후 해제, 시즌 잎사귀/짙은 초록 게이지, × 표기/다음 목표 문구, 추가 사각 outline 제거.367px 동일 폭 상세 비교,402/320px 실화면 및 수령/다음 단계 전환 확인. 빌드·타입 검사·관련47테스트·공백 검사 통과. [상세 검수](docs/design-qa-season-tools-v66.md). 로컬 반영, 운영/네이티브 미반영.

## 2026-11-20 · 시즌 클리어 목표 명확화 v67

final result: passed

씨앗 수집으로 오해하지 않도록 시즌 진행 아이콘을 기존 레벨 완료 퍼즐/체크 원화로 교체하고 제목을 “새 레벨 클리어”, “길드 합산 클리어”, 하단 조건을 “목표 10레벨/30레벨”로 변경했다. 조건/보상/서버 집계는 그대로다.320px 한국어·영문 문구 가로 넘침 없음, 아이콘/수치가 게이지 내부에 위치함과402px 실제 화면 확인. 초기 교체 시 아이콘의 static 배치로 수치가 가려진 현상은 absolute 선택자를 바로잡아 해결하고 재캡처했다. 타입 검사·빌드·공백 검사 통과, 새 브라우저 오류0. 증거: `output/playwright/season-clarity-v67/season-402.jpg`, `season-320.jpg`, `season-en-320.jpg`. 로컬 반영, 운영/네이티브 미반영.

## 2026-11-20 · 도구 축제 시간 칩·참여 상태 v68

final result: passed

작게 겹친 시간 문자열을 기존 금색 raster capsule과 큰 숫자로 분리했다. 시작 전에는 “시작 전 · 30분 도전”/“축제 시작하기”, 활성화 후에는 “진행 중 · mm:ss”/“퍼즐로 이동”, 종료/완료에는 해당 상태를 표시한다. 기존 별도 도구 모달의 버튼 문구도 일치시켰다. 시작 API와 서버의 시작 전/종료 후 집계 차단 규칙은 변경하지 않았다. 검수 fixture는 기본 미시작 상태로 열리고 클릭 시각부터30분을 센다.

402px에서 시작 클릭 후30:00 및 진행 중/버튼 전환, 카운트다운과 레벨 시작 경로 이동을 확인했다.320px 영문에서도 시작 전/진행 중 칩·버튼이 정상 표시되고 가로 넘침 없음(clock client/scroll205/205, panel320/320·454/454)을 확인했다. 초기 cream frame 구현은 span 선택자가 배경까지 상대 배치해 망가졌으므로 제거하고 실제 금색 capsule 이미지로 보정한 뒤 재캡처했다. 최종 이미지: `output/playwright/festival-timer-v68/before-start-402.jpg`, `active-402.jpg`, `before-start-en-320.jpg`, `active-en-320.jpg`. 새 브라우저 오류/경고0. 타입 검사/빌드·관련32테스트·공백 검사 통과. 로컬 반영, 운영/네이티브 미반영.

## 2026-11-20 · 두 본문 제목판 제거 및 배경 버튼 분리 v70

final result: passed

사용자 요청대로 도구/시즌 본문의 h2와 원화의 제목판을 제거했다. 시즌은 하단 플레이 DOM 버튼과 원화의 초록 버튼도 제거. 후속 확인에서 사용자는 도구 축제의 배경 버튼만 제거하고 실제 시작 버튼 유지로 확정했다. 따라서 도구 배경도 버튼이 없는 새 원화로 만들고 기존 게임 Button(data-frame=button_play)을 별도로 유지했다. 생성 원본과 이전 원화는 보존했다.

실제 로컬 브라우저에서 두 본문 제목 수0, 시즌 하단 action 수0, 표시 이미지 누락0을 확인했다. 도구 시작 버튼 클릭→진행 중30:00 전환 확인. 이전 보상함 보정도 다시 측정해5단계 칸 x299.89–389.13 내부에 코인/무지개등/수량 네 요소가 모두 들어옴을 확인했다. 최종 화면은 `output/playwright/event-header-removal-v70/tools-402.jpg`, `season-402.jpg`(각402×874), 비교 묶음 `implemented-pages.jpg`. 이 두 캡처는 직접 열어 검토했다. 후속 부가 라벨 검수 도중 브라우저 캡처 배율이 변동했고 마지막 기본 창 복귀는 CDP 시간 초과로 확인하지 못했으므로, 해당 부가 캡처와 브라우저가 열려 있다는 주장은 납품 근거에서 제외한다. 타입 검사/빌드·공백 검사 통과. 운영 배포/네이티브 동기화 미실행.


## 2026-11-20 · 이벤트 타이머·보상 우편·홈 무제한 v71

final result: passed (local web scope)

도구/시즌 시간 칩을 위로 옮기고, 무제한/보상 원화를 게임 아이콘·실제 데이터·게임 버튼과 조합했다. 후속 요청대로 아이템 무제한은 이벤트 탭/홈 배너에서 제거하고 홈 우측 아이콘→닫기/플레이 가능한 모달로 변경. 활성 노란 ‘남은 시간’/대기 파란 ‘시작까지’ 칩은 초 단위 갱신하며 기존 KST 일정 규칙 유지. 402px 한국어 활성 홈/모달,320px 영어 대기 홈/모달,320px 한국어 패키지 포함5버튼 배치와 탭 제거를 실제 브라우저로 확인. 작은 화면의 선물함 겹침은 최종 보상판과22px 간격을 확보해 수정했다. 보상 단건/모두 받기 합계·재시도는 별도 테스트와 합성 API로 확인. TypeScript 포함 빌드·관련28테스트·공백 검사 통과. [상세 검수와 최종 근거](docs/design-qa-event-extras-v71.md). 로컬 반영, 운영/네이티브 미반영.


## 2026-11-20 · 보물 카드 본문 v72

final result: passed (local web presentation scope)

선택 시안의 청록색 felt 카드판/금테 파란 카드12장/진행·보상판을 새 원화와 기존 게임 아이콘·Button으로 구현했다. 보상은 예시300이 아닌 현재 서버의25코인+무작위 도구1개와 실제 완료 응답을 표시한다. 기존 카드 규칙·저장·완료 흐름 유지. 원본과1쌍/남은10회 상태를 나란히 비교하고 주황 프레임·안내 대비/위치·320px 영문 하단 겹침을 수정 후 재캡처했다. 402px 한국어 초기/성공/실패,320px 영문 진행/도전 소진 상태와 Enter 버튼 활성화 기반 게임 흐름 확인. mouse dispatch 도구 시간 초과가 있어 실물 터치 확인으로 주장하지 않는다. TypeScript 포함 빌드·관련25테스트·공백 검사 통과. [상세 검수와 근거](docs/design-qa-treasure-v72.md). 로컬 반영, 운영/네이티브 미반영.


## 2026-11-20 · 이벤트별 헤더 v73

final result: passed (local web scope)

현재 이벤트6메뉴의 본문을 참조해 각각 정원/꽃밭/청록 카드판/작업실/하늘 정원/우편 정원 헤더를 새로 생성하고, 실제 렌더된 선택 패널에 맞춰 한 장만 표시하도록 연결했다. 제목·탭·본문·하단 메뉴와 게임/보상 동작 유지. 생성 원화와 실제 헤더, 같은 상태의 이전/이후 보물 카드,6페이지 헤더+본문 상단을 나란히 열어 비교했다. 402px/320px에서6메뉴 실제 클릭마다 표시 ID 일치/visible1 확인, 본문 시작 위치 동일,320px 가로 넘침0. 영문 시즌/키보드 Home 전환/6이미지 사전 로드도 확인. TypeScript 포함 빌드·관련14테스트·공백 검사 통과. [상세 검수·근거](docs/design-qa-event-headers-v73.md). 로컬 반영, 운영/네이티브 미반영.

## 2026-11-20 · 이벤트 시안 대조·공통 버튼 보정 v74

final result: passed (local web presentation scope)

동물 원정/핀볼/온실/패스/이벤트 보상을 실제 실행 전후 캡처하고 선택 원본과 나란히 비교했다. 원정 깃발·표지판/보상판, 핀볼 보너스·별 겹침, 온실5종 화분 선반, 패스5행 보상책과 프리미엄 장면, 그룹 우편/고정 요약을 보정했다. 실제 게임 단계와 서버 보상 수량은 유지했다. 꽃빛/도구/보물/우편 주 버튼은390px에서273×54.59px, 본문 하단7.8px로 통일했다. 패스 실제 단건/배치 수령 후 선택 이동, 프리미엄 복귀·보유 길드선물 모달, 온실 회전12→11/화분0→2, 우편 수령 합계,320px 영문 노출을 확인했다. TypeScript 포함 빌드·관련30테스트·공백 검사 통과. [상세 대조와 근거](docs/design-qa-event-refinement-v74.md). 운영/실물 결제/네이티브 검수·배포 미실행.


## 2026-11-21 · 홈 커맨드 도크와 정원 v75

final result: passed (local web scope)

사용자가 선택한 최신3안의 아이보리 하단 도크를 실제 홈에 적용했다. 좌우 메뉴를 하단 아이콘 행으로 모으고, 라임/코랄 버튼·노란 연승 캡슐·선택 홈 탭을 새 래스터로 제작했다. 정원은 밝은 잔디/판석과 홈 시야를 적용하되 저장 배치·확장·충돌/주민 모델은 유지했다. 최초 카메라 초점, 남아 있던 파란 라벨, 번역·버튼 코너·중복 여백을 수정한 뒤 선택 원본과 최종 전체/하단 확대를 나란히 비교했다. 390/320px, 한·영·일에서 메뉴 넘침/타이머 잘림0·터치44px 이상. 메뉴/주간 페이지/게임 시작과 정원 드래그·확대·회전 저장, 브라우저 pageerror0을 확인했다. 타입 포함 빌드·관련90테스트·공백 검사 통과. [검수와 원화·프롬프트 기록](docs/design-qa-home-command-v75.md). 로컬 반영, 운영/실기기/네이티브 미반영.

## 2026-11-21 · 홈 아이콘·글자·표시 크기 v76

final result: passed

선택한 최신3안 원본(853×1844)을390×844로 정규화해 실제 화면과 전체/하단 확대/헤더를 같은 이미지 안에서 비교했다. 투명 래스터 아이콘16종을 제작하고 캡션과 버튼의 글자 크기·굵기·윤곽선·간격을 조정했다. 기존 글꼴 Jua/Lilita One으로 시안 표현을 맞췄으며 시안의 동일 원본 폰트라는 의미는 아니다. 재생 화살표, 활성 홈 흰 글자, 작은 화면 줄바꿈과 번역 라벨 겹침을 수정한 뒤 재촬영했다. 실제 사용자 조경/아바타·잠금·보상·캠페인 상태 유지. 원본 `output/verification/home-command-dock/selected-target.png`, 구현 `output/playwright/home-icons-v76-390-ko.png`, 동시 비교 `output/verification/home-command-icons-v76/selected-vs-final-full.png`와 `selected-vs-final-dock.png`.390×844/320×640 DPR1 한·영·일, 메뉴·패키지·행사 글자 넘침 없음·이미지 로드·게임 시작/메뉴 동작·pageerror0 확인. 타입 포함 빌드와 관련90테스트 통과. [상세 검수](docs/design-qa-home-icons-v76.md). 로컬 웹 범위이며 운영/네이티브 미반영.

## 2026-11-21 · 선택 3안 정원 타일·오브젝트 비율 v77

final result: passed

선택 원본853×1844를390×844로 정규화하고 실제 App/WorldMap의390×844·320×640 DPR1 화면과 비교했다. 새 잔디·사각 포장석·가로등/나무/흰 울타리 정면·후면8개 래스터를 적용했다. 참조 약62px 잔디 간격을64px로 맞추고 분수138px/온실129px/가로등 높이42px, 동물과 사람의 실루엣을 각각 조정했다. 잔디 경계 소실→과한 대비, 좁은 소품 확대, 지도 모서리 빈 영역과 마지막 온실/사람 크기 차이를 보정한 뒤 다시 검수했다. 원본 `output/verification/home-command-dock/selected-target.png`, 구현 `output/playwright/garden-v77-390.png`, 전체 동시 비교 `output/verification/garden-reference-v77/comparison-final-full.png`, 확대 `comparison-final-garden.png`, 잔디·분수·온실 세부 비교도 확인했다. 오브젝트47종/테마50개/200방향을 실제 아트로 렌더링했다. 동물8종·사람4종, 동물 이동/편집/미리보기 크기·4방향·fixture 저장, 지도 드래그/축소·배치/재고 보존·pageerror0 확인. 타입 포함 빌드·관련60테스트 통과. [상세 검수·원화 기록](docs/design-qa-garden-reference-v77.md). 저장 조경은 유지하며 로컬 웹 범위, 운영/네이티브 미반영.

## 2026-11-21 · 원본 분리 대조·홈 CSS·조경 상점 v78

final result: passed

원본853×1844를390×844로 정규화하고 UI를2배 픽셀로 직접 분리했다. 원본 잔디·낡은 판석을 추출해 색/질감의 재생성 차이를 없앴고 길의 직선·회전·교차를 연결했다. 버튼·메뉴/하단/헤더 아이콘·캡슐·구분선·여백을 원본과 전체/하단/버튼/아이콘/타일별로 동시 비교했다. 타이머/상점 상태·실제 연승 아이템·잠금·네이티브 안전 영역은 제품 상태를 따른다. 버튼 표면 접합선·문자 잔상과 레벨 숫자 글꼴,320px 메뉴 폭을 발견해 보정한 뒤 재촬영했다. 구현 `output/playwright/home-v78-final-390-ko.png`, 비교 `output/verification/home-refinement-v78/comparison-full.png`, `comparison-dock.png`, `comparison-buttons.png`, `comparison-icons.png`, `comparison-terrain.png`. 390×844/320×640 DPR1 한·영·일에서 이미지 로드/메뉴/문구 넘침 없음. 한정 패키지 원화 SHA 보존, 연쇄 전용 원화/모달 연결 확인. 조경7종을 실제 상점에 추가했으며 SQLite Worker API로 수량2·중복 요청·금액 검증·회전 배치·조회·구버전32종 호환을 확인했다. 브라우저 단일 구매2,400 차감과4방향/배치 저장, 최종 pageerror0. 타입 포함 빌드와 관련120테스트 통과. [상세 검수·가격·추출 근거](docs/design-qa-home-refinement-v78.md). 원본 CSS 파일은 제공되지 않았으므로 이미지 기준 시각 재현이며 로컬 반영, 운영/네이티브 미반영.

## 홈 CSS 원본 재대조 v80 — 2026-11-22

final result: passed

- 이번 source visual truth: `.codex-attachments/90db5d70-adcc-44ad-a141-90b6f980908d/19029360-c98f-4e02-b0cc-60e722dc2e25/14446.png` (796×844)의 왼쪽390×844. 분리 기준은 `output/verification/home-fidelity-v80/target.png`다.
- 실제 구현 캡처: `output/playwright/home-v80-final.png`, 390×844 CSS px/DPR1. 원화 자산 추출만780×1688의2배 픽셀을 사용했다.
- 상태: 실제 App, 격리 API fixture, 레벨107/연승3단계, native safe48/22. 실제 잠금·보상4개·축제 시간·알림과 정원 배치는 유지한다. 시안 숫자를 실제 모델에 덮어쓰지 않았다.
- 전체 비교: `output/verification/home-fidelity-v80/comparison-full.png`. 확대 비교는 같은 디렉터리의 `comparison-dock.png`, `comparison-chips.png`, `comparison-footer.png`, `comparison-buttons.png`다.
- 이전 P1/P2: 공통 CSS의 부모98px/푸터93px 충돌, 두 패널 사이의 둥근 틈, FrameFace 인라인 테두리, 잘못 적용된 레벨 글꼴, 도구 축제 크롭의 배경/글자 잔여물, 각진 홈 탭, 큰 이벤트 띠. Pass1→Pass2→Pass3→최종 캡처를 대조해 각각 수정했다.
- 최종 y751/h93 푸터와 x7/y547/w222/h36 연승 선물, x292/y545/w92/h40 도구 축제. 버튼193/174px·간격5px. 레벨 글자 픽셀 경계는 시안/구현 모두 x48..145/y689..711이다.
- 필수5표면 확인: Jua/Lilita 적용·크기/굵기/줄바꿈, 배치·모서리·여백, 원본 색/재질·부드러운 그림자, 크롭/매팅/아이콘 선명도, 실제 라벨·동적 상태 내용.
- 320~768px와 한·영·일7가지 화면/상태에서 잘림/넘침 없음. 연승 선물·도구 축제·레벨 모달 열기/닫기 확인. 최종 pageerror0. 관련55테스트 및 빌드 통과.
- P3: 생성된 시안 글자의 가장자리 안티앨리어싱·농도에는 약1px 차이가 남는다. 원본 CSS/폰트 메타데이터는 없다. 현재 수정할 P0/P1/P2는 없다.
- 상세 기록: `docs/design-qa-home-fidelity-v80.md`. 근거: `output/verification/home-fidelity-v80/verification.json`.
- 운영 배포·네이티브 동기화·실기기 검수는 하지 않았다.

## 홈 캡슐·푸터 원본 경계 재대조 v81 (2026-11-23)

final result: passed

v80 이후 사용자 확대 이미지에서 확인된 실제 캡슐 잘림, 누락된 푸터 중앙 곡선, 아이콘 재축소, 숫자 배지와 두 이벤트 라벨의 크기 차이를 수정했다. 이 차이는 안티앨리어싱만의 문제가 아니었다. 원본과 최종 App 화면의 4배 크롭 대조, 7가지 화면/상태, 버튼 열기/닫기, 관련60테스트와 최종 빌드를 확인했다. 범위와 남은 글자 획 차이, 실제 보상/상태 보존은 [상세 검수](docs/design-qa-home-contours-v81.md)에 기록했다. 운영 배포·네이티브 동기화는 하지 않았다.

## 도구 축제 글자·푸터 곡선 재검수 v82 (2026-11-23)

final result: passed

시간 배경에 남은 원본 숫자 그림자,567.5px 세로 좌표, 마지막 글자를 덮는 알림 점을 수정했다. 푸터의 중앙 내부에는 평평한 흰 테두리 색이 잘못 복제되고 있어 이중 줄을 제거하고 원본 면으로 연결했다. 동일 DPR1 전후 크롭·원본 대조·DPR2 렌더링·7가지 화면·모달 동작·빌드를 확인했다. [상세 검수와 근거](docs/design-qa-home-polish-v82.md). 배포와 네이티브 동기화는 하지 않았다.

## 홈 패키지 원형 테두리 v83 (2026-11-23)

final result: passed

연쇄 패키지 그림도 한정 패키지와 같은 원형 금테 안에 배치했다. 새 투명 이미지를 앱 자산으로 연결하고 기존 시간·이름·노출·구매 동작을 유지했다. 동일 화면의 전후 이미지, 모바일3크기, 각 패키지 모달 연결, 빌드를 확인했다. [제작과 검수 기록](docs/design-qa-home-packages-v83.md). 운영 배포·네이티브 동기화는 하지 않았다.

## 홈 메뉴 접기·가림 영역 카메라 v84 (2026-11-23)

final result: passed

레벨 위 선물/메뉴 행에 접기·펼치기 화살표와 로컬 상태 저장을 추가했다. 레벨/정원 꾸미기/하단 탭은 유지한다. 카메라 이동 제한을 실제 헤더/하단 메뉴의 가림 영역 기준으로 계산한다. 실제 드래그·휠·두 손가락 입력,7가지 화면,19카메라 테스트와 빌드를 확인했다. [화면과 검증 근거](docs/home-collapse-camera-v84.md). 배포·네이티브 동기화는 하지 않았다.

## 공통 홈 푸터 v88 (2026-11-23)

final result: passed

상점·친구·길드·이벤트에도 홈의 푸터를 적용했다. 선택 탭을 따라 파란 선택 배경과 흰 곡선이 이동한다. 배경 바깥 픽셀과3개 탭 grid 문제를 수정하고25개 화면/언어/탭 상태, 길드 하위 화면, 제한 메뉴 상태,20테스트·빌드를 확인했다. 본문 디자인과 실제 API/보상은 유지한다. [상세 근거](docs/shared-footer-v88.md). 운영 배포·네이티브 동기화는 하지 않았다.

## 홈 흰색 받침 v90 (2026-11-23)

final result: passed

사용자 요청에 따라 홈 메뉴/공통 푸터 배경의 노란기를 제거하고 상단 수량 받침을 #f7f9fc로 변경했다. 배경 face에만 필터를 적용해 원본 곡선·입체 음영과 아이콘·버튼을 유지했다. 설정·꾸미기·패키지 모달 규칙은 변경하지 않았다. 390×844/320×640 실제 브라우저에서 넘침·이미지 로드·푸터 하단 정렬·접기 동작·다른 탭 공통 푸터 색상을 확인했고 빌드가 통과했다. 새 네 페이지 본문은 비교 시안만 제작했다. [시안 및 근거](output/design/footer-pages-v90/README.md). 운영 배포·네이티브 동기화 없음.

## 1안 상점 v91 (2026-11-23)

final result: passed

v90 첫 번째 표시 시안의 상점만 적용했다. 하늘색 면·홈 아이콘/글꼴·넓은 배너·노란 분류·얇은 raster 카드로 맞추고 실제12도구·카탈로그·구매 흐름을 유지했다. 초기 두꺼운 frame과 각진 버튼(P2)을 새 면으로 교체하고 최종 전체/확대 비교를 통과했다. 8개 화면·언어 조합, 도구2개 구매 및 중복 클릭 방지, 코인/꾸러미/오류 상태, 원본 모달 포스터 해시, 친구·길드·이벤트 픽셀 차이0,19테스트와 빌드를 확인했다. [원본·최종 화면·전체 비교·확대·검증 근거](docs/shop-reference-v91.md). 운영 배포·네이티브 동기화 없음.

## 상점 재대조 v92 (2026-11-23)

final result: passed

사용자 피드백으로 v91에서 놓친 제목 윤곽·눌린 배너 버튼·길어진 카드 비율을 P2로 재분류했다. 제목 stroke를 제거하고 버튼 끝 곡선과 높이를 보존했으며 카드 높이를146→122px로 줄였다. 실제 상품 정보·구매 흐름을 유지했다. [현재 화면 캡처·시안/전후 비교·확대·수정 이력·8화면과 구매 흐름 검증](docs/shop-refinement-v92.md)을 다시 확인했고 빌드가 통과했다. 상점 CSS만 보정했으며 다른 페이지·기존 모달·공통 푸터는 유지했다. 운영 배포·네이티브 동기화 없음.

## 나무 선반 상점·코인 꾸러미 v95 (2026-11-23)

final result: passed

선택한 v94 스크롤 시안을 적용했다. 실제12도구는4줄 나무 선반으로 이어지고 코인6종은 별도의 파란 꾸러미 카드다. 패키지 탭을 제거하고 도구/코인 이동만 남겼다. 배경·간판·반복 선반·카드 면·6금화 꾸러미를 개별 raster로 제작했으며 기존 상품/구매/모달·공통 푸터·이벤트를 유지했다. 초기 버튼 면 침범과 투명 여백에 의한 선반 접점 문제를 수정한 뒤 전체3상태 및 확대 비교를 통과했다. 8화면/언어 조합,최종 도구/코인까지 스크롤·실제wheel·수량 구매·중복 요청 방지·원본 모달 이미지 해시,동일 상태 CSS 범위 대조(친구/길드/이벤트/푸터0픽셀),19테스트와 빌드를 확인했다. [전체 근거·원본/최종/확대·제약과 이력](docs/shop-shelves-v95.md). 로컬 적용이며 운영 배포·네이티브 동기화 없음.

## 홈 진행 카드 v106 (2026-11-23, side conversation)

final result: passed

사용자가 선택한 2안의 왼쪽 연승 카드·오른쪽 두 줄 배치와 접기 1안을 적용했다. 확대 대조에서 제목과 선물 아이콘이 작은 P2를 수정했다. 기록·패스 메뉴·메인 버튼·푸터는 기존 좌표와 크기를 유지했다. 세 카드의 기존 안내 연결과 접기·펼치기를 실제 App fixture에서 확인했으며 TypeScript/Vite 빌드가 통과했다. [원본/최종 비교·실제 캡처·검증 범위](docs/home-progress-v106-side.md). 운영 배포·네이티브 동기화 없음.

## 홈 카드 보정·슬라이드 v107–v108 (2026-11-24, side conversation)

final result: passed

사용자 피드백으로 v106의 선물 배경 잔여 조각과 카드 색상 불일치를 P2로 수정했다. 홈 전용 투명 선물·노랑/하늘색 raster 면을 새로 적용했다. 접기·펼치기에 320ms 슬라이드를 추가하고 실제 App에서 양방향 각각 15개의 중간 높이와 메인 버튼/푸터의 고정 좌표를 확인했다. [새 이미지·실제 화면·프레임 측정](docs/home-progress-v107-v108-side.md). TypeScript/Vite 빌드 통과, 운영 배포·네이티브 동기화 없음.

## 2026-11-24 — Garden Pass path v128

- Source visual truth: `packages/assets/garden-pass-v128/source/selected-garden-path.png` (853×1844).
- Final implementation: `output/verification/garden-pass-v128/pass-final-color.png`,390×844 CSS/pixels,DPR1,lossless PNG. Source resized to390×844 for comparison; modal measured376.75×738 at(6.625,68.797). Reward state:90points,free1–8claimed,current9,premiumunowned. Rewards deliberately use the real catalogue.
- Full comparison: `output/verification/garden-pass-v128/compare-final-color.png`. Focused evidence: `compare-header-color.png`,`compare-chip-color.png`,`compare-rewards-color.png`,`compare-footer-color.png` in the same directory.
- P2 iteration1: inherited heading offsets/paragraph ink, missing portal-independent sizing and button-card spacing. Fixed scoped styles and original raster labels/materials; first comparison is retained as `compare-first.png`.
- P2 iteration2: whole clean-plate rendering changed lawn/plinth RGB; the time chip reused a gold-tinted free label, with wrong icon/type scale. Retained original artwork outside the actual content-removal masks, replaced the chip with its blue frame/calendar/painted Korean label, sampled live navy/brown colors, aligned check/lock alpha bounds and source close mark. Representative runtime palette matches original exactly at five audited points.
- Typography: static Korean display lettering comes from the source; live values use existing Jua/Lilita game fonts. Localized text uses the existing locale family. Measured source chip geometry and live text fit were checked, including14days,12hours and2minutes at320px.
- Layout: all30tiers/60cells share one scroll; no range pagination. Header/footer stay fixed, last tier is reachable, claim9advances10 and claim30stays30. Source relative proportions retained on portrait breakpoints.
- Color/tokens: original blue/gold/lawn paint is retained; chip value `#082088`,stage `#683808`. No global saturation filter. See `palette-audit.json`.
- Image quality: local lossless WebP assets; genuine alpha masks for source state marks/highlight; no replacement CSS/SVG drawings. Final color comparisons use lossless PNG because JPEG derivatives softened chroma and edges.
- Copy/content: real prize type/quantity/ownership/claim eligibility remain authoritative. Actual season time is live. Existing premium summary/purchase route preserved; all store actions in browser were fixture-only entry checks.
- Accessibility/responsiveness: semantic reward names/disabled states, keyboard-scroll region, close input, reduced-motion branch,320/390/430px and ko/en/ja checked. No image decode failures or final console errors.
- Validation:25focusedtests,typecheck,client production build passed. Browser evidence: `browser-results.json` and `browser-color-results.json`. No deploy/native sync.
- P3 follow-up only: dynamic numerals/localized glyph rasterization follow the platform font renderer, rather than literal fixed bitmap digits from the generated mock.
- final result: passed

## Animal rescue scene v129 — 2026-11-25

- Authority: supplied locked/open-cage 852×1846 PNGs; original RGB retained outside live text/reward masks. Decorations and the original panda are extracted artwork rather than recreated CSS shapes.
- States: first stage, intermediate progress, daily quota exhausted, resumable saved win, ten stages complete, unavailable week; shared guide practice and pinball/water preserved.
- Actual existing weekly component exercised in an isolated synthetic fixture. A saved legal stage-10 action log is replayed by the actual client and validated by the fixture finish handler, then the UI changes to open-door completion and navigates to `garden-bag`.
- 320×568, 390×844, 430×932; native safe-area simulation plus exact-aspect web comparison. Korean/English/Japanese, panda/fennec/red-panda. Lossless PNG captures and RGB audit under `output/verification/rescue-scene-v129/`.
- Existing API/content/animal/guide tests and production typecheck/build pass. Existing large-chunk build warning remains. No live account, Worker or native release verification is claimed.
