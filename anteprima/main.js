/* ============================================================
   INNO99 · interazioni del sito
   ============================================================ */
(function () {
  "use strict";
  // Riserva: se la pagina arriva in http (Cloudflare senza "Always Use HTTPS"),
  // passa alla versione https, così esiste un solo indirizzo per motori e utenti.
  if (location.protocol === "http:" && /\.(com|it)$/.test(location.hostname)) {
    location.replace("https://" + location.host + location.pathname + location.search + location.hash);
    return;
  }

  // Il vecchio sito era una pagina unica: i link del tipo inno99.it/#stampa
  // portano ora alla pagina giusta.
  const VECCHI = {
    "#prossimo": "/anteprima/inno-talks/2/",
    "#diretta": "/anteprima/inno-talks/2/#diretta",
    "#evento": "/anteprima/inno-talks/1/",
    "#stampa": "/anteprima/rassegna-stampa/",
    "#podcast": "/anteprima/inno-podcast/",
    "#progetto": "/anteprima/chi-siamo/",
    "#faq": "/anteprima/chi-siamo/#faq",
    "#contatti": "/anteprima/contatti/",
  };
  if ((location.pathname === "/anteprima/" || location.pathname === "/anteprima/index.html") && VECCHI[location.hash]) {
    location.replace(VECCHI[location.hash]);
    return;
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- intestazione: stato, barra di lettura, torna su ---------- */
  const head = document.getElementById("site-head");
  const bar = head && head.querySelector(".progress span");
  const toTop = document.querySelector(".to-top");
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    if (head) head.classList.toggle("scrolled", y > 20);
    if (bar) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(y / h, 1) : 0) + ")";
    }
    if (toTop) toTop.classList.toggle("show", y > 700);
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));

  /* ---------- menu a tendina degli Inno Talks ---------- */
  document.querySelectorAll(".has-mega").forEach((li) => {
    const btn = li.querySelector(".mega-toggle");
    if (!btn) return;
    let timer = null;
    const set = (open) => {
      li.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    btn.addEventListener("click", (e) => { e.stopPropagation(); set(!li.classList.contains("open")); });
    if (fine) {
      li.addEventListener("mouseenter", () => { clearTimeout(timer); set(true); });
      li.addEventListener("mouseleave", () => { timer = setTimeout(() => set(false), 180); });
    }
    li.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { set(false); btn.focus(); }
    });
    li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) set(false); });
    document.addEventListener("click", (e) => { if (!li.contains(e.target)) set(false); });
  });

  /* ---------- menu mobile ---------- */
  const burger = document.querySelector(".burger");
  const drawer = document.getElementById("drawer");
  if (burger && drawer) {
    const setD = (open) => {
      drawer.classList.toggle("open", open);
      drawer.inert = !open;
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Chiudi il menu" : "Apri il menu");
      document.body.classList.toggle("no-scroll", open);
    };
    drawer.inert = true;
    burger.addEventListener("click", () => setD(!drawer.classList.contains("open")));
    drawer.addEventListener("click", (e) => { if (e.target.closest("a")) setD(false); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open")) { setD(false); burger.focus(); } });
    window.addEventListener("resize", () => { if (window.innerWidth > 980 && drawer.classList.contains("open")) setD(false); });
  }

  /* ---------- comparsa degli elementi durante lo scorrimento ---------- */
  document.querySelectorAll("[data-stagger]").forEach((box) => {
    [...box.querySelectorAll(":scope > .reveal, :scope > * > .reveal")].forEach((el, i) => el.classList.add("d" + Math.min(i, 5)));
  });
  const reveals = document.querySelectorAll(".reveal, .reveal-line");
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  /* ---------- contatori ---------- */
  const nums = document.querySelectorAll(".stat .num[data-to]");
  const count = (el) => {
    const to = +el.dataset.to, suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = to + suf; return; }
    const t0 = performance.now(), dur = 1500;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + (p === 1 ? suf : "");
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const io2 = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { count(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0.6 });
    nums.forEach((n) => { n.textContent = "0"; io2.observe(n); });
  }

  /* ---------- caroselli fotografici ---------- */
  document.querySelectorAll("[data-carousel]").forEach((car) => {
    const track = car.querySelector(".car-track");
    const slides = [...track.children];
    const dotsBox = car.querySelector(".car-dots");
    let current = 0, timer = null;
    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", "Foto " + (i + 1) + " di " + slides.length);
      b.addEventListener("click", () => { go(i); stop(); });
      dotsBox.appendChild(b);
      return b;
    });
    const mark = (i) => { current = i; dots.forEach((d, k) => d.setAttribute("aria-selected", k === i ? "true" : "false")); };
    const go = (i) => {
      const n = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[n].offsetLeft, behavior: reduce ? "auto" : "smooth" });
      mark(n);
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const play = () => { if (!reduce && !timer) timer = setInterval(() => go(current + 1), 5000); };
    car.querySelector(".car-prev").addEventListener("click", () => { go(current - 1); stop(); });
    car.querySelector(".car-next").addEventListener("click", () => { go(current + 1); stop(); });
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { go(current + 1); stop(); }
      if (e.key === "ArrowLeft") { go(current - 1); stop(); }
    });
    let raf = null;
    track.addEventListener("scroll", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => mark(Math.round(track.scrollLeft / track.clientWidth)));
    }, { passive: true });
    track.addEventListener("pointerdown", stop, { passive: true });
    car.addEventListener("mouseenter", stop);
    car.addEventListener("focusin", stop);
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? play() : stop())), { threshold: 0.4 }).observe(car);
    mark(0);
    // nella galleria le foto verticali e orizzontali convivono: dietro ognuna c'è la stessa foto sfocata
    const sfumate = car.closest(".gallery") ? slides : slides.filter((s) => s.matches(".fit-contain, .fit-persona"));
    if (sfumate.length) {
      sfumate.forEach((s) => {
        const img = s.querySelector("img");
        if (!img) return;
        const set = () => s.style.setProperty("--bg", 'url("' + (img.currentSrc || img.src) + '")');
        if (img.complete && img.naturalWidth) set(); else img.addEventListener("load", set, { once: true });
      });
    }
  });

  /* ---------- filtri della rassegna stampa ---------- */
  const pf = document.querySelector("[data-filters]");
  if (pf) {
    const cards = [...document.querySelectorAll(".press-card[data-evento]")];
    const blocks = [...document.querySelectorAll(".press-block")];
    const counter = pf.querySelector(".pf-count b");
    const empty = document.querySelector(".pf-empty");
    let fe = "*", ft = "*";
    const apply = () => {
      let n = 0;
      cards.forEach((c) => {
        const ok = (fe === "*" || c.dataset.evento === fe) && (ft === "*" || c.dataset.tipo === ft);
        c.hidden = !ok;
        if (ok) { n++; c.classList.add("in"); }
      });
      blocks.forEach((b) => { b.hidden = !b.querySelector(".press-card:not([hidden])"); });
      if (counter) counter.textContent = n;
      if (empty) empty.hidden = n > 0;
    };
    pf.addEventListener("click", (e) => {
      const b = e.target.closest("button.chip");
      if (!b) return;
      b.closest(".pf-group").querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      if (b.dataset.fEvento) {
        fe = b.dataset.fEvento;
        history.replaceState(null, "", fe === "*" ? location.pathname : "?serata=" + fe);
      }
      if (b.dataset.fTipo) ft = b.dataset.fTipo;
      apply();
    });
    const q = new URLSearchParams(location.search).get("serata");
    if (q && /^\d+$/.test(q)) { const b = pf.querySelector('[data-f-evento="' + q + '"]'); if (b) b.click(); }
  }

  /* ---------- conto alla rovescia della prossima serata ---------- */
  document.querySelectorAll("[data-countdown]").forEach((box) => {
    const inizio = Date.parse(box.dataset.countdown);
    if (isNaN(inizio)) return;
    const live = box.nextElementSibling && box.nextElementSibling.classList.contains("cd-live") ? box.nextElementSibling : null;
    const u = {};
    box.querySelectorAll("[data-u]").forEach((b) => { u[b.dataset.u] = b; });
    const pad = (n) => String(n).padStart(2, "0");
    let timer = null;
    const tick = () => {
      const d = inizio - Date.now();
      if (d <= 0) {
        box.hidden = true;
        // il messaggio resta per le quattro ore della serata
        if (live) live.hidden = d < -4 * 3600e3;
        clearInterval(timer);
        return;
      }
      box.hidden = false;
      const sec = Math.floor(d / 1000);
      u.g.textContent = Math.floor(sec / 86400);
      u.h.textContent = pad(Math.floor(sec / 3600) % 24);
      u.m.textContent = pad(Math.floor(sec / 60) % 60);
      u.s.textContent = pad(sec % 60);
    };
    tick();
    if (!box.hidden) timer = setInterval(tick, 1000);
  });
})();
