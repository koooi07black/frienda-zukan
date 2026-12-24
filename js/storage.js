/* データの読み書きは、ぜんぶこのファイルにまとめています。
   Supabase に移すときは、下の backend の read / write を置きかえてください。
   write には全体（doc）のほかに、変わったピックの行（rows）も渡します。
   rows の1行 = {who, pickId, owned, count, gotAt} なので、そのまま表に upsert できます。 */
const KEY = "frienda-zukan-data", UI_KEY = "frienda-zukan-ui";
const VERSION = 1, WHO = ["a", "b"], MAX = 999;

const backend = {
  async read(){ const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; },
  async write(doc, rows){ localStorage.setItem(KEY, JSON.stringify(doc)); },
  // ほかのタブ（Supabase ならほかの人）が書きかえたときに知らせる
  watch(fn){ addEventListener("storage", e => { if (e.key === KEY) fn(); }); }
};

const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const blank = () => ({version:VERSION, owned:{a:{}, b:{}}, orient:{}, custom:[], people:{}});
const toInt = v => Math.max(0, Math.min(MAX, Math.floor(Number(v)) || 0));
const isoDate = v => { const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(v || ""); return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : ""; };
export const todayISO = () => { const d = new Date(); return isoDate(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`); };

/* 読みこんだものを、いつもの形にそろえる（こわれた値はすてる） */
function clean(d){
  const s = blank(); d = obj(d);
  for (const w of WHO) for (const [id, r] of Object.entries(obj(obj(d.owned)[w]))) {
    const n = toInt(obj(r).count);
    if (n) s.owned[w][id] = {owned:true, count:n, gotAt:isoDate(r.gotAt)};
  }
  for (const [id, v] of Object.entries(obj(d.orient))) if (v === "t" || v === "w") s.orient[id] = v;
  if (Array.isArray(d.custom)) s.custom = d.custom.filter(c => c && c.id && c.name && c.set).map(c => ({
    id:String(c.id), set:String(c.set), kind:String(c.kind || c.cat || "N").slice(0, 1), no:String(c.no || "").slice(0, 20), name:String(c.name).slice(0, 30)
  }));
  for (const w of WHO) {
    const v = obj(obj(d.people)[w]), o = {};
    if (typeof v.name === "string" && v.name.trim()) o.name = Array.from(v.name.trim()).slice(0, 10).join("");
    if (typeof v.color === "string") o.color = v.color.slice(0, 20);
    if (o.name || o.color) s.people[w] = o;
  }
  return s;
}
/* 前作「フレンダピック図鑑」の記録（oc / got の形）も読めるようにする */
function fromOld(d, aliases){
  const owned = {a:{}, b:{}};
  for (const w of WHO) for (const [id, n] of Object.entries(obj(obj(d.oc)[w]))) owned[w][aliases[id] || id] = {count:n, gotAt:obj(d.got)[id]};
  const orient = Object.fromEntries(Object.entries(obj(d.orient)).map(([id, v]) => [aliases[id] || id, v]));
  return {owned, orient, custom:d.custom, people:d.people};
}

let doc = blank(), onError = () => {};
async function save(rows = []){
  try { await backend.write(doc, rows); return true; }
  catch(e) { console.error(e); onError(e); return false; }
}
const rowOf = (who, id) => ({who, pickId:id, ...(doc.owned[who][id] || {owned:false, count:0, gotAt:""})});

export const store = {
  /* はじめに1回よぶ。onChange はほかのタブで変わったとき、onError は保存できなかったとき */
  async load({onChange, onError:fail} = {}){
    if (fail) onError = fail;
    doc = clean(await backend.read());
    backend.watch(async () => { doc = clean(await backend.read()); if (onChange) onChange(); });
  },
  count(who, id){ const r = doc.owned[who][id]; return r ? r.count : 0; },
  gotAt(id){ return WHO.map(w => doc.owned[w][id] && doc.owned[w][id].gotAt).filter(Boolean).sort()[0] || ""; },
  gotOn(date){ return new Set(WHO.flatMap(w => Object.keys(doc.owned[w]).filter(id => doc.owned[w][id].gotAt === date))).size; },
  /* changes = [{who, id, count}]。まとめて変えて、1回だけ保存する */
  setCounts(changes){
    for (const {who, id, count} of changes) {
      const n = toInt(count), old = doc.owned[who][id];
      if (n) doc.owned[who][id] = {owned:true, count:n, gotAt:(old && old.gotAt) || todayISO()};
      else delete doc.owned[who][id];
    }
    return save(changes.map(c => rowOf(c.who, c.id)));
  },
  orient(id){ return doc.orient[id] || ""; },
  setOrient(id, v){ if (v) doc.orient[id] = v; else delete doc.orient[id]; return save(); },
  customs(){ return doc.custom; },
  addCustom(c){ doc.custom.push(c); return save(); },
  removeCustom(id){
    doc.custom = doc.custom.filter(c => c.id !== id);
    const who = WHO.filter(w => doc.owned[w][id]);
    for (const w of who) delete doc.owned[w][id];
    delete doc.orient[id];
    return save(who.map(w => rowOf(w, id)));
  },
  people(){ return doc.people; },
  setPeople(p){ doc.people = clean({people:p}).people; return save(); },

  /* ---- バックアップ ---- */
  exportJSON(){ return JSON.stringify({app:"frienda-zukan", exportedAt:new Date().toISOString(), ...doc}, null, 1); },
  /* 中身をたしかめるだけ。使えないファイルなら null */
  parseBackup(text, aliases = {}){
    try { const d = JSON.parse(text); if (obj(d).owned) return clean(d); if (obj(d).oc) return clean(fromOld(d, aliases)); } catch(e){}
    return null;
  },
  replaceAll(next){
    const before = doc; doc = clean(next);
    return save(WHO.flatMap(w => [...new Set([...Object.keys(before.owned[w]), ...Object.keys(doc.owned[w])])].map(id => rowOf(w, id))));
  },

  /* ---- 画面の設定（この端末だけ） ---- */
  loadUI(){ try { return obj(JSON.parse(localStorage.getItem(UI_KEY) || "{}")); } catch(e) { return {}; } },
  saveUI(v){ try { localStorage.setItem(UI_KEY, JSON.stringify(v)); } catch(e){} }
};
