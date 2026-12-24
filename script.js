/* ==========================================================================
   Arq. Ulises Portillo Vargas · Perito valuador — «El Dictamen»
   JS vanilla, sin librerías. Todo el contenido es visible por defecto; los
   efectos solo lo mejoran y cada revelado tiene respaldo por geometría.
   ========================================================================== */

/* Número de WhatsApp (10 dígitos, sin +52). Una sola fuente de verdad.
   Si queda vacío, el botón flotante y el envío del formulario se ocultan. */
const WHATSAPP_NUMERO = "7671106833";

(() => {
  "use strict";
  window.__ok = 1;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const root = document.documentElement;
  const vh = () => window.innerHeight || root.clientHeight;
  const vw = () => window.innerWidth || root.clientWidth;

  /* ---------------------------------------------------------------- WhatsApp */
  const waUrl = (msg) => `https://wa.me/52${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
  function iniciarWhatsApp() {
    const enlaces = $$("[data-wa]");
    if (!WHATSAPP_NUMERO) {
      enlaces.forEach((a) => a.classList.add("oculto"));
      const f = $("#form button[type=submit]");
      if (f) f.classList.add("oculto");
      const n = $(".form-nota");
      if (n) n.classList.add("oculto");
      return;
    }
    enlaces.forEach((a) => {
      a.href = waUrl(a.dataset.wa);
      a.target = "_blank";
      a.rel = "noopener";
    });
    const flot = $("#waFlot");
    if (flot) setTimeout(() => flot.classList.add("hablamos"), 4000);
  }

  /* ---------------------------------------------------------------- Cargador */
  const cargador = $("#cargador");
  let cargadorListo = false;
  function salirCargador() {
    if (cargadorListo) return;
    cargadorListo = true;
    if (cargador) cargador.classList.add("fuera");
    document.body.classList.add("listo");
    setTimeout(() => { if (cargador) cargador.style.display = "none"; }, 700);
  }
  function iniciarCargador() {
    if (!cargador) { document.body.classList.add("listo"); return; }
    const n = $("#cargaN"), barra = $("#cargaBarra");
    const DUR = RM ? 250 : 1650;
    const t0 = performance.now();
    const paso = (now) => {
      if (cargadorListo) return;
      const k = clamp((now - t0) / DUR);
      const v = Math.round(easeOut(k) * 100);
      if (n) n.textContent = String(v).padStart(3, "0");
      if (barra) barra.style.transform = `scaleX(${v / 100})`;
      if (k < 1) requestAnimationFrame(paso);
      else setTimeout(salirCargador, 80);
    };
    requestAnimationFrame(paso);
    setTimeout(salirCargador, 2000); // respaldo si rAF se pausa
  }

  /* ---------------------------------------------------------------- Revelado */
  const pendientes = new Set($$(".rv"));
  let ioRv = null;
  function mostrar(el) {
    el.classList.add("in");
    pendientes.delete(el);
    if (ioRv) ioRv.unobserve(el);
  }
  function revelarPorGeometria() {
    const h = vh();
    pendientes.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.92 && r.bottom > 0) mostrar(el);
    });
  }
  function iniciarRevelado() {
    if ("IntersectionObserver" in window) {
      ioRv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mostrar(e.target); }),
        { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
      pendientes.forEach((el) => ioRv.observe(el));
    }
    revelarPorGeometria();
    setTimeout(revelarPorGeometria, 2000);
    setTimeout(revelarPorGeometria, 4500);
  }

  /* ---------------------------------------------------------------- Cabecera / menú */
  const cab = $("#cab"), burger = $("#burger"), menu = $("#menu");
  function alternarMenu(abrir) {
    const on = typeof abrir === "boolean" ? abrir : !menu.classList.contains("abierto");
    menu.classList.toggle("abierto", on);
    menu.setAttribute("aria-hidden", String(!on));
    burger.setAttribute("aria-expanded", String(on));
    burger.setAttribute("aria-label", on ? "Cerrar menú" : "Abrir menú");
    cab.classList.toggle("menu-on", on);
    cab.classList.remove("oculta");
    document.body.style.overflow = on ? "hidden" : "";
  }
  function iniciarMenu() {
    burger.addEventListener("click", () => alternarMenu());
    $$("a", menu).forEach((a) => a.addEventListener("click", () => alternarMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("abierto")) alternarMenu(false); });
    // El menú móvil no debe verse en escritorio
    window.matchMedia("(min-width:1100px)").addEventListener("change", (m) => { if (m.matches) alternarMenu(false); });
  }

  /* ---------------------------------------------------------------- Cursor retícula */
  const cursor = $("#cursor");
  let cx = -100, cy = -100, tx = -100, ty = -100;
  function iniciarCursor() {
    if (!cursor || !window.matchMedia("(pointer:fine)").matches || RM) return;
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX; ty = e.clientY;
      cursor.classList.add("vis");
      const t = e.target.closest ? e.target.closest("a,button,.tab,.comp,input,select,textarea,summary") : null;
      cursor.classList.toggle("grande", !!t);
    }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.remove("vis"));
  }
  function tickCursor() {
    if (!cursor) return;
    cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
    cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
  }

  /* ---------------------------------------------------------------- Suavizado */
  class Suave {
    constructor(fn) { this.fn = fn; this.cur = fn(); }
    tick() {
      const t = this.fn();
      this.cur = RM ? t : this.cur + (t - this.cur) * 0.09;
      if (Math.abs(t - this.cur) < 0.0004) this.cur = t;
      return this.cur;
    }
  }
  const progSticky = (el) => {
    const r = el.getBoundingClientRect();
    const tot = r.height - vh();
    return tot <= 0 ? 0 : clamp(-r.top / tot);
  };

  const lazos = []; // funciones que se ejecutan cada frame

  /* ---------------------------------------------------------------- Progreso global + rail + cabecera */
  function iniciarGlobales() {
    const barra = $("#progBarra");
    const rail = $("#rail"), railN = $("#railN");
    const secs = $$("[data-n]");
    const oscuras = new Set(["manifiesto", "valor", "dictamen", "contacto", "pie"]);
    const sm = new Suave(() => {
      const tot = root.scrollHeight - vh();
      return tot > 0 ? clamp(window.scrollY / tot) : 0;
    });
    let lastY = window.scrollY, ultN = 0;
    lazos.push(() => {
      barra.style.setProperty("--prog", sm.tick().toFixed(4));
    });
    const alScroll = () => {
      const y = window.scrollY;
      if (!menu.classList.contains("abierto")) {
        if (y > 140 && y > lastY + 4) cab.classList.add("oculta");
        else if (y < lastY - 4 || y < 140) cab.classList.remove("oculta");
      }
      lastY = y;
      // Sección activa para el rail
      let act = secs[0];
      secs.forEach((s) => { if (s.getBoundingClientRect().top < vh() * 0.5) act = s; });
      const n = +act.dataset.n;
      if (n !== ultN) {
        ultN = n;
        railN.textContent = String(n).padStart(2, "0");
        rail.classList.toggle("osc", oscuras.has(act.id));
      }
    };
    window.addEventListener("scroll", alScroll, { passive: true });
    alScroll();
  }

  /* ---------------------------------------------------------------- Hero: fondo parallax */
  function iniciarParallaxHero() {
    const g = $("#heroGrid");
    if (!g || RM) return;
    lazos.push(() => {
      const y = window.scrollY;
      if (y < vh() * 1.2) g.style.setProperty("--hy", (y * 0.2).toFixed(1) + "px");
    });
  }

  /* ---------------------------------------------------------------- Hero: predio 3D en canvas */
  function iniciarCanvas() {
    const cv = $("#lienzo"), panel = $("#panel");
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, vis = true, running = false, last = 0, t = 0, mx = 0, mxT = 0;
    const touch = window.matchMedia("(pointer:coarse)").matches;
    const F = 520, D = 9, PITCH = -0.52;
    const ca = Math.cos(PITCH), sa = Math.sin(PITCH);

    const terreno = [[-3.2, -2.4], [3.4, -2.1], [3.0, 2.6], [-3.6, 2.2]];
    const cen = terreno.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const x0 = -1.6, x1 = 1.4, y1 = 1.6, z0 = -1.1, z1 = 1.2, ry = 2.5;
    const E = []; // aristas de la casa
    const add = (a, b) => E.push([a, b]);
    const rect = (xa, ya, xb, yb, z) => { add([xa, ya, z], [xb, ya, z]); add([xb, ya, z], [xb, yb, z]); add([xb, yb, z], [xa, yb, z]); add([xa, yb, z], [xa, ya, z]); };
    [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]].forEach(([a, b, c, d]) => { add([a, 0, b], [c, 0, d]); add([a, y1, b], [c, y1, d]); add([a, 0, b], [a, y1, b]); });
    add([x0, y1, z0], [x0, ry, 0]); add([x0, y1, z1], [x0, ry, 0]); add([x1, y1, z0], [x1, ry, 0]); add([x1, y1, z1], [x1, ry, 0]); add([x0, ry, 0], [x1, ry, 0]);
    rect(-0.2, 0, 0.4, 1.0, z1); rect(-1.3, 0.7, -0.7, 1.3, z1); rect(0.7, 0.7, 1.2, 1.3, z1);
    const V = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [x0, ry, 0], [x1, ry, 0]];

    const P = Array.from({ length: 60 }, () => ({ x: (Math.random() - 0.5) * 8, y: Math.random() * 4, z: (Math.random() - 0.5) * 7, v: 0.15 + Math.random() * 0.35 }));

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) dibujar();
    }

    let yaw = 0, cyw = 1, syw = 0, K = 1;
    const pr = (x, y, z) => {
      y -= 0.9;
      const xa = x * cyw - z * syw, za = x * syw + z * cyw;
      const yb = y * ca - za * sa, zb = y * sa + za * ca;
      const s = (F / (zb + D)) * K;
      return [W / 2 + xa * s, H / 2 - yb * s, zb];
    };
    const seg = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };

    function dibujar() {
      ctx.clearRect(0, 0, W, H);
      K = Math.min(W, H) / 560;
      yaw = RM ? 0.6 : t * 0.25 + (touch ? Math.sin(t * 0.5) * 0.25 : mx * 0.35);
      cyw = Math.cos(yaw); syw = Math.sin(yaw);
      const ys = 1.25 + 1.25 * Math.sin(t * 0.8);

      // Retícula de suelo 9×7
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(127,178,240,.12)"; ctx.setLineDash([]);
      for (let i = 0; i < 9; i++) seg(pr(-4 + i, 0, -3), pr(-4 + i, 0, 3));
      for (let j = 0; j < 7; j++) seg(pr(-4, 0, -3 + j), pr(4, 0, -3 + j));

      // Terreno con hormigas marchando
      ctx.strokeStyle = "#E3A765"; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 18;
      ctx.beginPath();
      terreno.forEach((p, i) => { const q = pr(p[0], 0, p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
      ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);

      // Cotas vivas
      ctx.font = "600 10px 'JetBrains Mono',monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      [0, 1, 3].forEach((s, idx) => {
        const A = terreno[s], B = terreno[(s + 1) % 4];
        let dx = B[0] - A[0], dz = B[1] - A[1]; const L = Math.hypot(dx, dz); dx /= L; dz /= L;
        let nx = -dz, nz = dx; const mxp = (A[0] + B[0]) / 2 - cen[0], mzp = (A[1] + B[1]) / 2 - cen[1];
        if (mxp * nx + mzp * nz < 0) { nx = -nx; nz = -nz; }
        const o = 0.6, pa = pr(A[0] + nx * o, 0, A[1] + nz * o), pb = pr(B[0] + nx * o, 0, B[1] + nz * o);
        ctx.strokeStyle = "rgba(156,195,242,.75)"; ctx.lineWidth = 1;
        seg(pa, pb);
        [[A, pa], [B, pb]].forEach(([E0, pe]) => { const t0 = pr(E0[0] + nx * (o - 0.22), 0, E0[1] + nz * (o - 0.22)), t1 = pr(E0[0] + nx * (o + 0.22), 0, E0[1] + nz * (o + 0.22)); seg(t0, t1); });
        const m = pr((A[0] + B[0]) / 2 + nx * (o + 0.45), 0, (A[1] + B[1]) / 2 + nz * (o + 0.45));
        const sd = Math.floor(t * 11);
        const dg = (j) => (sd * 7 + idx * 13 + j * 5 + (j * j)) % 10;
        const txt = `${dg(0)}${dg(1)}.${dg(2)}${dg(3)} m`;
        ctx.fillStyle = "rgba(11,27,48,.85)"; ctx.fillRect(m[0] - 28, m[1] - 9, 56, 18);
        ctx.fillStyle = "#E3A765"; ctx.fillText(txt, m[0], m[1]);
      });

      // Mojoneras
      terreno.forEach((p, i) => {
        const a = pr(p[0], 0, p[1]), b = pr(p[0], 0.6, p[1]);
        ctx.strokeStyle = "#E3A765"; ctx.lineWidth = 2; seg(a, b);
        const rr = 0.25 + 0.14 * Math.sin(t * 2 + i * 1.5);
        ctx.strokeStyle = `rgba(227,167,101,${0.35 + 0.35 * Math.sin(t * 2 + i * 1.5 + 1.2) ** 2})`; ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let k = 0; k <= 16; k++) { const an = (k / 16) * Math.PI * 2, q = pr(p[0] + Math.cos(an) * rr, 0, p[1] + Math.sin(an) * rr); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
        ctx.stroke();
        ctx.fillStyle = "#E3A765"; ctx.beginPath(); ctx.arc(b[0], b[1], 2.4, 0, 7); ctx.fill();
      });

      // Casa (aristas más brillantes cerca del plano de escaneo)
      ctx.lineWidth = 1.3; ctx.shadowColor = "#7FB2F0"; ctx.shadowBlur = 8;
      E.forEach(([a, b]) => {
        const d = (a[1] + b[1]) / 2 - ys;
        const al = 0.4 + 0.6 * Math.exp(-d * d * 1.6);
        ctx.strokeStyle = `rgba(156,195,242,${al.toFixed(3)})`;
        seg(pr(a[0], a[1], a[2]), pr(b[0], b[1], b[2]));
      });
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#E3A765";
      V.forEach((v) => { const q = pr(v[0], v[1], v[2]); ctx.beginPath(); ctx.arc(q[0], q[1], 2.6, 0, 7); ctx.fill(); });

      // Plano de escaneo láser
      const c1 = pr(-1.9, ys, -1.4), c2 = pr(1.7, ys, -1.4), c3 = pr(1.7, ys, 1.5), c4 = pr(-1.9, ys, 1.5);
      ctx.beginPath(); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.lineTo(c3[0], c3[1]); ctx.lineTo(c4[0], c4[1]); ctx.closePath();
      ctx.fillStyle = "rgba(90,220,255,.12)"; ctx.fill();
      ctx.strokeStyle = "rgba(90,220,255,.65)"; ctx.lineWidth = 1.2; ctx.stroke();

      // Partículas topográficas
      P.forEach((p) => {
        const q = pr(p.x, p.y, p.z);
        const al = Math.sin(clamp(p.y / 4) * Math.PI) * 0.7;
        ctx.fillStyle = `rgba(127,178,240,${al.toFixed(3)})`;
        ctx.fillRect(q[0] - 1, q[1] - 1, 2, 2);
      });
    }

    function frame(now) {
      if (!vis || document.hidden) { running = false; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      t += dt;
      mx += (mxT - mx) * 0.06;
      P.forEach((p) => { p.y += p.v * dt; if (p.y > 4) { p.y = 0; p.x = (Math.random() - 0.5) * 8; p.z = (Math.random() - 0.5) * 7; } });
      dibujar();
      requestAnimationFrame(frame);
    }
    function start() {
      if (RM || running || !vis || document.hidden) return;
      running = true; last = performance.now(); requestAnimationFrame(frame);
    }

    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(cv); else window.addEventListener("resize", resize);
    resize();
    panel.addEventListener("pointermove", (e) => { const r = panel.getBoundingClientRect(); mxT = ((e.clientX - r.left) / r.width - 0.5) * 2; }, { passive: true });
    panel.addEventListener("pointerleave", () => { mxT = 0; });
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; start(); }).observe(panel);
    document.addEventListener("visibilitychange", start);
    start();
  }

  /* ---------------------------------------------------------------- 02 Manifiesto */
  function iniciarManifiesto() {
    const sec = $("#manifiesto"), tex = $("#manTexto"), cta = $("#manCta");
    if (!sec || !tex) return;
    const envolver = (nodo) => {
      Array.from(nodo.childNodes).forEach((h) => {
        if (h.nodeType === 3) {
          const frag = document.createDocumentFragment();
          h.textContent.split(/(\s+)/).forEach((tk) => {
            if (!tk) return;
            if (/^\s+$/.test(tk)) frag.appendChild(document.createTextNode(tk));
            else { const s = document.createElement("span"); s.className = "pal"; s.textContent = tk; frag.appendChild(s); }
          });
          nodo.replaceChild(frag, h);
        } else if (h.nodeType === 1) envolver(h);
      });
    };
    envolver(tex);
    const pals = $$(".pal", tex), n = pals.length, ult = new Array(n).fill(-1);
    const sm = new Suave(() => progSticky(sec));
    lazos.push(() => {
      const p = sm.tick(), lit = p * 1.12;
      for (let i = 0; i < n; i++) {
        const o = +(0.18 + 0.82 * clamp((lit * (n + 5) - i) / 5)).toFixed(2);
        if (o !== ult[i]) { ult[i] = o; pals[i].style.opacity = o; }
      }
      tex.classList.toggle("lit", p > 0.7);
      cta.classList.toggle("on", p > 0.9);
    });
  }

  /* ---------------------------------------------------------------- 03 Servicios */
  function iniciarServicios() {
    const sec = $("#servicios"), pista = $("#pista"), serv = $("#servN"), barra = $("#servBarra");
    if (!sec || !pista) return;
    const mq = window.matchMedia("(min-width:900px)");
    let pin = false, recorrido = 0;
    const sm = new Suave(() => progSticky(sec));
    function medir() {
      pin = mq.matches && root.classList.contains("js");
      sec.classList.toggle("fijo", pin);
      if (pin) {
        pista.style.transform = "";
        recorrido = Math.max(0, pista.offsetWidth - vw());
        sec.style.height = Math.round(recorrido + vh()) + "px";
      } else {
        sec.style.height = "";
        pista.style.transform = "";
      }
      alScrollPista();
    }
    function alScrollPista() {
      if (pin) return;
      const tot = pista.scrollWidth - pista.clientWidth;
      const p = tot > 0 ? clamp(pista.scrollLeft / tot) : 0;
      barra.style.setProperty("--sp", (0.2 + 0.8 * p).toFixed(3));
      serv.textContent = "0" + (Math.round(p * 4) + 1);
    }
    pista.addEventListener("scroll", alScrollPista, { passive: true });
    window.addEventListener("resize", medir);
    window.addEventListener("load", medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    mq.addEventListener("change", medir);
    medir();
    lazos.push(() => {
      if (!pin) return;
      const p = sm.tick();
      pista.style.transform = `translate3d(${(-p * recorrido).toFixed(1)}px,0,0)`;
      serv.textContent = "0" + (Math.round(p * 4) + 1);
      barra.style.setProperty("--sp", (0.2 + 0.8 * p).toFixed(3));
    });
    // Foco con teclado dentro del carril fijado: llevar el scroll de la página a esa tarjeta
    pista.addEventListener("focusin", (e) => {
      if (!pin) return;
      $("#visor").scrollLeft = 0;
      const card = e.target.closest(".exp");
      if (!card) return;
      const centro = card.offsetLeft + card.offsetWidth / 2 - vw() / 2;
      const p = recorrido > 0 ? clamp(centro / recorrido) : 0;
      window.scrollTo({ top: sec.offsetTop + p * (sec.offsetHeight - vh()), behavior: "auto" });
    });
    // Inclinación 3D de las tarjetas
    $$("[data-tilt]").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        if (RM) return;
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.classList.add("mueve");
        c.style.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
        c.style.setProperty("--rx", (-(py - 0.5) * 12).toFixed(2) + "deg");
        c.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        c.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        c.style.setProperty("--br", "1");
      });
      const fuera = () => { c.classList.remove("mueve"); c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); c.style.setProperty("--br", "0"); };
      c.addEventListener("pointerleave", fuera);
      c.addEventListener("pointercancel", fuera);
    });
  }

  /* ---------------------------------------------------------------- 04 Método */
  function iniciarMetodo() {
    const capas = $$("#plano .capa"), pasos = $$(".paso");
    if (!capas.length) return;
    let actual = -1;
    const activar = (n) => {
      if (n === actual) return;
      actual = n;
      capas.forEach((c, i) => { c.classList.toggle("on", i < n); c.classList.toggle("past", i < n - 1); });
    };
    const geo = () => {
      const lim = vh() * 0.55;
      let n = 0;
      pasos.forEach((p, i) => { if (p.getBoundingClientRect().top < lim) n = i + 1; });
      activar(Math.max(1, n));
    };
    let pend = false;
    const pedir = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; geo(); }); };
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const i = pasos.indexOf(e.target); if (i >= 0) activar(i + 1); } }), { rootMargin: "-45% 0px -45% 0px" });
      pasos.forEach((p) => io.observe(p));
    }
    geo();
    setTimeout(geo, 2000);
  }

  /* ---------------------------------------------------------------- 05 Foto que se abre */
  function iniciarValor() {
    const sec = $("#valor"), marco = $("#marco"), pre = $("#valPre"), txt = $("#valTxt"), pines = $("#pines"), cta = $("#valCta");
    if (!sec) return;
    const sm = new Suave(() => progSticky(sec));
    lazos.push(() => {
      const p = sm.tick(), mob = vw() < 900;
      const k = easeInOut(clamp(p / 0.6));
      const ix0 = mob ? 11 : 31, iy0 = mob ? 27 : 24;
      marco.style.setProperty("--ix", (ix0 * (1 - k)).toFixed(2) + "%");
      marco.style.setProperty("--iy", (iy0 * (1 - k)).toFixed(2) + "%");
      marco.style.setProperty("--r", (32 * (1 - k)).toFixed(1) + "px");
      marco.style.setProperty("--is", (1.3 - 0.3 * k).toFixed(3));
      marco.style.setProperty("--vv", (0.15 + 0.85 * k).toFixed(3));
      pre.style.setProperty("--pyv", mob ? "77%" : "83%");
      pre.style.setProperty("--pre", (1 - clamp(p / 0.15)).toFixed(2));
      txt.classList.toggle("on", p > 0.55);
      pines.classList.toggle("on", p > 0.75);
      cta.classList.toggle("on", p > 0.88);
    });
  }

  /* ---------------------------------------------------------------- 06 Dictamen explosionado */
  function iniciarDictamen() {
    const sec = $("#dictamen"), pila = $("#pila"), et = $$("#etiquetas li");
    if (!sec || !pila) return;
    const sm = new Suave(() => progSticky(sec));
    let ult = -1;
    lazos.push(() => {
      const p = sm.tick(), e = easeOut(clamp(p / 0.75)), mob = vw() < 900;
      const sep = 4 + ((mob ? 46 : 78) - 4) * e;
      if (Math.abs(sep - ult) > 0.05) {
        ult = sep;
        pila.style.setProperty("--sep", sep.toFixed(2) + "px");
        pila.style.setProperty("--rx", (58 + 6 * e).toFixed(2) + "deg");
        et.forEach((li, i) => li.classList.toggle("on", e > 0.12 + i * 0.17));
      }
    });
  }

  /* ---------------------------------------------------------------- 07 Comparador */
  function iniciarComparador() {
    const comp = $("#comp"), rango = $("#rango");
    if (!comp) return;
    let x = 50, usuario = false, barrido = false, arr = false;
    const set = (v) => { x = clamp(v, 0, 100); comp.style.setProperty("--x", x.toFixed(2) + "%"); rango.value = Math.round(x); };
    const desde = (e) => { const r = comp.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    comp.addEventListener("pointerdown", (e) => { usuario = true; arr = true; try { comp.setPointerCapture(e.pointerId); } catch (_) {} desde(e); });
    comp.addEventListener("pointermove", (e) => { if (arr) desde(e); });
    const fin = () => { arr = false; };
    comp.addEventListener("pointerup", fin); comp.addEventListener("pointercancel", fin);
    rango.addEventListener("input", () => { usuario = true; set(+rango.value); });
    rango.addEventListener("keydown", (e) => { usuario = true; });

    function barrer() {
      if (barrido || RM) return;
      barrido = true;
      const t0 = performance.now(), D = 2400;
      const paso = (now) => {
        if (usuario) return;
        const k = clamp((now - t0) / D);
        set(k < 0.55 ? 100 * easeInOut(k / 0.55) : 100 - 50 * easeInOut((k - 0.55) / 0.45));
        if (k < 1) requestAnimationFrame(paso);
      };
      set(0); requestAnimationFrame(paso);
    }
    const chequear = () => { const r = comp.getBoundingClientRect(); if (!barrido && r.top < vh() * 0.7 && r.bottom > vh() * 0.2) barrer(); };
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { if (es[0].isIntersecting) barrer(); }, { threshold: 0.4 }).observe(comp);
    let pend = false;
    window.addEventListener("scroll", () => { if (barrido || pend) return; pend = true; requestAnimationFrame(() => { pend = false; chequear(); }); }, { passive: true });
    set(50);
  }

  /* ---------------------------------------------------------------- 08 Casos (triage) */
  function iniciarCasos() {
    const grid = $("#casosGrid"), tabs = $$(".tab"), panes = $$(".panel-caso"), cont = $(".tabs");
    if (!grid) return;
    if (RM) grid.classList.add("manual");
    function sel(i, enfocar) {
      tabs.forEach((t) => t.classList.remove("on"));
      void grid.offsetWidth; // reinicia la animación del anillo
      tabs.forEach((t, j) => {
        const on = j === i;
        t.classList.toggle("on", on);
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panes.forEach((p, j) => p.classList.toggle("on", j === i));
      if (cont.scrollWidth > cont.clientWidth) cont.scrollTo({ left: tabs[i].offsetLeft - 16, behavior: RM ? "auto" : "smooth" });
      if (enfocar) tabs[i].focus({ preventScroll: true });
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => { grid.classList.add("manual"); sel(i); });
      t.addEventListener("keydown", (e) => {
        const k = e.key;
        if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"].includes(k)) {
          e.preventDefault(); grid.classList.add("manual");
          const n = tabs.length;
          const j = k === "Home" ? 0 : k === "End" ? n - 1 : (i + (k === "ArrowDown" || k === "ArrowRight" ? 1 : -1) + n) % n;
          sel(j, true);
        }
      });
    });
    $$(".anillo circle").forEach((c, i) => c.addEventListener("animationend", (e) => {
      if (e.animationName !== "anilloP" || grid.classList.contains("manual")) return;
      sel((i + 1) % tabs.length);
    }));
    const pausa = (on) => grid.classList.toggle("pausa", on);
    grid.addEventListener("pointerenter", () => pausa(true));
    grid.addEventListener("pointerleave", () => pausa(false));
    grid.addEventListener("focusin", () => pausa(true));
    grid.addEventListener("focusout", () => pausa(false));
  }

  /* ---------------------------------------------------------------- 10 FAQ */
  function iniciarFaq() {
    const qs = $$(".q");
    qs.forEach((q) => {
      const b = $("button", q);
      b.addEventListener("click", () => {
        const abrir = !q.classList.contains("on");
        qs.forEach((o) => { o.classList.remove("on"); $("button", o).setAttribute("aria-expanded", "false"); });
        if (abrir) { q.classList.add("on"); b.setAttribute("aria-expanded", "true"); }
      });
    });
  }

  /* ---------------------------------------------------------------- 11 Formulario → WhatsApp */
  function iniciarFormulario() {
    const form = $("#form");
    if (!form) return;
    const nombre = $("#f-nombre"), err = $("#e-nombre");
    nombre.addEventListener("input", () => { nombre.parentElement.classList.remove("inv"); err.textContent = ""; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMERO) return;
      const nom = nombre.value.trim();
      if (nom.length < 2) {
        nombre.parentElement.classList.add("inv");
        err.textContent = "Dinos tu nombre para que el perito sepa con quién habla.";
        nombre.focus();
        return;
      }
      const tipo = $("#f-tipo").value, ubic = $("#f-ubic").value.trim(), extra = $("#f-msg").value.trim();
      const tipoTxt = tipo === "Aún no lo sé" ? "Necesito un peritaje, aún no sé de qué tipo." : `Necesito un peritaje ${tipo.toLowerCase()}.`;
      const msg = [`Hola Arq. Ulises, soy ${nom}.`, tipoTxt, ubic ? `El inmueble está en ${ubic}.` : "", extra, "(Los vi en su página web)"].filter(Boolean).join(" ");
      const w = window.open(waUrl(msg), "_blank", "noopener");
      if (!w) window.location.href = waUrl(msg);
    });
  }

  /* ---------------------------------------------------------------- Contacto parallax + pie con relleno */
  function iniciarContactoYPie() {
    const con = $("#contacto"), fondo = $(".con-fondo"), pie = $("#pie"), g = $("#gigante");
    const sm = new Suave(() => {
      const r = pie.getBoundingClientRect();
      return clamp((vh() - r.top) / (Math.min(r.height, vh()) * 0.95));
    });
    lazos.push(() => {
      if (!RM && con && fondo) {
        const r = con.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh()) fondo.style.setProperty("--cp", (-r.top * 0.08).toFixed(1) + "px");
      }
      g.style.setProperty("--fill", (sm.tick() * 100).toFixed(1) + "%");
    });
  }

  /* ---------------------------------------------------------------- Bucle principal */
  function bucle() {
    if (!document.hidden) {
      for (let i = 0; i < lazos.length; i++) lazos[i]();
      tickCursor();
    }
    requestAnimationFrame(bucle);
  }

  /* ---------------------------------------------------------------- Arranque */
  function seguro(fn) { try { fn(); } catch (err) { if (window.console) console.warn(err); } }
  seguro(iniciarWhatsApp);
  seguro(iniciarCargador);
  seguro(iniciarRevelado);
  seguro(iniciarMenu);
  seguro(iniciarCursor);
  seguro(iniciarGlobales);
  seguro(iniciarParallaxHero);
  seguro(iniciarCanvas);
  seguro(iniciarManifiesto);
  seguro(iniciarServicios);
  seguro(iniciarMetodo);
  seguro(iniciarValor);
  seguro(iniciarDictamen);
  seguro(iniciarComparador);
  seguro(iniciarCasos);
  seguro(iniciarFaq);
  seguro(iniciarFormulario);
  seguro(iniciarContactoYPie);
  requestAnimationFrame(bucle);

  // Respaldo por geometría del revelado
  let pendGeo = false;
  const pedirGeo = () => { if (pendGeo) return; pendGeo = true; requestAnimationFrame(() => { pendGeo = false; revelarPorGeometria(); }); };
  window.addEventListener("scroll", pedirGeo, { passive: true });
  window.addEventListener("resize", pedirGeo);
  window.addEventListener("load", () => setTimeout(revelarPorGeometria, 300));
})();
