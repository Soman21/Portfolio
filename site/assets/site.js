// Public homepage: loads content from Supabase (or the starter content) and renders it.
{
const { esc, safeUrl, client, configured, fmtDate } = window.CMS;
const D = window.DEFAULTS;
const $ = (id) => document.getElementById(id);
const txt = (id, v) => { const el = $(id); if (el) el.textContent = v ?? ""; };

const ICONS = {
  design: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/></svg>',
  code: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
  ai: '<svg width="26" height="26" viewBox="0 0 24 24" fill="#000"><path d="M12 2l2.2 5.8L20 10l-5.8 2.2L12 18l-2.2-5.8L4 10l5.8-2.2z"/><circle cx="19" cy="19" r="2.2"/></svg>',
  spark: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/></svg>',
  pen: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>',
  print: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>',
  phone: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>',
  chart: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>'
};

async function load() {
  if (!configured) return D;
  try {
    const [site, services, steps, projects, posts] = await Promise.all([
      client.from("site").select("data").eq("key", "main").maybeSingle(),
      client.from("services").select("*").eq("published", true).order("position"),
      client.from("steps").select("*").eq("published", true).order("position"),
      client.from("projects").select("*").eq("published", true).order("position"),
      client.from("posts").select("slug,title,excerpt,cover_url,published_at").eq("published", true).order("published_at", { ascending: false }).limit(3)
    ]);
    const err = [site, services, steps, projects, posts].find((r) => r.error);
    if (err) throw err.error;
    return {
      site: { ...D.site, ...(site.data?.data || {}) },
      services: services.data, steps: steps.data, projects: projects.data, posts: posts.data
    };
  } catch (e) {
    console.error("Could not load content, showing starter content.", e);
    return D;
  }
}

function render({ site: s, services, steps, projects, posts }) {
  // hero
  $("tag").hidden = !s.available; txt("tag-text", s.tag);
  const words = String(s.headline || "").split(/\s+/).filter(Boolean);
  $("headline").innerHTML = words.map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(" ");
  $("accent").innerHTML = s.accent ? `<span class="w" style="--i:${words.length}">${esc(s.accent)}</span>` : "";
  txt("lede", s.lede);
  $("facts").innerHTML = (s.facts || []).map(([a, b]) => `<div><strong>${esc(a)}</strong>${esc(b)}</div>`).join("");
  const strip = (list) => { const l = list?.length ? list : []; return [...l, ...l, ...l, ...l].map((w) => `<span>${esc(w)}</span>`).join(""); };
  $("track").innerHTML = strip(s.marquee?.length ? s.marquee : D.site.marquee);
  $("track2").innerHTML = strip(s.tools?.length ? s.tools : D.site.tools);

  // services
  txt("services-intro", s.services_intro);
  $("svc").innerHTML = services.map((x) => `<article><div class="ico">${ICONS[x.icon] || ICONS.design}</div><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p>${x.bullets?.length ? `<ul>${x.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}</article>`).join("");
  $("services").hidden = !services.length;
  layoutServices();

  // work
  txt("work-intro", s.work_intro);
  renderProjects(projects);
  $("sample-note").hidden = !projects.some((p) => p.is_sample);
  $("work").hidden = !projects.length;

  // process
  txt("process-intro", s.process_intro);
  $("steps").innerHTML = steps.map((x, i) => `<div class="step"><div class="dot">${i + 1}</div><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p>${x.note ? `<small>${esc(x.note)}</small>` : ""}</div>`).join("");
  $("process").hidden = !steps.length;

  // about
  txt("about-title", s.about_title); txt("about-accent", s.about_accent); txt("about-lead", s.about_lead);
  $("about-body").innerHTML = String(s.about_body || "").split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");
  $("path").innerHTML = (s.path || []).map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("");
  const photo = safeUrl(s.photo);
  if (photo) $("portrait").innerHTML = `<img src="${esc(photo)}" alt="Ann Mmesoma">`;

  // blog
  const hasPosts = posts && posts.length;
  $("blog").hidden = !hasPosts; $("nav-blog").hidden = !hasPosts;
  if (hasPosts) $("posts").innerHTML = posts.map(postCard).join("");

  // contact
  txt("contact-title", s.contact_title); txt("contact-accent", s.contact_accent); txt("contact-lead", s.contact_lead);
  const mail = $("mail");
  if (s.email) { mail.hidden = false; mail.textContent = s.email; mail.href = "mailto:" + s.email; }
  const socials = [["instagram", "Instagram"], ["x", "X"], ["facebook", "Facebook"], ["linkedin", "LinkedIn"]];
  $("soc").innerHTML = socials.filter(([k]) => safeUrl(s[k])).map(([k, n]) => `<a href="${esc(safeUrl(s[k]))}" target="_blank" rel="noopener">${n}</a>`).join("");
  txt("footer-text", s.footer);
  observeNav();
  decorate();
}

/* ---------- services: balanced grid for any number of cards ---------- */
// 6-track grid: 1 per row on phones, 2 on tablets, 3 on desktop (4 cards → 2×2).
// Cards on a short last row stretch to fill it, so there are never empty gaps.
let svcObs;
function layoutServices() {
  const box = $("svc"), cards = [...box.children], n = cards.length;
  if (!n) return;
  const apply = () => {
    const w = box.clientWidth;
    const per = w < 640 ? 1 : w < 960 ? Math.min(2, n) : n === 4 ? 2 : Math.min(3, n);
    const rem = n % per;
    cards.forEach((c, i) => {
      const inLast = rem && i >= n - rem;
      const span = 6 / (inLast ? rem : per);
      c.style.setProperty("--span", span);
      c.classList.toggle("wide", span === 6 && per > 1);
    });
  };
  apply();
  svcObs?.disconnect();
  svcObs = new ResizeObserver(apply); svcObs.observe(box);
}

/* ---------- projects: stacking cards + tag filters ---------- */
function projectCard(p) {
  const img = safeUrl(p.image_url);
  const shot = img ? `<div class="shot img"><img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy"></div>`
    : window.SHOTS[p.illustration] ? `<div class="shot">${window.SHOTS[p.illustration]}</div>`
    : `<div class="shot blank">${esc((p.title || "?").trim().charAt(0).toUpperCase())}</div>`;
  const link = safeUrl(p.link);
  const tag = link ? "a" : "div";
  const attrs = link ? ` href="${esc(link)}" target="_blank" rel="noopener"` : "";
  return `<${tag} class="card"${attrs}><div class="txt"><div class="chips">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${link ? '<span class="go">Visit site ↗</span>' : ""}</div>${shot}</${tag}>`;
}
let allProjects = [], filter = "All";
function renderProjects(projects) {
  allProjects = projects;
  const tags = [...new Set(projects.flatMap((p) => p.tags || []))];
  const box = $("filters");
  box.hidden = tags.length < 2;
  box.innerHTML = ["All", ...tags].map((t) => `<button type="button" data-tag="${esc(t)}" aria-pressed="${t === filter}" class="${t === filter ? "on" : ""}">${esc(t)}</button>`).join("");
  const shown = filter === "All" ? projects : projects.filter((p) => (p.tags || []).includes(filter));
  $("grid").innerHTML = shown.map((p, i) => `<div class="stack-item" style="--top:${92 + i * 16}px;z-index:${i + 1}">${projectCard(p)}</div>`).join("");
  stackFx();
}
$("filters").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tag]"); if (!b) return;
  filter = b.dataset.tag; renderProjects(allProjects);
  $("work").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});

