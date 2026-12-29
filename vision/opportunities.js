const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-nav');
const opportunities = window.OPPORTUNITIES || [];
const search = document.querySelector('#registry-search');
const districtFilter = document.querySelector('#district-filter');
const councilFilter = document.querySelector('#council-filter');
const resourceFilter = document.querySelector('#resource-filter');
const sortSelect = document.querySelector('#sort-select');
const body = document.querySelector('#registry-body');
const count = document.querySelector('#registry-count');
const stats = document.querySelector('#registry-stats');

function setMenu(open) {
  if (!menuButton || !menu) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
}

menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
document.querySelectorAll('.site-nav a').forEach((link) => link.addEventListener('click', () => setMenu(false)));

const esc = (value = '') => String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
const missing = (value, fallback = 'Інформація відсутня') => value && value.trim() ? value : fallback;
const status = (item) => item.councilStatus || 'Інформація відсутня';

function documentLinks(urls, label = 'Відкрити джерело') {
  if (!urls?.length) return '';
  return `<div class="details-links">${urls.map((url, index) => `<a class="source-link" href="${esc(url)}" target="_blank" rel="noreferrer">${label}${urls.length > 1 ? ` ${index + 1}` : ''} <span aria-hidden="true">↗</span></a>`).join('')}</div>`;
}

function linksForTable(item) {
  const links = [
    ...item.programLinks.map((url) => ({ url, label: 'Цільова програма' })),
    ...item.strategyLinks.map((url) => ({ url, label: 'Стратегія громади' })),
  ];
  return links.map(({ url, label }, index) => `<a class="source-link" href="${esc(url)}" target="_blank" rel="noreferrer">${label}${links.filter((link) => link.label === label).length > 1 ? ` ${index + 1}` : ''} <span aria-hidden="true">↗</span></a>`).join('');
}

function detailCard(title, value, urls = [], linkLabel = 'Відкрити джерело', className = '') {
  const paragraphs = missing(value).split(/\n\s*\n/).map((paragraph) => `<p>${esc(paragraph)}</p>`).join('');
  return `<article class="detail-card ${className}"><h3>${esc(title)}</h3>${paragraphs}${documentLinks(urls, linkLabel)}</article>`;
}

function programCard(item) {
  return `<article class="detail-card detail-card-wide detail-program"><h3>Цільова програма</h3><p>${esc(missing(item.program))}</p>${documentLinks(item.programLinks, 'Відкрити програму')}<div class="detail-subgrid"><div><h4>Бюджет цільової програми</h4><p>${esc(missing(item.programBudget))}</p></div><div><h4>Пріоритети цільової програми</h4><p>${esc(missing(item.programComponent))}</p></div></div></article>`;
}

function supplementaryCards(item) {
  return [
    detailCard('Суміжні програми', item.adjacentPrograms, item.adjacentProgramLinks, 'Відкрити джерело', 'detail-card-wide'),
    detailCard('Громадський бюджет участі', item.participatoryBudget, item.participatoryBudgetLinks),
    detailCard('Шкільний громадський бюджет', item.schoolBudget, item.schoolBudgetLinks),
  ].join('');
}

function fillDistricts() {
  [...new Set(opportunities.map((item) => item.district))].sort((a, b) => a.localeCompare(b, 'uk')).forEach((district) => {
    districtFilter.insertAdjacentHTML('beforeend', `<option value="${esc(district)}">${esc(district.replace(' район', ''))}</option>`);
  });
}

function applyQueryFilters() {
  const district = new URLSearchParams(window.location.search).get('district')?.replace('Новгород-сіверський', 'Новгород-Сіверський');
  if (district && [...districtFilter.options].some((option) => option.value === district)) {
    districtFilter.value = district;
  }
}

function filteredItems() {
  const query = search.value.trim().toLowerCase();
  const result = opportunities.filter((item) => {
    const haystack = [item.district, item.community, item.councilStatus, item.space, item.program, item.strategy, item.adjacentPrograms].join(' ').toLowerCase();
    const councilMatch = !councilFilter.value || (councilFilter.value === 'active' ? status(item) === 'Діє' : status(item) !== 'Діє');
    const resourceMatch = !resourceFilter.value || (resourceFilter.value === 'space' && item.hasSpace) || (resourceFilter.value === 'program' && item.hasProgram) || (resourceFilter.value === 'strategy' && item.hasStrategy);
    return (!query || haystack.includes(query)) && (!districtFilter.value || item.district === districtFilter.value) && councilMatch && resourceMatch;
  });
  return result.sort((a, b) => {
    if (sortSelect.value === 'index-desc') return b.interactionIndex - a.interactionIndex || a.community.localeCompare(b.community, 'uk');
    if (sortSelect.value === 'index-asc') return a.interactionIndex - b.interactionIndex || a.community.localeCompare(b.community, 'uk');
    if (sortSelect.value === 'district') return a.district.localeCompare(b.district, 'uk') || a.community.localeCompare(b.community, 'uk');
    if (sortSelect.value === 'council') return status(a).localeCompare(status(b), 'uk') || a.community.localeCompare(b.community, 'uk');
    return a.community.localeCompare(b.community, 'uk');
  });
}

