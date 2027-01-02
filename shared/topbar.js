// The top bar's links, the same on every page (see .topbar in shared/ui.css). The page writes
// <header class="topbar" data-page="editor">…<nav></nav></header> and this fills the nav in.
// The editor key (from this page's #key=, or the one the card editor keeps for this tab) goes on the links that need it,
// and "Test console" only shows in test mode (it's the only time the bot answers /api/admin-link).
(function () {
  const bar = document.querySelector(".topbar[data-page]");
  if (!bar) return;
  let key = "";
  const m = location.hash.match(/key=([\w-]+)/);
  if (m) key = m[1];
  else { try { key = sessionStorage.getItem("adminKey") || ""; } catch { /* no storage: links go without the key */ } }
  const nav = bar.querySelector("nav") || bar.appendChild(document.createElement("nav"));
  const draw = key => {
    const k = key ? "#key=" + encodeURIComponent(key) : "";
    const links = [
      ["test", "/", "Test console", "Fake viewers, chat and the overlay, without Twitch"],
      ["editor", "/admin" + k, "Card editor", "Make and change cards, pull rates, series…"],
      ["settings", "/setup" + k, "Settings", "Twitch, the collection website, card sync, plugins, updates"],
      ["layout", "/setup/layout" + k, "Overlay layout", "Where the cards show on stream"],
      ["help", "/help", "Help ↗", "The manual: how everything works (opens in a new tab)"],
    ];
    nav.innerHTML = "";
    for (const [id, href, text, title] of links) {
      const a = document.createElement("a");
      a.href = href; a.textContent = text; a.title = title; a.dataset.nav = id;
      if (id === "help") a.target = "_blank";
      if (id === bar.dataset.page) a.setAttribute("aria-current", "page");
      if (id === "test" && !testMode) a.hidden = true;
      nav.appendChild(a);
    }
  };
  let testMode = false;
  draw(key);
  // test mode: show "Test console", and take the editor key from the bot if this page didn't have it
  fetch("/api/admin-link").then(r => r.ok ? r.json() : null).then(d => {
    if (!d) return;
    testMode = true;
    const got = (String(d.link || "").match(/key=([\w-]+)/) || [])[1];
    draw(key || got || "");
  }).catch(() => {});
})();
