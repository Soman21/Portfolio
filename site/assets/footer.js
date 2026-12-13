// Fills the footer line on secondary pages (blog, post, 404) from the dashboard's "Footer line".
{
  const el = document.getElementById("footer-text");
  const { client, configured } = window.CMS || {};
  if (el && configured) {
    client.from("site").select("data").eq("key", "main").maybeSingle().then(({ data, error }) => {
      const t = !error && data?.data?.footer;
      if (t) el.textContent = t;
    });
  }
}
