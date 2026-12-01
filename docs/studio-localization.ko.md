# 통합 홈페이지 언어 전환

`hiddenstage.app`의 메인, 게임 소개 3개, 미디어, 이야기 3개를 한국어·영어·일본어로 제공한다. 기존 한국어 주소는 유지하고 영어는 `/en/`, 일본어는 `/ja/`를 사용한다. 헤더의 언어 선택은 현재 페이지를 유지하며 JavaScript가 있으면 쿼리와 해시도 보존한다. 외부 번역 서비스나 API 키는 사용하지 않는다.

번역 원문은 `config/studio-translations.json`에 있다. 한국어 HTML이나 번역을 변경한 뒤 `node tools/studio-localize.mjs`를 실행하면 정적 페이지 24개와 언어 메뉴, canonical/hreflang 메타데이터를 생성한다. 번역되지 않은 한국어 문구가 발견되면 생성에 실패한다. 이미지·영상 원본은 공유하고 본문·접근성 문구·검색 메타데이터·미디어 제목·동적 자료 개수와 애니메이션 버튼을 번역한다. 영상이나 일러스트에 포함된 글자는 재제작하지 않는다.

| 언어 | 지원 URL | 구름정원 마케팅 URL |
|---|---|---|
| 한국어 | `https://hiddenstage.app/#support` | `https://hiddenstage.app/games/cloud-garden/` |
| English | `https://hiddenstage.app/en/#support` | `https://hiddenstage.app/en/games/cloud-garden/` |
| 日本語 | `https://hiddenstage.app/ja/#support` | `https://hiddenstage.app/ja/games/cloud-garden/` |

법적 문서는 이미 관리되는 `hiddenstage.app/official/{언어}/{문서}`를 연결한다. `/official/en/` 및 `/official/ja/`의 이전 홈 주소는 각각 통합 사이트의 같은 언어 구름정원 소개로 이동한다. API, 운영 콘솔, 구매, 앱 리소스에는 변경을 적용하지 않는다.

이 변경은 소스와 로컬 검증 범위이며 운영 배포 여부는 별도로 확인해야 한다.
