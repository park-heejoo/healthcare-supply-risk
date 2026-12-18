/* Copy for the optional design tools. The Korean source labels are the keys.
   Explicitly scope updates to these controls. Never rewrite application data,
   imported settings, form values, CSS classes or the main results panel. */
(function () {
  'use strict';
  const en = {
    '배경과 소재':'Background and materials',
    '전체 배경':'Page background',
    '세이지 색상':'Sage',
    '하늘색':'Sky blue',
    '샌드 색상':'Sand',
    '배경 색상 강도':'Background intensity',
    '외부 프레임 불투명도':'Frame opacity',
    '내부 패널 불투명도':'Panel opacity',
    '배경 블러':'Background blur',
    '그림자 강도':'Shadow intensity',
    '주요 색상':'Theme colors',
    '메인 색상':'Primary color',
    '보조 색상':'Accent color',
    '지도 순차색 1 · 낮음':'Map color 1 · Low',
    '지도 순차색 2':'Map color 2',
    '지도 순차색 3':'Map color 3',
    '지도 순차색 4':'Map color 4',
    '지도 순차색 5 · 높음':'Map color 5 · High',
    '지역 선택 색상':'Region colors',
    '지역 식별색 1':'Region 1 color',
    '지역 식별색 2':'Region 2 color',
    '지역 식별색 3':'Region 3 color',
    '모서리와 공간':'Corners and spacing',
    '외부 프레임 모서리':'Frame corner radius',
    '콘텐츠 패널 모서리':'Panel corner radius',
    '입력창·버튼 모서리':'Control corner radius',
    '테두리 색상':'Border color',
    '테두리 두께':'Border width',
    '패널 간 간격':'Panel gap',
    '패널 내부 여백':'Panel padding',
    '왼쪽 너비 비중':'Settings width',
    '지도 너비 비중':'Map width',
    '결과 너비 비중':'Results width',
    '타이포그래피':'Typography',
    '전체 글자 크기':'Base font size',
    '기본 글자 굵기':'Default font weight',
    '줄 간격':'Line height',
    '자간':'Letter spacing',
    '아이콘':'Icons',
    '아이콘 크기':'Icon size',
    '아이콘 선 두께':'Icon stroke width',
    '아이콘 색상':'Icon color',
    '아이콘 배경색':'Icon background',
    '글자 크기':'Font size',
    '글자 굵기':'Font weight',
    '글자 색상':'Text color',
    '배경색':'Background color',
    '배경 불투명도':'Background opacity',
    '모서리':'Corner radius',
    '내부 여백':'Padding',
    '선 색상':'Stroke color',
    '선 두께':'Stroke width',
    '아이콘 숨기기':'Hide icon',
    '분석 설정 패널':'Analysis settings panel',
    '지도 패널':'Map panel',
    '결과 패널':'Results panel',
    '지도 컨테이너':'Map container',
    '지도 범례':'Map legend',
    '분석 그래프':'Chart',
    '핵심 수치 카드':'Summary cards',
    '분석 설정 제목':'Settings heading',
    '지도 제목':'Map title',
    '지도 기준연도':'Map reference year',
    '결과 제목':'Results heading',
    '연구 설명 문구':'Study descriptions',
    '보조 안내 문구':'Hints',
    '분석 모드 선택':'Analysis mode selector',
    '연도 선택':'Year selector',
    '지도 지표 선택':'Map metric selector',
    '지역 검색창':'Region search',
    '공통 기준연도':'Common baseline year',
    'seed 선택':'Random seed selector',
    '계층형 드롭다운':'Region selectors',
    '차트 보기 선택':'Chart view selector',
    '연구 대표 사례 버튼':'Example regions button',
    '선택 초기화 버튼':'Clear selection button',
    '이전·다음 연도 버튼':'Year navigation buttons',
    '지도 조작 버튼':'Map controls',
    'CSV 다운로드 버튼':'CSV download buttons',
    '분석 탭 버튼':'Analysis tabs',
    '선택 지역 태그':'Selected region tags',
    '기능 아이콘':'Action icons',
    '지원하는 디자인 JSON 형식(version: 1)이 아닙니다.':'Use version 1 of the design JSON format.',
    '허용되지 않은 최상위 설정이 있습니다.':'Unsupported top-level setting.',
    'global / components 설정이 필요합니다.':'Include both global and components settings.',
    '지원하지 않는 지역 색상 세트입니다.':'Unsupported region palette.',
    '이전 디자인으로 되돌렸습니다.':'Previous design restored.',
    '변경 사항을 다시 적용했습니다.':'Changes reapplied.',
    '숨기기':'Hide',
    '비중':'fr',
    '지역 선택 색상 세트':'Region color palettes',
    '세 색상 세트를 같은 화면에서 비교해 보세요. 최종 색상은 아직 확정하지 않았으며 기본은 기존 색상입니다.':'Compare three palettes on this screen. The original colors remain the default until a palette is finalized.',
    '지도 테두리·지역 태그·표·차트의 식별색에 함께 적용합니다. 지도 면 색상과 연구 수치는 바꾸지 않습니다. 아래에서 각 색상을 직접 조정할 수도 있습니다.':'Colors apply to map outlines, region tags, tables and charts. Map fills and study values stay the same. Adjust each color below.',
    '현재 적용: 사용자 지정 색상':'Custom colors in use',
    '공통 스타일을 조절합니다. 초기값은 화면 크기에 맞춰 적용되며 연구 데이터에는 영향을 주지 않습니다.':'Adjust shared styles. Defaults adapt to the screen size. Study data stay unchanged.',
    '현재 화면에 표시된 요소입니다.':'This component is visible.',
    '현재 화면에는 없습니다. 설정은 해당 요소가 나타날 때 적용됩니다.':'Settings will take effect when the component appears.',
    '현재 화면에는 없습니다. 해당 요소가 나타날 때 적용됩니다.':'Settings will take effect when the component appears.',
    '색상은 #RRGGBB 형식으로 입력하세요.':'Enter a color in #RRGGBB format.',
    '해당 속성을 초기화했습니다.':'Property reset.',
    '허용 범위 안의 값을 입력하세요.':'Enter a value within the allowed range.',
    '실시간 미리보기에 적용했습니다.':'Live preview updated.',
    '지원하지 않는 컴포넌트입니다.':'Unsupported component.',
    '잘못된 디자인 속성입니다.':'Invalid design property.',
    '선택 중 · 화면의 요소를 클릭하세요':'Click a component on the page',
    '화면에서 요소 선택':'Pick a component on the page',
    '의료공급 디자인':'Healthcare Supply Atlas design',
    'JSON을 준비했습니다. 복사하거나 파일로 내려받을 수 있습니다.':'JSON is ready to copy or download.',
    '설정 파일이 너무 큽니다. 150KB 이하만 지원합니다.':'This file exceeds the 150 KB limit.',
    '검증된 디자인 설정을 불러왔습니다.':'Design settings validated and loaded.',
    '현재 브라우저에 디자인을 저장했습니다. 다른 기기로 옮길 때는 JSON을 내보내세요.':'Design saved in this browser. Export the JSON to use it on another device.',
    '이 환경에서는 브라우저 저장이 제한됩니다. JSON 내보내기를 사용하세요.':'Browser storage is unavailable. Export the JSON to save your settings.',
    '이 브라우저에 저장된 디자인이 없습니다.':'No designs saved in this browser.',
    '디자인 편집':'Edit design',
    '발표 모드':'Present',
    '편집 기능을 숨깁니다. Esc로 돌아옵니다.':'Hide editing tools. Press Esc to return.',
    '디자인 편집기':'Design editor',
    '화면 디자인 조절':'Customize appearance',
    '디자인 편집기 닫기':'Close design editor',
    '↶ 실행 취소':'↶ Undo',
    '↷ 다시 실행':'↷ Redo',
    '전체 스타일':'Global styles',
    '개별 요소':'Components',
    '설정 범주':'Category',
    '선택한 컴포넌트':'Selected component',
    '이 요소의 개별 설정 초기화':'Reset component settings',
    '디자인 저장 · JSON 이동':'Save and transfer settings',
    '저장은 이 브라우저에만 적용됩니다. 다른 기기에서는 JSON 파일을 가져오세요.':'Settings are saved in this browser only. Import the JSON file on another device.',
    '현재 디자인 저장':'Save design',
    '저장 디자인 불러오기':'Load design',
    'JSON 내보내기':'Export JSON',
    'JSON 파일 다운로드':'Download JSON',
    'JSON 파일 가져오기':'Import JSON file',
    '디자인 JSON':'Design JSON',
    '내보낸 설정이 여기에 표시됩니다. JSON을 붙여넣어 가져올 수도 있습니다.':'Exported settings appear here. Paste JSON to import settings.',
    '입력 JSON 적용':'Apply JSON',
    'JSON 복사':'Copy JSON',
    '사용 방법 · 지원 범위':'Editing guide',
    '전체 스타일에서 공통 속성을 조절하세요. 개별 요소에서는 화면 선택을 켠 뒤 원하는 요소를 클릭하세요. 요소의 내용이나 연구 수치는 수정하지 않습니다.':'Use Global styles for shared properties. Under Components, activate the picker and click an element on the page. Content and study values stay unchanged.',
    '선택 지역 색상은 전체 스타일의 ‘지역 선택 색상’에서 세 세트를 비교하거나 직접 조절할 수 있습니다. 지도 테두리·태그·표·차트에 함께 적용되며, 기본은 기존 차분한 색상입니다. 지도는 연속형 순차 팔레트만 수정하며, 범주형 판정과 발산형 의미는 유지됩니다.':'Under Global styles, choose Region colors to compare three palettes or customize your own. The original muted palette is the default. Colors apply to outlines, tags, tables and charts. Map fill edits affect only sequential scales. Categorical and diverging scales retain their meaning.',
    '개별 요소를 지정하면 해당 컴포넌트 유형의 모든 인스턴스에 적용됩니다. 아이콘 모양 교체와 임의 DOM 편집은 지원하지 않습니다. 발표 모드 종료는 Esc입니다.':'Component styles apply to every instance of that type. Icon replacement and direct DOM editing are unavailable. Press Esc to exit presentation mode.',
    '전체 디자인을 초기값으로':'Restore design defaults',
    '디자인 변경은 현재 브라우저 화면에만 적용됩니다.':'Design changes apply only in this browser.',
    '이 요소의 개별 설정을 초기화했습니다.':'Component settings reset.',
    '설정 파일은 150KB 이하여야 합니다.':'Settings files must be 150 KB or smaller.',
    '디자인 JSON을 복사했습니다.':'Design JSON copied.',
    'JSON을 선택했습니다. Ctrl+C로 복사하세요.':'JSON selected. Press Ctrl+C to copy.',
    '전체 디자인을 초기화했습니다. 실행 취소로 복원할 수 있습니다.':'Design reset. Choose Undo to restore it.',
    '이 요소는 직접 편집하지 않습니다. 컴포넌트 목록에서 선택하세요.':'Choose this component from the list to edit it.',
    'A · 블루 / 코럴 / 바이올렛 (추천)':'A · Blue, coral and violet (recommended)',
    'Figma 계열 · 세 지역의 대비':'Figma colors that distinguish three regions',
    'B · 오션 블루 / 로즈 / 슬레이트':'B · Ocean blue, rose and slate',
    '차분한 냉색':'Muted cool colors',
    'C · 인디고 / 코럴 / 모브':'C · Indigo, coral and mauve',
    '자주색 중심':'Purple tones',
    'A · 같은 색조 · 대비 보완 (추천)':'A · Matched hues, enhanced contrast (recommended)',
    'Figma 칩과 같은 블루·코럴·바이올렛, 핀과 그래프 대비 보완':'Blue, coral and violet match the Figma tags, with clearer pins and charts.',
    'B · Figma 칩과 동일 색':'B · Figma tag colors',
    '칩 글자색과 동일한 핀·표·그래프':'Pins, tables and charts match the tag text.',
    'C · 같은 색조 · 높은 대비':'C · Matched hues, high contrast',
    '핀·그래프 명도를 더 낮춘 발표용 비교 후보':'Darker pins and charts for presentations.',
    'A · 맑은 블루·코럴·바이올렛 (확정)':'A · Blue, coral and violet (final)',
    '칩과 같은 색 계열. 지도는 밝게, 그래프와 지역명은 깊게 표시합니다.':'Tag colors appear lighter on the map and darker on charts and region labels.',
    'B · 선명한 스카이·오렌지·퍼플':'B · Sky blue, orange and purple',
    '푸른색·따뜻한색·보라색 대응을 유지하며 지도 밝기를 비교합니다.':'Compare map brightness while retaining the blue, warm and purple color groups.',
    'C · 시안·앰버·마젠타':'C · Cyan, amber and magenta',
    '다른 색조를 비교하는 후보입니다. 고정 칩과의 대응은 지역명을 함께 확인하세요.':'Compare alternative hues. Use region names to match them to the fixed tags.',
    '설정':'Settings',
    '지원하지 않는 설정 버전입니다.':'Unsupported settings version.',
    '세 지역의 색상 설정이 필요합니다.':'Provide colors for all three regions.',
    '마커':'Marker',
    '마커 수치가 허용 범위를 벗어났습니다.':'Marker size is outside the allowed range.',
    '흰 보조선 값이 올바르지 않습니다.':'Invalid white halo setting.',
    '이 브라우저에서는 자동 저장할 수 없습니다. 설정을 내보내세요.':'Autosave is unavailable in this browser. Export your settings.',
    '지원하지 않는 색상 후보입니다.':'Unsupported palette.',
    '색상 후보를 적용했습니다. 마커 크기와 칩 스타일은 유지됩니다.':'Palette applied. Marker size and tag styles stay unchanged.',
    '미리보기 초기 색상과 마커 설정으로 되돌렸습니다.':'Default preview colors and markers restored.',
    '사용자 설정 · 선택 칩의 색상과 연구 데이터는 변경되지 않습니다.':'Custom colors · Region tags and study data stay unchanged.',
    '선택 표시 편집':'Edit selection styles',
    '미리보기 전용 · 칩 디자인 고정':'Preview only · Fixed tag styles',
    '선택 표시 편집 닫기':'Close selection style editor',
    '색상 후보':'Palette',
    '사용자 설정':'Custom',
    '지도':'Map',
    '그래프':'Chart',
    '지역명':'Region label',
    '지도 표시 크기':'Map marker settings',
    '마커 지름':'Marker diameter',
    '마커 흰 외곽선':'White marker outline',
    '행정구역 강조선':'Region outline',
    '행정구역 경계의 흰 보조선':'White halo around region boundaries',
    '초기화':'Reset',
    '설정 복사':'Copy settings',
    'A 색상은 확정되었습니다. 마커 세부 치수는 검토용입니다.':'Palette A is final. Marker dimensions are still under review.',
    '복사할 선택 표시 설정':'Selection styles to copy',
    '색상은 #RRGGBB 형식의 6자리로 입력하세요.':'Enter a six-digit color in #RRGGBB format.',
    '색상을 적용했습니다. 선택한 지역과 분석 상태는 유지됩니다.':'Color applied. Selected regions and analysis settings stay unchanged.',
    '지도 표시 크기를 적용했습니다.':'Map marker size updated.',
    '흰 보조선 설정을 적용했습니다.':'White halo setting updated.',
    '현재 설정을 복사했습니다.':'Settings copied.',
    '자동 복사가 제한되어 설정을 선택했습니다. Ctrl+C로 복사하거나 JSON을 내보내세요.':'Settings selected. Press Ctrl+C to copy or export as JSON.',
    '현재 설정을 JSON 파일로 내보냈습니다.':'Settings exported as JSON.',
    '저장된 설정을 읽지 못해 초기값을 사용합니다.':'Could not read saved settings. Using defaults.',
    'Healthcare Supply Atlas · 5차 UI 검토':'Healthcare Supply Atlas · UI review 5',
    '검증 화면 크기':'Preview dimensions',
    '화면':'Viewport',
    '앱 내부 100% · 미리보기만 화면에 맞춰 축소':'App at 100% · Preview scaled to fit',
    '연구 앱 화면 검증':'Atlas layout preview',
    '실제 1920×1080 앱 화면':'Atlas at 1920 × 1080'
  };
  // Dynamic labels can be composed from the Korean schema's fixed entries.
  const patterns = [
    [/^지역 (\d+) · 미선택$/, (_, n) => 'Region ' + n + ' · Unselected'],
    [/^지역 (\d+) (.+) 색상 선택$/, (_, n, key) => 'Choose ' + english(key).toLowerCase() + ' color for region ' + n],
    [/^지역 (\d+) (.+) HEX$/, (_, n, key) => 'Region ' + n + ' ' + english(key).toLowerCase() + ' hex color'],
    [/^지역 (\d+)$/, (_, n) => 'Region ' + n],
    [/^(.+) 형식이 올바르지 않습니다\.$/, (_, label) => 'Invalid format for ' + english(label) + '.'],
    [/^(.+)에 지원하지 않는 속성이 있습니다\.$/, (_, label) => 'Unsupported property in ' + english(label) + '.'],
    [/^(.+) 초기화$/, (_, label) => 'Reset ' + english(label).toLowerCase()],
    [/^(.+) 색상값$/, (_, label) => english(label) + ' hex value'],
    [/^(.+) 값$/, (_, label) => english(label) + ' value'],
    [/^(.+) 선택됨$/, (_, label) => english(label) + ' selected'],
    [/^현재 적용: (.+)$/, (_, label) => 'Current palette · ' + english(label)],
    [/^(.+)을 미리보기로 적용했습니다\. 실행 취소로 이전 색상과 비교할 수 있습니다\.$/, (_, label) => 'Previewing ' + english(label) + '. Choose Undo to compare with the previous colors.'],
    [/^(.+)에만 적용합니다\. 개별 설정은 공통 스타일보다 우선합니다\.$/, (_, label) => english(label) + ' only. These settings override global styles.'],
    [/^잘못된 전체 디자인 속성: (.*)$/, (_, key) => 'Invalid global design property · ' + key],
    [/^지원하지 않는 컴포넌트: (.*)$/, (_, key) => 'Unsupported component · ' + key],
    [/^잘못된 개별 속성: (.*)$/, (_, key) => 'Invalid component property · ' + key],
    [/^불러오기 실패: (.*)$/s, (_, message) => 'Could not load settings. ' + english(message)],
    [/^가져오기 실패: (.*)$/s, (_, message) => 'Could not import settings. ' + english(message)]
  ];
  function english(value) {
    if (Object.hasOwn(en, value)) return en[value];
    for (const [pattern, format] of patterns) {
      const match = value.match(pattern);
      if (match) return format(...match);
    }
    return value;
  }
  const translate = value => document.documentElement.lang === 'en' ? english(value) : value;

  // Keep source strings in memory so an in-place language switch never rebuilds
  // a form or discards uncommitted edits. Detached elements are garbage collected.
  const source = new WeakMap();
  function localize(root) {
    if (!root) return;
    function update(node, field, raw, write) {
      if (!source.has(node)) source.set(node, {});
      const fields = source.get(node);
      if (/[가-힣]/.test(raw)) fields[field] = raw;
      const original = fields[field];
      if (!original) return;
      const key = original.trim();
      const next = original.replace(key, () => translate(key));
      if (next !== raw) write(next);
    }
    function visit(node) {
      if (node.nodeType === 3) {
        update(node, 'text', node.data, value => { node.data = value; });
        return;
      }
      if (node.nodeType !== 1) return;
      for (const key of ['aria-label','title','placeholder']) {
        if (node.hasAttribute(key)) update(node,key,node.getAttribute(key),value=>node.setAttribute(key,value));
      }
      if (!node.matches('textarea,script,style,iframe')) node.childNodes.forEach(visit);
    }
    visit(root);
  }
  // The review and screenshot wrappers inherit the app's resolved language.
  // Reuse the same preference logic inside the iframe as on the main route.
  function previewFrame(frame) {
    const lang = new URLSearchParams(location.search).get('lang')?.toLowerCase();
    const sync = () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      document.documentElement.lang = doc.documentElement.lang;
      if (document.querySelector('nav')) document.title = doc.documentElement.lang === 'ko' ? 'Healthcare Supply Atlas · 5차 UI 검토' : 'Healthcare Supply Atlas · UI review 5';
      document.documentElement.classList.add('locale-ready');
      localize(document.querySelector('nav'));
      localize(frame);
    };
    frame.addEventListener('load', () => {
      sync();
      frame.contentDocument?.addEventListener('atlas:language',sync);
    });
    frame.src = 'index.html' + (['ko','en'].includes(lang) ? '?lang=' + lang : '');
  }
  window.AtlasEditorI18n = { localize, translate, previewFrame };
})();
