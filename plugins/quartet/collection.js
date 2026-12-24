// Quadruple Quartet plugin: the "Add to hand" builder on collection pages. Loaded by collection/index.html
// (through /api/features) only when the plugin is installed.
(() => {
const C = window.Collection, $ = C.$, esc = C.esc, login = C.login;
const style = document.createElement("style");
style.textContent = `
  .handbar { display:flex; align-items:center; gap:10px; flex-wrap:wrap; background:var(--panel, #181b24); border:1px solid #2a2f3d;
             border-radius:12px; padding:10px 12px; margin:0 0 18px; }
  .handbar h3 { margin:0; font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); white-space:nowrap; }
  .hchips { display:flex; gap:6px; flex-wrap:wrap; flex:1; min-width:0; }
  .hchip { display:inline-flex; align-items:center; gap:6px; padding:4px 6px 4px 10px; border-radius:99px; background:#232838;
           border:1px solid #343b4f; font-size:13px; }
  .hchip b { font-family:ui-monospace, Consolas, monospace; font-size:12px; color:#cfd6e4; }
  .hchip button { all:unset; cursor:pointer; width:18px; height:18px; border-radius:50%; display:grid; place-items:center; color:var(--dim); }
  .hchip button:hover { background:#3a4157; color:#fff; }
  .hempty { color:var(--dim); font-size:13px; }
  .hbtn { background:#9147ff; color:#fff; border:0; border-radius:8px; padding:8px 12px; font:inherit; font-weight:700; cursor:pointer; }
  .hbtn:disabled { background:#2a2f3d; color:var(--dim); cursor:default; }
  .hbtn.ghost { background:none; border:1px solid #343b4f; color:var(--dim); font-weight:600; }
  .hcmd { width:100%; font-family:ui-monospace, Consolas, monospace; font-size:13px; background:#0d0f15; color:#e7e9ee;
          border:1px solid #2a2f3d; border-radius:8px; padding:7px 9px; }
  .hadd { display:block; margin:0 auto 8px; }
  /* in the showcase box (a Waifu Cards core with Collection.addPane): the hand as cards, 5 places */
  .hfree { aspect-ratio:5/7; border-radius:14px; border:2px dashed #3a3f55; display:flex; align-items:center; justify-content:center; text-align:center;
           color:#4a5068; font-size:28px; font-weight:800; }
  .hx { all:unset; cursor:pointer; width:22px; height:22px; border-radius:50%; display:grid; place-items:center;
        color:var(--dim); background:#232838; flex:none; }
  .hx:hover { background:#3a4157; color:#fff; }
  .hfoot { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:14px; }
  .hfoot .hempty { flex:1 1 260px; }
  .hfree { flex-direction:column; gap:4px; } .hfree span { color:#6b5a2a; font-size:22px; letter-spacing:1px; }
  .hfree small { font-size:12px; font-weight:600; color:#4a5068; }
  .hstar { color:#ffc845; font-size:12px; letter-spacing:1px; white-space:nowrap; }
  @media (max-width:560px) {                 /* phones: the title and the chips each get their own row */
    .handbar { gap:8px; padding:10px; }
    .handbar h3 { width:100%; }
    .hchips { flex-basis:100%; }
  }
`;
document.head.appendChild(style);

// Pick a card of each star here (1★ to 5★), copy the "!qq deck ..." command, paste it in chat. The bot checks the
// person pasting it owns the cards, so building a hand on someone else's page does nothing for anyone but them.
// One copy of a card per hand: every version of a card and its alts count as the same card ("family"). A star left
// empty is dealt from their own cards when a match starts, or borrowed if they have none of that star.
let HAND = [], HAND_KEY = "", OWNER = "", STARS = null;
const LEVELS = [1, 2, 3, 4, 5];
const famOf = g => g.alt_of || g.num;
const starOf = serial => STARS ? STARS[serial.slice(0, 5)] || 0 : 0;
const byStar = () => { const m = {}; HAND.forEach(h => { m[h.star] = h; }); return m; };
const PANE = !!C.addPane;                        // newer Waifu Cards: the hand shares the showcase box
let PANE_EL = null;
if (PANE) C.addPane({ id: "qq-hand", title: () => `Quadruple Quartet hand ${HAND.length}/5`,
                      draw: el => { PANE_EL = el; renderHand(); } });
function redraw() { PANE ? C.drawPanes() : renderHand(); }
function loadHand(owner) {
  const top = $("addons-top");
  if (!PANE && top && !$("handbar")) top.insertAdjacentHTML("beforeend", '<div class="handbar" id="handbar"></div>');
  OWNER = owner; HAND_KEY = "tt-hand:" + (login || "").toLowerCase();
  try { HAND = JSON.parse(localStorage.getItem(HAND_KEY) || "[]"); } catch { HAND = []; }
  tidyHand();
  renderHand();
}
// drop anything this collection no longer has, and (once the stars are known) keep one card per star, in star order
function tidyHand() {
  const owned = new Set();
  C.cards.forEach(g => g.vs.forEach(v => ["H", "R", "C"].forEach(r => { if (v[r] > 0) owned.add(v.id + r); })));
  HAND = HAND.filter(h => owned.has(h.serial));
  if (!STARS) return;
  const seen = new Set();
  HAND = HAND.map(h => ({ ...h, star: starOf(h.serial) })).filter(h => h.star && !seen.has(h.star) && seen.add(h.star))
             .sort((a, b) => a.star - b.star);
}
function saveHand() { try { localStorage.setItem(HAND_KEY, JSON.stringify(HAND)); } catch {} redraw(); }
let CMD = "!qq";                                   // the plugin's chat command (config can change it)
fetch("/api/features").then(r => r.json()).then(f => {
  if (!f.triad) return;
  if (f.triad.command) CMD = f.triad.command;
  if (f.triad.stars) { STARS = f.triad.stars; tidyHand(); }
  redraw();
}).catch(() => {});
function deckCmd() { return CMD + " deck " + HAND.map(h => h.serial).join(" "); }
const stars = n => "★".repeat(n);
// the hand in the showcase box: a place per star (click a card to open it), then the copy button
function handTile(h) {
  const v = C.cards.flatMap(g => g.vs).find(x => x.id === h.serial.slice(0, 5)), r = h.serial[5];
  if (!v) return "";
  return `<div class="slot owned" data-id="${esc(v.id.slice(0, 4))}" data-v="${esc(v.id)}" data-r="${esc(r)}" tabindex="0" role="button" aria-label="View ${esc(h.name)} larger">
      <div class="frame ${esc(r)}"><div class="face" data-fx="${esc(r)}">${C.faceHTML(v, r)}</div></div>
      <div class="meta"><span class="hstar">${stars(h.star)}</span><span class="pill ${esc(r)}" title="${esc(h.name)}">${esc(h.serial)}</span><button class="hx" data-s="${h.star}" aria-label="Take ${esc(h.name)} out of the hand" title="Take it out of the hand">✕</button></div></div>`;
}
function renderPane(el) {
  const m = byStar(), full = HAND.length === 5;
  el.innerHTML = `<div class="scrow">${LEVELS.map(n => m[n] ? handTile(m[n])
      : `<div class="slot"><div class="hfree"><span>${stars(n)}</span><small>dealt at random</small></div></div>`).join("")}</div>
    <div class="hfoot"><span class="hempty">${full ? `Paste the command in chat as ${esc(OWNER)} to use this hand.`
        : `A hand is one card of each star. Open a card and press <b>Add to hand</b>: it goes in its star's place. Empty places are dealt from your cards when a match starts (or borrowed, if you have none of that star).`}</span>
      ${HAND.length ? `<button class="hbtn ghost" id="hclear">Clear</button>` : ""}
      <button class="hbtn" id="hcopy" ${HAND.length ? "" : "disabled"} title="${HAND.length ? "" : "Pick a card first"}">Copy ${esc(CMD)} deck command</button>
      <div id="hout" style="width:100%;display:none"></div></div>`;
  el.querySelectorAll(".hx").forEach(b => b.onclick = e => { e.stopPropagation(); HAND = HAND.filter(h => h.star !== +b.dataset.s); saveHand(); refreshAdd(); });
  bindButtons();
}
function bindButtons() {
  const clr = $("hclear"); if (clr) clr.onclick = () => { HAND = []; saveHand(); refreshAdd(); };
  $("hcopy").onclick = async () => {
    const cmd = deckCmd(), out = $("hout");
    let ok = false;
    try { await navigator.clipboard.writeText(cmd); ok = true; } catch {}
    out.style.display = "block";
    out.innerHTML = `<input class="hcmd" readonly value="${esc(cmd)}">
      <div class="hempty" style="margin-top:6px">${ok ? "Copied! " : "Copy this, then "}paste it in chat as ${esc(OWNER)}. It only works from that account.</div>`;
    const inp = out.querySelector("input"); inp.focus(); inp.select();
  };
}
function renderHand() {
  if (PANE) { if (PANE_EL && PANE_EL.isConnected) renderPane(PANE_EL); return; }
  const el = $("handbar"); if (!el) return;
  el.innerHTML = `<h3>Quadruple Quartet hand ${HAND.length}/5</h3>
    <div class="hchips">${HAND.length ? HAND.map(h => `<span class="hchip">${h.star ? `<span class="hstar">${stars(h.star)}</span>` : ""}<b>${esc(h.serial)}</b>${esc(h.name)}<button data-s="${h.star}" aria-label="Remove ${esc(h.name)}">✕</button></span>`).join("")
      : `<span class="hempty">Open a card and press <b>Add to hand</b>. A hand is one card of each star, 1★ to 5★.</span>`}</div>
    ${HAND.length ? `<button class="hbtn ghost" id="hclear">Clear</button>` : ""}
    <button class="hbtn" id="hcopy" ${HAND.length ? "" : "disabled"}>Copy ${esc(CMD)} deck command</button>
    <div id="hout" style="width:100%;display:none"></div>`;
  el.querySelectorAll(".hchip button").forEach(b => b.onclick = () => { HAND = HAND.filter(h => String(h.star) !== b.dataset.s); saveHand(); refreshAdd(); });
  bindButtons();
}
function addState(g, serial) {
  const fam = famOf(g), star = starOf(serial), same = HAND.find(h => h.fam === fam), slot = byStar()[star];
  if (!STARS) return { label: "Add to hand", off: true };
  if (same && same.serial === serial) return { label: `In your hand (${stars(star)})`, off: true };
  if (same) return { label: `Swap for ${same.serial}`, off: false };
  if (slot) return { label: `Swap for ${slot.serial} (${stars(star)})`, off: false };
  return { label: `Add to hand as ${stars(star)}`, off: false };
}
function refreshAdd() { C.rerender(); }
function addToHand(g, serial, name) {
  const fam = famOf(g), star = starOf(serial);
  if (!star) return;
  HAND = HAND.filter(h => h.fam !== fam && h.star !== star);
  HAND.push({ serial, fam, name, star });
  HAND.sort((a, b) => a.star - b.star);
  saveHand(); refreshAdd();
}

C.add({
  onUser: d => { loadHand(d.name); if (PANE) C.drawPanes(); },
  cardHTML: (g, v, r, have) => have && login
    ? (st => `<button class="hbtn hadd" id="hadd" ${st.off ? "disabled" : ""}>${esc(st.label)}</button>`)(addState(g, v.id + r)) : "",
  bindCard: (m, g, v, r) => { const b = m.querySelector("#hadd"); if (b) b.onclick = () => addToHand(g, v.id + r, v.name || g.name); },
});
})();
