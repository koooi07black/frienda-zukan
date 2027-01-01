/* フレンダピック図鑑の画面。所持データの読み書きは storage.js、ピックの一覧は picks.json */
import {store, todayISO} from "./storage.js";
import {initPhoto} from "./photo.js";
import {initShare} from "./share.js";
import {sync} from "./sync.js";
const SETS = [
  {"key": "xt3", "name": "エクストレジャー3だん", "short": "XT3", "period": "2026.11.26〜", "live": true, "url": "https://pokemonfrienda.com/new/xt3.html"},
  {"key": "xt2", "name": "エクストレジャー2だん", "short": "XT2", "period": "2026.9.17〜11.25", "url": "https://pokemonfrienda.com/new/xt2.html"},
  {"key": "xt1", "name": "エクストレジャー1だん", "short": "XT1", "period": "2026.7.9〜9.16", "url": "https://pokemonfrienda.com/new/xt1.html"},
  {"key": "bt5", "name": "ベストタッグ5だん", "short": "BT5", "period": "2026.4.23〜7.8", "url": "https://pokemonfrienda.com/new/bt5.html"},
  {"key": "bt4", "name": "ベストタッグ4だん", "short": "BT4", "period": "2026.2.5〜4.22", "url": "https://pokemonfrienda.com/new/bt4.html"},
  {"key": "bt3", "name": "ベストタッグ3だん", "short": "BT3", "period": "2025.11.27〜2026.2.4", "url": "https://pokemonfrienda.com/new/bt3.html"},
  {"key": "bt2", "name": "ベストタッグ2だん", "short": "BT2", "period": "2025.9.18〜11.26", "url": "https://pokemonfrienda.com/new/bt2.html"},
  {"key": "bt1", "name": "ベストタッグ1だん", "short": "BT1", "period": "2025.7.10〜9.17", "url": "https://pokemonfrienda.com/new/bt1.html"},
  {"key": "s5", "name": "5だん", "short": "5だん", "period": "2025.4.24〜7.9", "url": "https://pokemonfrienda.com/new/5.html"},
  {"key": "s4", "name": "4だん", "short": "4だん", "period": "2025.2.6〜4.23", "url": "https://pokemonfrienda.com/new/4.html"},
  {"key": "s3", "name": "3だん", "short": "3だん", "period": "2024.11.21〜2025.2.5", "url": "https://pokemonfrienda.com/new/3.html"},
  {"key": "s2", "name": "2だん", "short": "2だん", "period": "2024.9.12〜11.20", "url": "https://pokemonfrienda.com/new/2.html"},
  {"key": "s1", "name": "1だん", "short": "1だん", "period": "2024.7.11〜9.11", "url": "https://pokemonfrienda.com/new/1.html"},
  {"key": "wonder", "name": "ワンダーピック", "short": "ワンダー", "period": "新しい順", "url": "https://pokemonfrienda.com/new/wonder/", "partial": true},
  {"key": "special", "name": "スペシャルフレンダピック", "short": "スペシャル", "period": "新しい順", "url": "https://pokemonfrienda.com/new/special/", "partial": true}
];
const CATS = {
  S:{label:"スーパートレジャー", mark:"★5", head:"★5"},
  T:{label:"トレジャー", mark:"★4", head:"★4"},
  E:{label:"エクストレジャー", mark:"★4", head:"★4"},
  N:{label:"★2・★3", mark:"", head:""},
  A:{label:"パラレルアート", mark:"A", head:"A"},
  C:{label:"いろちがい", mark:"✦", head:"✦"},
  L:{label:"レガシーピック", mark:"L", head:"L"},
  W:{label:"ワンダーピック", mark:"W", head:"W"},
  P:{label:"スペシャルフレンダピック", mark:"P", head:"P"}
};
const CAT_ORDER = ["S","T","E","N","A","C","L","W","P"];
const PEOPLE = [{k:"a", name:"わたし", ini:"わ"}, {k:"b", name:"あいて", ini:"あ"}];
const PNAME = {a:"わたし", b:"あいて"};
// colors each person can pick: the light-theme color and the dark-theme color, with the text color that reads on each
const PCOLORS = [
  {k:"purple", name:"むらさき", l:"#7B42D6", li:"#FFFFFF", d:"#B996FF", di:"#1F0B44"},
  {k:"pink", name:"ピンク", l:"#D6337F", li:"#FFFFFF", d:"#FF8DC4", di:"#3A0A22"},
  {k:"red", name:"あか", l:"#D23A2B", li:"#FFFFFF", d:"#FF8A7A", di:"#3A0A05"},
  {k:"orange", name:"オレンジ", l:"#D2650C", li:"#FFFFFF", d:"#FFB066", di:"#2E1500"},
  {k:"yellow", name:"きいろ", l:"#E5B21A", li:"#2A2000", d:"#FFD54A", di:"#2A2000"},
  {k:"green", name:"みどり", l:"#1E9A49", li:"#FFFFFF", d:"#6EE39A", di:"#06301A"},
  {k:"cyan", name:"みずいろ", l:"#0B8FB2", li:"#FFFFFF", d:"#6FD8F2", di:"#032A35"},
  {k:"blue", name:"あお", l:"#2D63D6", li:"#FFFFFF", d:"#8DB4FF", di:"#0A1E4A"},
  {k:"brown", name:"ちゃいろ", l:"#8A5A2B", li:"#FFFFFF", d:"#D9A979", di:"#2A1606"},
  {k:"gray", name:"グレー", l:"#4A5563", li:"#FFFFFF", d:"#B8C2CF", di:"#141A22"}
];
const PDEF = {a:{name:"わたし", color:"purple"}, b:{name:"あいて", color:"pink"}};
const NAME_MAX = 10;
// picks drawn upright: ★2・★3, parallel art and shiny unless picks.json says otherwise (each pick can be switched in its detail screen)
const TALL_CATS = new Set(["N","A","C"]);
function isTall(p){ if (!p) return false; const o = store.orient(p.id); return o ? o === "t" : defaultTall(p); }
function defaultTall(p){ return p.shape ? p.shape === "t" : TALL_CATS.has(p.cat); }
const FRAME = {g:{word:"みどり"}, l:{word:"きみどり"}, r:{word:"あか"}, b:{word:"あお"}, c:{word:"みずいろ"}, s:{word:"ぎんいろ"}, k:{word:"くろ"}, m:{word:"ピンク"}, y:{word:"きいろ"}};
const rc = p => "r-" + p.cat + (p.frame ? " f-" + p.frame : "");
const $ = (s, el) => (el || document).querySelector(s);
const PR = 629 / 389;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wait = ms => new Promise(r => setTimeout(r, ms));
const SETMAP = {}, BASE = {}, ALIAS = {};
for (const s of SETS) { SETMAP[s.key] = s; BASE[s.key] = []; }
async function loadPicks(){
  const list = await (await fetch("./picks.json")).json();
  for (const r of list) {
    if (!BASE[r.set]) { console.warn("知らない弾:", r.set, r.id); continue; }
    if (r.oldId) ALIAS[r.oldId] = r.id;
    BASE[r.set].push({id:r.id, set:r.set, cat:CATS[r.kind] ? r.kind : "N", no:r.no || "", name:r.name, rarity:r.rarity || "", imageUrl:/^https:\/\//.test(r.imageUrl || "") ? encodeURI(decodeURI(r.imageUrl)) : "", types:r.types || [],
      crop:Array.isArray(r.crop) ? r.crop.map(Number) : null, shape:r.shape || "", frame:FRAME[r.frame] ? r.frame : "", pe:r.pokeene || "", hint:r.hint || "", shiny:!!r.shiny, giant:!!r.giant});
  }
}

