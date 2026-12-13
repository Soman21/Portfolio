// CMS dashboard. Every write is checked again by the database rules (schema.sql),
// so hiding a button here is a convenience, never the security.
{
const { esc, client, configured, fmtDate } = window.CMS;
const $ = (id) => document.getElementById(id);
const D = window.DEFAULTS;

/* ---------- small helpers ---------- */
let toastT;
function toast(msg, err) {
  const t = $("toast"); t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
  clearTimeout(toastT); toastT = setTimeout(() => (t.className = "toast"), 2800);
}
const fail = (e, what = "That didn't work") => { console.error(e); toast(`${what}: ${e?.message || e}`, true); };
const slugify = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const busy = (btn, on, label) => { if (!btn) return; btn.disabled = on; if (label) btn.textContent = label; };

/* ---------- field types: render(value) → html, read(el) → value ---------- */
const F = {
  text: { r: (f, v) => `<input type="text" id="${f.id}" value="${esc(v)}" ${f.req ? "required" : ""} maxlength="${f.max || 500}">`, g: (el) => el.value.trim() },
  url: { r: (f, v) => `<input type="url" id="${f.id}" value="${esc(v)}" placeholder="https://">`, g: (el) => el.value.trim() },
  date: { r: (f, v) => `<input type="date" id="${f.id}" value="${esc(v || today())}">`, g: (el) => el.value || today() },
  textarea: { r: (f, v) => `<textarea id="${f.id}">${esc(v)}</textarea>`, g: (el) => el.value.trim() },
  lines: { r: (f, v) => `<textarea id="${f.id}">${esc((v || []).join("\n"))}</textarea>`, g: (el) => el.value.split("\n").map((s) => s.trim()).filter(Boolean) },
  tags: { r: (f, v) => `<input type="text" id="${f.id}" value="${esc((v || []).join(", "))}">`, g: (el) => el.value.split(",").map((s) => s.trim()).filter(Boolean) },
  pairs: { r: (f, v) => `<textarea id="${f.id}">${esc((v || []).map((p) => p.join(" | ")).join("\n"))}</textarea>`, g: (el) => el.value.split("\n").map((l) => l.split("|").map((s) => s.trim())).filter((p) => p[0]).map((p) => [p[0], p.slice(1).join(" | ")]) },
  bool: { r: (f, v) => `<label class="toggle"><input type="checkbox" id="${f.id}" ${v ? "checked" : ""}> ${esc(f.on || "On")}</label>`, g: (el) => el.checked },
  select: { r: (f, v) => `<select id="${f.id}">${f.o.map(([val, lab]) => `<option value="${esc(val)}" ${val === (v ?? "") ? "selected" : ""}>${esc(lab)}</option>`).join("")}</select>`, g: (el) => el.value },
  markdown: {
    r: (f, v) => `<textarea class="tall" id="${f.id}">${esc(v)}</textarea><div class="row" style="display:flex;gap:8px"><button type="button" class="btn plain sm" data-preview="${f.id}">Preview</button></div><div class="preview" id="${f.id}-prev" hidden></div>`,
    g: (el) => el.value
  },
  image: {
    r: (f, v) => `<div class="img-field"><div class="img-prev" id="${f.id}-prev">${v ? `<img src="${esc(v)}" alt="">` : "No image"}</div>
      <div class="img-ctl"><input type="url" id="${f.id}" value="${esc(v)}" placeholder="Upload, or paste an https:// image link">
      <div class="row"><label class="btn plain sm" for="${f.id}-file">Upload image</label><input type="file" id="${f.id}-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden data-upload="${f.id}">
      <button type="button" class="btn plain sm" data-clear="${f.id}">Remove</button></div><small>JPG, PNG, WebP or GIF, up to 5 MB.</small></div></div>`,
    g: (el) => el.value.trim()
  }
};
const fieldHtml = (f, v) => f.t === "bool"
  ? `<div class="f">${F.bool.r(f, v)}${f.help ? `<small>${esc(f.help)}</small>` : ""}</div>`
  : `<label class="f" ${["image", "markdown"].includes(f.t) ? "" : `for="${f.id}"`}><span>${esc(f.l)}</span>${F[f.t].r(f, v)}${f.help ? `<small>${esc(f.help)}</small>` : ""}</label>`;
const withIds = (fields, prefix) => fields.map((f) => ({ ...f, id: `${prefix}-${f.k}` }));
const readFields = (fields) => Object.fromEntries(fields.map((f) => [f.k, F[f.t].g($(f.id))]));

// Wire image uploads, remove buttons and markdown previews inside a container.
function wire(root) {
  root.querySelectorAll("[data-upload]").forEach((inp) => inp.addEventListener("change", async () => {
    const file = inp.files[0]; if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast("That image is over 5 MB. Please use a smaller one.", true);
    const id = inp.dataset.upload, prev = $(id + "-prev");
    prev.textContent = "Uploading…";
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
    const { error } = await client.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
    if (error) { prev.textContent = "Upload failed"; return fail(error, "Upload failed"); }
    const url = client.storage.from("media").getPublicUrl(path).data.publicUrl;
    $(id).value = url; prev.innerHTML = `<img src="${esc(url)}" alt="">`; inp.value = "";
    toast("Image uploaded. Remember to save.");
  }));
  root.querySelectorAll("[data-clear]").forEach((b) => b.addEventListener("click", () => { const id = b.dataset.clear; $(id).value = ""; $(id + "-prev").textContent = "No image"; }));
  root.querySelectorAll("input[type=url][id]").forEach((inp) => { const prev = $(inp.id + "-prev"); if (prev) inp.addEventListener("change", () => { prev.innerHTML = /^https:\/\//.test(inp.value) ? `<img src="${esc(inp.value)}" alt="">` : "No image"; }); });
  root.querySelectorAll("[data-preview]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.preview, box = $(id + "-prev"), show = box.hidden;
    box.hidden = !show; b.textContent = show ? "Hide preview" : "Preview";
    if (show) box.innerHTML = window.marked && window.DOMPurify ? DOMPurify.sanitize(marked.parse($(id).value), { FORBID_TAGS: ["style", "form", "input", "button", "iframe"], FORBID_ATTR: ["style"] }) : esc($(id).value);
  }));
}

/* ---------- content definitions ---------- */
const SETTINGS = [
  ["Hero", [
    { k: "available", l: "", t: "bool", on: "Show the “available for new projects” badge" },
    { k: "tag", l: "Badge text", t: "text" },
    { k: "headline", l: "Headline", t: "text" },
    { k: "accent", l: "Headline ending (shown in italic)", t: "text" },
    { k: "lede", l: "Intro paragraph", t: "textarea" },
    { k: "facts", l: "Quick facts", t: "pairs", help: "One per line: Title | short text" },
    { k: "marquee", l: "Lime ribbon (services)", t: "lines", help: "One phrase per line" },
    { k: "tools", l: "Black ribbon (tools you use)", t: "lines", help: "One per line" }
  ]],
  ["Section intros", [
    { k: "services_intro", l: "Services intro", t: "textarea" },
    { k: "work_intro", l: "Work intro", t: "textarea" },
    { k: "process_intro", l: "Process intro", t: "textarea" }
  ]],
  ["About", [
    { k: "photo", l: "Your photo", t: "image" },
    { k: "about_title", l: "Heading", t: "text" },
    { k: "about_accent", l: "Heading ending (italic)", t: "text" },
    { k: "about_lead", l: "Lead sentence", t: "textarea" },
    { k: "about_body", l: "About text", t: "textarea", help: "Leave a blank line between paragraphs" },
    { k: "path", l: "Background timeline", t: "pairs", help: "One per line: Label | details" }
  ]],
  ["Contact and socials", [
    { k: "contact_title", l: "Heading", t: "text" },
    { k: "contact_accent", l: "Heading ending (italic)", t: "text" },
    { k: "contact_lead", l: "Text", t: "textarea" },
    { k: "email", l: "Public email address", t: "text", help: "Shown on the site. Leave empty to hide it." },
    { k: "instagram", l: "Instagram link", t: "url" },
    { k: "x", l: "X link", t: "url" },
    { k: "facebook", l: "Facebook link", t: "url" },
    { k: "linkedin", l: "LinkedIn link", t: "url" },
    { k: "footer", l: "Footer line", t: "text" }
  ]]
];

const COLS = {
  services: {
    label: "Services", single: "service", ordered: true,
    sub: (r) => r.description, thumb: (r) => (r.title || "?")[0],
    fields: [
      { k: "title", l: "Title", t: "text", req: 1, max: 120 },
      { k: "description", l: "Description", t: "textarea" },
      { k: "bullets", l: "Bullet points", t: "lines", help: "One per line" },
      { k: "icon", l: "Icon", t: "select", o: [["design", "Layout"], ["code", "Code"], ["ai", "AI sparkle"], ["pen", "Pen (graphic design)"], ["print", "Printer"], ["phone", "Phone (apps)"], ["chart", "Chart (growth)"], ["spark", "Burst"]] },
      { k: "published", l: "", t: "bool", on: "Show on the website" }
    ]
  },
  projects: {
    label: "Projects", single: "project", ordered: true,
    sub: (r) => (r.tags || []).join(", ") || r.summary, img: (r) => r.image_url, thumb: (r) => (r.title || "?")[0],
    fields: [
      { k: "title", l: "Project name", t: "text", req: 1, max: 160 },
      { k: "summary", l: "Short description", t: "textarea" },
      { k: "tags", l: "Tags", t: "tags", help: "Separate with commas, e.g. Web design, E-commerce" },
      { k: "image_url", l: "Cover image", t: "image" },
      { k: "illustration", l: "Built-in illustration (used only when there's no image)", t: "select", o: [["", "None — show the first letter"], ["store", "Online store"], ["chat", "AI chat"], ["dash", "Dashboard"]] },
      { k: "link", l: "Live link", t: "url", help: "Optional. Must start with https://" },
      { k: "featured", l: "", t: "bool", on: "Feature it (full width)" },
      { k: "is_sample", l: "", t: "bool", on: "This is a sample concept (shows a note under the work section)" },
      { k: "published", l: "", t: "bool", on: "Show on the website" }
    ]
  },
  steps: {
    label: "Process", single: "step", ordered: true,
    sub: (r) => r.description, thumb: (r, i) => i + 1,
    fields: [
      { k: "title", l: "Step name", t: "text", req: 1, max: 120 },
      { k: "description", l: "Description", t: "textarea" },
      { k: "note", l: "Highlight line (lime)", t: "text" },
      { k: "published", l: "", t: "bool", on: "Show on the website" }
    ]
  },
  posts: {
    label: "Blog", single: "post", ordered: false, order: ["published_at", false],
    sub: (r) => `${fmtDate(r.published_at)} · /${r.slug}`, img: (r) => r.cover_url, thumb: () => "B",
    fields: [
      { k: "title", l: "Title", t: "text", req: 1, max: 200 },
      { k: "slug", l: "Web address", t: "text", help: "Lowercase words joined by dashes. Leave empty to make it from the title." },
      { k: "excerpt", l: "Short summary", t: "textarea", help: "Shown on post cards and under the title" },
      { k: "cover_url", l: "Cover image", t: "image" },
      { k: "body", l: "Post", t: "markdown", help: "Markdown: ## Heading, **bold**, *italic*, - list, [link](https://…), ![alt](image link)" },
      { k: "published_at", l: "Date", t: "date" },
      { k: "published", l: "", t: "bool", on: "Published (visible on the website)" }
    ]
  }
};

/* ---------- views ---------- */
const TABS = [["site", "Site content"], ["services", "Services"], ["projects", "Projects"], ["steps", "Process"], ["posts", "Blog"], ["messages", "Messages"]];
let current = "site", unread = 0;

function renderTabs() {
  $("tabs").innerHTML = TABS.map(([k, l]) => `<button type="button" data-tab="${k}" class="${k === current ? "on" : ""}">${l}${k === "messages" && unread ? `<span class="badge">${unread}</span>` : ""}</button>`).join("");
  $("tabs").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));
}
function go(tab) {
  current = tab; renderTabs();
  try { history.replaceState(null, "", "#" + tab); } catch (_) {}
  $("view-actions").innerHTML = ""; $("view").innerHTML = '<p class="muted">Loading…</p>';
  $("view-title").textContent = TABS.find((t) => t[0] === tab)[1];
  if (tab === "site") return siteView();
  if (tab === "messages") return messagesView();
  return listView(tab);
}

/* Site content */
let siteRow = null;
async function siteView() {
  const { data, error } = await client.from("site").select("data").eq("key", "main").maybeSingle();
  if (error) return fail(error, "Couldn't load site content");
  siteRow = { ...D.site, ...(data?.data || {}) };
  const groups = SETTINGS.map(([name, fs]) => [name, withIds(fs, "s")]);
  $("view").innerHTML = `<form class="form" id="site-form">${groups.map(([name, fs]) => `<fieldset><legend>${esc(name)}</legend>${fs.map((f) => fieldHtml(f, siteRow[f.k])).join("")}</fieldset>`).join("")}
    <div class="bar"><button class="btn solid" type="submit" id="site-save">Save changes</button><a class="btn plain" href="../index.html" target="_blank" rel="noopener">View site ↗</a></div></form>`;
  wire($("view"));
  $("site-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const vals = Object.assign({}, ...groups.map(([, fs]) => readFields(fs)));
    for (const k of ["photo", "instagram", "x", "facebook", "linkedin"]) if (vals[k] && !/^https:\/\//i.test(vals[k])) return toast(`The ${k} link must start with https://`, true);
    const btn = $("site-save"); busy(btn, true, "Saving…");
    const { error } = await client.from("site").upsert({ key: "main", data: { ...siteRow, ...vals }, updated_at: new Date().toISOString() });
    busy(btn, false, "Save changes");
    if (error) return fail(error, "Couldn't save");
    siteRow = { ...siteRow, ...vals }; toast("Saved. Your site is updated.");
  });
}

/* Collections: list + editor */
async function fetchRows(tab) {
  const c = COLS[tab];
  let q = client.from(tab).select("*");
  q = c.ordered ? q.order("position", { ascending: true }) : q.order(c.order[0], { ascending: c.order[1] });
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
async function listView(tab) {
  const c = COLS[tab];
  $("view-actions").innerHTML = `<button class="btn solid" id="add-btn" type="button">+ New ${c.single}</button>`;
  $("add-btn").addEventListener("click", () => editView(tab, null));
  let rows;
  try { rows = await fetchRows(tab); } catch (e) { return fail(e, "Couldn't load"); }
  if (!rows.length) {
    $("view").innerHTML = `<div class="empty-state"><p>No ${c.label.toLowerCase()} yet.</p><button class="btn ghost" type="button" id="add-2">Add your first ${c.single}</button></div>`;
    return $("add-2").addEventListener("click", () => editView(tab, null));
  }
  $("view").innerHTML = `<div class="list">${rows.map((r, i) => {
    const img = c.img?.(r);
    return `<div class="item" data-id="${esc(r.id)}">
      <div class="thumb">${img ? `<img src="${esc(img)}" alt="">` : esc(c.thumb(r, i))}</div>
      <div class="info"><b>${esc(r.title)}</b><span>${esc(c.sub(r) || "")}</span></div>
      <span class="pill ${r.published ? "live" : ""}">${r.published ? "Live" : "Hidden"}</span>
      <div class="tools">
        ${c.ordered ? `<button class="btn plain icon" type="button" data-act="up" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button><button class="btn plain icon" type="button" data-act="down" aria-label="Move down" ${i === rows.length - 1 ? "disabled" : ""}>↓</button>` : ""}
        <button class="btn plain sm" type="button" data-act="toggle">${r.published ? "Hide" : "Show"}</button>
        <button class="btn plain sm" type="button" data-act="edit">Edit</button>
        <button class="btn danger sm" type="button" data-act="del">Delete</button>
      </div></div>`;
  }).join("")}</div>`;
  $("view").querySelectorAll(".item").forEach((el) => el.addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act; if (!act) return;
    const i = rows.findIndex((r) => r.id === el.dataset.id), r = rows[i];
    if (act === "edit") return editView(tab, r);
    if (act === "toggle") {
      const { error } = await client.from(tab).update({ published: !r.published }).eq("id", r.id);
      if (error) return fail(error); toast(r.published ? "Hidden from the site." : "Now live on the site."); return listView(tab);
    }
    if (act === "del") {
      if (!confirm(`Delete “${r.title}”? This can't be undone.`)) return;
      const { error } = await client.from(tab).delete().eq("id", r.id);
      if (error) return fail(error); toast("Deleted."); return listView(tab);
    }
    if (act === "up" || act === "down") {
      const j = act === "up" ? i - 1 : i + 1, o = rows[j]; if (!o) return;
      // renumber everything so positions stay unique even if they started equal
      const order = rows.map((x) => x.id); [order[i], order[j]] = [order[j], order[i]];
      const results = await Promise.all(order.map((id, pos) => client.from(tab).update({ position: pos }).eq("id", id)));
      const err = results.find((x) => x.error); if (err) return fail(err.error);
      return listView(tab);
    }
  }));
}

