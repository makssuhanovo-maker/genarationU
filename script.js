const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('.site-nav');
const navLinks = [...document.querySelectorAll('.site-nav a')];
const header = document.querySelector('.site-header');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Theme switcher (follows OS prefers-color-scheme by default; manual click overrides)
const themeBtn = document.querySelector('[data-theme-toggle]');
const brandLogo = document.querySelector('[data-brand-logo]');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const systemLightQuery = matchMedia('(prefers-color-scheme: light)');

const getSavedTheme = () => {
  try {
    const saved = localStorage.getItem('genu-theme');
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch (e) {
    return null;
  }
};

const applyTheme = (theme) => {
  const isLight = theme === 'light';
  if (isLight) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  if (brandLogo) {
    brandLogo.src = isLight
      ? './assets/logo-horizontal-blue.svg'
      : './assets/logo-horizontal-white.svg';
  }
  if (themeMeta) {
    themeMeta.setAttribute('content', isLight ? '#ffffff' : '#042c60');
  }
  themeBtn?.setAttribute('aria-pressed', String(isLight));
  themeBtn?.setAttribute('aria-label', isLight ? 'Увімкнути темну синю тему' : 'Увімкнути світлу білу тему');
};

const resolveInitialTheme = () => getSavedTheme() || (systemLightQuery.matches ? 'light' : 'dark');
applyTheme(resolveInitialTheme());

systemLightQuery.addEventListener?.('change', (e) => {
  if (!getSavedTheme()) {
    applyTheme(e.matches ? 'light' : 'dark');
  }
});

themeBtn?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(next);
  try { localStorage.setItem('genu-theme', next); } catch (e) {}
});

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

// Clean URL smooth anchor navigation (keeps address bar free of #section hashes)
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
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  } else {
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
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

// Top reading progress hairline
const progressBar = document.createElement('div');
progressBar.className = 'scroll-progress';
progressBar.setAttribute('aria-hidden', 'true');
document.body.appendChild(progressBar);

const sections = navLinks.map(link => {
  const href = link.getAttribute('href');
  return href?.startsWith('#') ? document.getElementById(href.slice(1)) : null;
}).filter(Boolean);

const heroCanvas = document.querySelector('.hero-canvas');
const heroImg = document.querySelector('.hero-canvas-img');

let scheduled = false;
function updateNavigation() {
  scheduled = false;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  progressBar.style.transform = `scaleX(${ratio})`;
  header?.classList.toggle('is-scrolled', window.scrollY > 12);

  if (heroCanvas && heroImg && !reducedMotion && window.innerWidth > 760) {
    const heroHeight = heroCanvas.offsetHeight || 600;
    if (window.scrollY <= heroHeight + 100) {
      const offset = Math.min(heroHeight * 0.14, window.scrollY * 0.18);
      heroImg.style.setProperty('--hero-parallax', `${offset.toFixed(1)}px`);
    }
  }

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

// Staggered scroll reveals + animated finance meters
if ('IntersectionObserver' in window && !reducedMotion) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -30px 0px' });

  document.querySelectorAll('.reveal').forEach(element => {
    const parent = element.parentElement;
    if (parent) {
      const siblings = [...parent.children].filter(el => el.classList.contains('reveal'));
      const idx = siblings.indexOf(element);
      if (siblings.length > 1 && idx > 0) {
        element.style.setProperty('--reveal-delay', `${Math.min(idx * 70, 280)}ms`);
      }
    }
    if (element.getBoundingClientRect().top > innerHeight) {
      element.classList.add('will-reveal');
      observer.observe(element);
    }
  });

  const meterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-filled');
      meterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.2 });

  document.querySelectorAll('.meter span').forEach(bar => {
    if (bar.getBoundingClientRect().top > innerHeight * 0.9) {
      bar.classList.add('is-primed');
      meterObserver.observe(bar);
    }
  });
}

// Horizontal projects rail controls with smart disabled states
const projectsRail = document.querySelector('[data-projects-rail]');
const prevRailBtn = document.querySelector('[data-carousel-prev]');
const nextRailBtn = document.querySelector('[data-carousel-next]');
if (projectsRail) {
  const scrollAmount = () => {
    const card = projectsRail.querySelector('.project-tile');
    return card ? card.getBoundingClientRect().width + 20 : 346;
  };
  const syncRailButtons = () => {
    const max = Math.max(0, projectsRail.scrollWidth - projectsRail.clientWidth - 4);
    if (prevRailBtn) prevRailBtn.disabled = projectsRail.scrollLeft <= 4;
    if (nextRailBtn) nextRailBtn.disabled = projectsRail.scrollLeft >= max;
  };
  prevRailBtn?.addEventListener('click', () => {
    projectsRail.scrollBy({ left: -scrollAmount(), behavior: reducedMotion ? 'auto' : 'smooth' });
  });
  nextRailBtn?.addEventListener('click', () => {
    projectsRail.scrollBy({ left: scrollAmount(), behavior: reducedMotion ? 'auto' : 'smooth' });
  });
  projectsRail.addEventListener('scroll', syncRailButtons, { passive: true });
  window.addEventListener('resize', syncRailButtons);
  syncRailButtons();
}

// Subtle cobalt cursor sheen on deep-navy service cards
if (!reducedMotion) {
  document.querySelectorAll('.service-offer-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    }, { passive: true });
  });
}
