# iOS 1.28(29) 광고·ATT 점검

2026-11-25, 업로드 예정 프로젝트 기준. 아카이브·서명 배포·App Store 업로드는 실행하지 않았다.

## 확인한 구성

- `Package.resolved`: Google Mobile Ads 13.11.0, UMP 3.1.0.
- `Info.plist`: 실제 iOS AdMob 앱 ID, `GADDelayAppMeasurementInit=true`, ATT 목적 문구.
- 한국어·영어·일본어 `InfoPlist.strings`에 ATT 목적 문구가 있다.
- 광고 SDK 및 동의 처리는 연령 확인이 끝난 성인 계정의 선택형 광고 기능에서만 호출한다.
- 게스트도 연령 요건을 만족하면 동일한 광고 흐름을 사용한다.

## 수정한 흐름

기존에는 UMP 동의 여부만 확인하고 광고 SDK를 초기화했다. ATT는 AdMob 콘솔의 IDFA 메시지 설정에 의존했고, 거부·제한 시 비개인화 요청을 명시하지 않았다.

1. UMP 정보를 갱신하고 필요한 동의창을 완료한다.
2. 광고 요청 가능 여부와 현재 계정의 광고 접근 권한을 확인한다.
3. iOS 앱이 활성 상태가 될 때까지 기다린다. 5초 내 복귀하지 않으면 광고만 중단한다.
4. ATT 상태를 조회한다. UMP가 이미 처리한 경우 중복 요청하지 않는다.
5. 미결정 상태에만 시스템 ATT를 요청하고 응답을 기다린다.
6. ATT 허용 이외의 상태에서는 `npa=true`로 광고를 요청한다.
7. 이 과정을 거친 뒤에 SDK 초기화 및 광고 로드를 진행한다.
8. 광고 시도마다 ATT를 다시 조회하여 iOS 설정에서 변경한 권한을 반영한다.

광고/ATT와 개인정보 선택창이 동시에 열리지 않도록 제한했다. Android에는 iOS ATT 호출 및 NPA 재정의를 추가하지 않았다. 보상은 기존대로 서버의 검증된 SSV만 지급한다.

## 검증

- 타입 검사 통과.
- 광고 동의·플랫폼·AdMob 설정·SSV 관련 4개 테스트 파일, 65개 테스트 통과.
- ATT 허용/거부/제한/미결정, UMP의 ATT 선처리, 설정에서 권한 철회, 비활성 앱, 연령 변경, 중복 창 방지 검사.
- 운영 API·실광고·구매 활성 설정으로 웹 빌드 후 iOS만 `cap sync ios` 완료.
- 실제 프로젝트의 `Release-iphoneos` 빌드 통과(`CODE_SIGNING_ALLOWED=NO`, 아카이브 아님).
- 빌드 결과에서 앱 1.28(29), 광고 SDK 13.11.0, UMP 3.1.0 확인.
- 웹 빌드/iOS 동기화본/Release 앱의 진입 JS SHA-256 앞 20자리 모두 `50e80edab43a2053ab57`.

실제 기기의 ATT 허용·거부 및 광고 완주에 대한 결과는 자동 테스트와 구분해야 한다. 이 점검에서는 연결된 물리 iPhone이 발견되지 않았다.

## 실제 SDK 호출에서 발견한 콘솔 문제

기존 게임 데이터를 변경하지 않는 별도 번들 ID의 시뮬레이터 앱에서 실제 iOS AdMob 앱 ID로 UMP를 호출했다. SDK가 다음 오류를 반환했다.

> Failed to read publisher's account configuration; no form(s) configured for the input app ID. Verify that you have configured one or more forms for this application and try again.

오류에 표시된 앱 ID는 운영 설정의 `ca-app-pub-8278526737142254~9512404728`과 같았다. SDK가 오류를 일반 문구로 숨기므로, `/private/tmp`의 테스트용 플러그인 복사본에서만 상세 오류를 노출해 확인했다. 프로젝트 및 node_modules의 네이티브 플러그인을 수정하지 않았다.

