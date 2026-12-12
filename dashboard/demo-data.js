/*
 * Healthcare Supply Atlas | 공개 데모용 가상 데이터
 * 외부 파일과 API 없이 지도와 연도별 값을 만든다.
 * 연구용 자료와 같은 필드를 사용하며 실제 기관, 좌표, 예측값은 읽지 않는다.
 */
(() => {
  'use strict';

  const regions = [], boundaries = [], panel = [], scores = [], forecast = [];
  const rows = new Map();
  const key = (code, year) => code + '/' + year;
  const rounded = value => Number(value.toFixed(6));
  // 동일한 입력에는 항상 같은 값을 반환한다.
  function noise(i, t = 0, seed = 0) {
    let n = (Math.imul(i + 1, 2654435761) ^ Math.imul(t + 7, 2246822519) ^ seed) >>> 0;
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  // 가상의 타일 지도. 각 줄의 시작 열과 끝 열을 수동으로 정했다.
  const bands = [
    [9,11], [4,11], [3,12], [2,12], [1,13], [2,13], [1,14],
    [4,14], [2,15], [1,14], [2,15], [2,15], [3,16], [3,15],
    [3,15], [2,14], [2,13], [0,11], [1,7], [1,4], null, null, [2,3]
  ];
  const groups = {
    인천:[2,4], 경기:[5,4], 강원:[10,3], 충남:[3,9], 세종:[5,9],
    대전:[6,10], 충북:[7,8], 경북:[13,9], 대구:[12,12], 울산:[15,13],
    부산:[13,15], 경남:[10,15], 전북:[5,13], 광주:[4,16], 전남:[4,18], 제주:[2,22]
  };
  const presets = {
    // 기존 '사례 3곳' 버튼에 연결된 식별자. 지역 이름과 모든 값은 시연용이다.
    '7/8':  {code:'33560', name:'가온군', gun:true,  n:40, trend:-0.7, score:0.94},
    '10/3': {code:'32070', name:'다온시', gun:false, n:60, trend:-1.0, score:0.35},
    '5/13': {code:'35560', name:'해솔군', gun:true,  n:24, trend:0.9,  score:0.91}
  };
  function hexagon(col, line) {
    const r = 16;
    const x = 100 + (col + (line % 2) / 2) * r * Math.sqrt(3);
    const y = 120 + line * r * 1.5;
    const points = Array.from({length:6}, (_, j) => {
      const angle = (30 + 60 * j) * Math.PI / 180;
      return [(x + r * Math.cos(angle)).toFixed(2), (y + r * Math.sin(angle)).toFixed(2)].join(',');
    });
    return 'M' + points.join('L') + 'Z';
  }
  function province(x, y) {
    const dist = ([, [a, b]]) => (a-x)**2 + (b-y)**2;
    return Object.entries(groups).sort((a,b) => dist(a) - dist(b))[0][0];
  }

  const cases = [];
  bands.forEach((band, y) => {
    if (!band) return;
    for (let x = band[0]; x <= band[1]; x++) {
      const example = presets[x + '/' + y];
      const seoul = x === 5 && y === 4;
      const i = cases.length + 1;
      const gun = example?.gun ?? (!seoul && noise(i) < 0.36);
      const code = seoul ? 'X000' : example?.code ?? ('D' + String(i).padStart(3,'0'));
      const name = seoul ? '제외 지역' : example?.name ?? ('가상' + String(i).padStart(3,'0') + (gun ? '군' : '시'));
      regions.push({code, name, sido:seoul ? '서울' : province(x,y), seoul, gun});
      boundaries.push({code, path:hexagon(x, y)});
      if (seoul) continue;

      const n0 = example?.n ?? Math.round(gun ? 12 + noise(i,1) * 45 : 54 + noise(i,1) * 197);
      const trend = example?.trend ?? n0 * (noise(i,2) * 0.043 - 0.015);
      const distance0 = 0.3 + noise(i,3) * (gun ? 3.2 : 0.95);
      const people = n0 * (1400 + noise(i,4) * 2400);
      for (let year = 2008; year <= 2025; year++) {
        const t = year - 2008;
        const cycle = example ? 0 : (1.5 + n0 * 0.017) * Math.sin(i + t * 0.77);
        const n = Math.max(3, Math.round(n0 + t * trend + cycle));
        const population = Math.round(people * (1 + t * (noise(i,5) - 0.46) * 0.024));
        const distance = rounded(Math.max(0.12, distance0 + 0.095 * Math.sin(i + t * 0.9) - 0.002 * (n - n0)));
        const row = {sample:true, code, year, n, population, distance};
        panel.push(row);
        rows.set(key(code, year), row);
      }
      cases.push({code, i, example, trend, gun});
    }
  });
  for (const p of panel) {
    const next = rows.get(key(p.code,p.year + 3));
    p.n3 = next?.n ?? null;
    p.risk = next ? next.n * 100 <= p.n * 97 : null;
    p.futureDistance = next?.distance ?? null;
    p.deltaDistance = next ? rounded(next.distance - p.distance) : null;
    p.worse = next ? p.deltaDistance >= 0.1 && p.deltaDistance >= 0.03 * p.distance : null;
  }

  // 화면 동작 검사용 모의 점수다. 연구 모델이나 실제 미래값을 사용하지 않는다.
  function scoreFor({i,example,trend,gun}, year, seed) {
    const base = example?.score ?? (0.18 + 0.43 * noise(i,year) + (gun ? 0.14 : 0) - 0.045 * trend);
    const value = base + 0.09 * (noise(i,year,seed) - 0.5);
    return rounded(Math.min(0.995, Math.max(0.005, value)));
  }
  const descending = (a,b) => b.score - a.score || a.code.localeCompare(b.code);
  for (const year of [2021,2022]) {
    for (const seed of [42,43,44]) {
      const batch = cases.map(r => ({
        code:r.code, year, seed, score:scoreFor(r,year,seed),
        actual:Number(rows.get(key(r.code,year)).risk)
      })).sort(descending);
      batch.forEach((r,j) => scores.push({...r, rank:j+1, selected:j<23}));
    }
  }
  const byDistance = [...cases].sort((a,b) =>
    rows.get(key(b.code,2025)).distance - rows.get(key(a.code,2025)).distance);
  const far = new Set(byDistance.slice(0,Math.ceil(cases.length * 0.30)).map(r => r.code));
  cases.map(r => ({
    code:r.code, score:rounded([42,43,44].reduce((v,s) => v+scoreFor(r,2025,s),0)/3)
  })).sort(descending).forEach((r,j) => {
    const riskTop = j < 46, distanceTop = far.has(r.code);
    forecast.push({...r, rank:j+1, riskTop, distanceTop, priority:riskTop && distanceTop, actual:null});
  });
  window.RESEARCH_DATA = {regions, boundaries, panel, scores, forecast};
})();
