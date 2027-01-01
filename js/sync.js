/* 2人の記録をそろえる。数秒ごとに「自分が変えた所を送る・相手が変えた所をもらう」をくりかえす。
   前にそろえたときの中身（shadow）とくらべるので、電波がない間の変更も、つながったときに送られる */
import {SUPABASE_URL as URL_, SUPABASE_KEY as KEY_} from "./config.js";
const SKEY = "frienda-zukan-sync", EVERY = 3000;
let st = null, hooks = null, timer = 0, running = false, again = false, fails = 0, status = "", lastOK = 0;
const load = () => { try { return JSON.parse(localStorage.getItem(SKEY)); } catch(e) { return null; } };
const keep = () => st ? localStorage.setItem(SKEY, JSON.stringify(st)) : localStorage.removeItem(SKEY);
async function rpc(name, body){
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000);
  try {
    const r = await fetch(`${URL_}/rest/v1/rpc/frienda_${name}`, {method:"POST", headers:{apikey:KEY_, "content-type":"application/json"}, body:JSON.stringify(body), signal:stop.signal});
    const text = await r.text(), v = text ? JSON.parse(text) : null;
    if (!r.ok) throw new Error((v && v.message) || "http " + r.status);
    return v;
  } finally { clearTimeout(t); }
}
/* サーバーでは人を 1 / 2 で持つ。この端末の a / b とは flip で行き来する */
const slotOf = w => (w === "a") === !st.flip ? "1" : "2", whoOf = s => (s === "1") === !st.flip ? "a" : "b";
function flat(doc){
  const m = {};
  for (const w of ["a", "b"]) {
    for (const [id, r] of Object.entries(doc.owned[w])) m[`own ${slotOf(w)}:${id}`] = `${r.count}|${r.gotAt}`;
    const p = {...doc.people[w]}; if (p.name === "わたし" || p.name === "あいて") delete p.name; // 見る人で変わる呼び名は送らない
    if (p.name || p.color) m[`people ${slotOf(w)}`] = JSON.stringify({name:p.name, color:p.color});
  }
  for (const [id, v] of Object.entries(doc.orient)) m[`orient ${id}`] = v;
  for (const c of doc.custom) m[`custom ${c.id}`] = JSON.stringify(c);
  return m;
}
function unflat(m){
  const d = {owned:{a:{}, b:{}}, people:{}, orient:{}, custom:[]};
  for (const [k, v] of Object.entries(m)) {
    const i = k.indexOf(" "), kind = k.slice(0, i), key = k.slice(i + 1);
    try {
      if (kind === "own") { const [n, at] = v.split("|"); d.owned[whoOf(key[0])][key.slice(2)] = {count:n, gotAt:at}; }
      else if (kind === "people") d.people[whoOf(key)] = JSON.parse(v);
      else if (kind === "orient") d.orient[key] = v;
      else if (kind === "custom") d.custom.push(JSON.parse(v));
    } catch(e) { console.error(e); }
  }
  return d;
}
const put = (m, rows) => { for (const [kind, key, v] of rows) { if (v === null) delete m[`${kind} ${key}`]; else m[`${kind} ${key}`] = v; } return m; };
/* はじめてつなぐとき: どちらの記録も消さない。同じピックは多いほうの枚数・早いほうの日付 */
function join(mine, theirs){
  const m = {...mine, ...theirs};
  for (const k in mine) if (k.startsWith("own ") && theirs[k]) {
    const [n, d] = mine[k].split("|"), [N, D] = theirs[k].split("|");
    m[k] = `${Math.max(n, N)}|${[d, D].filter(Boolean).sort()[0] || ""}`;
  }
  return m;
}
async function once(){
  st = load(); if (!st) return;
  // この端末の記録だけが消えていたら、「ぜんぶ消した」とは送らず、もらいなおす
  if (!hooks.exists() && Object.keys(st.shadow).length) { st.shadow = {}; st.since = 0; st.fresh = true; }
  const cur = flat(hooks.get()), rows = [], token = st.token;
  if (!st.fresh) for (const k of new Set([...Object.keys(cur), ...Object.keys(st.shadow)])) if (cur[k] !== st.shadow[k]) { const i = k.indexOf(" "); rows.push([k.slice(0, i), k.slice(i + 1), cur[k] === undefined ? null : cur[k]]); }
  const res = await rpc("sync", {p_token:token, p_since:st.since, p_rows:rows});
  const live = load(); if (!live || live.token !== token) return;
  const server = put(put({...st.shadow}, rows), res.rows), now = flat(hooks.get());
  let next = st.fresh ? join(now, server) : {...server};
  if (!st.fresh) for (const k of new Set([...Object.keys(now), ...Object.keys(cur)])) if (now[k] !== cur[k]) { if (now[k] === undefined) delete next[k]; else next[k] = now[k]; }
  const changed = [...new Set([...Object.keys(now), ...Object.keys(next)])].filter(k => now[k] !== next[k]), quiet = st.fresh;
  st.shadow = server; st.since = res.seq; const more = st.fresh; delete st.fresh;
  if (changed.length) {
    const got = quiet ? [] : changed.filter(k => k.startsWith("own ") && next[k] && parseInt(next[k]) > (parseInt(now[k]) || 0)).map(k => ({who:whoOf(k[4]), id:k.slice(6)}));
    await hooks.set(unflat(next), got);
  }
  if (rows.length || res.rows.length || more) keep();
  if (more) again = true;
}
async function tick(){
  clearTimeout(timer);
  if (running) { again = true; return; }
  if (!load()) { st = null; return; }
  running = true;
  try {
    do { again = false; if (navigator.locks) await navigator.locks.request("frienda-sync", once); else await once(); } while (again);
    fails = 0; lastOK = Date.now(); set("ok");
  } catch(e) {
    fails++; again = false;
    if (/unknown_device/.test(e.message)) { st = null; keep(); set("out"); } else { set("wait"); if (fails === 1) console.warn("sync", e.message); }
  }
  running = false;
  if (load() && !document.hidden) timer = setTimeout(tick, Math.min(EVERY * 2 ** Math.min(fails, 4), 30000));
}
function set(s){ if (s !== status) { status = s; hooks.status(s); } }
export const sync = {
  ready:!!(URL_ && KEY_),
  get on(){ return !!st; }, get status(){ return status; }, get lastOK(){ return lastOK; },
  /* hooks = {get, set(doc, got), exists, status} */
  start(h){
    hooks = h; st = load(); if (!this.ready) return;
    addEventListener("online", () => { fails = 0; tick(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { fails = 0; tick(); } });
    tick();
  },
  poke(){ if (st && this.ready) { clearTimeout(timer); timer = setTimeout(tick, 250); } },
  /* self = この端末で自分の記録をつけているほう（a / b） */
  async join(code, self){ const r = await rpc("join", {p_code:code}); st = {token:r.token, flip:(self === "a") !== (r.slot === 1), since:0, shadow:{}, fresh:true}; keep(); status = ""; await tick(); return status === "ok"; },
  invite(mine){ return rpc("invite", {p_token:st.token, p_self:mine}); },
  async leave(){ const t = st && st.token; st = null; keep(); clearTimeout(timer); status = ""; if (t) await rpc("leave", {p_token:t}).catch(() => {}); }
};