이 오류가 발생한 경우 광고 SDK 초기화·광고 로드로 진행하지 않는 것을 확인했다. 이후 해당 앱의 메시지를 게시하고 실제 UMP→ATT→테스트 광고 순서를 검증했다.

처음 연결된 Chrome은 다른 게시자 계정이었다. 사용자가 `hiddenstagedev@gmail.com`으로 로그인한 후 구름정원 iOS 앱만 선택하여 `Cloud Garden iOS ATT · ko/en/ja` 초안을 저장했다. 기본 언어는 한국어, 추가 언어는 영어(미국)·일본어이며 다시 열어 저장된 내용을 확인했다.

- 메시지 ID: `be84619f3d1d5e52`.
- 대상: `Cloud Garden:Lumi’s Invitation` iOS 한 개 앱.
- 기존 유럽·미국 규정 메시지 및 다른 앱은 변경하지 않았다.
- 맞춤형 보상 광고를 위한 추적 선택임을 설명하고, 거부해도 게임 이용 및 제공 가능한 보상 광고 이용이 가능하다고 안내한다.
- 최초 게시 시도는 자동 승인 검토에서 거절됐다. 이후 사용자가 해당 초안을 명시적으로 **게시해줘**라고 승인했다.
- 2026-11-25 14:43 KST 이전에 게시했고, 콘솔에서 **게시됨**, 게시 스위치 켜짐을 확인했다.
- 게시 확인 화면: `/private/tmp/cloud-garden-att-qa/admob-consent-published.jpg`.

## 게시 후 실제 iOS SDK 검증

기존 게임과 별도 번들 ID `com.hiddenstage.attqa`의 Release 구성 테스트 앱을 iPhone 17 Pro/iOS 26.2 시뮬레이터에서 실행했다. 실제 운영 AdMob 앱 ID와 SDK를 사용하되, 광고 단위는 Google 공식 보상형 데모 단위만 사용했다. 테스트 앱은 운영 게임 API에 보상을 청구하지 않는다.

1. 동일한 `requestConsentInfo`가 오류 대신 `REQUIRED`, `isConsentFormAvailable=true`를 반환했다.
2. 콘솔에서 게시한 한국어 설명 메시지가 실제 UMP 화면에 표시됐다.
3. 계속 버튼 후 iOS 시스템 ATT 창이 표시됐으며, 앱의 한국어 목적 문구를 확인했다.
4. **추적 금지** 선택 후 UMP는 `OBTAINED/canRequestAds=true`, ATT는 `denied`가 됐다. 그 후에만 광고 SDK를 초기화하고 `npa=true`로 데모 광고를 로드했다.
5. 데모 광고가 실제 표시되고 Rewarded 이벤트를 받았다. 닫은 뒤 `earnedCallback=true/status=pending`을 반환하고 광고 리스너를 모두 제거했다. 테스트 앱은 게임 재화를 지급하지 않았다.
6. 시뮬레이터 설정에서 **ID가 com.hiddenstage.attqa인 테스트 앱만** 추적 허용으로 변경했다. 다른 앱 및 전역 추적 설정은 변경하지 않았다.
7. 재실행 후 UMP가 `OBTAINED/canRequestAds=true`, ATT가 `authorized`를 반환했다. 추가 ATT 요청 없이 `npa=false`로 데모 광고를 로드·표시·완료·종료했다.

기록 화면:

- `/private/tmp/cloud-garden-att-qa/ump-after-publication.png`
- `/private/tmp/cloud-garden-att-qa/att-system-prompt.png`
- `/private/tmp/cloud-garden-att-qa/att-authorized-complete.png`

게시 후 서버 설정 변경만 있었으므로 앱 코드와 이미 동기화한 iOS 1.28(29) Release 리소스는 그대로다. 실제 물리 iPhone의 실광고 게재/SSV 지급까지 검증한 것은 아니다. Google 데모 광고로 실제 네이티브 동의·표시·종료 흐름을 확인한 결과다.

## 참고

- https://developers.google.com/admob/ios/privacy
- https://developers.google.com/admob/ios/privacy/strategies
- https://developer.apple.com/documentation/apptrackingtransparency/attrackingmanager/requesttrackingauthorization(completionhandler:)
