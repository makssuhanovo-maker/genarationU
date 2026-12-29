const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-nav');
const menuLinks = document.querySelectorAll('.site-nav a');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const panels = [...document.querySelectorAll('[role="tabpanel"]')];

function setMenu(open) {
  if (!menuButton || !menu) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
}

function activateTab(tab, focus = false) {
  const target = tab.dataset.tab;
  tabs.forEach((item) => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
  });
  panels.forEach((panel) => {
    const active = panel.dataset.panel === target;
    panel.hidden = !active;
    panel.classList.toggle('is-active', active);
  });
  if (focus) tab.focus();
  history.replaceState(null, '', `#${target}`);
}

menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
menuLinks.forEach((link) => link.addEventListener('click', () => setMenu(false)));

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === 'ArrowDown') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowUp') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    activateTab(tabs[nextIndex], true);
  });
});

const requestedTab = window.location.hash.slice(1);
const startingTab = tabs.find((tab) => tab.dataset.tab === requestedTab);
if (startingTab) activateTab(startingTab);

document.querySelectorAll('[data-report-pages]').forEach((mount) => {
  const pages = (mount.dataset.reportPages || '')
    .split(',')
    .map((page) => Number.parseInt(page.trim(), 10))
    .filter(Number.isFinite);
  if (!pages.length) return;

  const heading = document.createElement('h3');
  heading.className = 'report-pages-title';
  heading.textContent = 'Сторінки фінального дослідження';

  const intro = document.createElement('p');
  intro.className = 'report-pages-intro';
  intro.textContent = 'Таблиці, схеми та інфографіки наведено в оригінальному макеті без скорочень.';

  const grid = document.createElement('div');
  grid.className = 'report-pages-grid';
  pages.forEach((page) => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = `./images/report-pages/final-report-page-${String(page).padStart(2, '0')}.webp`;
    image.alt = `Сторінка ${page} фінального дослідження «Молодіжна візія Чернігівщини»`;
    image.loading = 'lazy';
    image.decoding = 'async';
    const caption = document.createElement('figcaption');
    caption.textContent = `Сторінка ${page}`;
    figure.append(image, caption);
    grid.append(figure);
  });

  mount.append(heading, intro, grid);
});

document.querySelectorAll('[data-open-request]').forEach((button) => {
  button.addEventListener('click', () => {
    const requestTab = tabs.find((tab) => tab.dataset.tab === 'pdf');
    if (!requestTab) return;
    activateTab(requestTab);
    requestAnimationFrame(() => document.querySelector('#requester-email')?.focus());
  });
});

document.querySelector('[data-research-request-form]')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const email = form.elements.email.value.trim();
  const status = form.querySelector('.request-form-status');
  const button = form.querySelector('button[type="submit"]');
  if (!email) return;

  button.disabled = true;
  status.textContent = 'Надсилаємо запит…';
  fetch('https://formsubmit.co/ajax/ugeneration2023@gmail.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      email,
      запит: 'Повний файл дослідження «Молодіжна візія Чернігівщини»',
      сторінка: window.location.href,
      _subject: 'Запит на повний файл дослідження — Молодіжна візія Чернігівщини',
      _template: 'table',
      _honey: form.elements._honey.value,
    }),
  })
    .then((response) => {
      if (!response.ok) throw new Error('Request failed');
      form.reset();
      status.textContent = 'Дякуємо! Запит надіслано. Команда зв’яжеться з вами за вказаною адресою.';
    })
    .catch(() => {
      status.textContent = 'Не вдалося надіслати запит. Спробуйте ще раз трохи пізніше.';
    })
    .finally(() => { button.disabled = false; });
});
