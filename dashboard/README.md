# Healthcare Supply Atlas · 한·영 데모 / Bilingual demo

[실제 연구 대시보드](https://medical-supply-heejoo-2026.ruralsong8.chatgpt.site/?lang=ko) · [Research dashboard in English](https://medical-supply-heejoo-2026.ruralsong8.chatgpt.site/?lang=en)

## 한국어

이 폴더는 **가상 지역 227곳**을 사용해 지도와 분석 기능을 보여 줍니다. 육각형의 위치와 크기, 기관 수, 인구, 거리, 점수와 순위는 모두 예시입니다. 시도 이름은 검색에 사용합니다. 실제 연구 결과는 위 링크에서 확인할 수 있습니다.

1. 폴더 구조를 유지한 채 [index.html](index.html)을 브라우저에서 엽니다. 별도 설치나 서버가 필요 없습니다.
2. 오른쪽 위 **KO / EN**으로 언어를 바꿉니다. 첫 방문 시 한국어 브라우저에서는 한국어로, 그 외에는 영어로 열립니다. 브라우저 저장이 허용되면 마지막 선택을 기억합니다. 주소 끝에 `?lang=en` 또는 `?lang=ko`를 붙이면 해당 언어로 바로 열립니다.
3. 검색창에 **가온군** 또는 **Gaon-gun**을 입력해 보세요. **예시 지역 3곳 불러오기**를 누르면 2021년 기준 모의 점수와 2024년 기관 수를 비교할 수 있습니다. 언어를 바꿔도 지역, 연도, 분석 모드와 지도 확대 수준이 유지됩니다.

### 예시 지역 비교

기본 시드 42에서 점수 상위 23곳에 선정됐는지와 기관 수가 3년간 3% 이상 감소했는지를 따로 비교합니다.

| 예시 지역 | 기관 수, 2021 → 2024 | 점수 상위 23곳 | 3% 이상 감소 |
| --- | ---: | --- | --- |
| 가온군 | 31 → 29 | 선정 | 충족 |
| 다온시 | 47 → 44 | 미선정 | 충족 |
| 해솔군 | 36 → 38 | 선정 | 미충족 |

**과거 의료공급 변화**에서는 2008~2025년 기관 수를 확인합니다. **후속 평가**에서는 상위 23곳 선정 여부와 이후 기관 수 감소를 비교합니다. **지리적 거리 분석**에서는 평균 직선거리가 3년 뒤 3% 이상이면서 100m 이상 늘었는지 확인합니다. **2028 미래 전망**에서는 모의 점수 상위 46곳 중 2025년 거리가 긴 상위 30%에도 속하는 지역을 표시합니다.

CSV의 모든 행에 `sample=true`가 표시됩니다. 3년 뒤 자료가 없는 경우에는 해당 값이 비어 있습니다. 2028년 결과도 비워 두었습니다. 점수는 예시용 수식으로 계산하며 실제 연구 모델의 성능을 나타내지 않습니다.

## English

This demo uses **227 fictional regions**. The hexagons, facility counts, populations, distances, scores and rankings are synthetic. Province names help users search the map. The research dashboard linked above presents the study results.

Open [index.html](index.html) in a browser with the folder structure intact. No installation or server is required. On your first visit, the interface opens in Korean if your browser language is Korean and in English otherwise. **KO / EN** saves your preference when browser storage is available. Use `?lang=en` or `?lang=ko` to override it for a visit. Switching languages preserves your selections, years, analysis mode and map view.

Search for **Gaon-gun** or **가온군**, or select **Load 3 examples**. With seed 42, the three examples illustrate the difference between being ranked in the top 23 by risk score and a decline of at least 3% in facility count over three years.

| Example | Facilities, 2021 → 2024 | Top 23 | Decline ≥3% |
| --- | ---: | --- | --- |
| Gaon-gun | 31 → 29 | Yes | Yes |
| Daon-si | 47 → 44 | No | Yes |
| Haesol-gun | 36 → 38 | Yes | No |

**Supply trends** shows annual counts for 2008–2025. **Risk evaluation** compares selection with subsequent declines. **Spatial access** flags a three-year increase of at least 3% and at least 100 m in mean straight-line distance. **2028 forecast** identifies regions in both the top 46 by simulated score and the top 30% by distance in 2025.

All CSV rows include `sample=true`. Unavailable follow-up values, including outcomes for 2028, are blank. A formula generates the scores, so they cannot be used to assess the performance of the research model.

## 파일 구성 / Files

| 파일 / File | 역할 / Purpose |
| --- | --- |
| [demo-data.js](demo-data.js) | 가상 지도와 예시 값 생성 · Deterministic synthetic data and tile geometry |
| [app.js](app.js) | 분석 모드와 상호작용 · Map, charts, tables, filters and CSV export |
| [ko.js](ko.js) · [en.js](en.js) · [i18n.js](i18n.js) | 언어별 문구와 전환 · Interface translations and language switching |
| [places.js](places.js) | 한·영 지역명과 검색 · Bilingual place names and search |
| [display-scales.js](display-scales.js) · [scales-en.js](scales-en.js) | 지도 범례 · Shared map classes and translated labels |
| [trend-tooltip.js](trend-tooltip.js) | 추이 그래프 툴팁 · Chart tooltips |
| [editor.js](editor.js) · [editor-i18n.js](editor-i18n.js) · [selection-style-editor.js](selection-style-editor.js) | 디자인 설정 · Display and selection styles |

글꼴 / Typeface — SUIT Variable · [SIL Open Font License 1.1](assets/SUIT-LICENSE.txt)
