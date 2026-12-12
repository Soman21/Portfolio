// Shared helpers for the public pages and the admin dashboard.
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Only allow safe link targets coming from the database.
  const safeUrl = (u) => {
    u = String(u || "").trim();
    if (/^https:\/\//i.test(u)) return u;
    if (/^mailto:[^\s"'<>]+$/i.test(u)) return u;
    return "";
  };
  const cfg = window.CMS_CONFIG || {};
  const configured = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  const client = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const fmtDate = (d) => {
    if (!d) return "";
    const [y, m, day] = String(d).slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  };
  window.CMS = { esc, safeUrl, client, configured, fmtDate };
})();
