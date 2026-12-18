/* Only the province labels correspond to real places. The tile names and
 * identifiers belong to the demo, even when a code resembles an official one.
 */
(function (root) {
  'use strict';
  // Korean long name, English display name, compact name, search-only aliases.
  const provinces = {
    서울: ['서울특별시', 'Seoul', 'Seoul', 'Seoul Special City', 'Seoul-si'],
    부산: ['부산광역시', 'Busan', 'Busan', 'Busan Metropolitan City', 'Busan-si'],
    대구: ['대구광역시', 'Daegu', 'Daegu', 'Daegu Metropolitan City', 'Daegu-si'],
    인천: ['인천광역시', 'Incheon', 'Incheon', 'Incheon Metropolitan City', 'Incheon-si'],
    광주: ['광주광역시', 'Gwangju', 'Gwangju', 'Gwangju Metropolitan City'],
    대전: ['대전광역시', 'Daejeon', 'Daejeon', 'Daejeon Metropolitan City', 'Daejeon-si'],
    울산: ['울산광역시', 'Ulsan', 'Ulsan', 'Ulsan Metropolitan City', 'Ulsan-si'],
    세종: ['세종특별자치시', 'Sejong Special Self-Governing City', 'Sejong', 'Sejong City'],
    경기: ['경기도', 'Gyeonggi-do', 'Gyeonggi', 'Gyeonggi Province'],
    강원: ['강원특별자치도', 'Gangwon State', 'Gangwon', '강원도', '강원자치도', 'Gangwon-do', 'Gangwon Province', 'Gangwon Special Self-Governing Province'],
    충북: ['충청북도', 'Chungcheongbuk-do', 'Chungbuk', 'North Chungcheong', 'Chungcheongbuk Province'],
    충남: ['충청남도', 'Chungcheongnam-do', 'Chungnam', 'South Chungcheong', 'Chungcheongnam Province'],
    전북: ['전북특별자치도', 'Jeonbuk State', 'Jeonbuk', '전라북도', '전북자치도', 'Jeonbuk-do', 'Jeollabuk-do', 'North Jeolla', 'Jeonbuk Special Self-Governing Province'],
    전남: ['전라남도', 'Jeollanam-do', 'Jeonnam', 'South Jeolla', 'Jeollanam Province'],
    경북: ['경상북도', 'Gyeongsangbuk-do', 'Gyeongbuk', 'North Gyeongsang', 'Gyeongsangbuk Province'],
    경남: ['경상남도', 'Gyeongsangnam-do', 'Gyeongnam', 'South Gyeongsang', 'Gyeongsangnam Province'],
    제주: ['제주특별자치도', 'Jeju Special Self-Governing Province', 'Jeju', '제주도', 'Jeju-do', 'Jeju Province']
  };

  const province = sido => provinces[sido]?.[1] || '';
  const provinceShort = sido => provinces[sido]?.[2] || '';
  const examples = new Map([
    ['가온군', 'Gaon-gun'],
    ['다온시', 'Daon-si'],
    ['해솔군', 'Haesol-gun'],
    ['제외 지역', 'Excluded area']
  ]);
  const clean = text => text.normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
  const names = new Map();
  const records = new Map();
  const exact = new Set();

  for (const {code, sido, name, gun, seoul} of root.RESEARCH_DATA.regions) {
    const id = name.match(/^가상(\d+)[군시]$/)?.[1];
    const type = gun ? 'County' : 'City';
    const district = id ? `Demo ${type} ${id}` : examples.get(name);
    if (!district || !province(sido)) throw new Error('Unknown demo region ' + code);
    const compact = id ? `${type} ${id}` : district;
    const full = district + ', ' + province(sido);
    names.set(name, district);

    // Allow both name orders, mixed-language searches, and shortened forms.
    const local = new Set([name, district, compact, code]);
    if (id) {
      local.add(id);
      local.add('Demo ' + id);
      local.add('Demo ' + id + (gun ? '-gun' : '-si'));
      local.add('가상' + id);
    } else if (!seoul) {
      const stem = district.replace(/-(gun|si)$/, '');
      local.add(stem);
      local.add(stem + ' ' + type);
      local.add(name.slice(0, -1));
    }
    const prefixes = [sido, ...provinces[sido]].map(clean);
    const aliases = new Set([...local].map(clean));
    const search = new Set([...aliases, ...prefixes]);
    for (const area of aliases) {
      for (const prefix of prefixes) {
        search.add(prefix + area);
        search.add(area + prefix);
      }
    }
    for (const term of search) exact.add(term);
    records.set(String(code), {
      district, compact, full, search, partial: [...aliases, ...prefixes].join('|')
    });
  }

  // Normalize the query once per keystroke. Exact codes outrank substrings.
  let last, queryText, terms;
  function matches(code, query = '') {
    const record = records.get(String(code));
    if (!record) return false;
    if (query !== last) {
      last = query;
      queryText = clean(query);
      terms = query.split(/[\s,]+/).map(clean).filter(Boolean);
    }
    if (!queryText) return query.trim() === '';
    if (exact.has(queryText)) return record.search.has(queryText);
    return record.partial.includes(queryText) || (terms.length > 1 && terms.every(term =>
      exact.has(term) ? record.search.has(term) : record.partial.includes(term)
    ));
  }

  const district = code => records.get(String(code))?.district || '';
  root.AtlasPlaces = Object.freeze({
    province, provinceShort, matches, district, short: district,
    city: name => names.get(name) || '',
    compact: code => records.get(String(code))?.compact || '',
    full: code => records.get(String(code))?.full || ''
  });
})(window);
