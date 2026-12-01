# 심사·출시 결제 자동 구분

2026-11-25. iOS/Android 1.27(28)을 유지한다. iOS Archive와 스토어 업로드, APK/AAB 재빌드는 수행하지 않는다.

## 동작

- `native:release`는 `VITE_ENABLE_PURCHASES=true`로 빌드한다. 로컬 빌드는 계속 false이며, 브라우저·미성년 계정의 기존 결제 제한도 유지한다. `native-build.json`에 `purchases.enabled`를 기록한다.
- 운영 `APPLE_IAP_ENVIRONMENT`와 `GOOGLE_IAP_ENVIRONMENT`는 `Auto`다. 명시적 `Sandbox`/`Production` 모드는 기존처럼 다른 환경을 거부한다.
- Apple JWS 환경 필드는 검증기 선택을 위한 신뢰하지 않는 힌트로만 사용한다. 공식 SDK가 서명·인증서·앱·환경을 검증해야 하며, 검증된 환경의 고정 Apple 서버에서 현재 거래를 조회하고 응답 JWS를 다시 검증한다. 서명 실패 시 다른 환경으로 재시도하지 않는다. Xcode/LocalTesting은 허용하지 않는다.
- Apple 알림과 내장 거래 JWS에도 같은 환경 검증을 적용한다. Google은 인증된 Play API 응답의 `testPurchaseContext`로 구분한다. 클라이언트의 환경 파라미터는 사용하지 않는다.
- `(provider, environment, transaction_id)` 별 기존 중복 지급 방지를 유지한다. 하나의 구매 요청을 다른 환경·거래에 다시 연결할 수 없도록 조회와 원자적 DB 단정문으로 보호한다.
- Google 환불 알림에는 환경 정보가 없으므로 검증되어 저장된 구매 환경을 사용한다. 삭제된 계정의 법정 보관 기록은 Production만 유지하며, Auto에서도 처리 대기 환불을 보관한다.

## 검증

- 타입 검사, Release 웹 빌드, 운영 Worker dry-run 통과.
- 관련 10개 테스트 파일 / 131건 통과. 환경별 구매·복구·환불, 미결제/취소, 중복 재요청, 같은 구매 요청의 환경 변경, 계정 삭제 후 환불 기록을 검사했다.
- 라우팅 테스트는 실제 암호 서명된 fixture와 SDK 경계 mock을 사용한다. 별도 실제 Apple SDK 테스트에서 클라이언트가 임의 서명한 거래를 거부함을 확인한다. Apple/Google 실제 결제나 실제 영수증 발급을 수행한 검증은 아니다.
- 두 플랫폼에 결제 활성화 Release 리소스를 동기화하고 해시를 비교했다. 실기기/TestFlight의 실제 상품 조회·구매·구매 내역 동기화 검수는 별도로 필요하다.
- 자료: `output/verification/iap-dual-environment-v130/`.

운영 최종 버전: `7c8ec04d-9ee2-4d9c-b911-533f1c99e367` (100%). 두 결제 환경 설정 Auto, 필수 비밀 바인딩 존재, 운영 health 200을 확인했다. DB 마이그레이션은 필요하지 않다.
