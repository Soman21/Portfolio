// Blog list (blog.html) and single post (post.html).
{
const { esc, safeUrl, client, configured, fmtDate } = window.CMS;
const $ = (id) => document.getElementById(id);

const card = (p) => {
  const cov = safeUrl(p.cover_url);
  return `<a class="post" href="post.html?slug=${encodeURIComponent(p.slug)}"><div class="cover${cov ? "" : " blank"}">${cov ? `<img src="${esc(cov)}" alt="" loading="lazy">` : "<i></i>"}</div><div class="txt"><time>${esc(fmtDate(p.published_at))}</time><h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p></div></a>`;
};

// Markdown → safe HTML. Without the libraries, fall back to plain paragraphs.
const renderBody = (md) => {
  if (window.marked && window.DOMPurify) {
    return DOMPurify.sanitize(marked.parse(String(md || "")), { FORBID_TAGS: ["style", "form", "input", "button", "iframe"], FORBID_ATTR: ["style"] });
  }
  return String(md || "").split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join("");
};

async function list() {
  const box = $("posts");
  if (!configured) { box.innerHTML = '<p class="empty">No posts yet.</p>'; return; }
  const { data, error } = await client.from("posts").select("slug,title,excerpt,cover_url,published_at").eq("published", true).order("published_at", { ascending: false });
  if (error) { box.innerHTML = '<p class="empty">Posts could not load. Please refresh.</p>'; console.error(error); return; }
  box.innerHTML = data.length ? data.map(card).join("") : '<p class="empty">No posts yet. Check back soon.</p>';
}

async function single() {
  const art = $("article"), slug = new URLSearchParams(location.search).get("slug") || "";
  const fail = (m) => { $("loading").textContent = m; };
  if (!configured) return fail("This post isn't available yet.");
  const { data, error } = await client.from("posts").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  if (error) { console.error(error); return fail("This post could not load. Please refresh."); }
  if (!data) return fail("Post not found.");
  document.title = data.title + " — Ann Mmesoma";
  const cov = safeUrl(data.cover_url);
  $("loading").remove();
  art.insertAdjacentHTML("beforeend", `<time>${esc(fmtDate(data.published_at))}</time><h1>${esc(data.title)}</h1>${data.excerpt ? `<p class="ex">${esc(data.excerpt)}</p>` : ""}${cov ? `<div class="cov"><img src="${esc(cov)}" alt=""></div>` : ""}<div class="prose">${renderBody(data.body)}</div>`);
}

($("posts") ? list : single)();
}
