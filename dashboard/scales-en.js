/* English copy for the map. Always use the bins and colors from display-scales.js. */
(function (root) {
  'use strict';
  const format = new Intl.NumberFormat('en-US', {maximumFractionDigits: 3}).format;
  const riskRule = 'An observed decline of at least 3% in the number of facilities over three years';
  const distanceRule = 'An increase of at least 3% and at least 100 m in mean distance';
  const priorityRule = 'Top 46 by forecast score and top 30% by distance in 2025';

  function categories(metric) {
    if (metric === 'outcome') {
      const entries = ['Below threshold', 'Decline ≥3%'].flatMap((label, met) =>
        ['Outside top 23', 'Top 23'].map((rank, selected) => [
          `${label} · ${rank}`,
          (met ? 'Facility count fell by at least 3% over three years.' : 'Facility count did not fall by 3% or more over three years.') +
            (selected ? ' Ranked in the national top 23 by predicted risk score.' : ' Ranked outside the national top 23 by predicted risk score.')
        ])
      );
      return [entries, riskRule + ' · Top 23 nationwide by predicted risk score'];
    }
    if (metric === 'worse') {
      return [[
        ['Criteria not met', 'The change in mean distance was below 3% or below 100 m.'],
        ['Criteria met', distanceRule + '.']
      ], distanceRule];
    }
    return [[
      ['Not a candidate', 'The region did not meet both the forecast score and distance criteria.'],
      ['Priority candidate', priorityRule + '.']
    ], priorityRule];
  }

  function changes(metric, threshold, baseYear) {
    const count = metric === 'delta';
    const unit = count ? '' : metric === 'rate' ? '%' : ' m';
    const t = format(threshold) + unit;
    const field = count ? 'Net change in facilities' : metric === 'rate' ? 'Percent change' : 'Distance change';
    const single = count && threshold === 2;
    return [[
      [count ? `≤ −${t}` : `Down ≥${t}`, `${field} ≤ −${t}`],
      [single ? '−1' : `Down <${t}`, `−${t} < ${field.toLowerCase()} < 0${unit}`],
      ['No change', `${field} = 0${unit}`],
      [single ? '+1' : `Up <${t}`, `0${unit} < ${field.toLowerCase()} < ${t}`],
      [count ? `≥ +${t}` : `Up ≥${t}`, `${field} ≥ ${t}`]
    ], 'Blue indicates a decrease and pink an increase. The cutoff is the median absolute nonzero change across all observation years' +
      (metric === 'rate' ? `, using ${baseYear} as the common baseline` : '')];
  }

  function intervals(scale, metric) {
    const {kind, thresholds, bounds} = scale;
    const count = metric === 'n';
    const field = count ? 'facilities' : metric === 'distance' ? 'distance (km)' : 'facilities per 10,000 residents';
    const entries = scale.legend.map((_, i) => {
      const first = i === 0, last = i === thresholds.length;
      const lo = first ? bounds[0] : thresholds[i - 1];
      const hi = last ? bounds[1] : thresholds[i];
      if (kind === 'rank') {
        const range = `${first ? lo : lo + 1}–${hi}`;
        return [range, `National ranks ${range}, inclusive`];
      }
      if (kind === 'score') {
        const a = lo.toFixed(1), b = hi.toFixed(1);
        return [`${a}–${b}`, `${a} ≤ score ${last ? '≤' : '<'} ${b}`];
      }
      if (count) {
        const label = first ? `≤ ${format(hi)}` : last ? `≥ ${format(lo + 1)}` : `${format(lo + 1)}–${format(hi)}`;
        return [label, `${label} facilities`];
      }
      if (first) return [`≤ ${format(hi)}`, `${field} ≤ ${format(hi)}`];
      if (last) return [`> ${format(lo)}`, `${field} > ${format(lo)}`];
      return [`${format(lo)}–${format(hi)}`, `${format(lo)} < ${field} ≤ ${format(hi)}`];
    });
    const hints = {
      rank: 'Darker colors indicate higher national ranks. Rank intervals are fixed across years and random seeds',
      score: 'Scores are not calibrated probabilities. Score intervals are fixed across years and random seeds',
      sequential: 'Fixed quintile intervals based on pooled observations from 2008–2025. Zero is a valid observation'
    };
    return [entries, hints[kind]];
  }

  root.AtlasScaleEN = function (scale, {metric, baseYear}) {
    let copy;
    switch (scale.kind) {
      case 'missing': copy = [[], 'No verified values are available']; break;
      case 'categorical': copy = categories(metric); break;
      case 'diverging': copy = changes(metric, scale.thresholds[2], baseYear); break;
      default: copy = intervals(scale, metric);
    }
    const [entries, hint] = copy;
    return {...scale, hint, legend: scale.legend.map(([color], i) => [color, ...entries[i]])};
  };
})(window);