/* ---------- state ---------- */
const ui = {set:"xt3", filter:"all", mode:"view", q:"", sheetId:null, sound:true, who:"a", rates:false, sel:new Set()};
{ const u = store.loadUI(); if (SETMAP[u.set]) ui.set = u.set; if (["all","have","need"].includes(u.filter)) ui.filter = u.filter; if (u.sound === false) ui.sound = false; if (u.who === "b") ui.who = "b"; if (u.rates === true) ui.rates = true; }
const hashKey = (location.hash || "").slice(1);
if (SETMAP[hashKey]) ui.set = hashKey;
function saveUI(){ store.saveUI({set:ui.set, filter:ui.filter, sound:ui.sound, who:ui.who, rates:ui.rates}); }
function customs(){ return store.customs().filter(c => SETMAP[c.set]).map(c => Object.assign({}, c, {custom:true, cat:CATS[c.kind] ? c.kind : "N", rarity:"", imageUrl:"", types:[], frame:"", pe:"", hint:""})); }
function picksOf(key){ return BASE[key].concat(customs().filter(c => c.set === key)); }
function findPick(id){ for (const k in BASE) { const p = BASE[k].find(x => x.id === id); if (p) return p; } return customs().find(x => x.id === id) || null; }
const pc = (id, k) => store.count(k, id);
const cnt = id => pc(id, "a") + pc(id, "b");
const showDate = d => d ? d.split("-").map(Number).join("/") : "—";
function esc(t){ return String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function kata(t){ return t.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).toLowerCase().replace(/\s+/g, ""); }
/* ---------- rendering ---------- */
// The placeholder card (name + rarity color) is always drawn; the picture covers it once it has loaded.
// Pictures come straight from imageUrl. One that fails is remembered, so it is not asked for again on every redraw.
const badImg = new Set(), okImg = new Map();
const starText = p => p.rarity || CATS[p.cat].head || "";
function imgCls(u){ return okImg.has(u) ? " img-ok" + (okImg.get(u) ? " glow" : "") : ""; }
function faceInner(p, lazy){
  const u = p.imageUrl && !badImg.has(p.imageUrl) ? p.imageUrl : "", mark = CATS[p.cat].mark;
  return `<span class="ph" aria-hidden="true"><b>${esc(p.name)}</b><small>${esc(starText(p))}</small></span>`
    + (u ? `<img src="${esc(u)}"${cropStyle(p.crop)} alt="" referrerpolicy="no-referrer" decoding="async"${lazy ? ` loading="lazy"` : ""} draggable="false">` : "")
    + (p.no ? `<span class="no">${esc(p.no)}</span>` : p.pe ? `<span class="no"><small>ポケエネ</small>${esc(p.pe)}</span>` : "")
    + (mark ? `<span class="badge">${esc(mark)}</span>` : "");
}
// crop = [center x, center y, width, tilt]: shows only that part of a picture that holds more than the pick (0 to 1 of the picture; tilt in degrees)
function cropStyle(c){ return c ? ` class="crop" style="width:${(100 / c[2]).toFixed(2)}%;transform:rotate(${c[3] || 0}deg) translate(${-c[0] * 100}%,${-c[1] * 100}%)"` : ""; }
const bodyCls = p => `pick-body ${rc(p)}${isTall(p) ? " tall" : ""}${p.imageUrl ? imgCls(p.imageUrl) : ""}`;
// load / error do not bubble, so listen on the way down: this covers the list, the detail sheet and the capture moment
document.addEventListener("load", e => {
  const i = e.target; if (i.tagName !== "IMG" || !i.parentElement.classList.contains("pick-body")) return;
  const a = i.naturalWidth / i.naturalHeight, t = i.parentElement.classList.contains("tall") ? 1 / PR : PR;
  const glow = !i.classList.contains("crop") && Math.abs(Math.log(a / t)) > .1; // pictures with a glowing margin around the pick are zoomed in to the pick
  okImg.set(i.getAttribute("src"), glow);
  i.parentElement.classList.add("img-ok"); i.parentElement.classList.toggle("glow", glow);
}, true);
document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG") { badImg.add(i.getAttribute("src")); i.remove(); } }, true);
function tile(p){
  const n = cnt(p.id);
  const who = PEOPLE.filter(P => pc(p.id, P.k) > 0);
  const label = `${p.name}${p.no ? " " + p.no : p.pe ? " ポケエネ" + p.pe : ""}、${n ? who.map(P => P.name + " " + pc(p.id, P.k) + "まい").join("、") : "まだ もってない"}${ui.mode === "get" && ui.sel.has(p.id) ? "、えらび中" : ""}`;
  return `<button class="pick${isTall(p) ? "" : " wide"}${n ? " owned" : ""}${ui.mode === "get" && ui.sel.has(p.id) ? " sel" : ""}" data-id="${esc(p.id)}" aria-label="${esc(label)}">`
    + `<span class="${bodyCls(p)}">${faceInner(p, true)}${who.length ? `<span class="pcs">${who.map(P => `<span class="pc pc-${P.k}">${P.ini}${pc(p.id, P.k) > 1 ? pc(p.id, P.k) : ""}</span>`).join("")}</span>` : ""}${ui.mode === "get" && ui.sel.has(p.id) ? `<span class="selmark" aria-hidden="true">${n ? "+1" : "✓"}</span>` : ""}</span>`
    + `<span class="pick-name">${esc(p.name)}</span></button>`;
}
function pctOf(have, total){ if (!total || !have) return 0; if (have >= total) return 100; return clamp(Math.round(have / total * 100), 1, 99); }
function stats(key){ const ps = picksOf(key); return {have: ps.filter(p => cnt(p.id) > 0).length, total: ps.length}; }
function buildTabs(){
  const el = $("#tabs");
  let html = "";
  SETS.forEach((s, i) => {
    if (i > 0 && (s.key === "bt5" || s.key === "s5" || s.key === "wonder")) html += `<span class="tab-sep" aria-hidden="true"></span>`;
    html += `<button class="tab" role="tab" data-set="${s.key}" id="tab-${s.key}" aria-selected="false"><b>${esc(s.short)}</b><small></small></button>`;
  });
  el.innerHTML = html;
}
function renderTabs(){
  for (const s of SETS) {
    const b = document.getElementById("tab-" + s.key);
    const st = stats(s.key);
    b.querySelector("small").textContent = st.have === st.total ? "コンプ" : `${st.have}/${st.total}`;
    b.classList.toggle("done", st.have === st.total && st.total > 0);
    b.setAttribute("aria-selected", String(s.key === ui.set));
  }
  document.body.classList.toggle("searching", !!ui.q);
}
function renderTotals(){
  let have = 0, total = 0;
  for (const s of SETS) { const st = stats(s.key); have += st.have; total += st.total; }
  $("#total-num").innerHTML = `${have}<small>/ ${total}</small><span class="rate-pill">${pctOf(have, total)}%</span>`;
  $("#rate-grid").innerHTML = SETS.map(s => {
    const st = stats(s.key), per = pctOf(st.have, st.total), done = st.total > 0 && st.have === st.total;
    return `<button class="rate${done ? " done" : ""}${s.key === ui.set && !ui.q ? " cur" : ""}" type="button" data-rate-set="${s.key}" aria-label="${esc(s.name)} ${per}パーセント（${st.have} / ${st.total}）"><span class="rate-n">${esc(s.short)}${s.partial ? "＊" : ""}</span><span class="rate-p">${done ? "コンプ" : per + "%"}</span><span class="rate-bar" aria-hidden="true"><i style="width:${st.total ? (st.have / st.total * 100).toFixed(1) : 0}%"></i></span></button>`;
  }).join("");
  $("#total-bar").style.width = total ? (have / total * 100).toFixed(1) + "%" : "0";
    const nToday = store.gotOn(todayISO());
  const own = {a:0, b:0};
  for (const s of SETS) for (const p of picksOf(s.key)) for (const P of PEOPLE) if (pc(p.id, P.k) > 0) own[P.k]++;
  $("#people").innerHTML = PEOPLE.map(P => `<button class="person p${P.k}" data-who-set="${P.k}" aria-pressed="${ui.who === P.k}"><i aria-hidden="true"></i>${esc(P.name)}<b>${own[P.k]}</b><span class="cur">いまの人</span></button>`).join("")
    + `<button class="person-edit" type="button" data-pp-edit aria-label="2人の名前と色を変える"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"></path><path d="M13.5 6.5l4 4"></path></svg>名前と色</button>`;
  const tl = $("#today-line");
  tl.hidden = !nToday;
  tl.textContent = nToday ? `きょう ＋${nToday}まい ゲット！` : "";
}
function renderSet(){
  const s = SETMAP[ui.set];
  const all = picksOf(s.key);
  const have = all.filter(p => cnt(p.id) > 0).length;
  const done = have === all.length && all.length > 0;
  const shown = all.filter(p => ui.filter === "all" || (ui.filter === "have" ? cnt(p.id) > 0 : cnt(p.id) === 0));
  let html = `<section class="set-head" aria-labelledby="set-title">
    <div class="set-title"><h2 id="set-title">${esc(s.name)}</h2>${s.live ? `<span class="pill">稼動中</span>` : ""}${done ? `<span class="pill done">コンプリート</span>` : ""}</div>
    <div class="set-meta"><span>${esc(s.period)}</span><span>${all.length}しゅるい</span><a href="${esc(s.url)}" target="_blank" rel="noopener">公式でピックの絵を見る ↗</a></div>
    <div class="set-prog"><div class="bar" aria-hidden="true"><i style="width:${all.length ? (have / all.length * 100).toFixed(1) : 0}%"></i></div><strong>${have} / ${all.length}</strong><span class="rate-pill" title="入手率">${pctOf(have, all.length)}%</span></div>
    ${s.partial ? `<p class="note">公式ページの一部だけ取りこんでいます。足りないピックは下の「ピックを追加」から増やせます。</p>` : ""}
    <div class="tools">
      <div class="tool"><span class="tool-k">表示</span><div class="seg" role="group" aria-label="しぼりこみ">
        <button data-filter="all" aria-pressed="${ui.filter === "all"}">すべて</button>
        <button data-filter="have" aria-pressed="${ui.filter === "have"}">もってる</button>
        <button data-filter="need" aria-pressed="${ui.filter === "need"}">まだ</button>
      </div></div>
      <div class="tool"><span class="tool-k">タップで</span><div class="seg" role="group" aria-label="ピックをタップしたときの動き">
        <button data-mode="view" aria-pressed="${ui.mode === "view"}">くわしく</button>
        <button data-mode="get" aria-pressed="${ui.mode === "get"}">まとめてゲット</button>
      </div></div>
    </div>
    ${ui.mode === "get" ? `<div class="bulk-bar">ゲットしたピックをタップしてえらんで、下の「ゲット！」でまとめて「${esc(PNAME[ui.who])}」のゲットにします（いまの人は上で切りかえ）。もってるピックをえらぶと1まい ふえます。もう一度タップで、えらぶのをやめられます。ピックを長おしすると、くわしい画面が開きます。</div>` : ""}
  </section>`;
  if (!shown.length) {
    html += `<div class="empty">${ui.filter === "need" ? "このだんは ぜんぶ もってる！コンプリート！" : "まだ 1まいも ゲットしていません。ピックをタップして登録しよう。"}</div>`;
  } else {
    for (const c of CAT_ORDER) {
      const inCat = all.filter(p => p.cat === c);
      const vis = shown.filter(p => p.cat === c);
      if (!vis.length) continue;
      const h = inCat.filter(p => cnt(p.id) > 0).length;
      const head = CATS[c].head;
      html += `<section class="sec"><h3 class="sec-h">${head ? `<span class="k k-${c}">${esc(head)}</span>` : ""}${esc(CATS[c].label)}<span class="c">${h} / ${inCat.length}</span></h3><div class="grid${vis.filter(isTall).length * 2 > vis.length ? " tallgrid" : ""}">${vis.map(tile).join("")}</div></section>`;
    }
  }
  html += `<button class="add-btn" data-add="${s.key}">＋ このだんにピックを追加</button>`;
  setMain(html);
}
function renderSearch(){
  const q = kata(ui.q.trim());
  let html = "", hits = 0;
  for (const s of SETS) {
    const ps = picksOf(s.key).filter(p => kata(p.name).includes(q) || kata(p.no).includes(q) || (p.pe && p.pe.includes(q)));
    if (!ps.length) continue;
    hits += ps.length;
    html += `<h2 class="result-h">${esc(s.name)}<small>${ps.filter(p => cnt(p.id) > 0).length} / ${ps.length}</small></h2><div class="grid${ps.filter(isTall).length * 2 > ps.length ? " tallgrid" : ""}">${ps.map(tile).join("")}</div>`;
  }
  setMain(`<div class="set-head"><div class="set-title"><h2>「${esc(ui.q.trim())}」の けっか</h2></div><div class="set-meta"><span>${hits}まい 見つかりました</span></div></div>`
    + (hits ? html : `<div class="empty">見つかりませんでした。名前をたしかめてね。</div>`));
}
// classes the page adds after drawing survive an in-place update
const KEEP_CLS = ["pop"];
function syncAttrs(x, y){
  for (const a of Array.from(x.attributes)) if (!y.hasAttribute(a.name) && !(a.name === "src" && y.hasAttribute("data-src"))) x.removeAttribute(a.name);
  for (const a of Array.from(y.attributes)) {
    let v = a.value;
    if (a.name === "class") for (const k of KEEP_CLS) if (x.classList.contains(k) && !y.classList.contains(k)) v += " " + k;
    if (x.getAttribute(a.name) !== v) x.setAttribute(a.name, v);
  }
}
function morphKids(a, b){
  const keyed = new Map();
  for (const c of a.children) if (c.dataset.id) keyed.set(c.dataset.id, c);
  let cur = a.firstChild;
  for (const y of Array.from(b.childNodes)) {
    const k = y.nodeType === 1 ? y.dataset.id : "";
    let x = null;
    if (k) { x = keyed.get(k) || null; if (x) keyed.delete(k); }
    else if (cur && cur.nodeName === y.nodeName && !(cur.nodeType === 1 && cur.dataset.id)) x = cur;
    if (!x) { a.insertBefore(y, cur); continue; }
    if (x === cur) cur = cur.nextSibling; else a.insertBefore(x, cur);
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    if (x.isEqualNode(y)) continue;
    syncAttrs(x, y);
    if (x.tagName !== "IMG") morphKids(x, y);
  }
  while (cur) { const n = cur.nextSibling; a.removeChild(cur); cur = n; }
  for (const x of keyed.values()) if (x.parentNode === a) a.removeChild(x);
}
function setMain(html){
  const main = $("#main");
  if (!main.firstChild) main.innerHTML = html;
  else { const t = document.createElement("template"); t.innerHTML = html; morphKids(main, t.content); }
}
let peopleSig = "";
function applyPeople(){
  const sig = JSON.stringify(store.people());
  if (sig === peopleSig) return;
  peopleSig = sig;
  const L = [], D = [];
  for (const P of PEOPLE) {
    const s = store.people()[P.k] || {};
    P.name = s.name || PDEF[P.k].name; P.ini = Array.from(P.name)[0] || "?"; PNAME[P.k] = P.name;
    const c = PCOLORS.find(x => x.k === (s.color || PDEF[P.k].color)) || PCOLORS[0];
    L.push(`--p${P.k}:${c.l};--p${P.k}-ink:${c.li}`); D.push(`--p${P.k}:${c.d};--p${P.k}-ink:${c.di}`);
  }
  let st = document.getElementById("people-style");
  if (!st) { st = document.createElement("style"); st.id = "people-style"; }
  document.body.appendChild(st); // last in the page, so it wins over the default colors
  st.textContent = `:root{${L.join(";")}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${D.join(";")}}}:root[data-theme="dark"]{${D.join(";")}}`;
  renderStatus();
}
function renderSelbar(){
  const bar = $("#selbar"); if (!bar) return;
  for (const id of Array.from(ui.sel)) if (!findPick(id)) ui.sel.delete(id);
  const on = ui.mode === "get" && ui.sel.size > 0;
  bar.hidden = !on; document.body.classList.toggle("has-selbar", on);
  if (!on) return;
  const k = ui.who;
  bar.innerHTML = `<span class="sb-t"><b>${ui.sel.size}</b>まい えらび中<small>${esc(PNAME[k])}のゲットになります</small></span><button class="btn" type="button" data-sel="clear">やめる</button><button class="btn primary get-${k}" type="button" data-sel="go">ゲット！</button>`;
}
function render(){
  applyPeople();
  renderTotals(); renderTabs(); renderSelbar();
  if (ui.q.trim()) renderSearch(); else renderSet();
}
function flashTile(id){
  const el = document.querySelector(`#main .pick[data-id="${CSS.escape(id)}"]`);
  if (!el) return;
  el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  setTimeout(() => el.classList.remove("pop"), 900);
}
/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg, ms){
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), ms || 2200);
}
function renderStatus(){ $("#status").innerHTML = "<i></i>この端末のブラウザに保存しています。ブラウザのデータを消すと消えるので、ときどきバックアップしてね。"; }
/* ---------- sheet ---------- */
const sheet = $("#sheet"), scrim = $("#scrim");
let lastFocus = null;
function openSheet(html){
  lastFocus = document.activeElement;
  sheet.innerHTML = html;
  sheet.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { sheet.classList.add("show"); scrim.classList.add("show"); });
  const f = sheet.querySelector("[autofocus], .btn, button, input");
  if (f) setTimeout(() => f.focus({preventScroll:true}), 60);
}
/* ---------- names and colors of the two people ---------- */
let pp = null;
function openPeopleEdit(){
  ui.sheetId = null;
  pp = {};
  for (const P of PEOPLE) { const s = store.people()[P.k] || {}; pp[P.k] = {name:s.name || PDEF[P.k].name, color:s.color || PDEF[P.k].color}; }
  openSheet(ppHTML());
}
function ppHTML(){
  return `<div class="grab" aria-hidden="true"></div><div class="stack">
    <h3 class="plain">名前と色を変える</h3>
    ${PEOPLE.map((P, i) => {
      const c = PCOLORS.find(x => x.k === pp[P.k].color) || PCOLORS[0];
      return `<div class="pp-row">
        <label class="field" for="pp-name-${P.k}">${i + 1}人目の名前<span class="pp-name"><i style="background:${c.l}" aria-hidden="true"></i><input id="pp-name-${P.k}" maxlength="${NAME_MAX}" autocomplete="off" value="${esc(pp[P.k].name)}"></span></label>
        <div class="pp-sw" role="radiogroup" aria-label="${i + 1}人目の色">${PCOLORS.map(x => `<button type="button" role="radio" class="sw" style="--c:${x.l};--ci:${x.li}" data-act="pp-color" data-who="${P.k}" data-c="${x.k}" aria-checked="${x.k === pp[P.k].color}" aria-label="${x.name}"></button>`).join("")}</div>
      </div>`;
    }).join("")}
    <p class="note">ピックの記録はそのままです。</p>
    <button class="btn primary" data-act="pp-save" style="font-size:16px;padding:12px">保存</button>
    <div class="row2"><button class="btn" data-act="pp-reset">はじめの名前と色にもどす</button><button class="btn ghost" data-act="close">やめる</button></div>
  </div>`;
}
function ppAct(act, b){
  if (!pp) return;
  if (act === "pp-color") { pp[b.dataset.who].color = b.dataset.c; const y = sheet.scrollTop; sheet.innerHTML = ppHTML(); sheet.scrollTop = y; const nb = sheet.querySelector(`.sw[data-who="${b.dataset.who}"][data-c="${b.dataset.c}"]`); if (nb) nb.focus({preventScroll:true}); }
  else if (act === "pp-reset") { pp = {a:Object.assign({}, PDEF.a), b:Object.assign({}, PDEF.b)}; sheet.innerHTML = ppHTML(); }
  else if (act === "pp-save") {
    const people = {};
    for (const P of PEOPLE) people[P.k] = {name:Array.from((pp[P.k].name || "").trim()).slice(0, NAME_MAX).join("") || PDEF[P.k].name, color:pp[P.k].color};
    store.setPeople(people); pp = null; closeSheet(); render();
    toast("名前と色を変えました");
  }
}
function closeSheet(){
  pp = null;
  ui.sheetId = null;
  sheet.classList.remove("show"); scrim.classList.remove("show");
  setTimeout(() => { if (!sheet.classList.contains("show")) { sheet.hidden = true; scrim.hidden = true; sheet.innerHTML = ""; } }, 300);
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({preventScroll:true});
}
function detailHTML(p, confirmKind){
  const n = cnt(p.id);
  const s = SETMAP[p.set];
  let acts = "";
  if (!n) acts += `<div class="row2">${PEOPLE.map(P => `<button class="btn primary get-${P.k}" data-act="get" data-who="${P.k}"><small>${P.name}が</small>ゲット！</button>`).join("")}</div>`;
  else acts += PEOPLE.map(P => `<div class="stepper who-${P.k}"><span><i aria-hidden="true"></i>${P.name}</span><button data-act="minus" data-who="${P.k}" aria-label="${P.name}の数を1へらす">−</button><output aria-live="polite" data-act="count-edit" data-who="${P.k}" title="タップで数を入力">${pc(p.id, P.k)}</output><button data-act="plus" data-who="${P.k}" aria-label="${P.name}の数を1ふやす">＋</button></div>`).join("");
  acts += `<div class="orient-row"><span>ピックの向き</span><div class="seg" role="group" aria-label="ピックの向き"><button data-act="orient" data-v="w" aria-pressed="${!isTall(p)}">よこ</button><button data-act="orient" data-v="t" aria-pressed="${isTall(p)}">たて</button></div></div>`;
  if (confirmKind === "reset") {
    acts += `<div class="confirm">「${esc(p.name)}」を まだもってない に戻しますか？<div class="row2"><button class="btn danger" data-act="reset-yes">戻す</button><button class="btn" data-act="cancel">やめる</button></div></div>`;
  } else if (confirmKind === "delete") {
    acts += `<div class="confirm">じぶんで追加した「${esc(p.name)}」を消しますか？<div class="row2"><button class="btn danger" data-act="delete-yes">消す</button><button class="btn" data-act="cancel">やめる</button></div></div>`;
  } else {
    if (n) acts += `<button class="btn ghost danger" data-act="reset">まだもってない に戻す</button>`;
    if (p.custom) acts += `<button class="btn ghost danger" data-act="delete">このピックを消す</button>`;
  }
  return `<div class="grab" aria-hidden="true"></div>
    <div class="d-top${isTall(p) ? " tallcard" : ""}">
      <span class="pick${n ? " owned" : ""}"><span class="${bodyCls(p)}">${faceInner(p)}</span></span>
      <div class="d-info">
        <p class="eyebrow">${esc(s.name)}</p>
        <h3>${esc(p.name)}</h3>
        <dl>
          ${p.no || !p.pe ? `<dt>ばんごう</dt><dd>${esc(p.no || "—")}</dd>` : ""}
          <dt>しゅるい</dt><dd>${esc(CATS[p.cat].label)}${p.shiny ? "（いろちがい）" : ""}${p.custom ? "（じぶんで追加）" : ""}</dd>
          ${p.rarity ? `<dt>レア度</dt><dd>${esc(p.rarity)}</dd>` : ""}
          ${p.types.length ? `<dt>タイプ</dt><dd>${esc(p.types.join("・"))}</dd>` : ""}
          ${p.frame ? `<dt>ピックの色</dt><dd>${FRAME[p.frame].word}</dd>` : ""}
          ${p.pe ? `<dt>ポケエネ</dt><dd>${esc(p.pe)}</dd>` : ""}
          ${p.hint ? `<dt>見分けかた</dt><dd>${esc(p.hint)}</dd>` : ""}
          ${n ? `<dt>もってる人</dt><dd data-owners>${PEOPLE.filter(P => pc(p.id, P.k) > 0).map(P => P.name + " " + pc(p.id, P.k) + "まい").join("・")}</dd><dt>ゲット日</dt><dd>${showDate(store.gotAt(p.id))}</dd>` : `<dt>じょうたい</dt><dd>まだ もってない</dd>`}
        </dl>
      </div>
    </div>
    <div class="d-actions">${acts}</div>`;
}
function openDetail(id){
  const p = findPick(id); if (!p) return;
  ui.sheetId = id;
  openSheet(detailHTML(p));
}
function refreshDetail(confirmKind){
  if (!ui.sheetId) return;
  const p = findPick(ui.sheetId);
  if (!p) { closeSheet(); return; }
  sheet.innerHTML = detailHTML(p, confirmKind);
}
function openAdd(key){
  const s = SETMAP[key];
  const def = key === "wonder" ? "W" : key === "special" ? "P" : "N";
  ui.sheetId = null;
  openSheet(`<div class="grab" aria-hidden="true"></div>
    <h3 class="plain">${esc(s.name)}にピックを追加</h3>
    <form id="add-form" data-set="${key}">
      <label class="field" for="add-name">ポケモンの名前<input id="add-name" maxlength="30" required autocomplete="off" placeholder="れい：ピカチュウ"></label>
      <label class="field" for="add-no">ばんごう（わかれば）<input id="add-no" maxlength="20" autocomplete="off" placeholder="れい：3-2-073"></label>
      <label class="field" for="add-cat">しゅるい<select id="add-cat">${CAT_ORDER.map(c => `<option value="${c}"${c === def ? " selected" : ""}>${esc((CATS[c].head ? CATS[c].head + " " : "") + CATS[c].label)}</option>`).join("")}</select></label>
      <div class="row2"><button class="btn primary" type="submit" style="font-size:16px;padding:12px">追加する</button><button class="btn" type="button" data-act="close">やめる</button></div>
    </form>`);
}
/* ---------- actions ---------- */
function completeOf(key){ const st = stats(key); return st.total > 0 && st.have === st.total; }
function afterGet(p, wasComplete){
  if (!wasComplete && completeOf(p.set)) setTimeout(() => celebrate(SETMAP[p.set]), 250);
}
async function doGet(p, who){
  if (fxBusy) return;
  who = who === "b" ? "b" : "a";
  const wasComplete = completeOf(p.set);
  store.setCounts([{who, id:p.id, count:pc(p.id, who) + 1}]);
  await runFx(p, pc(p.id, who), who);
  render();
  flashTile(p.id);
  afterGet(p, wasComplete);
}
const RANK = {S:9, E:8, T:7, L:6, W:5, C:4, A:3, P:2, N:1, X:1};
const batchGet = () => getMany(Array.from(ui.sel).map(findPick).filter(Boolean), ui.who);
// the same pick may be in the list more than once (two of the same in a photo)
async function getMany(list, w){
  if (fxBusy || !list.length) return;
  ui.who = w; saveUI();
  if (list.length === 1) { ui.sel.clear(); render(); await doGet(list[0], w); return; }
  const sets = Array.from(new Set(list.map(p => p.set)));
  const wasComplete = new Map(sets.map(k => [k, completeOf(k)]));
  const each = new Map(); for (const p of list) each.set(p.id, (each.get(p.id) || 0) + 1);
  const firsts = [...each.keys()].filter(id => cnt(id) === 0).length;
  store.setCounts([...each].map(([id, n]) => ({who:w, id, count:pc(id, w) + n})));
  ui.sel.clear();
  renderSelbar();
  await runBatchFx(list, w, firsts);
  render();
  list.slice(0, 40).forEach(p => flashTile(p.id));
  const done = sets.find(k => !wasComplete.get(k) && completeOf(k));
  if (done) setTimeout(() => celebrate(SETMAP[done]), 250);
}
async function runBatchFx(list, who, firsts){
  fxBusy = true;
  const top = list.slice().sort((a, b) => (RANK[fxCat(b)] || 0) - (RANK[fxCat(a)] || 0))[0];
  const tier = tierFor(top), shiny = list.some(p => fxCat(p) === "C");
  const fx = $("#bfx"), stage = $(".bfx-stage", fx), cards = $(".bfx-cards", fx), orb = $(".fx-orb", fx), burst = $(".fx-burst", fx);
  const flash = $(".fx-flash", fx), rays = $(".fx-rays", fx), parts = $(".fx-parts", fx), shower = $(".fx-shower", fx), dots = Array.from(fx.querySelectorAll(".fx-dots i"));
  const tierEl = $(".fx-tier", fx), get = $(".fx-get", fx), nm = $(".fx-name", fx), sub = $(".fx-sub", fx), hint = $(".fx-hint", fx);
  fx.classList.toggle("shiny", shiny); fx.classList.toggle("rainbow", !!tier.rainbow);
  fx.style.setProperty("--fx-glow", tier.glow);
  fx.style.setProperty("--fx-tint", rgba(tier.glow, .28));
  fx.style.setProperty("--fx-ray", rgba(tier.glow, .34));
  get.style.textShadow = `0 3px 0 ${tier.shadow}, 0 0 26px ${rgba(tier.glow, .8)}`;
  tierEl.textContent = tier.label; tierEl.style.color = tier.glow;
  // the picks laid out in a grid (up to 12; the rest shown as a number)
  const MAX = 12, shown = list.length > MAX ? list.slice(0, MAX - 1) : list, more = list.length - shown.length;
  const n = shown.length + (more ? 1 : 0), cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols);
  const SW = Math.min(window.innerWidth * .9, 400), SH = Math.min(window.innerHeight * .52, 400), GAP = 8;
  const cw = Math.min((SW - GAP * (cols - 1)) / cols, ((SH - GAP * (rows - 1)) / rows) * PR);
  cards.style.setProperty("--cols", cols); cards.style.setProperty("--cw", cw.toFixed(1) + "px"); cards.style.setProperty("--ch", (cw / PR).toFixed(1) + "px");
  cards.innerHTML = shown.map(p => `<div class="bfx-card${isTall(p) ? " tall" : ""}"><span class="${bodyCls(p)}">${faceInner(p)}</span></div>`).join("")
    + (more ? `<div class="bfx-card bfx-more">＋${more}</div>` : "");
  const cardEls = Array.from(cards.querySelectorAll(".bfx-card:not(.bfx-more)"));
  [tierEl, get, nm, sub, hint].forEach(e => { e.getAnimations().forEach(a => a.cancel()); e.style.opacity = 0; });
  dots.forEach(d => d.classList.remove("on"));
  parts.innerHTML = ""; shower.innerHTML = ""; stage.querySelectorAll(".fx-ring").forEach(r => r.remove());
  orb.style.opacity = 0; rays.style.opacity = 0;
  // the caption
  const byKind = {};
  for (const p of list) { const k = fxCat(p) === "C" && p.cat !== "C" ? "C" : p.cat; byKind[k] = (byKind[k] || 0) + 1; }
  const kinds = Object.keys(byKind).sort((a, b) => (RANK[b] || 0) - (RANK[a] || 0)).map(k => `${CATS[k].head || CATS[k].label} ×${byKind[k]}`);
  nm.textContent = `${PNAME[who] ? PNAME[who] + "が " : ""}${list.length}まい ゲット！`;
  sub.textContent = kinds.join("・") + (firsts ? `（はじめて ${firsts}まい）` : "");
  fx.hidden = false;
  let skip = false;
  const onSkip = () => { skip = true; };
  fx.addEventListener("click", onSkip);
  // wait by the clock: an animation in a hidden or busy page can report its end very late
  const A = (el, kf, opt) => { el.animate(kf, Object.assign({fill:"forwards"}, opt)); return {finished:wait(opt.duration)}; };
  const C0 = "translate(-50%,-50%)";
  await A(fx, [{opacity:0}, {opacity:1}], {duration:180}).finished;
  if (!reduceMotion) {
    A(cards, [{transform:"scale(.86)", opacity:0}, {transform:"none", opacity:1}], {duration:360, easing:"cubic-bezier(.2,.9,.3,1.25)"});
    await wait(260);
    if (!skip) {
      orb.style.opacity = 1;
      if (tier.rainbow) orb.animate([{filter:"drop-shadow(0 10px 14px rgba(0,0,0,.5)) hue-rotate(0deg)"}, {filter:"drop-shadow(0 10px 14px rgba(0,0,0,.5)) hue-rotate(360deg)"}], {duration:1400, iterations:Infinity});
      SFX.drop();
      await A(orb, [
        {transform:"translate(-50%,-380%) rotate(-260deg) scale(.6)", easing:"cubic-bezier(.5,0,.9,.6)"},
        {transform:C0 + " rotate(0deg) scale(1.15)", offset:.66, easing:"cubic-bezier(.2,.6,.4,1)"},
        {transform:"translate(-50%,-82%) scale(1.18,1.1)", offset:.83, easing:"cubic-bezier(.6,0,.8,.5)"},
        {transform:C0 + " scale(1.22,1.06)", offset:.95},
        {transform:C0 + " scale(1.15)"}
      ], {duration:820}).finished;
      SFX.land();
    }
    for (let i = 0; i < 3 && !skip; i++) {
      await wait(i === 0 ? tier.gap + 60 : tier.gap);
      if (skip) break;
      const last = i === 2;
      SFX.wobble(i, last);
      await A(orb, [
        {transform:C0 + " rotate(0deg) scale(1.15)"},
        {transform:C0 + ` rotate(${last ? -24 : -16}deg) scale(1.15)`, offset:.3},
        {transform:C0 + ` rotate(${last ? 20 : 12}deg) scale(1.15)`, offset:.68},
        {transform:C0 + " rotate(0deg) scale(1.15)"}
      ], {duration:last ? 580 : 420, easing:"ease-in-out"}).finished;
      if (shiny && !skip) { twinkleAround(parts, 7 + i * 3, 70); SFX.twinkle(); }
      dots[i].classList.add("on");
    }
    if (!skip) {
      await wait(tier.gap);
      SFX.lock(); await wait(90); SFX.burst(fxCat(top));
      A(orb, [{transform:C0 + " scale(1.15)", filter:"brightness(1)", opacity:1}, {transform:C0 + " scale(1.4)", filter:"brightness(2.4)", opacity:1, offset:.35}, {transform:C0 + " scale(.15)", filter:"brightness(3)", opacity:0}], {duration:520, easing:"ease-out"});
      A(burst, [{transform:C0 + " scale(.2)", opacity:1}, {transform:C0 + " scale(4.2)", opacity:0}], {duration:780, easing:"cubic-bezier(.1,.7,.2,1)"});
      A(flash, [{opacity:0}, {opacity:calm ? .2 : Math.max(.6, tier.flash || 0), offset:.15}, {opacity:0}], {duration:600, easing:"ease-out"});
      stage.animate([{transform:"none"}, {transform:"translate(-6px,3px)"}, {transform:"translate(5px,-4px)"}, {transform:"translate(-3px,-2px)"}, {transform:"none"}], {duration:380});
      A(rays, [{opacity:0}, {opacity:tier.rays || .6}], {duration:500});
      rays.animate([{transform:C0 + " rotate(0deg)"}, {transform:C0 + " rotate(360deg)"}], {duration:18000, iterations:Infinity});
      spawnParticles(parts, tier, true);
      setTimeout(() => { if (!fx.hidden) spawnParticles(parts, tier); }, 320);
      if (shiny) { SFX.shiny(); rainbowRings(stage, C0); starShower(shower, 80); setTimeout(() => { if (!fx.hidden) starShower(shower, 40); }, 1200); }
      // the picks light up one after another
      await wait(160);
      for (let i = 0; i < cardEls.length && !skip; i++) {
        cardEls[i].classList.add("on");
        A(cardEls[i], [{transform:"scale(1)"}, {transform:"scale(1.12)"}, {transform:"scale(1)"}], {duration:320, easing:"ease-out"});
        if (i % 3 === 0) SFX.tick();
        await wait(Math.max(45, 260 / Math.max(1, cardEls.length / 3)));
      }
    }
  }
  // resting state
  orb.getAnimations().forEach(a => a.cancel()); orb.style.opacity = 0;
  cardEls.forEach(c => c.classList.add("on"));
  dots.forEach(d => d.classList.add("on"));
  if ((reduceMotion || skip) && !rays.getAnimations().length) rays.style.opacity = (tier.rays || .6) * .7;
  SFX.fanfare(fxCat(top));
  const q = reduceMotion;
  if (tier.label) A(tierEl, [{opacity:0, transform:"translateY(6px)"}, {opacity:1, transform:"none"}], {duration:q ? 1 : 300});
  A(get, [{opacity:0, transform:"scale(.4)"}, {opacity:1, transform:"scale(1.12)", offset:.6}, {opacity:1, transform:"scale(1)"}], {duration:q ? 1 : 440, easing:"ease-out"});
  A(nm, [{opacity:0, transform:"translateY(8px)"}, {opacity:1, transform:"none"}], {duration:q ? 1 : 300, delay:q ? 0 : 140});
  A(sub, [{opacity:0}, {opacity:1}], {duration:q ? 1 : 300, delay:q ? 0 : 240});
  A(hint, [{opacity:0}, {opacity:1}], {duration:300, delay:q ? 0 : 700});
  fx.removeEventListener("click", onSkip);
  await wait(250);
  await new Promise(res => {
    let done = false;
    const finish = () => { if (done) return; done = true; fx.removeEventListener("click", finish); document.removeEventListener("keydown", onKey); clearTimeout(t); res(); };
    const onKey = e => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    fx.addEventListener("click", finish);
    document.addEventListener("keydown", onKey);
    const t = setTimeout(finish, 4200);
  });
  await A(fx, [{opacity:1}, {opacity:0}], {duration:200}).finished;
  fx.hidden = true;
  shower.innerHTML = ""; parts.innerHTML = ""; cards.innerHTML = ""; stage.querySelectorAll(".fx-ring").forEach(r => r.remove());
  fx.getAnimations({subtree:true}).forEach(a => a.cancel());
  fxBusy = false;
}
function setPC(id, k, v){
  if (k !== "a" && k !== "b") return;
  v = Math.max(0, Math.min(999, v | 0));
  const before = cnt(id);
  store.setCounts([{who:k, id, count:v}]);
  // while the pick stays owned, only the numbers change: update them where they are, and the list a moment later
  if (before > 0 && cnt(id) > 0 && ui.sheetId === id && paintCounts(id)) { clearTimeout(countRenderTimer); countRenderTimer = setTimeout(render, 350); return; }
  render(); refreshDetail();
}
let countRenderTimer = 0;
function paintCounts(id){
  let ok = true;
  for (const P of PEOPLE) { const o = sheet.querySelector(`.stepper.who-${P.k} output`); if (o) o.textContent = pc(id, P.k); else ok = false; }
  const dd = sheet.querySelector("[data-owners]");
  if (dd) dd.textContent = PEOPLE.filter(P => pc(id, P.k) > 0).map(P => P.name + " " + pc(id, P.k) + "まい").join("・");
  return ok;
}
function deleteCustom(id){
  const p = findPick(id); if (!p || !p.custom) return;
  store.removeCustom(id); closeSheet(); render(); toast(`「${p.name}」を消しました`);
}
/* ---------- backup ---------- */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
async function exportFile(){
  const f = new File([store.exportJSON()], `frienda-zukan-${todayISO().replace(/-/g, "")}.json`, {type:"application/json"});
  // an app opened from the iPhone home screen cannot download, so hand the file to the share sheet there
  if (IOS && navigator.canShare && navigator.canShare({files:[f]})) { try { await navigator.share({files:[f]}); } catch(e){} return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast("バックアップを書き出しました");
}
let incoming = null;
async function importFile(file){
  incoming = store.parseBackup(await file.text(), ALIAS);
  if (!incoming) { toast("このファイルは使えません。書き出したJSONを選んでね", 3500); return; }
  ui.sheetId = null;
  const line = PEOPLE.map(P => `${esc((incoming.people[P.k] || {}).name || PDEF[P.k].name)} ${Object.keys(incoming.owned[P.k]).length}しゅるい`).join("・");
  openSheet(`<div class="grab" aria-hidden="true"></div><div class="stack"><h3 class="plain">バックアップを読みこむ</h3><p>${line}</p><p class="note">いまの記録は、このファイルの中身に入れかわります。${sync.on ? "共有中なので、相手の画面の記録も入れかわります。" : ""}</p><div class="row2"><button class="btn danger" data-act="im-yes">入れかえる</button><button class="btn" data-act="close">やめる</button></div></div>`);
}
/* ---------- sound (all tones are synthesized here) ---------- */
const SFX = {
  ctx:null, master:null, on:true,
  unlock(){
    if (!this.on) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = .55;
        try {
          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -8; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .2;
          this.master.connect(comp); comp.connect(this.ctx.destination);
        } catch(e) { this.master.connect(this.ctx.destination); }
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch(e){}
  },
  ok(){ return this.on && this.ctx && this.ctx.state !== "closed"; },
  tone(f, at, dur, o){
    if (!this.ok()) return; o = o || {};
    try {
      const c = this.ctx, t = c.currentTime + (at || 0);
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
      const v = o.vol == null ? .15 : o.vol;
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.attack || .012));
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + dur + .05);
    } catch(e){}
  },
  noise(at, dur, vol){
    if (!this.ok()) return;
    try {
      const c = this.ctx, t = c.currentTime + (at || 0), len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      s.buffer = buf; g.gain.value = vol || .1; f.type = "lowpass"; f.frequency.value = 900;
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
    } catch(e){}
  },
  drop(){ this.tone(1100, 0, .42, {to:260, vol:.06}); },
  // a low, swelling rumble (the ground shaking)
  rumble(at, dur, vol, cut){
    if (!this.ok()) return;
    try {
      const c = this.ctx, t = c.currentTime + (at || 0), len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) { const x = i / len; d[i] = (Math.random() * 2 - 1) * Math.min(1, x * 5) * (1 - x); }
      const src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      src.buffer = buf; g.gain.value = vol || .2; f.type = "lowpass"; f.frequency.value = cut || 240;
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
    } catch(e){}
  },
  // the giant capture: same rhythm as the usual one, with weight underneath
  gDrop(){ this.tone(520, 0, 1.15, {to:70, type:"sawtooth", vol:.022}); this.tone(260, 0, 1.15, {to:45, type:"triangle", vol:.09}); this.rumble(0, 1.2, .26, 260); },
  gLand(){ this.tone(110, 0, .7, {to:34, vol:.42}); this.tone(70, 0, 1, {to:30, type:"triangle", vol:.3}); this.rumble(0, .55, .42, 420); this.noise(0, .1, .16); },
  gWobble(i, last){
    this.tone(150, 0, .22, {to:68, vol:.28}); this.rumble(0, .24, .16, 300);
    const a = last ? .95 : .78;
    this.tone((i % 2 ? 430 : 520) * a, .02, .09, {type:"triangle", vol:.15}); this.tone((i % 2 ? 360 : 440) * a, .12, .08, {type:"triangle", vol:.11});
  },
  gLock(){ this.tone(180, 0, .32, {to:88, vol:.3}); this.tone(700, 0, .06, {type:"square", vol:.05}); this.lock(); },
  gBurst(cat){ this.tone(80, 0, 1.3, {to:28, vol:.48}); this.tone(160, 0, .6, {to:60, type:"triangle", vol:.24}); this.rumble(0, .9, .38, 700); this.burst(cat); },
  gFanfare(cat){
    this.fanfare(cat);
    [[98, 0], [98, .3], [131, .62]].forEach(([f, at]) => { this.tone(f, at, .45, {to:f * .6, vol:.3}); this.rumble(at, .25, .14, 260); });
    (cat === "S" ? [262, 330, 392, 523] : [294, 370, 440, 587]).forEach((f, i) => this.tone(f / 2, i * .1, .5, {type:"sawtooth", vol:.022}));
  },
  land(){ this.tone(150, 0, .2, {to:55, vol:.3}); this.noise(0, .08, .1); },
  tick(){ this.tone(1320, 0, .045, {type:"triangle", vol:.07}); },
  wobble(i, big){ const a = big ? 1.25 : 1; this.tone((i % 2 ? 430 : 520) * a, 0, .07, {type:"triangle", vol:.16}); this.tone((i % 2 ? 360 : 440) * a, .09, .06, {type:"triangle", vol:.12}); },
  lock(){ this.tone(1400, 0, .04, {type:"square", vol:.05}); this.tone(2100, .05, .05, {type:"square", vol:.045}); },
  burst(cat){
    [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, i * .05, .5, {type:"triangle", vol:.07}));
    if (cat === "S") [2637, 3136, 2637, 3520, 4186].forEach((f, i) => this.tone(f, .28 + i * .07, .4, {vol:.045}));
    else if (cat !== "N" && cat !== "X") [2637, 3136].forEach((f, i) => this.tone(f, .26 + i * .08, .35, {vol:.04}));
  },
  fanfare(cat){
    const seq = cat === "S"
      ? [[523,0],[659,.1],[784,.2],[1047,.3],[784,.44],[1047,.54],[1319,.66,.75]]
      : (["N","X"].includes(cat) ? [[659,0],[784,.1],[1047,.22,.42]] : [[587,0],[740,.1],[880,.2],[1175,.33,.55]]);
    seq.forEach(([f, at, d]) => { this.tone(f, at, d || .17, {type:"square", vol:.045}); this.tone(f / 2, at, d || .17, {type:"triangle", vol:.08}); });
  },
  pop(cat){ const s = cat === "S"; this.tone(s ? 990 : 740, 0, .12, {to:s ? 1980 : 1480, type:"triangle", vol:.14}); if (s) this.tone(2637, .08, .3, {vol:.05}); if (cat === "C") [2093, 2637, 3136, 4186].forEach((f, i) => this.tone(f, .06 + i * .05, .3, {type:"triangle", vol:.045})); },
  // shiny: a shower of tiny bells, then a long shimmer
  shiny(){
    const notes = [1568, 2093, 2349, 2637, 3136, 3520, 4186];
    for (let i = 0; i < 18; i++) this.tone(notes[(i * 5 + (i >> 1)) % notes.length], .05 + i * .045, .32, {type:"triangle", vol:.04});
    this.tone(2637, .2, 1.4, {vol:.03}); this.tone(2650, .2, 1.4, {vol:.03});
  },
  twinkle(){ this.tone(3136, 0, .18, {type:"triangle", vol:.035}); this.tone(4186, .06, .2, {type:"triangle", vol:.03}); },
  unpop(){ this.tone(600, 0, .1, {to:300, type:"triangle", vol:.1}); },
  complete(){
    [523,659,784,1047,1319,1568,2093].forEach((f, i) => this.tone(f, i * .08, .35, {type:"triangle", vol:.08}));
    [1047,1319,1568].forEach(f => this.tone(f, .62, 1.2, {vol:.06}));
  },
  chime(){ [1319, 1760].forEach((f, i) => this.tone(f, i * .09, .3, {type:"triangle", vol:.08})); }
};

