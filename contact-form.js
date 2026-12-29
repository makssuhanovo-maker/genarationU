(function () {
  const TARGET_EMAIL = "ugeneration2023@gmail.com";
  const ENDPOINT = `https://formsubmit.co/ajax/${TARGET_EMAIL}`;

  const TOPICS = [
    "Запит на послугу — Адвокація",
    "Запит на послугу — Молодіжні політики",
    "Запит на послугу — Політична освіта",
    "Доступ до курсу",
    "Запит на річний звіт",
    "Скарга через сайт",
    "Пропозиція через сайт",
    "Загальне звернення"
  ];

  const modal = document.createElement("div");
  modal.className = "contact-modal";
  modal.id = "contact-modal";
  modal.hidden = true;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "contact-modal-title");
  modal.innerHTML = `
    <div class="contact-modal-backdrop" data-contact-close></div>
    <div class="contact-modal-dialog">
      <button class="contact-modal-close" type="button" data-contact-close aria-label="Закрити форму">×</button>
      <span class="eyebrow">Зворотний зв'язок</span>
      <h2 id="contact-modal-title">Напишіть команді</h2>
      <p class="contact-modal-lead">Заповніть коротку форму — ми отримаємо ваше повідомлення на пошту та відповімо якнайшвидше.</p>
      <form class="contact-form" data-contact-form>
        <input type="text" name="_honey" tabindex="-1" autocomplete="off" class="contact-honeypot" aria-hidden="true">
        <label class="contact-field">
          <span>Тема</span>
          <select name="topic" data-contact-topic>
            ${TOPICS.map((topic) => `<option value="${topic}">${topic}</option>`).join("")}
          </select>
        </label>
        <label class="contact-field">
          <span>Ваше ім'я</span>
          <input type="text" name="name" required placeholder="Як до вас звертатися">
        </label>
        <label class="contact-field">
          <span>Email або Telegram</span>
          <input type="text" name="contact" required placeholder="name@example.com або @username">
        </label>
        <label class="contact-field">
          <span>Повідомлення</span>
          <textarea name="message" rows="4" required placeholder="Коротко опишіть запит, ідею або питання"></textarea>
        </label>
        <p class="contact-form-status" data-contact-status role="status" aria-live="polite"></p>
        <div class="contact-form-actions">
          <button class="button button-primary" type="submit" data-contact-submit>Надіслати</button>
          <a class="text-link" data-contact-fallback href="mailto:${TARGET_EMAIL}">Або відкрити пошту</a>
        </div>
      </form>
      <div class="contact-form-success" data-contact-success hidden>
        <strong>Дякуємо! Повідомлення надіслано.</strong>
        <p>Команда «Покоління Ю» перегляне ваше звернення й повернеться з відповіддю.</p>
        <button class="button button-primary" type="button" data-contact-close>Закрити</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const form = modal.querySelector("[data-contact-form]");
  const topicSelect = modal.querySelector("[data-contact-topic]");
  const statusNode = modal.querySelector("[data-contact-status]");
  const submitButton = modal.querySelector("[data-contact-submit]");
  const successBox = modal.querySelector("[data-contact-success]");
  const fallbackLink = modal.querySelector("[data-contact-fallback]");
  let lastTrigger = null;

  const guessTopic = (href) => {
    const lower = decodeURIComponent(href).toLowerCase();
    if (lower.includes("адвокаці")) return "Запит на послугу — Адвокація";
    if (lower.includes("молодіжн") && lower.includes("політик")) return "Запит на послугу — Молодіжні політики";
    if (lower.includes("політичн") && lower.includes("освіт")) return "Запит на послугу — Політична освіта";
    if (lower.includes("курс")) return "Доступ до курсу";
    if (lower.includes("звіт")) return "Запит на річний звіт";
    if (lower.includes("скарг")) return "Скарга через сайт";
    if (lower.includes("пропозиц")) return "Пропозиція через сайт";
    return "Загальне звернення";
  };

  const openModal = (href, trigger) => {
    lastTrigger = trigger || null;
    topicSelect.value = guessTopic(href);
    fallbackLink.href = href;
    statusNode.textContent = "";
    statusNode.className = "contact-form-status";
    form.hidden = false;
    successBox.hidden = true;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => modal.querySelector('input[name="name"]')?.focus(), 40);
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
    lastTrigger?.focus();
  };

  modal.querySelectorAll("[data-contact-close]").forEach((el) => {
    el.addEventListener("click", closeModal);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  // Intercept action buttons pointing to the org email (keep plain email text links clickable if desired)
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="mailto:"]');
    if (!link || modal.contains(link)) return;
    if (!link.href.toLowerCase().includes(TARGET_EMAIL)) return;
    if (!link.classList.contains("button")) return;
    event.preventDefault();
    openModal(link.href, link);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    if (data.get("_honey")) return;

    const payload = {
      _subject: `[generationu.space] ${data.get("topic")}`,
      _template: "table",
      "Тема": data.get("topic"),
      "Ім'я": data.get("name"),
      "Контакт": data.get("contact"),
      "Повідомлення": data.get("message")
    };

    submitButton.disabled = true;
    statusNode.textContent = "Надсилаємо...";
    statusNode.className = "contact-form-status";

    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      form.reset();
      form.hidden = true;
      successBox.hidden = false;
    } catch (error) {
      console.error(error);
      statusNode.textContent = "Не вдалося надіслати форму. Спробуйте ще раз або скористайтеся посиланням «Або відкрити пошту».";
      statusNode.className = "contact-form-status is-error";
    } finally {
      submitButton.disabled = false;
    }
  });
})();
