/* The locale lives outside the analysis state. A URL overrides this visit only.
   Dictionaries are local and loaded before this module or any research data. */
(function (env) {
  'use strict';
  const {messages} = env;
  env.has = key => Object.hasOwn(messages[env.lang], key);
  env.t = (key, values) => {
    const template = messages[env.lang][key];
    if (template === undefined) throw Error('Missing Atlas translation: ' + key);
    return values ? template.replace(/\{(\w+)\}/g, (_, key) => values[key]) : template;
  };
  if (typeof document === 'undefined') return;
  const find = selector => document.querySelector(selector);
  const buttons = document.querySelectorAll('.language-switch [data-lang]');
  function applyStatic() {
    document.documentElement.lang = env.lang;
    document.title = env.t('title');
    // Open the research site in the same language without changing its stored preference.
    const link = find('#research-site');
    const destination = new URL(link.href);
    destination.searchParams.set('lang', env.lang);
    link.href = destination.href;
    // Only trusted, constant section copy contains <br> tags.
    document.querySelectorAll('[data-msg]').forEach(node => {
      node.innerHTML = env.t(node.dataset.msg);
    });
    document.querySelectorAll('[data-aria]').forEach(node => {
      node.setAttribute('aria-label', env.t(node.dataset.aria));
    });
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === env.lang)));
  }

  function selectLanguage(lang) {
    if (lang !== 'ko' && lang !== 'en') return;
    try { localStorage.setItem(env.key, lang); } catch (_) {}
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(history.state, '', url.href);
    } catch (_) {} // Sandboxed previews may disable both storage and history.
    if (env.lang === lang) return;
    const search = find('#search');
    const query = search.value, resultsOpen = !find('#search-results').hidden;
    const hierarchyOpen = find('.hierarchy').open;
    const scroll = ['.settings-panel','#search-results','#result-scroll',
      '.national-table .table-wrap','.group-summary .table-wrap'].map(selector => {
      const el = find(selector);
      return [selector, el?.scrollTop || 0, el?.scrollLeft || 0];
    });
    env.lang = lang;
    applyStatic();
    // Keep the original camera, metric, active tabs, selections and data objects.
    const app = window.MedicalExplorer;
    if (app.state.notice) app.state.notice = env.t('limit');
    app.render({languageOnly:true});
    syncSettingsToggle();
    find('.hierarchy').open = hierarchyOpen;
    find('#search').value = query;
    if (resultsOpen) searchResults(query);
    for (const [selector, top, left] of scroll) {
      const el = find(selector);
      if (el) { el.scrollTop = top; el.scrollLeft = left; }
    }
    document.dispatchEvent(new CustomEvent('atlas:language',{detail:{lang}}));
  }

  applyStatic();
  buttons.forEach(button => {
    button.addEventListener('click', () => selectLanguage(button.dataset.lang));
  });
})(window.AtlasI18n);