/* ---------- motion ---------- */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const SCRIB = '<svg class="scrib" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 13 C 38 5, 72 17, 108 10 S 172 4, 197 11"/></svg>';
let revealObs;
function decorate() {
  document.querySelectorAll("h1 .it, h2 .it").forEach((el) => { if (el.textContent.trim() && !el.querySelector(".scrib")) el.insertAdjacentHTML("beforeend", SCRIB); });
  if (calm.matches || !("IntersectionObserver" in window)) { document.querySelectorAll("section").forEach((x) => x.classList.add("drawn")); return; }
  document.documentElement.classList.add("js");
  const groups = [".head", ".svc article", ".step", "#about .portrait", "#about .wrap > div:last-child", ".post", "#contact .wrap > div", "#contact form"];
  document.querySelectorAll(groups.join(",")).forEach((el) => {
    if (el.classList.contains("rv") || el.closest("[hidden]")) return;
    const sibs = [...el.parentElement.children].filter((c) => c.matches(groups.join(",")));
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 4) * 90 + "ms");
    el.classList.add("rv");
  });
  revealObs?.disconnect();
  revealObs = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add(en.target.matches("section") ? "drawn" : "in");
    revealObs.unobserve(en.target);
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".rv, section").forEach((el) => revealObs.observe(el));
}

