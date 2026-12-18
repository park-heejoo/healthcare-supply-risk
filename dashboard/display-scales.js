/* Presentation only: stable choropleth classes. Never changes stored research data. */
(function (root) {
  'use strict';
  const defaults = ['#e5f0de', '#c6dfb9', '#9ec78f', '#609d69', '#286c49'];
  const missing = 'url(#missing-pattern)';
  const cache = new WeakMap();
  const format = n => Number(n).toLocaleString('ko-KR', {maximumFractionDigits: 3});
  const finite = n => typeof n === 'number' && Number.isFinite(n);
  function css(name, fallback) {
    if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return fallback;
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }
  function quantile(values, proportion) { return values[Math.floor((values.length - 1) * proportion)]; }
  function pooledValues({mode, metric, baseYear, D, regions}) {
    let memo = cache.get(D);
    if (!memo) { memo = new Map(); cache.set(D, memo); }
    const key = [mode, metric, metric === 'rate' ? baseYear : '', regions.map(r => r.code).join(',')].join('/');
    if (memo.has(key)) return memo.get(key);
    const ids = new Set(regions.filter(r => !r.seoul).map(r => r.code));
    const panel = D.panel.filter(r => ids.has(r.code));
    const byYear = new Map(panel.map(r => [r.code + '/' + r.year, r]));
    let values;
    if (mode === 'evaluation') values = D.scores.filter(r => ids.has(r.code)).map(r => r[metric]);
    else if (mode === 'forecast') values = D.forecast.filter(r => ids.has(r.code)).map(r => r[metric]);
    else if (metric === 'delta') values = panel.map(r => { const previous = byYear.get(r.code + '/' + (r.year - 1)); return previous ? r.n - previous.n : null; });
    else if (metric === 'rate') values = panel.map(r => { const base = byYear.get(r.code + '/' + baseYear); return base && base.n > 0 ? (r.n / base.n - 1) * 100 : null; });
    else if (metric === 'percap') values = panel.map(r => r.population > 0 ? r.n / r.population * 10000 : null);
    else if (metric === 'deltaDistance') values = panel.map(r => r.deltaDistance == null ? null : r.deltaDistance * 1000);
    else values = panel.map(r => r[metric]);
    values = values.filter(finite).sort((a, b) => a - b);
    memo.set(key, values);
    return values;
  }
  function create(options) {
    const {mode, metric} = options;
    const greens = defaults.map((fallback, i) => css('--map-' + (i + 1), fallback));
    let categories;
    if (metric === 'outcome') categories = [[0, '미충족 · 미선정', '#e7eeea'], [1, '미충족 · 선정', '#c9a56e'], [2, '충족 · 미선정', '#b7737b'], [3, '충족 · 선정', greens[4]]];
    if (metric === 'worse') categories = [[0, '기준 미충족', greens[1]], [1, '기준 충족', '#b7737b']];
    if (metric === 'priority') categories = [[false, '우선관리 비해당', greens[1]], [true, '우선관리 후보', greens[4]]];
    if (categories) return {
      kind: 'categorical', thresholds: [],
      fill: value => value == null ? missing : (categories.find(c => c[0] === value) || [null, null, missing])[2],
      legend: categories.map(c => [c[2], c[1], c[1]]),
      hint: metric === 'outcome' ? '모의 점수 상위 23곳 선정 여부와 3년간 기관 수 3% 이상 감소 여부' : metric === 'worse' ? '거리 악화: 3% 이상이면서 100m 이상 증가' : '점수 상위 46곳 ∩ 2025 거리 상위 30%'
    };
    if (metric === 'rank') {
      const thresholds = [23, 46, 91, 136];
      const colors = [...greens].reverse();
      return {kind: 'rank', thresholds, bounds: [1, 227],
        fill: value => !finite(value) || value < 1 || value > 227 ? missing : colors[thresholds.filter(t => value > t).length],
        legend: colors.map((color, i) => [color, (i ? thresholds[i - 1] + 1 : 1) + '–' + (thresholds[i] || 227) + '위', (i ? thresholds[i - 1] + 1 : 1) + '위 이상 · ' + (thresholds[i] || 227) + '위 이하']),
        hint: '전국 순위 · 진할수록 상위 · 연도·seed 공통 구간'};
    }
    if (metric === 'score') {
      const thresholds = [0.2, 0.4, 0.6, 0.8];
      return {kind: 'score', thresholds, bounds: [0, 1],
        fill: value => !finite(value) || value < 0 || value > 1 ? missing : greens[thresholds.filter(t => value >= t).length],
        legend: greens.map((color, i) => [color, (i * 0.2).toFixed(1) + '–' + ((i + 1) * 0.2).toFixed(1), (i * 0.2).toFixed(1) + ' 이상 · ' + ((i + 1) * 0.2).toFixed(1) + (i === 4 ? ' 이하' : ' 미만')]),
        hint: '예측 점수 · 보정된 확률 아님 · 모든 연도·seed에 같은 구간'};
    }
    const values = pooledValues(options);
    if (!values.length) return {kind: 'missing', thresholds: [], fill: () => missing, legend: [], hint: '검증된 값이 없습니다.'};
    if (['delta', 'rate', 'deltaDistance'].includes(metric)) {
      const nonzero = values.filter(v => v !== 0).map(Math.abs).sort((a, b) => a - b);
      const precision = metric === 'delta' ? 0 : metric === 'rate' ? 2 : 1;
      const raw = nonzero.length ? quantile(nonzero, 0.5) : 1;
      const threshold = Math.max(Math.pow(10, -precision), Number(raw.toFixed(precision)));
      const colors = ['#4b7e9b', '#aac9d5', '#edf0eb', '#dec1b9', '#ad6e6d'];
      const unit = metric === 'delta' ? '곳' : metric === 'rate' ? '%' : 'm';
      const t = format(threshold), labelUnit = metric === 'deltaDistance' ? '' : unit;
      return {kind: 'diverging', thresholds: [-threshold, 0, threshold], bounds: [values[0], values[values.length - 1]],
        fill: value => !finite(value) ? missing : colors[value <= -threshold ? 0 : value < 0 ? 1 : value === 0 ? 2 : value < threshold ? 3 : 4],
        legend: metric === 'delta'
          ? [[colors[0], t + '곳 이상 감소', '변화량 −' + t + '곳 이하'], [colors[1], threshold === 2 ? '1곳 감소' : t + '곳 미만 감소', '변화량 −' + t + '곳 초과 · 0곳 미만'], [colors[2], '변동 없음', '변화량 0곳'], [colors[3], threshold === 2 ? '1곳 증가' : t + '곳 미만 증가', '변화량 0곳 초과 · ' + t + '곳 미만'], [colors[4], t + '곳 이상 증가', '변화량 ' + t + '곳 이상']]
          : [[colors[0], t + labelUnit + ' 이상 감소', '−' + t + unit + ' 이하'], [colors[1], t + labelUnit + ' 미만 감소', '−' + t + unit + ' 초과 · 0' + unit + ' 미만'], [colors[2], '변동 없음', '0' + unit], [colors[3], t + labelUnit + ' 미만 증가', '0' + unit + ' 초과 · ' + t + unit + ' 미만'], [colors[4], t + labelUnit + ' 이상 증가', t + unit + ' 이상']],
        hint: '파랑 감소 · 분홍 증가 · 전체 관측기간의 비영 변화량 절댓값 중앙값으로 고정' + (metric === 'rate' ? ' (선택한 공통 기준연도 적용)' : '')};
    }
    const precision = metric === 'n' ? 0 : 3;
    const thresholds = [...new Set([0.2, 0.4, 0.6, 0.8].map(q => Number(quantile(values, q).toFixed(precision))))];
    const colors = thresholds.length === 4 ? greens : Array.from({length: thresholds.length + 1}, (_, i) => greens[Math.round(i * 4 / thresholds.length)]);
    const unit = metric === 'n' ? '곳' : metric === 'distance' ? 'km' : '곳/1만명';
    return {kind: 'sequential', thresholds, bounds: [values[0], values[values.length - 1]],
      fill: value => !finite(value) ? missing : colors[thresholds.filter(t => value > t).length],
      legend: colors.map((color, i) => [color,
        metric === 'n' ? (i === 0 ? format(thresholds[0]) + '곳 이하' : i === thresholds.length ? format(thresholds[i - 1] + 1) + '곳 이상' : format(thresholds[i - 1] + 1) + '–' + format(thresholds[i]) + '곳')
          : (i === 0 ? format(thresholds[0]) + ' 이하' : i === thresholds.length ? format(thresholds[i - 1]) + ' 초과' : format(thresholds[i - 1]) + '–' + format(thresholds[i])),
        i === 0 ? format(thresholds[0]) + unit + ' 이하' : i === thresholds.length ? format(thresholds[i - 1]) + unit + ' 초과' : format(thresholds[i - 1]) + unit + ' 초과 · ' + format(thresholds[i]) + unit + ' 이하']),
      hint: '2008–2025 전체 관측값의 5분위 기반 고정 구간 · 0은 유효한 수치'};
  }
  root.MedicalDisplayScale = {create, missing};
})(window);
