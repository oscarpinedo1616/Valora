/* =========================================================
   VALORA — interacciones
   GSAP + ScrollTrigger + Lenis
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.body.dataset.root || "";
  const isTouch = matchMedia("(pointer: coarse)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isHome = document.body.classList.contains("home");
  const hasGSAP = !!window.gsap;

  /* ---------------- formularios, buscador, filtros (no dependen de GSAP) ---------------- */
  $$("[data-form]").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    const b = $("button[type=submit]", f); b.disabled = true; b.innerHTML = "Enviando…";
    setTimeout(() => { $$("label, .cform__row, button", f).forEach((x) => (x.hidden = true)); $(".cform__ok", f).hidden = false; }, 900);
  }));
  $$("[data-nl]").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault(); $("input", f).hidden = true; $("button", f).hidden = true; $(".nlform__ok", f).hidden = false;
  }));

  // filtros (chips + texto)
  $$("[data-filter-grid]").forEach((grid) => {
    const sec = grid.closest("section");
    const chips = $$("[data-filter] .chip", sec);
    const txt = $("[data-filter-text]", sec);
    const empty = $("[data-empty]", sec);
    let f = "*";
    const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const apply = () => {
      const q = txt ? norm(txt.value.trim()) : "";
      let n = 0;
      $$(".pcard", grid).forEach((c) => {
        const okTag = f === "*" || (c.dataset.tags || "").split("|").includes(f);
        const okTxt = !q || norm(c.dataset.text || c.textContent).includes(q);
        const show = okTag && okTxt;
        c.classList.toggle("is-out", !show);
        if (show) n++;
      });
      if (empty) empty.hidden = n > 0;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    chips.forEach((ch) => ch.addEventListener("click", () => {
      chips.forEach((c) => c.classList.toggle("is-on", c === ch));
      f = ch.dataset.f; apply();
    }));
    if (txt) txt.addEventListener("input", apply);
    const hash = decodeURIComponent(location.hash.slice(1));
    const pre = chips.find((c) => c.dataset.f === hash);
    if (pre) pre.click();
  });

  // buscador global
  const S = $("[data-search]"), SI = $("[data-search-input]"), SR = $("[data-search-res]");
  const IDX = (window.SEARCH_INDEX || []).map((x) => ({ ...x, n: (x.t + " " + x.c + " " + x.s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() }));
  let sel = 0;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function renderSearch() {
    const q = SI.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    if (!q) {
      SR.innerHTML = `<p class="search__hint">Busca entre <b>${IDX.length} páginas</b>: servicios, industrias, países, casos de éxito, blog, alertas regulatorias…</p>`;
      return;
    }
    const terms = q.split(/\s+/);
    const res = IDX.map((x) => {
      if (!terms.every((t) => x.n.includes(t))) return null;
      const tn = x.t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      let sc = 0; terms.forEach((t) => { if (tn.includes(t)) sc += 10; if (tn.startsWith(t)) sc += 5; });
      return [sc, x];
    }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 30).map((r) => r[1]);
    sel = 0;
    if (!res.length) { SR.innerHTML = `<p class="search__empty">Sin resultados para «${esc(SI.value)}».</p>`; return; }
    const hl = (s) => { let o = esc(s); terms.forEach((t) => { if (t.length > 1) o = o.replace(new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>"); }); return o; };
    SR.innerHTML = res.map((x, i) => `<a href="${root}${x.u}" class="${i === 0 ? "is-on" : ""}"><b>${hl(x.t)}</b><span>${esc(x.c)}</span><small>${esc(x.s)}</small></a>`).join("");
  }
  function openSearch() { S.classList.add("is-open"); S.setAttribute("aria-hidden", "false"); renderSearch(); setTimeout(() => SI.focus(), 60); lenis && lenis.stop(); }
  function closeSearch() { S.classList.remove("is-open"); S.setAttribute("aria-hidden", "true"); lenis && lenis.start(); }
  $$("[data-search-open]").forEach((b) => b.addEventListener("click", openSearch));
  $("[data-search-close]").addEventListener("click", closeSearch);
  S.addEventListener("click", (e) => { if (e.target === S) closeSearch(); });
  SI.addEventListener("input", renderSearch);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); S.classList.contains("is-open") ? closeSearch() : openSearch(); }
    else if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    else if (e.key === "Escape") { closeSearch(); document.body.classList.remove("menu-open"); }
    else if (S.classList.contains("is-open") && /Arrow(Up|Down)|Enter/.test(e.key)) {
      const a = $$("a", SR); if (!a.length) return;
      if (e.key === "Enter") { e.preventDefault(); location.href = a[sel].href; return; }
      e.preventDefault();
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + a.length) % a.length;
      a.forEach((x, i) => x.classList.toggle("is-on", i === sel)); a[sel].scrollIntoView({ block: "nearest" });
    }
  });

  // menú móvil
  $("[data-burger]").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  $$("[data-top]").forEach((b) => b.addEventListener("click", () => (lenis ? lenis.scrollTo(0, { duration: 2 }) : scrollTo({ top: 0, behavior: "smooth" }))));

  // transiciones entre páginas
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    const h = a.getAttribute("href") || "";
    if (!h || h.startsWith("#") || h.startsWith("mailto:") || h.startsWith("tel:") || /^https?:/.test(h)) return;
    if (a.pathname === location.pathname && a.hash) return;
    e.preventDefault();
    document.body.classList.add("is-leaving");
    setTimeout(() => (location.href = a.href), 650);
  });
  addEventListener("pageshow", (e) => { if (e.persisted) document.body.classList.remove("is-leaving"); });

  if (!hasGSAP) {
    document.documentElement.classList.remove("js");
    document.body.classList.add("js-ready");
    return;
  }

  /* ---------------- GSAP ---------------- */
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length > 1 && $(id)) { e.preventDefault(); lenis.scrollTo(id, { duration: 1.6, offset: -20 }); }
    }));
  }
  window.__lenis = lenis;

  // texto partido en palabras/letras
  function split(el) {
    if (el.dataset.splitDone) return el;
    el.dataset.splitDone = "1";
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) return frag.appendChild(document.createTextNode(" "));
          const w = document.createElement("span"); w.className = "w";
          const wi = document.createElement("span"); wi.className = "wi"; wi.textContent = p;
          w.appendChild(wi); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
    });
    walk(el); return el;
  }
  $$("[data-split], [data-reveal='words'], [data-reveal='scrub']").forEach(split);

  // cursor
  if (!isTouch) {
    document.body.classList.add("has-cursor");
    const cur = document.createElement("div"); cur.className = "cur"; cur.innerHTML = "<span></span>";
    document.body.appendChild(cur);
    const lab = $("span", cur);
    const xTo = gsap.quickTo(cur, "x", { duration: 0.35, ease: "power3" }), yTo = gsap.quickTo(cur, "y", { duration: 0.35, ease: "power3" });
    addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor]");
      if (t) { lab.textContent = t.dataset.cursor; cur.classList.add("is-text"); cur.classList.remove("is-hover"); return; }
      cur.classList.remove("is-text");
      cur.classList.toggle("is-hover", !!e.target.closest("a, button, summary, label"));
    });
    $$(".magnetic").forEach((el) => {
      const mx = gsap.quickTo(el, "x", { duration: 0.8, ease: "elastic.out(1, .4)" }), my = gsap.quickTo(el, "y", { duration: 0.8, ease: "elastic.out(1, .4)" });
      el.addEventListener("mousemove", (e) => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.3); my((e.clientY - r.top - r.height / 2) * 0.3); });
      el.addEventListener("mouseleave", () => { mx(0); my(0); });
    });
  }

  // nav: sólida al salir del hero, se oculta al bajar
  const nav = $("[data-nav]");
  const heroEl = $(".hero, .phero");
  let lastY = 0;
  const onScroll = (y) => {
    const lim = heroEl ? heroEl.offsetHeight - 80 : 10;
    nav.classList.toggle("is-solid", y > lim);
    nav.classList.toggle("is-hidden", y > 300 && y > lastY && !document.body.classList.contains("menu-open"));
    lastY = y;
  };
  lenis ? lenis.on("scroll", (l) => onScroll(l.scroll)) : addEventListener("scroll", () => onScroll(scrollY));
  onScroll(scrollY);

  // revelados al hacer scroll
  function initReveals() {
    $$("[data-reveal='words']").forEach((el) => {
      if (el.closest("[data-intro]")) return;
      gsap.fromTo($$(".wi", el), { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.035, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
    });
    $$("[data-reveal='fade']").forEach((el) => gsap.fromTo(el, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } }));
    $$("[data-reveal='img']").forEach((el) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%" } });
      tl.fromTo(el, { clipPath: "inset(18% 12% 18% 12% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 24px)", duration: 1.5, ease: "expo.out" });
      const im = $("img", el); if (im) tl.fromTo(im, { scale: 1.3 }, { scale: 1, duration: 1.8, ease: "expo.out" }, 0);
    });
    $$("[data-reveal='scrub']").forEach((el) => gsap.fromTo($$(".wi", el), { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 50%", scrub: true } }));
    $$("[data-stagger]").forEach((w) => gsap.fromTo(w.children, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: w, start: "top 88%" } }));
    $$("[data-count]").forEach((el) => {
      const o = { v: 0 }, end = parseFloat(el.dataset.count);
      gsap.to(o, { v: end, duration: 2.4, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("es-ES", { useGrouping: "always" })), scrollTrigger: { trigger: el, start: "top 92%" } });
    });
    $$("[data-parallax-img]").forEach((im) => gsap.fromTo(im, { yPercent: -6 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: im.closest("section"), start: "top top", end: "bottom top", scrub: true } }));
    $$("[data-marquee]").forEach((t) => {
      t.innerHTML += t.innerHTML;
      const sp = parseFloat(t.dataset.marquee) || 1; let x = 0, dir = -1;
      gsap.ticker.add(() => {
        const v = lenis ? lenis.velocity : 0; if (v) dir = v > 0 ? -1 : 1;
        x += (0.5 + Math.abs(v) * 0.2) * dir * sp;
        const half = t.scrollWidth / 2; if (x <= -half) x += half; if (x > 0) x -= half;
        gsap.set(t, { x });
      });
    });
    // raíl horizontal con pin
    $$("[data-hscroll]").forEach((rail) => {
      const track = rail.firstElementChild;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 901px)", () => {
        const dist = () => Math.max(0, track.scrollWidth - innerWidth);
        gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: rail.closest("section"), start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      });
      mm.add("(max-width: 900px)", () => { rail.style.overflowX = "auto"; rail.style.scrollSnapType = "x mandatory"; });
    });
    // carrusel arrastrable
    $$("[data-drag]").forEach((el) => {
      el.style.overflowX = "auto"; el.style.scrollbarWidth = "none";
      let down = false, sx = 0, sl = 0;
      el.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; sx = e.clientX; sl = el.scrollLeft; el.style.cursor = "grabbing"; });
      addEventListener("pointerup", () => { down = false; el.style.cursor = ""; });
      el.addEventListener("pointermove", (e) => { if (down) el.scrollLeft = sl - (e.clientX - sx); });
      el.addEventListener("click", (e) => { if (Math.abs(el.scrollLeft - sl) > 6) e.preventDefault(); }, true);
    });
  }

  // intro (tras loader o cortinilla)
  function intro(delay = 0) {
    const tl = gsap.timeline({ delay });
    $$("[data-intro]").forEach((el) => tl.fromTo($$(".wi", el), { yPercent: 110 }, { yPercent: 0, duration: 1.5, stagger: 0.045, ease: "expo.out" }, 0));
    tl.fromTo("[data-intro-fade]", { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, stagger: 0.1, ease: "expo.out" }, 0.45);
    if (isHome) tl.fromTo(".hero__globe", { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 2.4, ease: "expo.out" }, 0);
    return tl;
  }

  // home: loader solo la primera visita de la sesión
  function homeLoader(done) {
    if (sessionStorage.getItem("valora-seen")) return done(0.3);
    sessionStorage.setItem("valora-seen", "1");
    const L = document.createElement("div");
    L.className = "loader";
    L.innerHTML = `<div class="loader__top"><span>Negocio · Ingeniería · Finanzas</span><span>45+ países</span></div>
      <div class="loader__mid"><img class="loader__tree" src="${root}assets/tree-white.png" alt="" /></div>
      <div class="loader__bottom"><span class="loader__word"><span>Valora</span></span><span class="loader__year">2002</span></div><span class="loader__bar"></span>`;
    document.body.appendChild(L);
    document.body.classList.add("js-ready");
    $(".curtain").style.display = "none";
    const yr = $(".loader__year", L), o = { y: 2002 };
    const tl = gsap.timeline();
    tl.from(".loader__word span", { yPercent: 110, duration: 1.2, ease: "expo.out" })
      .to(".loader__tree", { clipPath: "inset(0% 0 0 0)", duration: 1.6, ease: "expo.inOut" }, 0)
      .to(o, { y: 2026, duration: 1.8, ease: "power2.inOut", onUpdate: () => (yr.textContent = Math.round(o.y)) }, 0)
      .to(".loader__bar", { scaleX: 1, duration: 1.8, ease: "power2.inOut" }, 0)
      .to(L, { clipPath: "inset(0 0 100% 0)", duration: 1.1, ease: "expo.inOut", onStart: () => done(0.25) }, "+=.15")
      .add(() => L.remove());
  }

  function start(delay) {
    initReveals();
    intro(delay);
    if (isHome) homeExtras();
    ScrollTrigger.refresh();
  }

  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  if (isHome) homeLoader(start);
  else { requestAnimationFrame(() => document.body.classList.add("js-ready")); start(0.35); }

  /* ---------------- home ---------------- */
  function homeExtras() {
    // pestañas del hero con barra de progreso
    const tabs = $$(".htab"), bgs = $$(".hbg");
    let i = 0, prog;
    const go = (n) => {
      i = n;
      tabs.forEach((t, k) => t.classList.toggle("is-on", k === n));
      bgs.forEach((b, k) => b.classList.toggle("is-on", k === n));
      $$(".htab__bar i").forEach((b) => gsap.set(b, { scaleX: 0 }));
      prog && prog.kill();
      prog = gsap.to($(".htab__bar i", tabs[n]), { scaleX: 1, duration: 6, ease: "none", onComplete: () => go((i + 1) % tabs.length) });
    };
    tabs.forEach((t, k) => t.addEventListener("mouseenter", () => go(k)));
    if (tabs.length) go(0);

    // preview de industrias siguiendo al ratón
    const pv = $(".ipreview"), pimg = pv && $("img", pv);
    if (pv && !isTouch) {
      const px = gsap.quickTo(pv, "x", { duration: 0.6, ease: "power3" }), py = gsap.quickTo(pv, "y", { duration: 0.6, ease: "power3" });
      $$(".irow").forEach((r) => {
        r.addEventListener("mouseenter", () => { if (r.dataset.img) { pimg.src = r.dataset.img; pv.classList.add("is-on"); } });
        r.addEventListener("mouseleave", () => pv.classList.remove("is-on"));
      });
      addEventListener("pointermove", (e) => { px(e.clientX + 30); py(e.clientY - 120); });
    }

    // pilares: la tarjeta anterior se encoge
    if (innerWidth > 900) {
      $$(".pillar").forEach((p, k, all) => {
        if (k === all.length - 1) return;
        gsap.to(p, { scale: 0.94, filter: "brightness(.6)", ease: "none", scrollTrigger: { trigger: all[k + 1], start: "top bottom", end: "top 20%", scrub: true } });
      });
    }
    // globo: se desvanece al bajar
    gsap.to(".hero__globe", { yPercent: 18, autoAlpha: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    window.Globe && Globe.init($("[data-globe]"));
  }
})();