// cards underneath shrink and dim slightly as the next card slides over them
let stackTick = false;
function stackFx() {
  if (calm.matches) return;
  const items = [...document.querySelectorAll(".stack-item")];
  items.forEach((it, i) => {
    const next = items[i + 1], card = it.firstElementChild;
    if (!next) { card.style.setProperty("--s", 1); card.style.setProperty("--b", 1); return; }
    const gap = next.getBoundingClientRect().top - it.getBoundingClientRect().top;
    const p = Math.max(0, Math.min(1, 1 - (gap - 16) / Math.max(it.offsetHeight, 1)));
    card.style.setProperty("--s", (1 - p * 0.05).toFixed(4));
    card.style.setProperty("--b", (1 - p * 0.35).toFixed(3));
  });
}
addEventListener("scroll", () => {
  if (stackTick) return; stackTick = true;
  requestAnimationFrame(() => {
    stackTick = false; stackFx();
    document.querySelector("header").classList.toggle("float", scrollY > innerHeight * 0.6);
  });
}, { passive: true });

// hero drawing tilts toward the pointer
const art = document.querySelector(".art svg");
if (art && matchMedia("(hover:hover)").matches && !calm.matches) {
  document.querySelector(".hero").addEventListener("pointermove", (e) => {
    const r = art.getBoundingClientRect();
    art.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(2) + "deg");
    art.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - 0.5) * 8).toFixed(2) + "deg");
  });
  document.querySelector(".hero").addEventListener("pointerleave", () => { art.style.setProperty("--rx", "0deg"); art.style.setProperty("--ry", "0deg"); });
}

window.postCard = (p) => {
  const cov = safeUrl(p.cover_url);
  return `<a class="post" href="post.html?slug=${encodeURIComponent(p.slug)}"><div class="cover${cov ? "" : " blank"}">${cov ? `<img src="${esc(cov)}" alt="" loading="lazy">` : "<i></i>"}</div><div class="txt"><time>${esc(fmtDate(p.published_at))}</time><h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p></div></a>`;
};

let navObs;
function observeNav() {
  const links = [...document.querySelectorAll("#nav a")];
  navObs?.disconnect();
  navObs = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) links.forEach((l) => l.classList.toggle("on", l.getAttribute("href") === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["services", "work", "process", "about", "blog", "contact"].forEach((id) => $(id) && !$(id).hidden && navObs.observe($(id)));
}

// contact form
$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, st = $("status"), btn = $("send");
  const data = { name: f.name.value.trim(), email: f.email.value.trim(), need: f.need.value, message: f.message.value.trim() };
  st.className = "status";
  if (f.website.value) { st.textContent = "Thanks! Your message has been sent."; st.classList.add("ok"); f.reset(); return; } // bot
  if (!data.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) { st.textContent = "Please add your name and a valid email."; st.classList.add("err"); return; }
  if (!configured) { st.textContent = "The form isn't connected yet. Add the Supabase keys in config.js."; st.classList.add("err"); return; }
  btn.disabled = true; btn.textContent = "Sending…";
  const { error } = await client.from("messages").insert(data);
  btn.disabled = false; btn.textContent = "Send message →";
  if (error) { st.textContent = "Sorry, that didn't send. Please try again."; st.classList.add("err"); console.error(error); return; }
  st.textContent = "Thanks! Your message has been sent. I'll get back to you soon."; st.classList.add("ok"); f.reset();
});

load().then(render);
}