function editView(tab, row) {
  const c = COLS[tab], isNew = !row, fs = withIds(c.fields, "e");
  const vals = row || { published: tab !== "posts", icon: "design" };
  $("view-actions").innerHTML = "";
  $("view-title").textContent = isNew ? `New ${c.single}` : `Edit ${c.single}`;
  $("view").innerHTML = `<form class="form" id="edit-form"><fieldset>${fs.map((f) => fieldHtml(f, vals[f.k])).join("")}</fieldset>
    <div class="bar"><button class="btn solid" type="submit" id="edit-save">${isNew ? "Create" : "Save changes"}</button><button class="btn plain" type="button" id="edit-cancel">Cancel</button></div></form>`;
  wire($("view"));
  let dirty = false;
  $("edit-form").addEventListener("input", () => (dirty = true));
  $("edit-cancel").addEventListener("click", () => { if (!dirty || confirm("Discard your changes?")) go(tab); });
  if (tab === "posts") $("e-title").addEventListener("blur", () => { if (!$("e-slug").value.trim()) $("e-slug").value = slugify($("e-title").value); });
  $("edit-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = readFields(fs);
    if (!data.title) return toast("Please add a title.", true);
    for (const k of ["image_url", "cover_url", "link"]) if (data[k] && !/^https:\/\//i.test(data[k])) return toast("Links and image addresses must start with https://", true);
    if (tab === "posts") {
      data.slug = slugify(data.slug || data.title);
      if (!data.slug) return toast("Please add a web address for the post.", true);
    }
    const btn = $("edit-save"); busy(btn, true, "Saving…");
    let res;
    if (isNew) {
      if (c.ordered) {
        const { data: last } = await client.from(tab).select("position").order("position", { ascending: false }).limit(1);
        data.position = (last?.[0]?.position ?? -1) + 1;
      }
      res = await client.from(tab).insert(data);
    } else {
      res = await client.from(tab).update(data).eq("id", row.id);
    }
    busy(btn, false, isNew ? "Create" : "Save changes");
    if (res.error) {
      if (res.error.code === "23505") return toast("Another post already uses that web address. Change it and save again.", true);
      return fail(res.error, "Couldn't save");
    }
    toast(isNew ? "Created." : "Saved."); go(tab);
  });
}

