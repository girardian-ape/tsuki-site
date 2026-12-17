// Tsuki website: light and dark, the menu, the header's edge, reveal on scroll and Tsuki's joke button.
// No cookies and no network requests. The only thing kept is the light/dark choice, in this
// browser's localStorage ("tsuki-theme"), so it carries across pages. Every page works without it.
// Each page's <head> applies a saved dark choice before the page draws, so there's no flash.
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---- Light and dark ------------------------------------------------------
  // Light is the default whatever the device says; the button switches, and the choice is remembered.
  var themeButton = document.querySelector("[data-theme-toggle]");
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var isDark = function () { return root.getAttribute("data-theme") === "dark"; };
  var applyTheme = function (dark) {
    if (dark) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    if (themeColor) themeColor.setAttribute("content", dark ? "#22101F" : "#FFF7F2");
    if (themeButton) themeButton.setAttribute("aria-pressed", String(dark));
  };
  applyTheme(isDark());
  if (themeButton) {
    themeButton.addEventListener("click", function () {
      var dark = !isDark();
      try { localStorage.setItem("tsuki-theme", dark ? "dark" : "light"); } catch (e) { /* private mode */ }

      if (!document.startViewTransition) { applyTheme(dark); return; }
      if (reduceMotion.matches) {
        // A plain cross-fade, as the app does with Reduce Motion.
        document.startViewTransition(function () { applyTheme(dark); });
        return;
      }
      // The new look opens as a circle that grows from the button until it has the whole screen.
      var box = themeButton.getBoundingClientRect();
      var x = box.left + box.width / 2;
      var y = box.top + box.height / 2;
      var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.classList.add("theme-reveal");
      var transition = document.startViewTransition(function () { applyTheme(dark); });
      transition.ready.then(function () {
        root.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
          { duration: 650, easing: "cubic-bezier(0.2, 0.8, 0.25, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
      transition.finished.finally(function () { root.classList.remove("theme-reveal"); });
    });
  }

  // ---- Menu ---------------------------------------------------------------
  var toggle = document.querySelector("[data-menu-toggle]");
  var nav = document.querySelector("[data-primary-nav]");
  if (toggle && nav) {
    var label = toggle.querySelector(".sr-only");
    var setOpen = function (open) {
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      if (label) label.textContent = open ? toggle.dataset.closeLabel : toggle.dataset.openLabel;
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (toggle.getAttribute("aria-expanded") === "true" && !nav.contains(event.target) && !toggle.contains(event.target)) {
        setOpen(false);
      }
    });
  }

  // ---- Header edge once the page scrolls ----------------------------------
  var header = document.querySelector("[data-site-header]");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // ---- Reveal on scroll ---------------------------------------------------
  var revealables = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealables.forEach(function (el) { observer.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // ---- "Tell me a joke" ---------------------------------------------------
  // The deck is shuffled once and dealt in order, so no joke repeats until all are told.
  var jokeButton = document.querySelector("[data-joke-button]");
  var jokeBubble = document.querySelector("[data-joke-bubble]");
  var jokeText = document.querySelector("[data-joke-text]");
  var jokeData = document.querySelector("[data-jokes]");
  var jokeLumi = document.querySelector("[data-joke-lumi]");
  if (jokeButton && jokeBubble && jokeText && jokeData) {
    var jokes = JSON.parse(jokeData.textContent);
    for (var i = jokes.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var swap = jokes[i]; jokes[i] = jokes[j]; jokes[j] = swap;
    }
    var next = 0;
    var tell = function () {
      var joke = jokes[next % jokes.length];
      next += 1;
      if (jokeLumi && !reduceMotion.matches) {
        jokeLumi.classList.remove("is-poked");
        void jokeLumi.offsetWidth;
        jokeLumi.classList.add("is-poked");
      }
      if (reduceMotion.matches) {
        jokeText.textContent = joke;
        return;
      }
      jokeBubble.classList.add("is-changing");
      window.setTimeout(function () {
        jokeText.textContent = joke;
        jokeBubble.classList.remove("is-changing");
      }, 180);
    };
    jokeButton.addEventListener("click", tell);
    if (jokeLumi) jokeLumi.addEventListener("click", tell);
  }
})();
