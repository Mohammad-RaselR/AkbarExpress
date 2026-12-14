/**
 * AKBAR EXPRESS — Client-side interactions
 * Zero-dependency vanilla ES6 module covering navigation, clipboard helpers,
 * Notion-style tabs/toggles, service directory views, and inquiry formatting.
 */
(() => {
  "use strict";

  const announcer = document.querySelector("[data-live-announcer]");

  function announce(message) {
    if (!announcer) return;
    announcer.textContent = "";
    requestAnimationFrame(() => {
      announcer.textContent = message;
    });
  }

  /**
   * Copy text with graceful fallback for non-HTTPS or file:// previews.
   */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.left = "-9999px";
    document.body.appendChild(helper);
    helper.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } finally {
      document.body.removeChild(helper);
    }
    return ok;
  }

  function flashButtonLabel(button, temporaryLabel, copiedClass = "is-copied") {
    const original = button.dataset.originalLabel || button.textContent.trim();
    button.dataset.originalLabel = original;
    button.textContent = temporaryLabel;
    button.classList.add(copiedClass);

    window.clearTimeout(Number(button.dataset.resetTimer || 0));
    const timer = window.setTimeout(() => {
      button.textContent = original;
      button.classList.remove(copiedClass);
    }, 1800);
    button.dataset.resetTimer = String(timer);
  }

  function initMobileNav() {
    const toggle = document.querySelector("[data-nav-toggle]");
    const drawer = document.querySelector("[data-nav-drawer]");
    if (!toggle || !drawer) return;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      drawer.hidden = !open;
      drawer.classList.toggle("is-open", open);
    }

    toggle.addEventListener("click", () => {
      const next = toggle.getAttribute("aria-expanded") !== "true";
      setOpen(next);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 768 && !drawer.hidden) {
        setOpen(false);
      }
    });
  }

  function initCopyControls() {
    document.querySelectorAll("[data-copy]").forEach((button) => {
      button.addEventListener("click", async () => {
        const value = button.getAttribute("data-copy");
        if (!value) return;
        try {
          await copyText(value);
          flashButtonLabel(button, "Copied");
          announce(`Copied ${value}`);
        } catch {
          announce("Unable to copy automatically.");
        }
      });
    });

    const recordButton = document.querySelector("[data-copy-record]");
    if (recordButton) {
      recordButton.addEventListener("click", async () => {
        const record = [
          "AKBAR EXPRESS — Corporate Verification Record",
          "Legal Status: Limited Company (Companies Act, Act XVIII of 1994)",
          "Incorporation No.: C-161464/2017",
          "Entity Reference / ID: 731974010",
          "Incorporation Date: 9 February 2017 (Dhaka, Bangladesh)",
          "Certificate Issue No.: 154759 (Dated 13/02/2017)",
          "Issuing Authority: Registrar of Joint Stock Companies and Firms (RJSC), Bangladesh",
          "Registered Office: 762/781 Iqbal Road, Fisharighat, Kotwali, Chattogram 4000, Bangladesh"
        ].join("\n");

        try {
          await copyText(record);
          flashButtonLabel(recordButton, "Record Copied", "is-copied");
          announce("Copied full verification record.");
        } catch {
          announce("Unable to copy verification record.");
        }
      });
    }

    document.querySelectorAll("[data-print-page]").forEach((button) => {
      button.addEventListener("click", () => window.print());
    });
  }

  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach((container) => {
      const tabs = Array.from(container.querySelectorAll("[role='tab']"));
      const panels = Array.from(container.querySelectorAll("[role='tabpanel']"));
      if (!tabs.length) return;

      function activate(tab) {
        const targetId = tab.getAttribute("data-tab-target");
        tabs.forEach((item) => {
          const selected = item === tab;
          item.setAttribute("aria-selected", String(selected));
          item.tabIndex = selected ? 0 : -1;
        });

        panels.forEach((panel) => {
          panel.hidden = panel.id !== targetId;
        });
      }

      tabs.forEach((tab, index) => {
        tab.tabIndex = tab.getAttribute("aria-selected") === "true" ? 0 : -1;
        tab.addEventListener("click", () => activate(tab));
        tab.addEventListener("keydown", (event) => {
          let nextIndex = null;
          if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
          if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
          if (event.key === "Home") nextIndex = 0;
          if (event.key === "End") nextIndex = tabs.length - 1;
          if (nextIndex === null) return;
          event.preventDefault();
          tabs[nextIndex].focus();
          activate(tabs[nextIndex]);
        });
      });
    });
  }

  function initToggles() {
    document.querySelectorAll("[data-toggle-trigger]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const expanded = trigger.getAttribute("aria-expanded") === "true";
        const controlsId = trigger.getAttribute("aria-controls");
        const content = controlsId ? document.getElementById(controlsId) : null;
        if (!content) return;

        trigger.setAttribute("aria-expanded", String(!expanded));
        content.hidden = expanded;
      });
    });
  }

  function initServiceDirectory() {
    const root = document.querySelector("[data-service-directory]");
    if (!root) return;

    const filterButtons = Array.from(root.querySelectorAll("[data-filter]"));
    const viewButtons = Array.from(root.querySelectorAll("[data-view]"));
    const viewPanels = Array.from(root.querySelectorAll("[data-view-panel]"));
    const items = Array.from(root.querySelectorAll("[data-category]"));

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const category = btn.getAttribute("data-filter");
        filterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        items.forEach((item) => {
          const match = category === "all" || item.getAttribute("data-category") === category;
          item.hidden = !match;
        });
        announce(`Filtered services by ${category}.`);
      });
    });

    viewButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.getAttribute("data-view");
        viewButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        viewPanels.forEach((panel) => {
          panel.hidden = panel.getAttribute("data-view-panel") !== view;
        });
      });
    });
  }

  function initInquiryForm() {
    const form = document.querySelector("[data-inquiry-form]");
    if (!form) return;

    const serviceSelect = form.querySelector("#inq-service");
    const resultPanel = document.querySelector("[data-inquiry-result]");
    const previewEl = document.querySelector("[data-inquiry-preview]");
    const refBadge = document.querySelector("[data-inquiry-ref]");
    const copyBriefBtn = document.querySelector("[data-copy-inquiry]");
    const resetBtn = document.querySelector("[data-reset-inquiry]");

    // Preselect service when navigated from services.html?service=...
    const params = new URLSearchParams(window.location.search);
    const requestedService = params.get("service");
    if (requestedService && serviceSelect) {
      const option = Array.from(serviceSelect.options).find(
        (opt) => opt.value.toLowerCase() === requestedService.toLowerCase()
      );
      if (option) option.selected = true;
    }

    function setFieldError(name, message) {
      const input = form.elements.namedItem(name);
      const err = form.querySelector(`[data-error-for="${name}"]`);
      if (input && "setAttribute" in input) {
        input.setAttribute("aria-invalid", message ? "true" : "false");
      }
      if (err) err.textContent = message;
    }

    ["name", "contact", "details"].forEach((fieldName) => {
      const el = form.elements.namedItem(fieldName);
      if (!el) return;
      el.addEventListener("input", () => setFieldError(fieldName, ""));
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = (form.elements.namedItem("name")?.value || "").trim();
      const company = (form.elements.namedItem("company")?.value || "").trim();
      const contact = (form.elements.namedItem("contact")?.value || "").trim();
      const service = (form.elements.namedItem("service")?.value || "").trim();
      const details = (form.elements.namedItem("details")?.value || "").trim();

      let valid = true;
      if (name.length < 2) {
        setFieldError("name", "Please enter your name.");
        valid = false;
      }
      if (contact.length < 5) {
        setFieldError("contact", "Please provide a valid email address or phone number.");
        valid = false;
      }
      if (details.length < 10) {
        setFieldError("details", "Please include brief consignment or inquiry details.");
        valid = false;
      }

      if (!valid) return;

      const stamp = new Date().toISOString().slice(0, 10);
      const refId = `AE-${Math.floor(1000 + Math.random() * 9000)}`;
      const brief = [
        `TO: AKBAR EXPRESS (Reg. C-161464/2017 | Entity Ref. 731974010)`,
        `OFFICE: 762/781 Iqbal Road, Fisharighat, Kotwali, Chattogram 4000, Bangladesh`,
        `INQUIRY REF: ${refId} | DATE: ${stamp}`,
        `------------------------------------------------------------`,
        `From: ${name}${company ? ` (${company})` : ""}`,
        `Contact: ${contact}`,
        `Category: ${service}`,
        ``,
        `Requirement Summary:`,
        details
      ].join("\n");

      if (refBadge) refBadge.textContent = refId;
      if (previewEl) previewEl.textContent = brief;
      if (resultPanel) {
        resultPanel.hidden = false;
        resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      announce(`Inquiry brief ${refId} formatted.`);
    });

    if (copyBriefBtn && previewEl) {
      copyBriefBtn.addEventListener("click", async () => {
        try {
          await copyText(previewEl.textContent || "");
          flashButtonLabel(copyBriefBtn, "Copied Brief");
          announce("Copied inquiry brief.");
        } catch {
          announce("Unable to copy inquiry brief.");
        }
      });
    }

    if (resetBtn && resultPanel) {
      resetBtn.addEventListener("click", () => {
        form.reset();
        resultPanel.hidden = true;
        const firstInput = form.querySelector("#inq-name");
        if (firstInput) firstInput.focus();
      });
    }
  }

  function initYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = year;
    });
  }

  initYear();
  initMobileNav();
  initCopyControls();
  initTabs();
  initToggles();
  initServiceDirectory();
  initInquiryForm();
})();

