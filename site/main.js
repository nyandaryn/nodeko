// nodeko landing — small, dependency-free.
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- nav ---------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- copy buttons ---------- */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch { /* ignore */ }
      ta.remove();
      return ok;
    }
  }
  $$(".copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const from = btn.dataset.copyFrom;
      const text = from ? $("#" + from).textContent : btn.dataset.copy;
      if (!(await copyText(text.trim()))) return;
      const use = btn.querySelector("use");
      btn.classList.add("is-done");
      use.setAttribute("href", "#i-check");
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.classList.remove("is-done");
        use.setAttribute("href", "#i-copy");
      }, 1600);
    });
  });

  /* ---------- tabs (install + screenshots) ---------- */
  function wireTabs(root, attr, onSelect) {
    const tabs = $$(`[role="tab"][${attr}]`, root);
    const select = (tab) => {
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      onSelect(tab.getAttribute(attr));
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        n.focus();
        select(n);
      });
    });
  }
  const install = $("[data-tabs]");
  wireTabs(install, "data-tab", (key) => {
    $$("[data-panel]", install).forEach((p) => (p.hidden = p.dataset.panel !== key));
  });

  const shots = $("[data-shots]");
  const captions = {
    tree: "Servers are roots, services hang off them, grouped automatically.",
    service: "Service details: uptime, resources, checks, version and commit.",
    server: "Server history: CPU, memory, disks, network, latency.",
    checks: "HTTP and TCP checks with heartbeat bars, uptime and latency.",
  };
  wireTabs(shots, "data-shot", (key) => {
    $$("[data-shot-img]", shots).forEach((img) => (img.hidden = img.dataset.shotImg !== key));
    $("[data-shot-cap]", shots).textContent = captions[key];
  });

  /* ---------- reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target;
          const sibs = $$(":scope > .reveal", el.parentElement);
          el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 70 + "ms";
          el.classList.add("is-in");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- deterministic pseudo-random ---------- */
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  /* ---------- heartbeat bars ---------- */
  $$("[data-beats]").forEach((el) => {
    const bad = { 13: "w", 29: "d", 30: "d" };
    el.innerHTML = Array.from({ length: 44 }, (_, i) => `<i class="${bad[i] || ""}"></i>`).join("");
  });

  /* ---------- error histogram ---------- */
  $$("[data-hist]").forEach((el) => {
    const v = [0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 3, 9, 14, 6, 1, 0, 0, 0];
    el.innerHTML = v.map((n) => `<i class="${n ? "" : "z"}" style="height:${n ? 12 + n * 6 : 2}%"></i>`).join("");
  });

  /* ---------- sparkline ---------- */
  $$("[data-spark]").forEach((svg) => {
    const N = 60, W = 300, H = 70;
    const cpu = [], mem = [];
    let c = 30, m = 52;
    for (let i = 0; i < N; i++) {
      c += (rnd() - 0.5) * 14 + (i === 38 ? 34 : 0) + (i > 38 && i < 42 ? -9 : 0);
      c = Math.max(6, Math.min(92, c));
      m += (rnd() - 0.5) * 3;
      m = Math.max(40, Math.min(70, m));
      cpu.push(c);
      mem.push(m);
    }
    const pts = (a) => a.map((v, i) => `${((i / (N - 1)) * W).toFixed(1)},${(H - (v / 100) * H).toFixed(1)}`);
    const p = pts(cpu);
    svg.innerHTML =
      `<defs><linearGradient id="sparkfill" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="#3f8cf0" stop-opacity=".35"/><stop offset="1" stop-color="#3f8cf0" stop-opacity="0"/></linearGradient></defs>` +
      `<path class="a" d="M0,${H} L${p.join(" L")} L${W},${H} Z"/>` +
      `<path class="l2" d="M${pts(mem).join(" L")}"/>` +
      `<path class="l" d="M${p.join(" L")}"/>`;
  });

  /* ---------- live tech tree ---------- */
  const stage = $("#stage");
  if (!stage) return;
  const toast = $("#toast");
  const toastBody = $("#toast-body");
  const pill = $("#demo-problems");

  const GROUPS = {
    shop: [["shop-api", "up 13d 10h · 294 MB"], ["shop-web", "up 6d 20h · 168 MB"], ["shop-worker", "up 17d 12h · 372 MB"]],
    notify: [["notify-bot", "up 16d 5h · 347 MB"], ["notify-worker", "up 3h 22m · 251 MB"]],
    infra: [["caddy", "up 34d · 114 MB"], ["crowdsec", "up 34d · 336 MB"]],
    blog: [["blog", "up 9d 18h · 224 MB"], ["blog-backup", "job · 2 h ago · ok"]],
    search: [["search-api", "up 15d 6h · 328 MB"], ["search-indexer", "up 2d 12h · 86 MB"]],
  };
  const LAYOUTS = [
    { min: 1000, W: 1100, H: 450, groups: ["shop", "notify", "infra", "blog", "search"], col: 186, gap: 28, toast: "top" },
    { min: 620, W: 680, H: 450, groups: ["shop", "notify", "infra"], col: 196, gap: 26, toast: "top" },
    { min: 0, W: 430, H: 540, groups: ["shop", "notify"], col: 196, gap: 18, toast: "bottom" },
  ];
  const WORKER = {
    ok: "up 3h 22m · 251 MB",
    warn: "restarting · ↻ 3",
    down: "failed · exit code 1",
    back: "up 4s · 238 MB",
  };

  const icon = (id, s = 14) => `<svg class="n__ic" width="${s}" height="${s}"><use href="#${id}"/></svg>`;
  let layout = null;
  let refs = {};
  let state = "ok"; // ok | warn | down | back
  let bars = { cpu: 41, ram: 56, disk: 71 };

  function build() {
    const cw = stage.clientWidth;
    const L = LAYOUTS.find((l) => cw >= l.min);
    const scale = Math.min(1, cw / L.W);
    stage.style.height = Math.round(L.H * scale) + "px";
    toast.dataset.pos = L.toast;
    toast.style.top = L.toast === "top" ? "62px" : "";
    toast.style.bottom = L.toast === "top" ? "auto" : "";
    if (layout === L) {
      refs.inner.style.transform = `translate(${Math.max(0, (cw - L.W * scale) / 2)}px,0) scale(${scale})`;
      return;
    }
    layout = L;

    const inner = document.createElement("div");
    inner.className = "stage__inner";
    inner.style.width = L.W + "px";
    inner.style.height = L.H + "px";
    inner.style.transform = `translate(${Math.max(0, (cw - L.W * scale) / 2)}px,0) scale(${scale})`;

    const srvW = 258, srvX = (L.W - srvW) / 2, srvY = 22, srvH = 118;
    const busY = srvY + srvH + 26, cx = L.W / 2;
    const hdrY = busY + 26, hdrH = 34;
    const svcH = 50, svcGap = 10, svcY0 = hdrY + hdrH + 14;
    const total = L.groups.length * L.col + (L.groups.length - 1) * L.gap;
    const x0 = (L.W - total) / 2;

    let html = "";
    const wires = [];
    html += `<div class="n n--srv" style="left:${srvX}px;top:${srvY}px;width:${srvW}px">
      <div class="n__row"><span class="n__ic">${icon("i-server", 15).replace('class="n__ic" ', "")}</span>
        <div><div class="n__name">atlas</div><div class="n__meta" style="margin-top:2px">Ubuntu 24.04 · 8 vCPU</div></div><i class="dot ok"></i></div>
      <div class="bars">
        ${["cpu", "ram", "disk"].map((k) => `<div class="bar"><div class="bar__top">${k.toUpperCase()}<b data-v="${k}">${bars[k]}%</b></div><div class="bar__track"><div class="bar__fill" data-b="${k}" style="width:${bars[k]}%"></div></div></div>`).join("")}
      </div>
      <div class="n__meta">↓ 282 KB/s ↑ 512 KB/s · up 27d</div>
    </div>`;

    L.groups.forEach((g, gi) => {
      const gx = x0 + gi * (L.col + L.gap);
      const gcx = gx + 64;
      const svcs = GROUPS[g];
      wires.push({ id: "g-" + g, d: `M${cx},${srvY + srvH} V${busY} H${gcx} V${hdrY}` });
      html += `<div class="n n--grp" data-g="${g}" style="left:${gx}px;top:${hdrY}px;width:128px;height:${hdrH}px">
        <div class="n__row">${icon("i-folder", 13)}<span class="n__name">${g}</span><span class="n__count">${svcs.length}</span><i class="dot ok"></i></div></div>`;
      svcs.forEach(([name, meta], si) => {
        const y = svcY0 + si * (svcH + svcGap);
        const rail = gx + 8;
        wires.push({ id: "s-" + name, d: `M${rail},${hdrY + hdrH} V${y + svcH / 2} H${gx + 18}` });
        html += `<div class="n n--svc" data-s="${name}" style="left:${gx + 18}px;top:${y}px;width:${L.col - 18}px;height:${svcH}px">
          <div class="n__row">${icon("i-box", 12)}<span class="n__name">${name}</span><i class="dot ok"></i></div>
          <div class="n__meta">${name === "notify-worker" ? WORKER.ok : meta}</div></div>`;
      });
    });

    inner.innerHTML =
      `<svg class="wires" width="${L.W}" height="${L.H}" aria-hidden="true">${wires.map((w) => `<path class="wire" data-w="${w.id}" d="${w.d}"/>`).join("")}</svg>` + html;
    stage.replaceChildren(inner);

    refs = {
      inner,
      svg: $("svg.wires", inner),
      grp: $('[data-g="notify"]', inner),
      svc: $('[data-s="notify-worker"]', inner),
      wG: $('[data-w="g-notify"]', inner),
      wS: $('[data-w="s-notify-worker"]', inner),
    };
    apply(state);
  }

  function setNode(el, st) {
    el.classList.remove("warn", "down");
    if (st !== "ok") el.classList.add(st);
    const d = el.querySelector(".dot");
    d.className = "dot " + st;
  }

  function apply(st) {
    state = st;
    const s = st === "back" ? "ok" : st;
    setNode(refs.svc, s);
    setNode(refs.grp, s);
    refs.svc.querySelector(".n__meta").textContent = WORKER[st];
    [refs.wG, refs.wS].forEach((w) => {
      w.classList.remove("warn", "down");
      if (s !== "ok") {
        w.classList.add(s);
        refs.svg.appendChild(w); // draw problem wires on top
      }
    });
    pill.classList.toggle("is-warn", s === "warn");
    pill.classList.toggle("is-down", s === "down");
    pill.innerHTML = s === "ok" ? `<i class="dot ok"></i>all good` : `<i class="dot ${s}"></i>1 problem`;
  }

  function showToast(kind) {
    if (!kind) return toast.classList.remove("is-on");
    toastBody.innerHTML =
      kind === "down"
        ? `<i class="dot down"></i><b>atlas / notify-worker</b> is down<small>exited with code 1 · 3 restarts in 2 min</small>`
        : `<i class="dot ok"></i><b>atlas / notify-worker</b> is back<small>was down for 4 min 12 s</small>`;
    toast.classList.add("is-on");
  }

  function jitter() {
    bars.cpu = Math.round(28 + rnd() * 30 + (state === "warn" ? 18 : 0));
    bars.ram = Math.round(54 + rnd() * 5);
    ["cpu", "ram"].forEach((k) => {
      const f = refs.inner.querySelector(`[data-b="${k}"]`);
      const v = refs.inner.querySelector(`[data-v="${k}"]`);
      if (f) f.style.width = bars[k] + "%";
      if (v) v.textContent = bars[k] + "%";
    });
  }

  build();
  let rt;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(build, 80);
  });

  if (reduced) {
    apply("down");
    showToast("down");
    return;
  }

  // Timeline: ok → warn (restarting) → down + alert → recovered + alert → ok
  const STEPS = [
    [2600, () => apply("warn")],
    [2400, () => { apply("down"); showToast("down"); }],
    [4400, () => { apply("back"); showToast("back"); }],
    [3200, () => showToast(null)],
    [1400, () => apply("ok")],
  ];
  let step = 0, timer = null, visible = true;
  const tick = () => {
    const [, fn] = STEPS[step];
    fn();
    step = (step + 1) % STEPS.length;
    timer = setTimeout(tick, STEPS[step][0]);
  };
  const start = () => { if (!timer) timer = setTimeout(tick, STEPS[step][0]); };
  const stop = () => { clearTimeout(timer); timer = null; };
  setInterval(() => { if (visible && !document.hidden) jitter(); }, 1700);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      visible && !document.hidden ? start() : stop();
    }).observe($("#demo"));
  } else start();
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : visible && start()));
})();
