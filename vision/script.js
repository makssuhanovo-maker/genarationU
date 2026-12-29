const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-nav');
const menuLinks = document.querySelectorAll('.site-nav a');
const solutionTriggers = document.querySelectorAll('.solution-trigger');

function setMenu(open) {
  if (!menuButton || !menu) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
}

menuButton?.addEventListener('click', () => {
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});

menuLinks.forEach((link) => link.addEventListener('click', () => setMenu(false)));

solutionTriggers.forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const solution = trigger.closest('.solution');
    const body = solution?.querySelector('.solution-body');
    const isOpen = trigger.getAttribute('aria-expanded') === 'true';

    solutionTriggers.forEach((otherTrigger) => {
      const otherSolution = otherTrigger.closest('.solution');
      const otherBody = otherSolution?.querySelector('.solution-body');
      otherTrigger.setAttribute('aria-expanded', 'false');
      if (otherBody) otherBody.hidden = true;
      otherSolution?.classList.remove('is-open');
    });

    if (!isOpen) {
      trigger.setAttribute('aria-expanded', 'true');
      if (body) body.hidden = false;
      solution?.classList.add('is-open');
    }
  });
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

const supportDialog = document.querySelector('#support-dialog');
const supportForm = document.querySelector('#support-form');
let supportOpener;
document.querySelectorAll('[data-support-project]').forEach((button) => {
  button.addEventListener('click', () => {
    supportOpener = button;
    supportForm.querySelector('.form-status').textContent = '';
    supportForm.elements.project.value = button.dataset.supportProject || 'Співпраця з Молодіжною візією';
    supportDialog.showModal();
  });
});
supportDialog?.querySelector('[data-close-support]').addEventListener('click', () => supportDialog.close());
supportDialog?.addEventListener('close', () => supportOpener?.focus({ preventScroll: true }));
supportDialog?.addEventListener('click', (event) => {
  if (event.target !== supportDialog) return;
  const rect = supportDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) supportDialog.close();
});
supportForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!supportForm.reportValidity()) return;
  const button = supportForm.querySelector('[type="submit"]');
  const status = supportForm.querySelector('.form-status');
  button.disabled = true;
  status.textContent = 'Надсилаємо пропозицію…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch('https://formsubmit.co/ajax/ugeneration2023@gmail.com', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: supportForm.elements.name.value.trim(),
        email: supportForm.elements.email.value.trim(),
        project: supportForm.elements.project.value,
        message: supportForm.elements.message.value.trim(),
        _subject: 'Пропозиція підтримки — Молодіжна візія Чернігівщини',
        _template: 'table',
        _honey: supportForm.elements._honey.value,
      }),
    });
    const result = await response.json();
    if (!response.ok || (result.success !== true && result.success !== 'true')) throw new Error('Submission failed');
    supportForm.reset();
    status.textContent = 'Дякуємо! Пропозицію надіслано. Команда відповість на вашу електронну пошту.';
  } catch {
    status.textContent = 'Не вдалося надіслати пропозицію. Ваш текст збережено у формі: спробуйте ще раз або скористайтеся посиланням на пошту нижче.';
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
  }
});
