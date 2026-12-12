# Healthcare Supply Atlas

[연구 대시보드 열기](https://medical-supply-heejoo-2026.ruralsong8.chatgpt.site/) · [연구 결과와 출처](../README.md) · [모델별 입력 변수](../results/feature_sets.csv)

저장소를 내려받아 이 폴더의 [index.html](index.html)을 Chrome 또는 Edge에서 연다. 별도 설치나 서버, API 키가 필요 없다. 사이트 17번 버전과 함께 내보낸 화면 코드에 **가상 데이터**를 연결했다. 연구에 사용한 지도와 관측값은 위 연구 대시보드에서 볼 수 있다.

## 3개 지역을 비교하는 방법

**예시 지역 3곳 불러오기**를 누르면 2021년을 기준으로 2024년의 결과를 비교한다. 기본 설정인 시드 42에서 다음 세 상황을 확인할 수 있다.

| 가상 지역 | 2021년 → 2024년 기관 수 | 점수 상위 23곳 | 3% 이상 감소 |
| --- | ---: | --- | --- |
| 가온군 | 31 → 29 | 선정 | 해당 |
| 다온시 | 47 → 44 | 미선정 | 해당 |
| 해솔군 | 36 → 38 | 선정 | 미해당 |

선택한 세 지역을 유지한 채 **과거 의료공급 변화**로 전환하면 2008~2025년 추이를 비교할 수 있다. **지리적 거리 분석**에서는 거리 변화와 기관 수 감소가 함께 나타나는지 살펴볼 수 있다. **2028 미래 전망**에서는 예시 점수와 거리를 함께 고려한 후보를 확인할 수 있다.

## 구현과 데이터

| 파일 | 역할 |
| --- | --- |
| [app.js](app.js) | 모드 전환, 지도 확대·이동, 지역 선택, 차트와 표, CSV 저장 |
| [display-scales.js](display-scales.js) | 지표별 구간과 색상 범례 계산 |
| [trend-tooltip.js](trend-tooltip.js) | 연도별 추이 그래프의 수치 표시 |
| [editor.js](editor.js) · [selection-style-editor.js](selection-style-editor.js) | 화면 설정과 지역별 선택 색상 편집 |
| [demo-data.js](demo-data.js) | 227개 가상 지역의 도형, 연도별 수치, 모의 점수와 순위 생성 |

화면에서 읽는 `window.RESEARCH_DATA`는 지역 목록(`regions`), SVG 도형(`boundaries`), 연도별 값(`panel`), 평가연도·시드별 점수(`scores`), 전망(`forecast`)으로 구성된다. 세 예시 지역의 식별자는 기존 선택 버튼과 연결하기 위해 유지했다. 시도 이름은 검색용이며, 타일은 실제 행정경계를 나타내지 않는다.

예시 점수는 정해진 수식으로 만든다. Python 예측기의 결과나 실제 의료공급 전망으로 해석할 수 없다. CSV의 `sample` 열에도 예제임을 표시했다. 3년 뒤 관측값이 없는 2023~2025년은 결과를 비워 두었다.

글꼴은 SUIT Variable을 사용한다. [SIL Open Font License 1.1과 저작권 표시](assets/SUIT-LICENSE.txt)를 글꼴 파일과 함께 포함했다.
