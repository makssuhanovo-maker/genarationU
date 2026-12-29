const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('.site-nav');
const navLinks = [...document.querySelectorAll('.site-nav a')];
const header = document.querySelector('.site-header');

const closeMenu = () => {
  siteNav?.classList.remove('is-open');
  navToggle?.setAttribute('aria-expanded', 'false');
  navToggle?.setAttribute('aria-label', 'Відкрити меню');
};

navToggle?.addEventListener('click', () => {
  const open = siteNav.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
});
navLinks.forEach(link => link.addEventListener('click', closeMenu));

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const href = link.getAttribute('href');
  if (!href || href === '#') return;
  const target = href === '#top' ? document.documentElement : document.getElementById(href.slice(1));
  if (!target) return;
  event.preventDefault();
  closeMenu();
  if (href === '#top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenu();
});
document.addEventListener('click', event => {
  if (!header?.contains(event.target)) closeMenu();
});

const sections = navLinks.map(link => {
  const href = link.getAttribute('href');
  return href?.startsWith('#') ? document.getElementById(href.slice(1)) : null;
}).filter(Boolean);

let scheduled = false;
function updateNavigation() {
  scheduled = false;
  const marker = (header?.getBoundingClientRect().height || 80) + 100;
  let active = null;
  sections.forEach(section => {
    if (section.getBoundingClientRect().top <= marker) active = section;
  });
  navLinks.forEach(link => {
    const selected = !!active && link.getAttribute('href') === '#' + active.id;
    link.classList.toggle('is-active', selected);
    if (selected) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleNavigation() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigation, { passive: true });
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('load', scheduleNavigation);
document.addEventListener('content:loaded', scheduleNavigation);
updateNavigation();

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('.reveal').forEach(element => {
    if (element.getBoundingClientRect().top > innerHeight) {
      element.classList.add('will-reveal');
      observer.observe(element);
    }
  });
}
