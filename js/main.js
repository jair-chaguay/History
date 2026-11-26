/* =========================================================
   Nuestra historia — lógica de la página
   Todo el contenido sale de data/historia.js: no hace falta tocar este archivo.
   ========================================================= */
(() => {
  const D = window.HISTORIA;
  if (!D) { document.body.insertAdjacentHTML("afterbegin", "<p style='padding:20px'>No se encontró data/historia.js</p>"); return; }

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const aFecha = (iso) => new Date(iso + "T00:00:00");
  const fechaLarga = (m) => m.fechaTexto || aFecha(m.fecha).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });

  // Prepara la lista de fotos de cada momento con su ruta completa
  const momentos = D.momentos.map((m, i) => ({
    ...m,
    idx: i,
    fotos: (m.fotos || []).map((f) => {
      const o = typeof f === "string" ? { src: f } : f;
      return { ...o, src: `fotos/${m.carpeta}/${o.src}` };
    }),
  }));
  const todas = momentos.flatMap((m) => m.fotos.map((f) => ({ ...f, momento: m })));

  /* ---------- PORTADA ---------- */
  const [a, b] = D.nombres;
  const letras = (t) => [...t].map((c) => `<span class="ch">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("");
  $("#names").innerHTML = `${letras(a)}<span class="y ch">&amp;</span>${letras(b)}`;
  document.title = `${a} & ${b} · Nuestra historia`;
  $("#frase").textContent = D.frase || "";
  $("#cierre").textContent = D.cierre || "";
  $("#firma").textContent = `${a} & ${b} · desde ${fechaLarga({ fecha: D.inicio })}`;

  // Collage: primera foto de los primeros momentos
  const portada = momentos.filter((m) => m.fotos.length).slice(0, 3);
  $("#collage").innerHTML = portada.map((m) =>
    `<figure><img src="${esc(m.fotos[0].src)}" alt="" width="${m.fotos[0].w || 800}" height="${m.fotos[0].h || 1000}"><figcaption>${esc(m.titulo)}</figcaption></figure>`
  ).join("");

  // Corazones flotando
  const heartSVG = (c) => `<svg viewBox="0 0 32 32"><path d="M16 28S3 20 3 11a6.5 6.5 0 0 1 13-1 6.5 6.5 0 0 1 13 1c0 9-13 17-13 17z" fill="${c}"/></svg>`;
  $("#hearts").innerHTML = Array.from({ length: 16 }, (_, i) => {
    const size = 10 + Math.random() * 22;
    return `<span style="left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${9 + Math.random() * 10}s;animation-delay:${-Math.random() * 15}s">${heartSVG(i % 3 ? "#e63946" : "#3d6bff")}</span>`;
  }).join("");

  // Contador en vivo
  const inicio = aFecha(D.inicio);
  const counter = $("#counter");
  const plural = (n, s, p) => (n === 1 ? s : p);
  function tick() {
    const n = new Date();
    let y = n.getFullYear() - inicio.getFullYear();
    let mo = n.getMonth() - inicio.getMonth();
    let d = n.getDate() - inicio.getDate();
    if (d < 0) { mo--; d += new Date(n.getFullYear(), n.getMonth(), 0).getDate(); }
    if (mo < 0) { y--; mo += 12; }
    const u = [
      [y, plural(y, "año", "años")], [mo, plural(mo, "mes", "meses")], [d, plural(d, "día", "días")],
      [n.getHours(), "horas"], [n.getMinutes(), "min"], [n.getSeconds(), "seg"],
    ];
    counter.innerHTML = u.map(([v, l], i) => `<div class="unit${i === 5 ? " sec" : ""}"><b>${String(v).padStart(i > 2 ? 2 : 1, "0")}</b><span>${l}</span></div>`).join("");
  }
  tick();
  setInterval(tick, 1000);
  const totalDias = Math.floor((Date.now() - inicio) / 864e5);
  $("#since").textContent = `${totalDias.toLocaleString("es")} días juntos desde el ${fechaLarga({ fecha: D.inicio })}`;

  // Próximo aniversario
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  let prox = new Date(hoy.getFullYear(), inicio.getMonth(), inicio.getDate());
  if (prox < hoy) prox.setFullYear(prox.getFullYear() + 1);
  const faltan = Math.round((prox - hoy) / 864e5);
  const num = prox.getFullYear() - inicio.getFullYear();
  $("#next").innerHTML = faltan === 0
    ? `¡Hoy cumplimos <b>${num} ${plural(num, "año", "años")}</b> juntos!`
    : `Faltan <b>${faltan} ${plural(faltan, "día", "días")}</b> para nuestro aniversario número ${num}.`;

  /* ---------- LÍNEA DE TIEMPO ---------- */
  $("#tlList").innerHTML = momentos.map((m) => {
    const capas = m.fotos.slice(0, 3).map((f, i) =>
      `<span class="ph"><img src="${esc(f.src)}" alt="${i ? "" : esc(m.titulo)}" loading="lazy" width="${f.w || 800}" height="${f.h || 600}"></span>`).join("");
    const n = m.fotos.length;
    return `<li class="ev">
      <div class="media">${n ? `<button class="stack" data-m="${m.idx}" aria-label="Ver las ${n} fotos de: ${esc(m.titulo)}">${capas}<span class="badge">${n} ${plural(n, "foto", "fotos")}</span></button>` : ""}</div>
      <span class="dot" aria-hidden="true"></span>
      <div class="info">
        <span class="date">${esc(fechaLarga(m))}</span>
        <h3>${esc(m.titulo)}</h3>
        <p>${esc(m.texto)}</p>
        ${n ? `<div class="meta"><button class="btn" data-m="${m.idx}">Ver fotos de ese día →</button></div>` : ""}
      </div>
    </li>`;
  }).join("");

  /* ---------- TODOS LOS RECUERDOS ---------- */
  $("#totalFotos").textContent = `${todas.length} fotos de ${momentos.length} momentos que no queremos olvidar.`;
  const anios = [...new Set(momentos.map((m) => m.fecha.slice(0, 4)))];
  let filtro = "todos";
  $("#filters").innerHTML = ["todos", ...anios].map((y) =>
    `<button class="chip" data-y="${y}" aria-pressed="${y === filtro}">${y === "todos" ? "Todos" : y}</button>`).join("");

  function pintarGrid() {
    const lista = todas.filter((f) => filtro === "todos" || f.momento.fecha.startsWith(filtro));
    $("#grid").innerHTML = lista.map((f) =>
      `<button class="tile" data-src="${esc(f.src)}"><img src="${esc(f.src)}" alt="${esc(f.texto || f.momento.titulo)}" loading="lazy" width="${f.w || 800}" height="${f.h || 600}"><span>${esc(f.momento.titulo)}<i> · ${esc(fechaLarga(f.momento))}</i></span></button>`).join("");
    if (window.gsap && !reduce) gsap.from("#grid .tile", { opacity: 0, y: 30, duration: .5, stagger: .04, ease: "power2.out" });
  }

  $("#filters").addEventListener("click", (e) => {
    const c = e.target.closest(".chip"); if (!c) return;
    filtro = c.dataset.y;
    document.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === c));
    pintarGrid();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });

  /* ---------- VISOR TIPO INSTAGRAM ---------- */
  const lb = $("#lb"), track = $("#lbTrack"), dots = $("#lbDots"), like = $("#lbLike"), pop = $("#lbPop");
  let actual = null, foto = 0, volverA = null;
  $("#lbNames").textContent = `${a} & ${b}`;

  const leerLikes = () => { try { return JSON.parse(localStorage.getItem("likes") || "{}"); } catch { return {}; } };
  const guardarLike = (k, v) => { try { const l = leerLikes(); l[k] = v; localStorage.setItem("likes", JSON.stringify(l)); } catch {} };

  function mostrarFoto(i) {
    foto = i;
    const f = actual.fotos[i];
    $("#lbCount").textContent = `${i + 1}/${actual.fotos.length}`;
    $("#lbCap").textContent = f && f.texto ? f.texto : "";
    [...dots.children].forEach((d, j) => d.classList.toggle("on", j === i));
    $("#lbPrev").disabled = i === 0;
    $("#lbNext").disabled = i === actual.fotos.length - 1;
  }

  function abrir(m, index = 0) {
    actual = m;
    volverA = document.activeElement;
    $("#lbPlace").textContent = m.lugar || fechaLarga(m);
    $("#lbTitle").textContent = m.titulo;
    $("#lbDesc").textContent = m.descripcion || m.texto || "";
    $("#lbDate").textContent = fechaLarga(m);
    $("#lbDate").setAttribute("datetime", m.fecha);
    like.setAttribute("aria-pressed", !!leerLikes()[m.carpeta]);
    track.innerHTML = m.fotos.map((f, i) =>
      `<figure><img src="${esc(f.src)}" alt="${esc(f.texto || m.titulo)}" width="${f.w || 1600}" height="${f.h || 1200}" ${i > 1 ? 'loading="lazy"' : ""} draggable="false"></figure>`).join("");
    dots.innerHTML = m.fotos.length > 1 ? m.fotos.map(() => "<i></i>").join("") : "";
    $("#lbCount").hidden = m.fotos.length < 2;
    lb.hidden = false;
    lb.classList.remove("open"); void lb.offsetWidth; lb.classList.add("open");
    document.body.style.overflow = "hidden";
    track.scrollTo({ left: track.clientWidth * index, behavior: "instant" });
    mostrarFoto(index);
    $(".lb-scroll").scrollTop = 0;
    track.focus({ preventScroll: true });
  }

  function cerrar() {
    lb.hidden = true;
    document.body.style.overflow = "";
    if (volverA) volverA.focus({ preventScroll: true });
  }

  const ir = (d) => track.scrollTo({ left: track.clientWidth * Math.max(0, Math.min(actual.fotos.length - 1, foto + d)), behavior: "smooth" });
  track.addEventListener("scroll", () => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (actual && i !== foto) mostrarFoto(i);
  }, { passive: true });
  $("#lbPrev").addEventListener("click", () => ir(-1));
  $("#lbNext").addEventListener("click", () => ir(1));
  lb.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) cerrar(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") cerrar();
    if (e.key === "ArrowRight") ir(1);
    if (e.key === "ArrowLeft") ir(-1);
  });
  window.addEventListener("resize", () => { if (!lb.hidden) track.scrollTo({ left: track.clientWidth * foto, behavior: "instant" }); });

  function darLike(forzar) {
    const on = forzar ?? like.getAttribute("aria-pressed") !== "true";
    like.setAttribute("aria-pressed", on);
    like.classList.remove("bump"); void like.offsetWidth; like.classList.add("bump");
    guardarLike(actual.carpeta, on);
  }
  like.addEventListener("click", () => darLike());
  // doble toque en la foto = corazón, como en Instagram
  track.addEventListener("dblclick", () => {
    darLike(true);
    pop.classList.remove("go"); void pop.offsetWidth; pop.classList.add("go");
  });

  document.addEventListener("click", (e) => {
    const m = e.target.closest("[data-m]");
    if (m) { abrir(momentos[+m.dataset.m]); return; }
    const t = e.target.closest(".tile");
    if (t) {
      const mo = momentos.find((x) => x.fotos.some((f) => f.src === t.dataset.src));
      abrir(mo, mo.fotos.findIndex((f) => f.src === t.dataset.src));
    }
  });

  /* ---------- ANIMACIONES (GSAP) ---------- */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  pintarGrid();
  if (!window.gsap || reduce) return;
  gsap.registerPlugin(ScrollTrigger);

  // Entrada de la portada
  const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  intro
    .from("#kicker", { y: 20, opacity: 0, duration: .6 })
    .from("#names .ch", { y: 90, opacity: 0, rotate: 8, duration: .8, stagger: .05 }, "-=.3")
    .from("#names .y", { scale: 0, duration: .7, ease: "back.out(3)" }, "-=.4")
    .from("#frase", { y: 20, opacity: 0, duration: .6 }, "-=.4")
    .from(".unit", { y: 24, opacity: 0, duration: .5, stagger: .07 }, "-=.3")
    .from("#since", { opacity: 0, duration: .5 }, "-=.2")
    .from("#collage figure", { y: 120, opacity: 0, scale: .8, rotate: 0, duration: 1, stagger: .15, ease: "back.out(1.4)" }, .4)
    .from(".scroll-hint", { opacity: 0, duration: .6 }, "-=.3");

  // Las fotos de la portada se separan al bajar
  gsap.to("#collage figure:nth-child(1)", { x: -40, y: -30, rotate: -16, scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to("#collage figure:nth-child(2)", { x: 40, y: -60, rotate: 15, scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to("#collage figure:nth-child(3)", { y: 60, scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  // Títulos de sección
  gsap.utils.toArray(".head").forEach((h) =>
    gsap.from(h.children, { y: 40, opacity: 0, duration: .8, stagger: .12, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 85%" } }));

  // La línea se llena mientras bajas
  gsap.fromTo("#tlFill", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: "#tl", start: "top 60%", end: "bottom 60%", scrub: true } });

  // Cada momento entra desde su lado
  const movil = matchMedia("(max-width: 820px)").matches;
  gsap.utils.toArray(".ev").forEach((ev, i) => {
    const lado = movil ? 1 : (i % 2 ? -1 : 1);
    const tl = gsap.timeline({ scrollTrigger: { trigger: ev, start: "top 78%" }, defaults: { ease: "power3.out" } });
    tl.from(ev.querySelector(".dot"), { scale: 0, duration: .5, ease: "back.out(3)" })
      .from(ev.querySelector(".info"), movil ? { y: 40, opacity: 0, duration: .8 } : { x: 60 * lado, opacity: 0, duration: .8 }, "-=.2")
      .from(ev.querySelector(".stack"), { y: 90, opacity: 0, scale: .85, rotate: -8 * lado, duration: .9, ease: "back.out(1.5)", clearProps: "transform" }, "-=.7")
      .from(ev.querySelector(".badge"), { scale: 0, duration: .4, ease: "back.out(3)" }, "-=.3");
  });

  // Cierre
  gsap.from(".end > *", { y: 50, opacity: 0, duration: .9, stagger: .15, ease: "power3.out", scrollTrigger: { trigger: ".end", start: "top 75%" } });
})();
