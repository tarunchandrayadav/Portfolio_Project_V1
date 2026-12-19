(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const toArray = (nodeList) => Array.prototype.slice.call(nodeList);

  /* ---------------------------------------------------------------------
     Theme toggle
     --------------------------------------------------------------------- */
  function initTheme() {
    const themeToggle = document.getElementById("themeToggle");
    if (!themeToggle) return;

    const syncThemeLabel = () => {
      const isDark = root.getAttribute("data-theme") === "dark";
      const label = isDark ? "Switch to light theme" : "Switch to dark theme";
      themeToggle.setAttribute("aria-label", label);
      themeToggle.setAttribute("title", label);
    };

    const applyTheme = (theme, persist) => {
      root.setAttribute("data-theme", theme);
      syncThemeLabel();
      if (persist) {
        try {
          localStorage.setItem("portfolio-theme", theme);
        } catch (error) {
          /* The theme still changes for this visit if storage is unavailable. */
        }
      }
    };

    syncThemeLabel();

    themeToggle.addEventListener("click", () => {
      const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(nextTheme, true);
    });

    window.addEventListener("storage", (event) => {
      if (event.key === "portfolio-theme" && (event.newValue === "light" || event.newValue === "dark")) {
        applyTheme(event.newValue, false);
      }
    });
  }

  /* ---------------------------------------------------------------------
     Header, mobile navigation & section links
     --------------------------------------------------------------------- */
  function initNavigation() {
    const header = document.getElementById("siteHeader");
    const menuToggle = document.getElementById("menuToggle");
    const primaryNav = document.getElementById("primaryNav");
    if (!header || !menuToggle || !primaryNav) return;

    const navLinks = toArray(primaryNav.querySelectorAll(".nav-link"));
    const mobileQuery = window.matchMedia("(max-width: 980px)");

    const setMenu = (open) => {
      const shouldOpen = Boolean(open) && mobileQuery.matches;
      primaryNav.classList.toggle("is-open", shouldOpen);
      menuToggle.classList.toggle("is-active", shouldOpen);
      menuToggle.setAttribute("aria-expanded", String(shouldOpen));
      menuToggle.setAttribute("aria-label", shouldOpen ? "Close navigation menu" : "Open navigation menu");
      header.classList.toggle("is-menu-open", shouldOpen);
      document.body.classList.toggle("menu-open", shouldOpen);
    };

    menuToggle.addEventListener("click", () => {
      setMenu(!primaryNav.classList.contains("is-open"));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("click", (event) => {
      if (primaryNav.classList.contains("is-open") && !header.contains(event.target)) {
        setMenu(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    const handleBreakpointChange = () => {
      if (!mobileQuery.matches) setMenu(false);
    };

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", handleBreakpointChange);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(handleBreakpointChange);
    }
  }

  /* ---------------------------------------------------------------------
     Scroll progress, sticky header state & active navigation link
     --------------------------------------------------------------------- */
  function initScrollUI() {
    const header = document.getElementById("siteHeader");
    const progressBar = document.getElementById("scrollProgress");
    const navLinks = toArray(document.querySelectorAll(".primary-nav .nav-link"));
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    let ticking = false;

    const update = () => {
      ticking = false;

      const scrollY = window.pageYOffset || root.scrollTop || 0;
      const maxScroll = Math.max(root.scrollHeight - window.innerHeight, 0);

      if (progressBar) {
        const progress = maxScroll > 0 ? Math.min(Math.max(scrollY / maxScroll, 0), 1) : 0;
        progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
      }

      if (header) {
        header.classList.toggle("is-scrolled", scrollY > 24);
      }

      if (!sections.length) return;

      const headerOffset = header ? header.offsetHeight + 14 : 78;
      const marker = scrollY + headerOffset + 130;
      let currentId = "";

      sections.forEach((section) => {
        const sectionTop = section.getBoundingClientRect().top + scrollY;
        if (sectionTop <= marker) {
          currentId = "#" + section.id;
        }
      });

      if (scrollY >= maxScroll - 2) {
        currentId = "#" + sections[sections.length - 1].id;
      }

      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === currentId;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    const requestUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("load", requestUpdate);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(requestUpdate).catch(() => {});
    }

    update();
  }

  /* ---------------------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------------------- */
  function initReveal() {
    const items = toArray(document.querySelectorAll(".reveal"));
    if (!items.length) return;

    if (!("IntersectionObserver" in window) || reduceMotion.matches) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    document.body.classList.add("reveal-ready");

    const observer = new IntersectionObserver(
      (entries, revealObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -7% 0px",
      }
    );

    items.forEach((item) => observer.observe(item));
  }

  /* ---------------------------------------------------------------------
     Cursor spotlight on cards
     --------------------------------------------------------------------- */
  function initSpotlight() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    toArray(document.querySelectorAll("[data-spotlight]")).forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", Math.round(event.clientX - rect.left) + "px");
        card.style.setProperty("--spot-y", Math.round(event.clientY - rect.top) + "px");
      });
    });
  }

  /* ---------------------------------------------------------------------
     Hero terminal typewriter
     --------------------------------------------------------------------- */
  function initTypewriter() {
    const target = document.getElementById("typedText");
    if (!target) return;

    const words = ["backend development", "databases", "scalable applications"];

    if (reduceMotion.matches) {
      target.textContent = words[0];
      return;
    }

    let wordIndex = 0;
    let charIndex = words[0].length;
    let deleting = false;
    let timer = null;

    const tick = () => {
      if (reduceMotion.matches) {
        target.textContent = words[wordIndex];
        return;
      }

      const word = words[wordIndex];

      if (!deleting) {
        charIndex += 1;
        target.textContent = word.slice(0, charIndex);

        if (charIndex >= word.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1900);
          return;
        }

        timer = window.setTimeout(tick, 74 + Math.random() * 44);
        return;
      }

      charIndex -= 1;
      target.textContent = word.slice(0, Math.max(charIndex, 0));

      if (charIndex <= 0) {
        deleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        timer = window.setTimeout(tick, 420);
        return;
      }

      timer = window.setTimeout(tick, 38);
    };

    timer = window.setTimeout(() => {
      deleting = true;
      tick();
    }, 2300);

    window.addEventListener("pagehide", () => window.clearTimeout(timer), { once: true });
  }

  /* ---------------------------------------------------------------------
     Copy email address
     --------------------------------------------------------------------- */
  function initCopyEmail() {
    const button = document.getElementById("copyEmail");
    const status = document.getElementById("copyStatus");
    const label = document.getElementById("copyLabel");
    if (!button) return;

    const email = button.getAttribute("data-email") || "22tarunyadav@gmail.com";
    let resetTimer = null;

    const copyWithFallback = (text) => {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.setAttribute("aria-hidden", "true");
      helper.style.position = "fixed";
      helper.style.top = "0";
      helper.style.left = "-9999px";
      helper.style.opacity = "0";
      document.body.appendChild(helper);

      const activeElement = document.activeElement;
      helper.select();
      helper.setSelectionRange(0, helper.value.length);

      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (error) {
        copied = false;
      }

      document.body.removeChild(helper);
      if (activeElement && typeof activeElement.focus === "function") {
        activeElement.focus({ preventScroll: true });
      }

      return copied;
    };

    const copyText = async (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (error) {
          /* Fall through to the legacy copy method. */
        }
      }
      return copyWithFallback(text);
    };

    const showResult = (copied) => {
      button.classList.toggle("is-copied", copied);
      button.setAttribute("aria-label", copied ? "Email address copied" : "Copy email address");
      if (label) label.textContent = copied ? "Copied" : "Copy";
      if (status) {
        status.textContent = copied
          ? "Email address copied to clipboard."
          : "Couldn't copy automatically. Please select the email address instead.";
      }

      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        button.classList.remove("is-copied");
        button.setAttribute("aria-label", "Copy email address");
        if (label) label.textContent = "Copy";
        if (status) status.textContent = "";
      }, 2800);
    };

    button.addEventListener("click", () => {
      copyText(email).then(showResult);
    });
  }

  /* ---------------------------------------------------------------------
     Footer year
     --------------------------------------------------------------------- */
  function initYear() {
    const year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function init() {
    initTheme();
    initNavigation();
    initScrollUI();
    initReveal();
    initSpotlight();
    initTypewriter();
    initCopyEmail();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
