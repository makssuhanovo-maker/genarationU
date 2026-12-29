(function () {
  const page = document.body.dataset.contentPage;

  if (!page) return;

  const resolvePath = (source, path) => {
    return path.split(".").reduce((value, key) => {
      if (value == null) return undefined;
      return value[key];
    }, source);
  };

  const setLinkValue = (element, type, value) => {
    if (!value) return;

    if (type === "tel") {
      const normalized = value.replace(/[^\d+]/g, "");
      element.setAttribute("href", `tel:${normalized.startsWith("+") ? normalized : `+38${normalized}`}`);
      return;
    }

    if (type === "mailto") {
      element.setAttribute("href", `mailto:${value}`);
    }
  };

  const applyContent = (content) => {
    document.querySelectorAll("[data-content]").forEach((element) => {
      const value = resolvePath(content, element.dataset.content);

      if (value == null) return;

      element.textContent = String(value);
    });

    document.querySelectorAll("[data-content-attr]").forEach((element) => {
      const mappings = element.dataset.contentAttr.split(",");

      mappings.forEach((mapping) => {
        const [attribute, path] = mapping.split(":").map((part) => part.trim());
        const value = resolvePath(content, path);

        if (attribute && value != null) {
          element.setAttribute(attribute, String(value));
        }
      });
    });

    document.querySelectorAll("[data-content-link]").forEach((element) => {
      const value = resolvePath(content, element.dataset.content);

      if (value == null) return;

      setLinkValue(element, element.dataset.contentLink, String(value));
    });
    document.dispatchEvent(new Event('content:loaded'));
  };

  fetch(`./content/${page}.json`, { cache: "no-store" })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load content for ${page}`);
      }

      return response.json();
    })
    .then(applyContent)
    .catch((error) => {
      console.error(error);
    });

  // Same-origin live preview hook for /admin/ visual editor
  let highlightedEl = null;
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || msg.source !== "genu-admin") return;

    if (msg.type === "preview-content" && msg.page === page && msg.data) {
      applyContent(msg.data);
    }

    if (msg.type === "highlight" && typeof msg.path === "string") {
      if (highlightedEl) {
        highlightedEl.style.outline = "";
        highlightedEl.style.outlineOffset = "";
        highlightedEl.style.backgroundColor = "";
      }
      const target = document.querySelector(`[data-content="${CSS.escape(msg.path)}"]`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.style.outline = "3px solid #f7d843";
        target.style.outlineOffset = "6px";
        target.style.backgroundColor = "rgba(247, 216, 67, 0.18)";
        highlightedEl = target;
      }
    }
  });
})();
