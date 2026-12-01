# 정원 패스 — 정원 산책 보상길

선택한 세 번째 시안 `packages/assets/garden-pass-v128/source/selected-garden-path.png`를 기준으로 적용했다. 보상 종류·수량·수령 조건·프리미엄 결제 검증은 기존 계약을 유지한다.

- 단계 구간 칩을 제거하고 1~30단계를 하나의 세로 스크롤에 배치한다. 헤더·진행도·무료/프리미엄 라벨과 하단 버튼은 고정한다.
- 준비된 첫 보상 근처에서 열리고, 서버가 수령을 확인하면 다음 단계로 이동한다. 마지막 단계는 30에 머문다. 동작 감소 설정을 존중한다.
- 원본의 파란색/금색 프레임, 제목, 닫기, 캐릭터/온실, 정원 길, 받침대, 라벨과 버튼 그림을 분리한다. 실제 보상과 수량은 별도 라이브 요소다. 현재 단계 강조는 길 배경과 분리해 다른 단계에서도 길이 끊기지 않는다.
- 원본 픽셀을 재생성한 장면 전체로 대체하지 않는다. 기존 보상·단계 숫자·상태 마크를 지우는 영역만 복구하고 잔디·길·외곽 재질의 원래 RGB를 보존한다. 대표 5개 지점의 원본/런타임 RGB 일치를 `palette-audit.json`에 기록했다.
- 남은 기간 칩은 무료 라벨 배경을 재사용하지 않고 자체 파란 테두리·달력·한국어 라벨을 사용한다. 원본은 245×58px, 달력은 38×43px이며 390px 화면에서 각각 112.02×26.52px,17.38×19.66px다. 값은 실제 시즌 종료 시각으로 계산한다. 일 단위 이후 시간·분 단위로 짧게 표시한다.
- 기간 값의 남색은 원본에서 채취한 `#082088`, 단계 숫자는 `#683808`을 사용한다. 날짜의 숫자와 단위는 실제 텍스트이며, 한국어 고정 문구는 원본 그림을 유지한다. 영문·일문은 기존 게임 폰트로 현지화한다.
- 체크·잠금의 크기/배치를 원본 알파 경계에 맞춘다. 닫기 그림은 선택한 프레임에 포함하고 실제 닫기 버튼은 접근 가능한 입력 영역으로 유지한다. 다른 모달/푸터/상점/이벤트는 변경하지 않는다.

## 검증

관련 4개 파일의 **25개 테스트**, 타입 검사, 프로덕션 클라이언트 빌드가 통과했다. 앱의 기존 대형 청크 안내는 남아 있지만 누락된 아트 URL이나 빌드 오류는 없다.

실제 App을 격리된 API fixture와 함께 Chrome에서 확인했다. 운영 보상 수령이나 실제 결제는 하지 않았다.

- 30개 단계/60개 단일 보상 칸과 구간 버튼 부재, 마지막 단계까지의 연속 스크롤.
- 스크롤 전후 고정 헤더/버튼, 단일 수령9→10, 마지막 단계 수령 후30 유지.
- 실제 닫기 버튼, 프리미엄 요약과 모의 스토어의 가격/구매 진입 버튼.
- 320×568,390×844,430×932 및 320×640의 영문·일문. 기간14일/12시간/2분의 텍스트 잘림 없음.
- 이미지 누락0, 마지막 브라우저 콘솔 오류0. 동작 감소 fixture에서도 다음 보상으로 이동.
- 무손실 PNG를 사용한 전체 및 헤더·기간 칩·받침대·푸터 확대 비교.

검수 자료: `output/verification/garden-pass-v128/`. 최종 증거는 `pass-final-color.png`, `compare-final-color.png`, `compare-chip-color.png`, `browser-color-results.json`, `palette-audit.json`이다. 초기 JPEG 자료는 이력이며 최종 색상 판단에 쓰지 않는다.

[최종 화면](/Users/kimkyutack/Desktop/puzzle-mobile/output/verification/garden-pass-v128/pass-final-color.png) · [시안과 비교](/Users/kimkyutack/Desktop/puzzle-mobile/output/verification/garden-pass-v128/compare-final-color.png) · [기간 칩 확대](/Users/kimkyutack/Desktop/puzzle-mobile/output/verification/garden-pass-v128/compare-chip-color.png) · [아트/프롬프트 기록](/Users/kimkyutack/Desktop/puzzle-mobile/packages/assets/garden-pass-v128/README.md)

운영 배포·네이티브 동기화·아카이브는 실행하지 않았다.
