/* Dipo's Planet: small, dependency-free interactions.
   Each block finds its own hook (data-*) and does nothing if it's absent. */
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- Print stack: prints float, fan out on hover, shuffle on their own,
     and the top one can be dragged and flicked to the back ---------- */
  const stack = document.querySelector("[data-stack]");
  if (stack) {
    let prints = $$(".print", stack).reverse(); // first in markup ends up on top
    const canHover = matchMedia("(hover: hover)").matches;
    let fanned = false, start = null, moved = false, busy = false;
    const top = () => prints[prints.length - 1];
    const ROT = [-2, 4, -6, 7, -9];

    const layout = (ease = "transform .7s cubic-bezier(.2,.9,.3,1.2)") => prints.forEach((el, i) => {
      const depth = prints.length - 1 - i; // 0 = top
      el.style.zIndex = i + 1;
      el.style.transition = reduce ? "none" : ease;
      el.style.transform = fanned
        // Hover: spread the prints like a hand of cards
        ? `translate(${(depth - 2) * -34}px, ${Math.abs(depth - 2) * 10 - 24}px) rotate(${(depth - 2) * -7}deg) scale(${1 - depth * .02})`
        : `translate(${depth * 7}px, ${depth * -9}px) rotate(${ROT[depth % 5]}deg) scale(${1 - depth * .03})`;
      el.style.animationDelay = `${-depth * .9}s`;
    });
    layout();
    stack.classList.add("is-alive"); // starts the gentle idle float (CSS)

    const sendTopToBack = (dir = 1, dy = 0) => {
      if (busy) return;
      busy = true;
      const el = top();
      el.style.transition = reduce ? "none" : "transform .4s cubic-bezier(.4,0,.2,1)";
      el.style.transform = `translate(${dir * 120}%, ${dy * .3 - 30}px) rotate(${dir * 20}deg)`;
      setTimeout(() => { prints.unshift(prints.pop()); layout(); busy = false; }, reduce ? 0 : 300);
    };

    if (canHover) {
      stack.addEventListener("pointerenter", () => { if (!start) { fanned = true; layout(); } });
      stack.addEventListener("pointerleave", () => { fanned = false; if (!start) layout(); });
      // Lift whichever print is under the cursor
      stack.addEventListener("pointerover", e => {
        const el = e.target.closest(".print");
        prints.forEach(p => p.classList.toggle("is-lift", p === el && fanned));
      });
    }

    stack.addEventListener("pointerdown", e => {
      const el = e.target.closest(".print");
      if (!el || el !== top() || busy) return;
      start = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), el };
      moved = false;
      fanned = false; layout();
      el.setPointerCapture(e.pointerId);
      el.style.transition = "none";
    });
    stack.addEventListener("pointermove", e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > 6) moved = true;
      const dt = Math.max(1, performance.now() - start.lt);
      start.vx = (e.clientX - start.lx) / dt * 1000;
      start.vy = (e.clientY - start.ly) / dt * 1000;
      start.lx = e.clientX; start.ly = e.clientY; start.lt = performance.now();
      start.el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 18}deg)`;
    });
    const end = e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      // Where the flick would come to rest (momentum projection, deceleration .998)
      const proj = v => (v || 0) / 1000 * .998 / (1 - .998);
      const px = dx + proj(start.vx), py = dy + proj(start.vy);
      start = null;
      if (Math.hypot(px, py) > 160) sendTopToBack(Math.sign(px || 1), py);
      else layout();
    };
    stack.addEventListener("pointerup", end);
    stack.addEventListener("pointercancel", end);
    stack.addEventListener("click", e => { if (moved) { e.preventDefault(); moved = false; } });

    // Shuffle on its own every few seconds while on screen and nobody is touching it
    if (!reduce && "IntersectionObserver" in window) {
      let visible = false;
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(stack);
      setInterval(() => { if (visible && !fanned && !start && !document.hidden) sendTopToBack(1); }, 4200);
    }
  }

  /* ---------- Showreel: grows as it scrolls in; play button swaps in Vimeo with sound ---------- */
  const reelSec = document.querySelector("[data-showreel]");
  if (reelSec) {
    const frame = reelSec.querySelector("[data-showreel-frame]");
    if (!reduce) {
      let ticking = false;
      const grow = () => {
        ticking = false;
        const r = frame.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .8)));
        frame.style.setProperty("--p", p.toFixed(3));
      };
      addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(grow); } }, { passive: true });
      grow();
    }
    const play = reelSec.querySelector("[data-vimeo]");
    play && play.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://player.vimeo.com/video/${encodeURIComponent(play.dataset.vimeo)}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
      f.allow = "autoplay; fullscreen; picture-in-picture";
      f.title = "Showreel";
      frame.querySelector("video")?.remove();
      frame.appendChild(f);
      reelSec.classList.add("is-playing");
    });
  }

  /* ---------- Reel: swipe row with arrow buttons (no scroll-linked motion) ---------- */
  const reel = document.querySelector("[data-reel]");
  const track = reel && reel.querySelector("[data-reel-track]");
  if (reel && track) {
    const prev = reel.querySelector("[data-reel-prev]"), next = reel.querySelector("[data-reel-next]");
    const step = () => { const c = track.querySelector(".reel__cell"); return c ? c.getBoundingClientRect().width + 12 : 300; };
    const sync = () => {
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
    };
    if (prev) prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: reduce ? "auto" : "smooth" }));
    if (next) next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: reduce ? "auto" : "smooth" }));
    track.addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", sync);
    sync();
  }

  /* ---------- Work filter: Film / Photo / Production ---------- */
  const filter = document.querySelector("[data-filter]");
  if (filter) {
    const pill = filter.querySelector(".seg__pill");
    const buttons = $$("button[data-f]", filter);
    const movePill = btn => {
      if (!pill) return;
      pill.style.width = btn.offsetWidth + "px";
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
    };
    const apply = f => {
      $$("[data-group]").forEach(group => {
        let n = 0;
        $$(".card[data-scope]", group).forEach(card => {
          const show = f === "all" || card.dataset.scope.split(" ").includes(f);
          card.hidden = !show;
          if (show) n++;
        });
        const count = group.querySelector("[data-count]");
        if (count) count.textContent = n;
        group.hidden = n === 0;
      });
    };
    buttons.forEach(btn => btn.addEventListener("click", () => {
      buttons.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      movePill(btn);
      apply(btn.dataset.f);
    }));
    const current = () => buttons.find(b => b.getAttribute("aria-pressed") === "true") || buttons[0];
    movePill(current());
    addEventListener("resize", () => movePill(current()));
    document.fonts && document.fonts.ready.then(() => movePill(current()));
  }

  /* ---------- Loops: play only while on screen ---------- */
  const loops = $$("video[data-autoplay]");
  if (loops.length && "IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) { target.preload = "auto"; target.play().catch(() => {}); }
      else target.pause();
    }), { rootMargin: "120px" });
    loops.forEach(v => io.observe(v));
  }

  /* ---------- Inquiry form: check fields, then open an email draft ---------- */
  $$("form[data-inquiry]").forEach(form => {
    const need = form.elements.need;
    const other = form.querySelector("[data-other]");
    const msg = form.querySelector(".form__msg");
    need && other && need.addEventListener("change", () => {
      other.hidden = need.value !== "other";
      if (!other.hidden) other.querySelector("input").focus();
    });
    form.addEventListener("input", e => e.target.classList.remove("is-error"));
    form.addEventListener("submit", e => {
      e.preventDefault();
      const f = form.elements;
      const bad = [];
      if (!f.name.value.trim()) bad.push(f.name);
      if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) bad.push(f.email);
      if (!f.need.value) bad.push(f.need);
      if (f.need.value === "other" && !f.other.value.trim()) bad.push(f.other);
      if (!f.consent.checked) bad.push(f.consent);
      $$(".is-error", form).forEach(el => el.classList.remove("is-error"));
      if (bad.length) {
        bad.forEach(el => el.classList.add("is-error"));
        msg.textContent = f.consent.checked || bad.length > 1
          ? "Please fill in the highlighted fields."
          : "Please tick the box so I can reply to you.";
        bad[0].focus();
        return;
      }
      const what = f.need.value === "other" ? f.other.value.trim() : f.need.value;
      const extra = [
        ["Date", f.date.value], ["Location", f.location.value.trim()],
        ["Phone", f.phone.value.trim()], ["Heard about me", f.heard.value]
      ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
      const lines = [
        `Name: ${f.name.value.trim()}`, `Email: ${f.email.value.trim()}`, `Looking for: ${what}`,
        ...extra, "", f.message.value.trim()
      ];
      const href = `mailto:${form.dataset.email}?subject=${encodeURIComponent("Inquiry: " + what)}&body=${encodeURIComponent(lines.join("\n").trim())}`;
      msg.textContent = "Opening your email app with everything filled in. Just press send.";
      location.href = href;
    });
  });

  /* ---------- Mail button: hide while the contact form or footer is visible ---------- */
  const fab = document.querySelector(".fab");
  const zones = $$("#contact, .footer");
  if (fab && zones.length && "IntersectionObserver" in window) {
    const seen = new Set();
    const fabIO = new IntersectionObserver(entries => {
      entries.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      fab.classList.toggle("is-away", seen.size > 0);
    });
    zones.forEach(z => fabIO.observe(z));
  }

  /* ---------- Footer: rotating verb ---------- */
  const word = document.querySelector(".footer__word[data-words]");
  if (word && !reduce) {
    const words = word.dataset.words.split(",");
    let i = 0;
    setInterval(() => {
      word.classList.add("is-out");
      setTimeout(() => { i = (i + 1) % words.length; word.textContent = words[i]; word.classList.remove("is-out"); }, 350);
    }, 2400);
  }
})();

/* Brand: on the home page, glide back to the top instead of reloading */
document.querySelector(".nav__brand")?.addEventListener("click", (e) => {
  if (!document.getElementById("top")) return;
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  history.replaceState(null, "", location.pathname + location.search);
});

/* Coming back from a project: land exactly where you were (same filter, same scroll) */
(() => {
  const KEY = "dp:home";
  const grid = document.querySelector("[data-filter]");
  if (grid) {
    const save = () => {
      const f = grid.querySelector('button[aria-pressed="true"]');
      sessionStorage.setItem(KEY, JSON.stringify({ y: scrollY, f: f ? f.dataset.f : "all" }));
    };
    document.addEventListener("click", e => { if (e.target.closest(".card a, a.card")) save(); }, true);
    addEventListener("pagehide", save);
    const nav = performance.getEntriesByType("navigation")[0];
    const back = sessionStorage.getItem("dp:back") === "1" || (nav && nav.type === "back_forward");
    sessionStorage.removeItem("dp:back");
    const st = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (back && st) {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      const btn = grid.querySelector(`button[data-f="${st.f}"]`);
      if (btn && btn.getAttribute("aria-pressed") !== "true") btn.click();
      const go = () => scrollTo({ top: st.y, behavior: "auto" });
      go(); requestAnimationFrame(go); addEventListener("load", go, { once: true });
    }
  }
  /* "All work" link on a project page: go back if we came from the home page */
  document.querySelector(".proj .back")?.addEventListener("click", e => {
    sessionStorage.setItem("dp:back", "1");
    try {
      const r = document.referrer && new URL(document.referrer);
      if (r && r.origin === location.origin && !r.pathname.includes("/work/") && history.length > 1) { e.preventDefault(); history.back(); }
    } catch (_) {}
  });
})();

/* Contact: open the form in a modal so you never lose your place */
(() => {
  const dlg = document.querySelector("[data-contact-modal]");
  if (!dlg || typeof dlg.showModal !== "function") return;
  document.querySelectorAll('.nav__cta, .fab, a[href$="#contact"].btn').forEach(a => a.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    dlg.showModal();
    setTimeout(() => dlg.querySelector("input")?.focus(), 50);
  }));
  dlg.querySelector("[data-close]").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
})();

/* Postcards: tap one to hear it (only one plays sound at a time) */
document.querySelectorAll("[data-postcard]").forEach(v => v.parentElement.addEventListener("click", () => {
  const on = v.muted;
  document.querySelectorAll("[data-postcard]").forEach(o => { o.muted = true; o.parentElement.classList.remove("is-on"); });
  if (on) { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); v.parentElement.classList.add("is-on"); }
}));
