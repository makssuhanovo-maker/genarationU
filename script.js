const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('.site-nav');
const navLinks = [...document.querySelectorAll('.site-nav a')];
const header = document.querySelector('.site-header');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

let scheduled = false;
function updateNavigation() {
  scheduled = false;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  progressBar.style.transform = `scaleX(${ratio})`;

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

// Seamless editorial marquee for manifesto strip
const manifesto = document.querySelector('.manifesto-strip');
if (manifesto && !reducedMotion) {
  const itemsHtml = manifesto.innerHTML;
  const chunk = `${itemsHtml}<span aria-hidden="true">↗</span>${itemsHtml}<span aria-hidden="true">✳</span>`;
  manifesto.classList.add('is-marquee');
  manifesto.innerHTML = `<div class="manifesto-track">${chunk}${chunk}</div>`;
}

// Staggered scroll reveals + meter bar fill + stat count-up
if ('IntersectionObserver' in window && !reducedMotion) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -30px 0px' });

  // Assign gentle stagger delay to sibling reveal cards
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

  // Animate finance progress meters smoothly on reveal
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

  // Smooth count-up animation for hero KPI numbers
  const statNodes = document.querySelectorAll('.hero-stats dt');
  const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      counterObserver.unobserve(entry.target);
      const node = entry.target;
      const raw = node.textContent.trim();
      const match = raw.match(/^(\d+)(.*)$/);
      if (!match) return;
      const target = Number(match[1]);
      const suffix = match[2];
      const duration = 950;
      const start = performance.now();
      const tick = now => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        node.textContent = `${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 });

  statNodes.forEach(node => counterObserver.observe(node));
}