/* Messages inbox */
async function countUnread() {
  const { count, error } = await client.from("messages").select("id", { count: "exact", head: true }).eq("read", false);
  if (!error) { unread = count || 0; renderTabs(); }
}
async function messagesView() {
  const { data, error } = await client.from("messages").select("*").order("created_at", { ascending: false });
  if (error) return fail(error, "Couldn't load messages");
  if (!data.length) { $("view").innerHTML = '<div class="empty-state"><p>No messages yet. When someone fills in the contact form, it shows up here.</p></div>'; return; }
  $("view").innerHTML = `<div class="msgs">${data.map((m) => `<details class="m ${m.read ? "" : "unread"}" data-id="${esc(m.id)}">
    <summary><i class="dot"></i><div><b>${esc(m.name)}</b><span>${esc(m.need)}${m.message ? " — " + esc(m.message.slice(0, 90)) : ""}</span></div><time>${esc(new Date(m.created_at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</time></summary>
    <div class="body"><div class="meta"><span>Email: <a href="mailto:${esc(m.email)}">${esc(m.email)}</a></span><span>Needs: ${esc(m.need)}</span></div>
    <p>${esc(m.message || "(No message)")}</p>
    <div class="actions"><a class="btn solid sm" href="mailto:${esc(m.email)}?subject=${encodeURIComponent("Re: your project enquiry")}">Reply by email</a>
    <button class="btn plain sm" type="button" data-act="read">${m.read ? "Mark as unread" : "Mark as read"}</button>
    <button class="btn danger sm" type="button" data-act="del">Delete</button></div></div></details>`).join("")}</div>`;
  $("view").querySelectorAll(".m").forEach((el) => {
    const m = data.find((x) => x.id === el.dataset.id);
    el.addEventListener("toggle", async () => {
      if (el.open && !m.read) {
        const { error } = await client.from("messages").update({ read: true }).eq("id", m.id);
        if (!error) { m.read = true; el.classList.remove("unread"); el.querySelector('[data-act="read"]').textContent = "Mark as unread"; countUnread(); }
      }
    });
    el.querySelector(".body").addEventListener("click", async (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act; if (!act) return;
      if (act === "read") {
        const { error } = await client.from("messages").update({ read: !m.read }).eq("id", m.id);
        if (error) return fail(error); m.read = !m.read; el.classList.toggle("unread", !m.read); e.target.textContent = m.read ? "Mark as unread" : "Mark as read"; countUnread();
      }
      if (act === "del") {
        if (!confirm(`Delete the message from ${m.name}?`)) return;
        const { error } = await client.from("messages").delete().eq("id", m.id);
        if (error) return fail(error); el.remove(); toast("Message deleted."); countUnread();
      }
    });
  });
}

/* ---------- auth ---------- */
function show(view) { ["login-view", "setup-view", "app"].forEach((v) => ($(v).hidden = v !== view)); }

async function enter() {
  const { data, error } = await client.rpc("is_admin");
  if (error || !data) {
    await client.auth.signOut();
    show("login-view"); $("l-msg").textContent = error ? "Couldn't check your access. Try again." : "This account doesn't have dashboard access.";
    return;
  }
  show("app");
  const start = location.hash.slice(1);
  go(TABS.some((t) => t[0] === start) ? start : "site");
  countUnread();
}

async function boot() {
  if (!configured) return show("setup-view");
  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("l-btn"); busy(btn, true, "Signing in…"); $("l-msg").textContent = "";
    const { error } = await client.auth.signInWithPassword({ email: $("l-email").value.trim(), password: $("l-pass").value });
    busy(btn, false, "Sign in");
    if (error) {
      const m = String(error.message || "");
      $("l-msg").textContent = /confirm/i.test(m) ? "This email isn't confirmed yet. Confirm it in Supabase (Authentication → Users)."
        : /invalid login|credentials/i.test(m) ? "Wrong email or password."
        : /fetch|network/i.test(m) ? "Can't reach the server. Check your connection and try again."
        : "Sign-in failed: " + m;
      return;
    }
    $("l-pass").value = ""; enter();
  });
  $("logout").addEventListener("click", async () => { await client.auth.signOut(); location.hash = ""; show("login-view"); });
  const { data } = await client.auth.getSession();
  if (data.session) enter(); else show("login-view");
}
boot();
}
