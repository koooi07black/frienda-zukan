/* 写真でゲット: 写真をえらぶ → ピックを見つける → たしかめる → まとめてゲット。写真は保存も送信もしない */
const SIZE = 800, SHOW = .66;
let worker = null, job = 0; const waiting = new Map();
function ask(msg){
  if (!worker) {
    worker = new Worker(new URL("./vision-worker.js", import.meta.url), {type:"module"});
    worker.onmessage = ({data}) => { const w = waiting.get(data.job); waiting.delete(data.job); if (w) data.ok ? w[0](data.result) : w[1](new Error(data.error)); };
    worker.onerror = e => { for (const w of waiting.values()) w[1](new Error(e.message || "worker")); waiting.clear(); worker = null; };
  }
  return new Promise((ok, ng) => { waiting.set(++job, [ok, ng]); worker.postMessage({...msg, job}); });
}
async function readPhoto(file){
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, SIZE / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext("2d", {willReadFrequently:true}); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
    return {canvas:c, url:c.toDataURL("image/jpeg", .82), img:{d:g.getImageData(0, 0, c.width, c.height).data, w:c.width, h:c.height}};
  } finally { URL.revokeObjectURL(url); }
}
function cut(ph, f){ // 写真から、そのピックだけを切り出して見せる
  const PR = 629 / 389, c = document.createElement("canvas"), W = 168, H = Math.round(W / PR); c.width = f.tall ? H : W; c.height = f.tall ? W : H;
  const g = c.getContext("2d"), k = W / f.L; g.translate(c.width / 2, c.height / 2); g.rotate(-f.angle); g.scale(k, k); g.translate(-f.x, -f.y); g.drawImage(ph.canvas, 0, 0);
  return c.toDataURL("image/jpeg", .8);
}
export function initPhoto({$, esc, kata, sheet, openSheet, closeSheet, toast, findPick, allPicks, faceInner, bodyCls, ui, PNAME, PEOPLE, pc, getMany}){
  let run = 0, photos = [], rows = [], who = "a", openRow = -1, busy = "";
  const card = p => `<span class="pick owned ph-card"><span class="${bodyCls(p)}">${faceInner(p)}</span></span>`;
  const setName = p => p.no || (p.pe ? "ポケエネ" + p.pe : "");
  function rowHTML(r, i){
    const p = r.id && findPick(r.id), n = p ? pc(p.id, who) : 0;
    let h = `<li class="ph-row${r.on ? " on" : ""}" data-row="${i}"><button type="button" class="ph-check" data-ph="toggle" role="checkbox" aria-checked="${r.on}" aria-label="${esc((i + 1) + "ばん " + (p ? p.name : ""))}を登録する">${r.on ? "✓" : ""}</button><span class="ph-cut"><img src="${r.cut}" alt="写真の${i + 1}ばん"><b>${i + 1}</b></span><span class="ph-arrow" aria-hidden="true">→</span>${p ? card(p) : `<span class="ph-none">？</span>`}<span class="ph-name"><b>${p ? esc(p.name) : "わからない"}</b><small>${p ? esc(setName(p)) : ""}${!r.sure && !r.fixed ? `<em>たぶん</em>` : ""}${n ? `<br>もう${n}まい もってる` : ""}</small></span><button type="button" class="mini-btn" data-ph="edit" aria-expanded="${openRow === i}">ちがう</button></li>`;
    if (openRow === i) h += `<li class="ph-fix"><p class="note">どのピック？</p><div class="ph-cands">${r.cands.map(c => findPick(c.id)).filter(Boolean).map(candHTML).join("")}</div><label class="field" for="ph-q">名前や番号でさがす<input id="ph-q" type="search" autocomplete="off" placeholder="れい：ピカチュウ、3-2-007"></label><div class="ph-cands" id="ph-found"></div></li>`;
    return h;
  }
  const candHTML = p => `<button type="button" class="ph-cand" data-ph="choose" data-id="${esc(p.id)}">${card(p)}<small>${esc(p.name)}<br>${esc(setName(p))}</small></button>`;
  function draw(){
    const on = rows.filter(r => r.on && r.id).length, top = sheet.scrollTop;
    const pics = photos.map((ph, k) => `<div class="ph-photo" data-photo="${k}"><img src="${ph.url}" alt="とった写真"><span class="ph-marks">${rows.map((r, i) => r.photo !== k ? "" : `<i class="${r.on ? "on" : ""}" style="left:${(r.f.x / ph.img.w * 100).toFixed(2)}%;top:${(r.f.y / ph.img.h * 100).toFixed(2)}%;width:${((r.f.tall ? r.f.L * 389 / 629 : r.f.L) / ph.img.w * 100).toFixed(2)}%;height:${((r.f.tall ? r.f.L : r.f.L * 389 / 629) / ph.img.h * 100).toFixed(2)}%;transform:translate(-50%,-50%) rotate(${r.f.angle.toFixed(3)}rad)"><b>${i + 1}</b></i>`).join("")}</span></div>`).join("");
    const html = `<div class="grab" aria-hidden="true"></div><div class="stack phs"><h3 class="plain">写真でゲット</h3>
      <div class="seg ph-who" role="group" aria-label="だれのピック？">${PEOPLE.map(P => `<button type="button" data-ph="who" data-who="${P.k}" aria-pressed="${who === P.k}">${esc(P.name)}</button>`).join("")}</div>
      ${pics}${busy ? `<p class="ph-busy" role="status"><i class="pxball" aria-hidden="true"></i>${esc(busy)}</p>` : `<p class="note">${rows.length ? "合っているかたしかめてね。" : "ピックを見つけられませんでした。明るい所で、まっすぐ上からとってみてね。"}見つかっていないピックは、写真のその場所をタップするとしらべます。</p>`}
      ${rows.length ? `<ul class="ph-list">${rows.map(rowHTML).join("")}</ul>` : ""}
      <div class="row2"><button type="button" class="btn primary get-${who}" data-ph="go"${on && !busy ? "" : " disabled"}><small>${esc(PNAME[who])}が</small>${on}まい ゲット！</button><button type="button" class="btn" data-act="close">やめる</button></div>
      <p class="note">写真は、このスマホの中だけで見ています。保存も送信もしません。</p></div>`;
    if (sheet.hidden || !sheet.querySelector(".phs")) openSheet(html); else { sheet.innerHTML = html; sheet.scrollTop = top; }
  }
  const alive = t => t === run && sheet.querySelector(".phs") && sheet.classList.contains("show");
  const add = (k, f, force) => { const sure = f.sure; rows.push({photo:k, f, id:f.cands[0].id, cands:f.cands.slice(0, 6), sure, on:sure || !!force, cut:cut(photos[k], f)}); };
  async function start(files){
    const t = ++run; photos = []; rows = []; openRow = -1; who = ui.who; ui.sheetId = null; busy = "写真を読みこみ中…"; draw();
    await new Promise(r => setTimeout(r, 60));
    for (const [n, file] of files.entries()) {
      try {
        const ph = await readPhoto(file); if (!alive(t)) return;
        photos.push(ph); busy = "ピックをさがしています…" + (files.length > 1 ? `（${n + 1} / ${files.length}まいめ）` : ""); draw();
        const all = await ask({kind:"all", img:ph.img}); if (!alive(t)) return;
        const low = all.some(f => f.sure) ? .74 : SHOW; // はっきり見つかった写真では、あやしい候補を出さない
        let list = all.filter(f => f.score >= low); if (!list.length) list = all.slice(0, 1);
        list.sort((a, b) => Math.abs(a.y - b.y) > Math.min(a.L, b.L) * .3 ? a.y - b.y : a.x - b.x).forEach(f => add(photos.length - 1, f));
      } catch(e) { console.error(e); if (!alive(t)) return; toast("この写真は読みとれませんでした", 3200); }
    }
    busy = ""; draw();
  }
  async function probe(k, x, y){
    const t = run, ph = photos[k], same = rows.filter(r => r.photo === k && r.sure).map(r => r.f.L).sort((a, b) => a - b);
    busy = "タップした所をしらべています…"; draw();
    try {
      const f = await ask({kind:"at", img:ph.img, x, y, L:same[same.length >> 1]}); if (!alive(t)) return;
      const i = f ? rows.findIndex(r => r.photo === k && Math.hypot(r.f.x - f.x, r.f.y - f.y) < f.L * .4) : -1;
      if (!f) toast("ここにはピックが見つかりませんでした"); else if (i >= 0) { openRow = i; } else { add(k, f, f.score > .6); openRow = f.sure ? -1 : rows.length - 1; }
    } catch(e) { console.error(e); if (!alive(t)) return; toast("しらべられませんでした"); }
    busy = ""; draw();
  }
  $("#photo-in").addEventListener("change", e => { const files = [...e.target.files].slice(0, 10); e.target.value = ""; if (files.length) start(files); });
  sheet.addEventListener("input", e => {
    if (e.target.id !== "ph-q") return;
    const q = kata(e.target.value.trim());
    $("#ph-found").innerHTML = q ? allPicks().filter(p => kata(p.name).includes(q) || kata(p.no).includes(q)).slice(0, 30).map(candHTML).join("") || `<p class="note">見つかりませんでした</p>` : "";
  });
  sheet.addEventListener("click", e => {
    if (!sheet.querySelector(".phs")) return;
    const pic = e.target.closest(".ph-photo");
    if (pic && !busy) { const b = pic.getBoundingClientRect(), k = +pic.dataset.photo, ph = photos[k]; probe(k, (e.clientX - b.left) / b.width * ph.img.w, (e.clientY - b.top) / b.height * ph.img.h); return; }
    const b = e.target.closest("[data-ph]"); if (!b) return;
    const act = b.dataset.ph, li = b.closest("[data-row]"), r = li && rows[+li.dataset.row];
    if (act === "who") { who = b.dataset.who; draw(); }
    else if (act === "toggle") { r.on = !r.on && !!r.id; draw(); }
    else if (act === "edit") { openRow = openRow === +li.dataset.row ? -1 : +li.dataset.row; draw(); }
    else if (act === "choose") { const x = rows[openRow]; x.id = b.dataset.id; x.fixed = true; x.on = true; openRow = -1; draw(); }
    else if (act === "go") { const list = rows.filter(x => x.on && x.id).map(x => findPick(x.id)).filter(Boolean); if (!list.length || busy) return; run++; closeSheet(); setTimeout(() => getMany(list, who), 200); }
  });
}