function renderStats(items) {
  const values = [
    [items.length, 'громад у реєстрі'],
    [items.filter((item) => status(item) === 'Діє').length, 'громад, де діє молодіжна рада'],
    [items.reduce((sum, item) => sum + item.spaceCount, 0), `просторів і центрів · громад із ними: ${items.filter((item) => item.hasSpace).length}`],
    [items.filter((item) => item.hasProgram).length, 'громад із цільовою програмою'],
  ];
  stats.innerHTML = values.map(([number, label]) => `<article><strong>${number}</strong><span>${label}</span></article>`).join('');
}

function indexCell(item) {
  if (!Number.isFinite(item.interactionIndex)) return '<span class="muted-cell">Інформація відсутня</span>';
  const value = item.interactionIndex.toLocaleString('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `<div class="interaction-index"><strong>${value}</strong><span>із 4</span><meter min="0" max="4" value="${item.interactionIndex}" aria-label="Індекс взаємодії молоді та влади: ${value} із 4"></meter></div>`;
}

function render() {
  const items = filteredItems();
  count.textContent = `Показано: ${items.length} з ${opportunities.length} громад`;
  renderStats(items);
  body.innerHTML = items.map((item, index) => {
    const tags = [item.hasSpace && 'Молодіжний простір або центр', item.hasProgram && 'Цільова програма', item.hasStrategy && 'Стратегія громади'].filter(Boolean);
    return `<tr class="registry-row"><td><span class="district-label">${esc(item.district)}</span><b>${esc(item.community)}</b></td><td><span class="status-pill ${status(item) === 'Діє' ? 'is-active' : ''}">${esc(status(item))}</span></td><td>${indexCell(item)}</td><td>${tags.length ? tags.map((tag) => `<span class="registry-tag">${tag}</span>`).join('') : '<span class="muted-cell">Інформація відсутня</span>'}</td><td><div class="source-links">${linksForTable(item) || '<span class="muted-cell">Інформація відсутня</span>'}</div></td><td><button class="details-button" type="button" aria-expanded="false" aria-controls="details-${index}" data-details="${index}">Переглянути інформацію <span aria-hidden="true">+</span></button></td></tr><tr class="registry-details" id="details-${index}" hidden><td colspan="6"><div class="details-grid">${detailCard('Молодіжна рада: контакти', item.councilContact, item.councilLinks, 'Відкрити сторінку')}${detailCard('Профільний відділ та контакти', item.department, item.departmentLinks, 'Відкрити сторінку')}${detailCard(`Молодіжні простори та центри${item.hasSpace ? ` · об’єктів: ${item.spaceCount}` : ''}`, item.space, item.spaceLinks, 'Відкрити сторінку', 'detail-card-wide')}${programCard(item)}${detailCard('Стратегія громади: пріоритети для молоді', item.strategy, item.strategyLinks, 'Відкрити стратегію', 'detail-card-wide')}${supplementaryCards(item)}</div></td></tr>`;
  }).join('') || '<tr><td colspan="6" class="registry-empty">За цими умовами громади не знайдено. Змініть запит або скиньте фільтри.</td></tr>';
}

document.querySelector('#registry-reset').addEventListener('click', () => {
  search.value = ''; districtFilter.value = ''; councilFilter.value = ''; resourceFilter.value = ''; sortSelect.value = 'community'; render();
});

[search, districtFilter, councilFilter, resourceFilter, sortSelect].forEach((control) => control.addEventListener(control === search ? 'input' : 'change', render));
body.addEventListener('click', (event) => {
  const button = event.target.closest('.details-button');
  if (!button) return;
  const details = document.querySelector(`#details-${button.dataset.details}`);
  const open = button.getAttribute('aria-expanded') === 'true';
  body.querySelectorAll('.registry-details').forEach((row) => { row.hidden = true; });
  body.querySelectorAll('.details-button').forEach((item) => { item.setAttribute('aria-expanded', 'false'); item.querySelector('span').textContent = '+'; });
  if (!open) {
    details.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.querySelector('span').textContent = '−';
  }
});

fillDistricts();
applyQueryFilters();
render();