/* ---------- the capture moment ---------- */
// the capture always plays; with "reduce motion" on, only the white flash is softened
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, reduceMotion = false;
let fxBusy = false;
const BASE_TIER = {label:"", orb:["#FFFFFF","#EEF2F6","#B6C1CC","#56626F"], ring:["#FFFFFF","#C9D2DC","#FFFFFF"], glow:"#F2F6FA", shadow:"#56626F", spark:["#FFFFFF","#E3EAF2","#C9D2DC"], parts:18, rays:0, gap:200, flash:.3, shake:false};
const TIERS = {
  S:{label:"★5 スーパートレジャー", orb:["#FBF5FF","#C9A2FF","#7B45D6","#2A0E5C"], ring:["#FFFFFF","#E4D0FF","#FFFFFF"], glow:"#C9A2FF", shadow:"#5A2BA8", spark:["#E7D4FF","#FFFFFF","#B48CFF","#D9B8FF"], parts:44, rays:.95, gap:430, flash:.85, shake:true},
  T:{label:"★4 トレジャー", orb:["#F2F9FF","#8CC8FF","#2F7FD6","#0B2E66"], ring:["#FFFFFF","#BFE0FF","#FFFFFF"], glow:"#8CC8FF", shadow:"#1F5FAE", spark:["#CFE8FF","#FFFFFF","#7FBFFF"], parts:28, rays:.5, gap:300, flash:.55},
  E:{label:"★4 エクストレジャー", orb:["#F0FFF6","#7FE3AE","#1C9558","#05301A"], ring:["#E9FFF3","#3FAE73","#D8FBE8"], glow:"#7FE3AE", shadow:"#126A3E", spark:["#D2FFE6","#FFFFFF","#6FD9A0","#B8F5D3"], parts:32, rays:.65, gap:330, flash:.6},
  C:{label:"✦ いろちがい ✦", orb:["#FFFFFF","#FFB3E6","#FF5FA8","#6E1A55"], ring:["#FFE08A","#9ED8FF","#C9B0FF"], glow:"#FFC9F0", shadow:"#7A4FC0", spark:["#FF8FB8","#FFD45A","#7CE0A3","#6EC1FF","#B48CFF","#FFFFFF"], parts:56, rays:.95, gap:340, flash:.75, rainbow:true, shiny:true},
  W:{label:"W ワンダーピック", orb:["#9AA0AC","#3A3F4A","#15181D","#000000"], ring:["#FFFFFF","#8E95A2","#E6E9EE"], glow:"#D9DEE8", shadow:"#000000", spark:["#FFFFFF","#C9CED8","#8C93A0"], parts:32, rays:.6, gap:340, flash:.55},
  L:{label:"L レガシーピック", orb:["#FFFBE6","#FFD75E","#E39A12","#6E4300"], ring:["#FFFFFF","#FFE9A4","#FFFFFF"], glow:"#FFD45A", shadow:"#A86A00", spark:["#FFE27A","#FFFFFF","#FFC23D","#FFF3C6"], parts:38, rays:.85, gap:380, flash:.7, shake:true},
  P:{label:"P スペシャル", orb:["#F2FFF4","#8FEAA4","#2FA556","#0B4420"], ring:["#FFFFFF","#C6F5D1","#FFFFFF"], glow:"#8FEAA4", shadow:"#1E7A3A", spark:["#D6FFDE","#FFFFFF","#7CE0A3"], parts:32, rays:.6, gap:340, flash:.55},
  A:{label:"A パラレルアート", orb:["#FFFFFF","#FFB3E6","#FF5FA8","#6E1A55"], ring:["#FFE08A","#9ED8FF","#C9B0FF"], glow:"#FFC9F0", shadow:"#7A4FC0", spark:["#FF8FB8","#FFD45A","#7CE0A3","#6EC1FF","#B48CFF","#FFFFFF"], parts:36, rays:.75, gap:320, flash:.55, rainbow:true}
};
function tierOf(cat){ return Object.assign({}, BASE_TIER, TIERS[cat] || {}); }
// the kind of capture a pick gets: shiny Special picks get the shiny one
const fxCat = p => p.shiny ? "C" : p.cat;
function tierFor(p){ const t = tierOf(fxCat(p)); if (p.shiny && p.cat !== "C") t.label = `✦ いろちがい・${((TIERS[p.cat] || {}).label || CATS[p.cat].label).replace(/^\S+\s/, "")} ✦`; return t; }
function rgba(hex, a){ const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
function spawnParticles(box, tier, big){
  const glyphs = ["✦","★","✧","●"];
  const N = tier.parts, k = big ? 1.45 : 1;
  for (let i = 0; i < N; i++) {
    const s = document.createElement("span");
    s.textContent = glyphs[i % glyphs.length];
    s.style.fontSize = ((9 + Math.random() * 16) * k) + "px";
    s.style.color = tier.spark[i % tier.spark.length];
    s.style.textShadow = "0 0 8px currentColor";
    box.appendChild(s);
    const a = (i / N) * Math.PI * 2 + Math.random() * .35, d = (95 + Math.random() * (N > 30 ? 150 : 95)) * k;
    s.animate([
      {transform:"translate(-50%,-50%) scale(.3)", opacity:1},
      {transform:`translate(calc(-50% + ${(Math.cos(a) * d).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * d).toFixed(1)}px)) scale(1) rotate(${Math.round(Math.random() * 200)}deg)`, opacity:0}
    ], {duration:800 + Math.random() * 500, easing:"cubic-bezier(.1,.7,.3,1)", fill:"forwards"});
  }
}
// shiny extras: little stars blinking around the capsule, a star shower, rainbow rings, glints on the card
function twinkleAround(box, n, r){
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span"), a = Math.random() * Math.PI * 2, d = r * (.7 + Math.random() * .6);
    s.textContent = Math.random() < .5 ? "✦" : "✧";
    s.style.fontSize = (13 + Math.random() * 15) + "px"; s.style.color = ["#FFFFFF", "#FFE9A8", "#FFC9F0", "#BFE3FF"][i % 4]; s.style.textShadow = "0 0 10px currentColor,0 0 2px #FFFFFF";
    box.appendChild(s);
    const x = (Math.cos(a) * d).toFixed(1), y = (Math.sin(a) * d).toFixed(1);
    s.animate([
      {transform:`translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0) rotate(0deg)`, opacity:0},
      {transform:`translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1.2) rotate(45deg)`, opacity:1, offset:.45},
      {transform:`translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0) rotate(90deg)`, opacity:0}
    ], {duration:520 + Math.random() * 240, delay:Math.random() * 180, easing:"ease-out", fill:"forwards"});
  }
}
function starShower(box, n){
  const cols = ["#FF8DB6", "#FFD15A", "#7FE09E", "#71BCFF", "#BC96FF", "#FFFFFF"], W = box.clientWidth || 360, H = box.clientHeight || 700;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.textContent = ["✦", "✧", "★"][i % 3];
    s.style.left = (Math.random() * 100) + "%"; s.style.fontSize = (10 + Math.random() * 18) + "px"; s.style.color = cols[i % cols.length];
    box.appendChild(s);
    const drift = (Math.random() - .5) * W * .25, spin = Math.round((Math.random() - .5) * 720);
    s.animate([
      {transform:"translate(0,0) rotate(0deg)", opacity:0},
      {opacity:1, offset:.08},
      {opacity:1, offset:.8},
      {transform:`translate(${drift.toFixed(0)}px, ${(H + 60).toFixed(0)}px) rotate(${spin}deg)`, opacity:0}
    ], {duration:1600 + Math.random() * 1500, delay:Math.random() * 1400, easing:"cubic-bezier(.3,.1,.6,1)", fill:"forwards"});
  }
}
function rainbowRings(stage, C0){
  [0, 130, 280].forEach((d, i) => {
    const r = document.createElement("div"); r.className = "fx-ring"; stage.appendChild(r);
    r.animate([{transform:C0 + " scale(.3) rotate(0deg)", opacity:1}, {transform:C0 + ` scale(${4.4 - i * .5}) rotate(${120 + i * 60}deg)`, opacity:0}], {duration:900 + i * 120, delay:d, easing:"cubic-bezier(.1,.7,.2,1)", fill:"forwards"});
  });
}
function glint(box){
  const s = document.createElement("span");
  s.textContent = Math.random() < .6 ? "✦" : "✧";
  s.style.left = (6 + Math.random() * 88) + "%"; s.style.top = (6 + Math.random() * 88) + "%"; s.style.fontSize = (8 + Math.random() * 14) + "px";
  box.appendChild(s);
  s.animate([{transform:"translate(-50%,-50%) scale(0) rotate(0deg)", opacity:0}, {transform:"translate(-50%,-50%) scale(1.25) rotate(45deg)", opacity:1, offset:.4}, {transform:"translate(-50%,-50%) scale(0) rotate(90deg)", opacity:0}], {duration:650 + Math.random() * 400, easing:"ease-out", fill:"forwards"}).finished.then(() => s.remove(), () => s.remove());
}
// Dynamax / Gigantamax picks ("giant" in picks.json) get the giant capture; ones you added yourself are told by their upright shape
function isGiant(p){ return !!p && (!!p.giant || (!!p.custom && isTall(p) && ((p.set.startsWith("xt") && (p.cat === "S" || p.cat === "E")) || p.cat === "W"))); }
async function runFx(p, n, who){
  fxBusy = true;
  const tier = tierFor(p);
  const fx = $("#fx");
  const stage = $(".fx-stage", fx), gray = $(".fx-gray", fx), color = $(".fx-color", fx), card = $(".fx-card", fx), orb = $(".fx-orb", fx), burst = $(".fx-burst", fx);
  const parts = $(".fx-parts", fx), shine = $(".fx-shine", fx), rays = $(".fx-rays", fx), flash = $(".fx-flash", fx);
  const tierEl = $(".fx-tier", fx), get = $(".fx-get", fx), nm = $(".fx-name", fx), sub = $(".fx-sub", fx), hint = $(".fx-hint", fx);
  const aura = $(".fx-aura", fx), giant = isGiant(p), G = giant ? 1.6 : 1;
  const shower = $(".fx-shower", fx), glints = $(".fx-glints", fx), shiny = !!tier.shiny;
  shower.innerHTML = ""; glints.innerHTML = ""; stage.querySelectorAll(".fx-ring").forEach(r => r.remove());
  let glintTimer = 0;
  const sc = (x, y) => ` scale(${(x * G).toFixed(3)}${y == null ? "" : "," + (y * G).toFixed(3)})`;
  const dots = Array.from(fx.querySelectorAll(".fx-dots i"));
  fx.getAnimations({subtree:true}).forEach(a => a.cancel());
  fx.classList.toggle("rainbow", !!tier.rainbow);
  fx.classList.toggle("giant", giant);
  fx.classList.toggle("shiny", shiny);
  fx.style.setProperty("--fx-glow", tier.glow);
  fx.style.setProperty("--fx-tint", rgba(tier.glow, .28));
  fx.style.setProperty("--fx-ray", rgba(tier.glow, .34));
  get.style.textShadow = `0 3px 0 ${tier.shadow}, 0 0 26px ${rgba(tier.glow, .8)}`;
  tierEl.textContent = tier.label; tierEl.style.color = tier.glow;
  stage.classList.toggle("tall", isTall(p));
  gray.className = `fx-face fx-gray big ${bodyCls(p)}`; gray.innerHTML = faceInner(p);
  color.className = `fx-face fx-color big ${bodyCls(p)}`; color.innerHTML = faceInner(p);
  color.style.clipPath = "circle(0% at 50% 50%)";
  parts.innerHTML = ""; shine.classList.remove("go"); dots.forEach(d => d.classList.remove("on"));
  nm.textContent = p.name;
  sub.textContent = (PNAME[who] ? PNAME[who] + "が " : "") + (n > 1 ? `${n}まい目！` : "はじめてゲット！");
  for (const el of [get, nm, sub, hint, orb, tierEl, rays, flash, aura]) el.style.opacity = 0;
  fx.hidden = false;
  let skip = false;
  const onSkip = () => { skip = true; };
  fx.addEventListener("click", onSkip);
  // wait by the clock: an animation in a hidden or busy page can report its end very late
  const A = (el, kf, opt) => { el.animate(kf, Object.assign({fill:"forwards"}, opt)); return {finished:wait(opt.duration)}; };
  const C0 = "translate(-50%,-50%)";

  await A(fx, [{opacity:0}, {opacity:1}], {duration:180}).finished;
  if (!reduceMotion) {
    A(card, [{transform:"scale(.82) rotate(-4deg)", opacity:0}, {transform:"none", opacity:1}], {duration:340, easing:"cubic-bezier(.2,.9,.3,1.25)"});
    if (giant) {
      // the energy gathers first: aura swells and turns, the ground starts to rumble
      A(aura, [{opacity:0, transform:C0 + " scale(.6)"}, {opacity:1, transform:C0 + " scale(1)"}], {duration:700, easing:"ease-out"});
      aura.animate([{rotate:"0deg"}, {rotate:"360deg"}], {duration:9000, iterations:Infinity});
      SFX.rumble(0, 1, .2, 200);
      stage.animate([{transform:"none"}, {transform:"translate(-2px,1px)"}, {transform:"translate(2px,-1px)"}, {transform:"none"}], {duration:160, iterations:4});
      await wait(420);
    }
    await wait(220);
    if (!skip) {
      orb.style.opacity = 1;
      if (tier.rainbow) orb.animate([{filter:"drop-shadow(0 10px 14px rgba(0,0,0,.5)) hue-rotate(0deg)"}, {filter:"drop-shadow(0 10px 14px rgba(0,0,0,.5)) hue-rotate(360deg)"}], {duration:1400, iterations:Infinity});
      if (giant) {
        // a huge capsule comes down slowly and lands with a thud
        SFX.gDrop();
        await A(orb, [
          {transform:"translate(-50%,-250%) rotate(-120deg)" + sc(.55), easing:"cubic-bezier(.55,0,1,.7)"},
          {transform:C0 + " rotate(0deg)" + sc(1), offset:.78, easing:"ease-out"},
          {transform:"translate(-50%,-56%)" + sc(1.04, .96), offset:.88, easing:"ease-in"},
          {transform:C0 + sc(1.08, .9), offset:.95},
          {transform:C0 + sc(1)}
        ], {duration:1150}).finished;
        SFX.gLand();
        A(burst, [{transform:C0 + " scale(.5)", opacity:.9}, {transform:C0 + " scale(3)", opacity:0}], {duration:620, easing:"cubic-bezier(.1,.7,.2,1)"});
        A(flash, [{opacity:0}, {opacity:.3, offset:.15}, {opacity:0}], {duration:420, easing:"ease-out"});
        stage.animate([{transform:"none"}, {transform:"translate(-12px,6px)"}, {transform:"translate(10px,-7px)"}, {transform:"translate(-7px,-4px)"}, {transform:"translate(5px,5px)"}, {transform:"translate(-2px,1px)"}, {transform:"none"}], {duration:520, easing:"linear"});
      } else {
      SFX.drop();
      await A(orb, [
        {transform:"translate(-50%,-380%) rotate(-260deg) scale(.6)", easing:"cubic-bezier(.5,0,.9,.6)"},
        {transform:C0 + " rotate(0deg) scale(1)", offset:.66, easing:"cubic-bezier(.2,.6,.4,1)"},
        {transform:"translate(-50%,-82%) scale(1.03,.97)", offset:.83, easing:"cubic-bezier(.6,0,.8,.5)"},
        {transform:C0 + " scale(1.06,.94)", offset:.95},
        {transform:C0 + " scale(1)"}
      ], {duration:820}).finished;
      SFX.land();
      }
    }
    for (let i = 0; i < 3 && !skip; i++) {
      await wait((i === 0 ? tier.gap + 60 : tier.gap) + (giant ? 160 : 0));
      if (skip) break;
      const last = i === 2 && (tier.shake || giant);
      // a giant one rocks less far but slower and heavier
      const amp = giant ? .6 : 1, S1 = giant ? sc(1) : "";
      if (giant) { SFX.gWobble(i, last); stage.animate([{transform:"none"}, {transform:"translate(-4px,2px)"}, {transform:"translate(3px,-2px)"}, {transform:"none"}], {duration:260}); }
      else SFX.wobble(i, last);
      await A(orb, [
        {transform:C0 + " rotate(0deg)" + S1},
        {transform:C0 + ` rotate(${(last ? -26 : -17) * amp}deg)` + S1, offset:.3},
        {transform:C0 + ` rotate(${(last ? 22 : 13) * amp}deg)` + S1, offset:.68},
        {transform:C0 + " rotate(0deg)" + S1}
      ], {duration:(last ? 600 : 430) * (giant ? 1.5 : 1), easing:"ease-in-out"}).finished;
      if (shiny && !skip) { twinkleAround(parts, 7 + i * 3, 62 * G); SFX.twinkle(); }
      dots[i].classList.add("on");
    }
    if (!skip) {
      await wait(tier.gap + (giant ? 200 : 0));
      if (giant) { SFX.gLock(); await wait(220); SFX.gBurst(fxCat(p)); }
      else { SFX.lock(); await wait(90); SFX.burst(fxCat(p)); }
      A(orb, [
        {transform:C0 + sc(1), filter:"brightness(1)", opacity:1},
        {transform:C0 + sc(1.22), filter:"brightness(2.4)", opacity:1, offset:.35},
        {transform:C0 + sc(.15), filter:"brightness(3)", opacity:0}
      ], {duration:giant ? 680 : 520, easing:"ease-out"});
      A(burst, [{transform:C0 + " scale(.2)", opacity:1}, {transform:C0 + ` scale(${giant ? 5 : 3.4})`, opacity:0}], {duration:giant ? 900 : 720, easing:"cubic-bezier(.1,.7,.2,1)"});
      A(flash, [{opacity:0}, {opacity:calm ? .2 : giant ? .95 : tier.flash, offset:.15}, {opacity:0}], {duration:giant ? 700 : 560, easing:"ease-out"});
      if (giant) {
        stage.animate([{transform:"none"}, {transform:"translate(-14px,6px)"}, {transform:"translate(12px,-8px)"}, {transform:"translate(-8px,-5px)"}, {transform:"translate(6px,6px)"}, {transform:"translate(-3px,2px)"}, {transform:"none"}], {duration:560, easing:"linear"});
        A(aura, [{opacity:1, transform:C0 + " scale(1)"}, {opacity:1, transform:C0 + " scale(1.35)", offset:.3}, {opacity:.55, transform:C0 + " scale(1.1)"}], {duration:900, easing:"ease-out"});
        setTimeout(() => { if (!fx.hidden) spawnParticles(parts, tier); }, 640);
      }
      else if (tier.shake) stage.animate([{transform:"none"},{transform:"translate(-7px,3px)"},{transform:"translate(6px,-4px)"},{transform:"translate(-4px,-3px)"},{transform:"translate(3px,4px)"},{transform:"none"}], {duration:380, easing:"linear"});
      if (tier.rays) {
        A(rays, [{opacity:0}, {opacity:tier.rays}], {duration:500});
        rays.animate([{transform:C0 + " rotate(0deg)"}, {transform:C0 + " rotate(360deg)"}], {duration:18000, iterations:Infinity});
      }
      spawnParticles(parts, tier, shiny);
      if (tier.parts > 30) setTimeout(() => { if (!fx.hidden) spawnParticles(parts, tier); }, 320);
      if (shiny) {
        SFX.shiny();
        rainbowRings(stage, C0);
        starShower(shower, 70);
        [560, 820].forEach(d => setTimeout(() => { if (!fx.hidden) spawnParticles(parts, tier, d === 560); }, d));
        setTimeout(() => { if (!fx.hidden) starShower(shower, 40); }, 1300);
      }
      await wait(150);
      await A(color, [{clipPath:"circle(0% at 50% 50%)"}, {clipPath:"circle(80% at 50% 50%)"}], {duration:640, easing:"cubic-bezier(.3,.7,.2,1)"}).finished;
      shine.classList.add("go");
      A(card, [{transform:"scale(1)"}, {transform:"scale(1.07)"}, {transform:"scale(1)"}], {duration:420, easing:"ease-out"});
    }
  }
  // resting state: card in full color, caption shown
  orb.getAnimations().forEach(a => a.cancel()); orb.style.opacity = 0;
  color.getAnimations().forEach(a => a.cancel()); color.style.clipPath = "none";
  dots.forEach(d => d.classList.add("on"));
  if (reduceMotion || skip) {
    card.getAnimations().forEach(a => a.cancel());
    if (tier.rays && !rays.getAnimations().length) rays.style.opacity = tier.rays * .7;
    if (giant) { aura.getAnimations().forEach(a => a.cancel()); aura.style.opacity = .55; }
  }
  if (giant) SFX.gFanfare(fxCat(p)); else SFX.fanfare(fxCat(p));
  if (shiny && !reduceMotion) { for (let i = 0; i < 6; i++) glint(glints); glintTimer = setInterval(() => { glint(glints); if (Math.random() < .5) glint(glints); }, 160); }
  const q = reduceMotion;
  if (tier.label) A(tierEl, [{opacity:0, transform:"translateY(6px)"}, {opacity:1, transform:"none"}], {duration:q ? 1 : 300});
  A(get, [{opacity:0, transform:"scale(.4)"}, {opacity:1, transform:"scale(1.12)", offset:.6}, {opacity:1, transform:"scale(1)"}], {duration:q ? 1 : 440, easing:"ease-out"});
  A(nm, [{opacity:0, transform:"translateY(8px)"}, {opacity:1, transform:"none"}], {duration:q ? 1 : 300, delay:q ? 0 : 140});
  A(sub, [{opacity:0}, {opacity:1}], {duration:q ? 1 : 300, delay:q ? 0 : 240});
  A(hint, [{opacity:0}, {opacity:1}], {duration:300, delay:q ? 0 : 700});
  fx.removeEventListener("click", onSkip);
  await wait(250);
  await new Promise(res => {
    let done = false;
    const finish = () => { if (done) return; done = true; fx.removeEventListener("click", finish); document.removeEventListener("keydown", onKey); clearTimeout(t); res(); };
    const onKey = e => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    fx.addEventListener("click", finish);
    document.addEventListener("keydown", onKey);
    const t = setTimeout(finish, 3200);
  });
  clearInterval(glintTimer);
  await A(fx, [{opacity:1}, {opacity:0}], {duration:200}).finished;
  fx.hidden = true;
  shower.innerHTML = ""; glints.innerHTML = ""; stage.querySelectorAll(".fx-ring").forEach(r => r.remove());
  fx.getAnimations({subtree:true}).forEach(a => a.cancel());
  fxBusy = false;
}
/* ---------- set complete ---------- */
function confetti(cv, stopped){
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const ctx = cv.getContext("2d"); if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = ["#FFD45A","#3BBCE6","#FF8FB8","#7CE0A3","#B48CFF","#FFFFFF"];
  const ps = Array.from({length:170}, () => ({
    x:Math.random() * W, y:-20 - Math.random() * H * .7, w:5 + Math.random() * 6, h:8 + Math.random() * 9,
    vx:-1.3 + Math.random() * 2.6, vy:1.8 + Math.random() * 3.2, r:Math.random() * 6.28, vr:-.2 + Math.random() * .4, c:cols[Math.floor(Math.random() * cols.length)]
  }));
  const start = performance.now();
  function frame(now){
    ctx.clearRect(0, 0, W, H);
    let alive = false;
    for (const p of ps) {
      p.x += p.vx + Math.sin((now + p.r * 400) / 300) * .6; p.y += p.vy; p.vy += .025; p.r += p.vr;
      if (p.y < H + 20) alive = true;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, Math.max(1, p.h * Math.abs(Math.cos(p.r * 1.3))));
      ctx.restore();
    }
    if (alive && !stopped() && now - start < 7000) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
}
let celeBusy = false;
async function celebrate(s){
  if (celeBusy) return;
  celeBusy = true;
  const el = $("#cele");
  $(".cele-set", el).textContent = s.name;
  $(".cele-sub", el).textContent = `${stats(s.key).total}しゅるい ぜんぶゲット！`;
  el.hidden = false;
  SFX.complete();
  el.animate([{opacity:0}, {opacity:1}], {duration:200, fill:"forwards"});
  $(".cele-big", el).animate([{transform:"scale(.3)", opacity:0}, {transform:"scale(1.15)", opacity:1, offset:.6}, {transform:"scale(1)", opacity:1}], {duration:reduceMotion ? 1 : 620, easing:"ease-out", fill:"forwards"});
  let stop = false;
  if (!reduceMotion) confetti($("#cele-c"), () => stop);
  await wait(300);
  await new Promise(res => {
    let done = false;
    const fin = () => { if (done) return; done = true; el.removeEventListener("click", fin); document.removeEventListener("keydown", onKey); clearTimeout(t); res(); };
    const onKey = e => { if (e.key === "Escape" || e.key === "Enter") fin(); };
    el.addEventListener("click", fin); document.addEventListener("keydown", onKey);
    const t = setTimeout(fin, 5500);
  });
  stop = true;
  await el.animate([{opacity:1}, {opacity:0}], {duration:250, fill:"forwards"}).finished;
  el.hidden = true;
  el.getAnimations({subtree:true}).forEach(a => a.cancel());
  celeBusy = false;
}
/* ---------- wiring ---------- */
$("#rates").open = ui.rates;
$("#rates").addEventListener("toggle", () => { ui.rates = $("#rates").open; saveUI(); });
$("#rate-grid").addEventListener("click", e => {
  const b = e.target.closest("[data-rate-set]"); if (!b) return;
  const tab = document.getElementById("tab-" + b.dataset.rateSet); if (!tab) return;
  tab.click();
  const top = $("#main").getBoundingClientRect().top + window.scrollY - $(".tabs").offsetHeight - 8;
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({top, behavior:calm ? "auto" : "smooth"});
});
$("#tabs").addEventListener("click", e => {
  const b = e.target.closest(".tab"); if (!b) return;
  ui.set = b.dataset.set; ui.q = ""; $("#q").value = "";
  saveUI();
  try { history.replaceState(null, "", "#" + ui.set); } catch(err){}
  render();
  b.scrollIntoView({block:"nearest", inline:"nearest"});
  const top = $("#main").getBoundingClientRect().top + window.scrollY - $(".tabs").offsetHeight;
  if (window.scrollY > top) window.scrollTo({top, behavior:"auto"});
});
$("#main").addEventListener("click", e => {
  SFX.unlock();
  const pick = e.target.closest(".pick");
  if (pick) {
    const id = pick.dataset.id;
    if (longPressed) { longPressed = false; return; }
    if (ui.mode === "get") { if (ui.sel.has(id)) ui.sel.delete(id); else ui.sel.add(id); SFX.tick(); render(); }
    else openDetail(id);
    return;
  }
  const f = e.target.closest("[data-filter]");
  if (f) { ui.filter = f.dataset.filter; saveUI(); render(); return; }
  const m = e.target.closest("[data-mode]");
  if (m) { ui.mode = m.dataset.mode; if (ui.mode !== "get") ui.sel.clear(); render(); const b = document.querySelector(`#main [data-mode="${ui.mode}"]`); if (b) b.focus({preventScroll:true}); return; }
  const add = e.target.closest("[data-add]");
  if (add) { openAdd(add.dataset.add); return; }
});
// long press on a pick: open its details (to change counts) whatever the tap mode is
let longPressed = false, lpTimer = 0, lpStart = null;
$("#main").addEventListener("pointerdown", e => {
  const pick = e.target.closest(".pick"); if (!pick) return;
  longPressed = false; lpStart = {x:e.clientX, y:e.clientY};
  clearTimeout(lpTimer);
  lpTimer = setTimeout(() => { longPressed = true; if (navigator.vibrate) try { navigator.vibrate(12); } catch(err){} openDetail(pick.dataset.id); }, 520);
});
for (const t of ["pointerup", "pointercancel", "pointerleave"]) $("#main").addEventListener(t, () => clearTimeout(lpTimer));
$("#main").addEventListener("pointermove", e => { if (lpStart && Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > 10) clearTimeout(lpTimer); });
$("#main").addEventListener("contextmenu", e => { if (e.target.closest(".pick")) e.preventDefault(); });
$("#selbar").addEventListener("click", e => {
  const b = e.target.closest("[data-sel]"); if (!b) return;
  SFX.unlock();
  if (b.dataset.sel === "clear") { ui.sel.clear(); render(); }
  else if (b.dataset.sel === "go") batchGet();
});
$("#q").addEventListener("input", e => { ui.q = e.target.value; render(); });
scrim.addEventListener("click", closeSheet);
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || !$("#fx").hidden || !$("#cele").hidden) return;
  if (!sheet.hidden) closeSheet();
});
// hold − / + to keep counting
let holdTimer = 0, holdFired = false;
sheet.addEventListener("pointerdown", e => {
  const b = e.target.closest('[data-act="plus"],[data-act="minus"]'); if (!b) return;
  holdFired = false;
  const id = ui.sheetId, k = b.dataset.who, d = b.dataset.act === "plus" ? 1 : -1;
  let step = 0;
  const tick = () => {
    const c = pc(id, k);
    if (d < 0 && (c <= 0 || cnt(id) <= 1)) return;
    holdFired = true; setPC(id, k, c + d); SFX.tick();
    step++; holdTimer = setTimeout(tick, step < 6 ? 140 : 70);
  };
  clearTimeout(holdTimer); holdTimer = setTimeout(tick, 450);
});
for (const t of ["pointerup", "pointercancel", "pointerleave"]) sheet.addEventListener(t, () => clearTimeout(holdTimer));
// tap the number to type it
function editCount(o, id, k){
  if (!o || o.tagName !== "OUTPUT") return;
  const inp = document.createElement("input");
  inp.type = "number"; inp.inputMode = "numeric"; inp.min = "0"; inp.max = "999"; inp.className = "cnt-in";
  inp.value = pc(id, k); inp.setAttribute("aria-label", PNAME[k] + "のまい数");
  o.replaceWith(inp); inp.focus(); inp.select();
  let done = false;
  const commitIn = () => {
    if (done) return; done = true;
    const v = Math.max(0, Math.min(999, parseInt(inp.value, 10) || 0));
    const out = document.createElement("output"); out.setAttribute("aria-live", "polite"); out.dataset.act = "count-edit"; out.dataset.who = k; out.title = "タップで数を入力"; out.textContent = pc(id, k);
    if (inp.isConnected) inp.replaceWith(out);
    if (v === pc(id, k)) return;
    const other = PEOPLE.filter(P => P.k !== k).reduce((t, P) => t + pc(id, P.k), 0);
    if (v === 0 && !other) { refreshDetail("reset"); return; }
    setPC(id, k, v);
  };
  inp.addEventListener("blur", commitIn);
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); inp.blur(); } else if (e.key === "Escape") { inp.value = pc(id, k); inp.blur(); } });
}
sheet.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act;
  SFX.unlock();
  if (act === "close") { closeSheet(); return; }
  if (act === "im-yes") { if (incoming) { store.replaceAll(incoming); incoming = null; closeSheet(); render(); toast("バックアップを読みこみました"); } return; }
  if (act.indexOf("pp-") === 0) { ppAct(act, b); return; }
  const id = ui.sheetId; const p = id && findPick(id); if (!p) return;
  if (act === "get") { const who = b.dataset.who || ui.who; ui.who = who; saveUI(); closeSheet(); setTimeout(() => doGet(p, who), 120); }
  else if (act === "plus") { if (!holdFired) setPC(id, b.dataset.who, pc(id, b.dataset.who) + 1); }
  else if (act === "count-edit") editCount(b, id, b.dataset.who);
  else if (act === "minus") { if (holdFired) return; const k = b.dataset.who, c = pc(id, k); if (!c) return; if (cnt(id) <= 1) refreshDetail("reset"); else setPC(id, k, c - 1); }
  else if (act === "reset") refreshDetail("reset");
  else if (act === "reset-yes") { store.setCounts(PEOPLE.map(P => ({who:P.k, id, count:0}))); render(); refreshDetail(); toast(`「${p.name}」を まだもってない に戻しました`); }
  else if (act === "delete") refreshDetail("delete");
  else if (act === "delete-yes") deleteCustom(id);
  else if (act === "cancel") refreshDetail();
  else if (act === "orient") {
    const want = b.dataset.v === "t";
    store.setOrient(id, want === defaultTall(p) ? "" : want ? "t" : "w"); render(); refreshDetail();
  }
});
sheet.addEventListener("input", e => {
  if (pp && e.target.id && e.target.id.indexOf("pp-name-") === 0) { pp[e.target.id.slice(8)].name = e.target.value; return; }
});
sheet.addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target; if (form.id !== "add-form") return;
  const name = $("#add-name").value.trim(); if (!name) { $("#add-name").focus(); return; }
  const key = form.dataset.set;
  store.addCustom({id:"c" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), set:key, kind:$("#add-cat").value, no:$("#add-no").value.trim(), name});
  closeSheet();
  ui.q = ""; $("#q").value = ""; ui.set = key; if (ui.filter === "have") ui.filter = "all";
  render();
  toast(`「${name}」を追加しました`);
});

