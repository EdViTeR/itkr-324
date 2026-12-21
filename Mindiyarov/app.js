(() => {
const $ = s => document.querySelector(s);
const view = $("#view"), tabsEl = $("#tabs"), root = document.documentElement;
const KANA = [..."あいうえおかきくけこさしすせそたちつてとなにぬねの"];
const noHover = matchMedia("(hover: none)");
// rows carry thumbnails only on touch/narrow layouts; populate their imgs when that context applies
const thumbMQ = matchMedia("(max-width: 1000px), (hover: none)");
const tpl = id => document.getElementById(id).content.cloneNode(true);
let filter = null;

const P = { ink: "#4e4b42", mid: "#676458", muted: "#b1ab93", paper: "#c9c5ab", panel: "#d7d1b3", ...(SITE.palette || {}) };
for (const k in P) root.style.setProperty("--" + k, P[k]);
const SIZES = [...(SITE.sizes || [1024, 512, 256])].sort((a, b) => b - a);
const src = (b, v) => `assets/${b.slug}-${v}.webp`;
const file = b => src(b, SIZES[0]);
const TYPES = [...new Set(BUILDS.map(b => b.type))];

const kana = b => KANA[BUILDS.indexOf(b)] || "?";
const dirName = b => `${kana(b)}-${b.slug}`;
const here = () => BUILDS.find(b => b.slug === decodeURIComponent(location.hash.slice(1))) || null;

// native responsive streaming: the browser picks the candidate once and decodes off the main thread
const srcset = b => SIZES.map(s => `${src(b, s)} ${s}w`).join(", ");
// a render is wire+solid side by side; the img element spans both halves, so sizes doubles the box
const srcs = (img, b, sizes) => { img.sizes = sizes; img.srcset = srcset(b); img.src = file(b); };
const fitBox = (box, img) => img.addEventListener("load", () => {
  if (img.naturalWidth) box.style.aspectRatio = `${img.naturalWidth / 2} / ${img.naturalHeight}`;
  box.classList.remove("missing");
});

// async loader: swap the source, then hold the img back until img.decode()
// has finished decoding the webp on its own thread — an undecoded webp
// reaching paint is what stutters the ui. the box runs a css loading
// animation meanwhile; once decoded, the img fades in.
let seq = 0;
const load = (img, b, sizes) => {
  const box = img.closest(".fig, .th"), my = ++seq;
  srcs(img, b, sizes);
  img._load = my;
  img.classList.remove("ready");
  box?.classList.add("loading");
  img.addEventListener("error", () => box?.classList.remove("loading"), { once: true });
  const done = () => {
    if (img._load !== my) return; // a newer load() took over this img
    box?.classList.remove("loading");
    img.classList.add("ready");
  };
  img.addEventListener("load", () => {
    if (img._load !== my) return;
    // decode only once the bytes are in: a decode() promise on a pending
    // loading=lazy img never settles, but on a loaded img it resolves in a
    // hop for warm-cached bitmaps, so swaps stay instant
    (img.decode ? img.decode() : Promise.resolve()).then(done, done);
  }, { once: true });
};

const go = slug => { if ((here()?.slug || "") === slug) render(); else location.hash = slug ? encodeURIComponent(slug) : ""; };
const step = d => { const b = here(); if (b) go(BUILDS[(BUILDS.indexOf(b) + d + BUILDS.length) % BUILDS.length].slug); };

// every webp totals ~81 KB, so just preload them all in background idle time:
// thumbnails (256w), mobile rows (512w), previews/detail (1024w). decode()
// also pushes each through the decoder thread, so the memory cache holds
// finished bitmaps and load() below resolves instantly on first use.
const warm = () => BUILDS.forEach(b => SIZES.forEach(s => {
  const im = new Image();
  im.decoding = "async";
  im.src = src(b, s);
  im.decode().catch(() => {});
}));
("requestIdleCallback" in window ? requestIdleCallback : setTimeout)(warm);

function tabs(active) {
  tabsEl.textContent = "";
  for (const t of ["all", ...TYPES]) {
    const a = tpl("tpl-tab").querySelector(".tab"), label = a.lastElementChild;
    if (t === active) a.classList.add("on");
    label.textContent = t === "all" ? "All" : t + "s";
    a.onclick = e => { e.preventDefault(); filter = t === "all" ? null : t; go(""); };
    tabsEl.append(a);
  }
  const on = tabsEl.querySelector(".on"); if (on) tabsEl.scrollLeft = on.offsetLeft - 8;
}

function render() {
  const b = here();
  view.textContent = ""; view.scrollTop = 0;
  view.classList.remove("refresh"); void view.offsetWidth; view.classList.add("refresh");
  tabs(b ? b.type : filter || "all");
  document.title = b ? `${b.name} - Yarrow Designs` : "Yarrow Designs";
  b ? dir(b) : home();
}

function home() {
  const rows = BUILDS.filter(b => !filter || b.type === filter);
  const page = tpl("tpl-home");
  page.querySelector(".page").textContent = filter ? filter + "s" : "Builds";
  view.append(page);
  const wrap = view.querySelector(".home"), box = view.querySelector(".list"), pv = view.querySelector(".pv");
  const pn = pv.querySelector(".pn"), pk = pv.querySelector(".pk"), vt = pv.querySelector(".vt"), vd = pv.querySelector(".vd");
  const pf = pv.querySelector(".fig"), pi = pv.querySelector(".fig img"), ph = pv.querySelector(".ph");
  let shown = null;
  fitBox(pf, pi);
  pi.onerror = () => { if (shown) { ph.textContent = `no render yet\n${file(shown)}`; pf.classList.add("missing"); } };
  // the preview only exists while a row is hovered or focused
  const show = on => pv.classList.toggle("on", on);
  box.addEventListener("mouseleave", () => show(false));
  box.addEventListener("focusout", e => { if (!box.contains(e.relatedTarget)) show(false); });
  const preview = b => {
    if (!pv.offsetParent) return;
    shown = b; pn.textContent = b.name; pk.textContent = kana(b); vt.textContent = b.type; vd.textContent = b.date;
    if (pi.dataset.slug !== b.slug) { pi.dataset.slug = b.slug; load(pi, b, "1024px"); }
    show(true);
  };

  rows.forEach((b, i) => {
    const a = tpl("tpl-row").querySelector(".row");
    a.href = "#" + encodeURIComponent(b.slug); a.style.setProperty("--i", i);
    const th = a.querySelector(".th"), ti = a.querySelector("img");
    ti.onerror = () => th.classList.add("missing");
    a.querySelector(".k").textContent = kana(b);
    a.querySelector(".n").textContent = b.name;
    a.querySelector(".t").textContent = b.type;
    a.querySelector(".d").textContent = b.date;
    a.querySelector(".b").textContent = b.blurb;
    // thumbnails only load in contexts that display them; the loader gates each on decode
    if (thumbMQ.matches) load(ti, b, "256px");
    a.addEventListener("mouseenter", () => preview(b)); a.addEventListener("focus", () => preview(b));
    box.append(a);
  });
  if (!rows.length) box.append(Object.assign(document.createElement("p"), { className: "lede", textContent: "nothing here yet." }));
}

function item(kind, name, note, href, ext) {
  const a = tpl("tpl-item").querySelector(".item");
  a.href = href;
  if (ext) { a.target = "_blank"; a.rel = "noopener"; }
  a.querySelector(".g").classList.add(kind);
  a.querySelector(".nm").textContent = name;
  a.querySelector(".note").textContent = note;
  return a;
}
const nice = u => { try { const x = new URL(u); return x.host + x.pathname; } catch { return u.split("/").pop(); } };

function dir(b) {
  const i = BUILDS.indexOf(b), n = BUILDS[(i + 1) % BUILDS.length], p = BUILDS[(i - 1 + BUILDS.length) % BUILDS.length];
  const page = tpl("tpl-dir");
  page.querySelector(".page").textContent = b.name;
  view.append(page);
  const fig = view.querySelector(".fig"), img = fig.querySelector("img"), ph = view.querySelector(".ph");
  const pbody = view.querySelector(".pbody"), kvs = view.querySelector(".kvs"), pips = view.querySelector(".pips");
  img.alt = `${b.name}, rotating ${b.type} model`;
  ph.textContent = `no render yet\n${file(b)}`;
  img.onerror = () => fig.classList.add("missing");
  fitBox(fig, img);
  load(img, b, "(max-width: 1000px) 200vw, 1040px");

  view.querySelector(".pt").textContent = b.type;
  view.querySelector(".pd").textContent = b.date;
  view.querySelector(".blurb").textContent = b.blurb;
  view.querySelector(".description").textContent = b.description || "";
  view.querySelector(".description").hidden = !b.description;

  const kv = (k, v) => { const r = document.createElement("div"); r.className = "kv"; r.append(
    Object.assign(document.createElement("span"), { textContent: k }),
    Object.assign(document.createElement("span"), { textContent: v })); return r; };
  kvs.append(kv("id", kana(b)));
  for (const k in b.spec) kvs.append(kv(k, b.spec[k]));
  pips.setAttribute("aria-label", `build ${i + 1} of ${BUILDS.length}`);
  BUILDS.forEach(x => { const pip = document.createElement("i"); if (x === b) pip.className = "on"; pips.append(pip); });

  const files = view.querySelector(".files");
  if (b.src?.github) files.append(item("link", "github", nice(b.src.github), b.src.github, true));
  if (b.src?.cad) {
    const web = /^https?:/.test(b.src.cad), a = item("file", "model.step", nice(b.src.cad), b.src.cad, web);
    if (!web) a.download = "";
    files.append(a);
  }
  files.append(item("back", "back to builds", "../", "#"));
  if (BUILDS.length > 1) files.append(item("back", "previous", dirName(p), "#" + encodeURIComponent(p.slug)), item("fwd", "next", dirName(n), "#" + encodeURIComponent(n.slug)));

  const hot = on => fig.classList.toggle("hot", on);
  fig.addEventListener("pointerenter", e => e.pointerType === "mouse" && hot(true));
  fig.addEventListener("pointerleave", e => e.pointerType === "mouse" && hot(false));
  fig.addEventListener("click", () => noHover.matches && fig.classList.toggle("hot"));
  fig.addEventListener("focus", () => hot(true)); fig.addEventListener("blur", () => hot(false));
}

// keyboard: up/down pick a row, enter opens, esc goes back, left/right step between builds
document.addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const rows = [...view.querySelectorAll(".row")], i = rows.indexOf(document.activeElement);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    const d = e.key === "ArrowDown" ? 1 : -1;
    if (i > -1) { e.preventDefault(); rows[Math.min(rows.length - 1, Math.max(0, i + d))].focus(); }
    else if (rows.length) { e.preventDefault(); (d > 0 ? rows[0] : rows.at(-1)).focus(); }
  } else if (e.key === "Escape" && here()) go("");
  else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && here()) step(e.key === "ArrowRight" ? 1 : -1);
});

addEventListener("hashchange", render);
render();
})();