const SND_ON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"></path><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.8a7.5 7.5 0 0 1 0 10.4"></path></svg>`;
const SND_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"></path><path d="M16 9.5l5 5M21 9.5l-5 5"></path></svg>`;
function paintSnd(){ const b = $("#snd"); b.setAttribute("aria-pressed", String(ui.sound)); b.setAttribute("aria-label", ui.sound ? "効果音をオフにする" : "効果音をオンにする"); b.innerHTML = (ui.sound ? SND_ON : SND_OFF) + `<span>${ui.sound ? "音あり" : "音なし"}</span>`; }
SFX.on = ui.sound;
$("#people").addEventListener("click", e => {
  if (e.target.closest("[data-pp-edit]")) { openPeopleEdit(); return; }
  const b = e.target.closest("[data-who-set]"); if (!b) return; ui.who = b.dataset.whoSet; saveUI(); render();
});
$("#snd").addEventListener("click", () => { ui.sound = !ui.sound; SFX.on = ui.sound; saveUI(); paintSnd(); if (ui.sound) { SFX.unlock(); SFX.pop("S"); } });
paintSnd();

renderStatus();
$("#backup-out").addEventListener("click", exportFile);
$("#backup-in").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) importFile(f); });
initPhoto({$, esc, kata, sheet, openSheet, closeSheet, toast, findPick, allPicks:() => SETS.flatMap(s => picksOf(s.key)), faceInner, bodyCls, ui, PNAME, PEOPLE, pc, getMany});
let share = {paint(){}};
function gotByPartner(list){ // 相手（または別の画面）で増えたピックを知らせる
  list.slice(0, 40).forEach(g => flashTile(g.id));
  const p = findPick(list[0].id); if (p && !fxBusy) toast(`${PNAME[list[0].who]}が ${p.name}${list.length > 1 ? ` など${list.length}まい` : ""}を ゲット！`, 3500);
}
async function start(){
  try { await loadPicks(); } catch(e) { console.error(e); $("#status").textContent = "ピックの一覧を読みこめませんでした。ページを開きなおしてね。"; return; }
  try { await store.load({onChange(){ render(); if (ui.sheetId) refreshDetail(); }, onRemote:gotByPartner, onStatus(s){ share.paint(); if (s === "out") toast("共有がはずれました。もう一度コードを入れてね", 4500); }, onError(){ toast("保存できませんでした。空き容量やプライベートブラウズを確認してね", 4500); }}); }
  catch(e) { console.error(e); toast("前の記録を読みこめませんでした", 4500); }
  buildTabs(); render(); renderStatus();
  share = initShare({$, esc, sheet, openSheet, closeSheet, toast, PEOPLE, kinds:k => new Set(SETS.flatMap(s => picksOf(s.key)).filter(p => pc(p.id, k) > 0)).size + "しゅるい"});
  document.getElementById("tab-" + ui.set).scrollIntoView({block:"nearest", inline:"center"});
  window.scrollTo(0, 0);
}
start();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
