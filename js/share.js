/* 「2人で共有」の画面 */
import {sync} from "./sync.js";
const WHY = {bad_code:"コードがちがうか、もう使われたか、期限が切れています", too_many_devices:"つなげる台数がいっぱいです"};
export function initShare({$, esc, sheet, openSheet, closeSheet, toast, PEOPLE, kinds}){
  const btn = $("#share-btn"); if (!sync.ready) return {paint(){}};
  btn.hidden = false; let self = "a", busy = false, code = null;
  const say = e => toast(WHY[Object.keys(WHY).find(k => e.message.includes(k))] || "つながりませんでした。電波をたしかめて、もう一度ためしてね", 4000);
  const line = () => sync.status === "ok" ? "共有中。相手のゲットは数秒でとどきます。" : sync.status === "wait" ? "いま つながっていません。つながったら自動で送ります。" : "つないでいます…";
  const paint = () => { btn.innerHTML = `<i class="${sync.on ? sync.status : ""}" aria-hidden="true"></i>${sync.on ? (sync.status === "wait" ? "共有（電波まち）" : "2人で共有中") : "2人で共有する"}`; const l = sheet.querySelector("#share-line"); if (l) l.textContent = line(); };
  function html(typed = ""){
    const head = `<div class="grab" aria-hidden="true"></div><div class="stack shs"><h3 class="plain">2人で共有</h3>`, off = busy ? " disabled" : "";
    if (!sync.on) return head + `<label class="field" for="sh-code">共有コード<input id="sh-code" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX" maxlength="20" value="${esc(typed)}"></label>
      <div class="field">この図鑑で、自分の記録はどっち？<div class="seg" role="group">${PEOPLE.map(P => `<button type="button" data-sh="self" data-who="${P.k}" aria-pressed="${self === P.k}">${esc(P.name)}（${kinds(P.k)}）</button>`).join("")}</div></div>
      <p class="note">今までの記録は消えません。2台の記録を合わせます。同じピックは、多いほうの枚数になります。</p>
      <div class="row2"><button type="button" class="btn primary" data-sh="join"${off}>${busy ? "つないでいます…" : "つなぐ"}</button><button type="button" class="btn" data-act="close">やめる</button></div></div>`;
    return head + `<p id="share-line">${line()}</p>${code ? `<div class="sh-code"><small>${code.mine ? "自分の別の画面" : "相手"}で入れるコード</small><b>${esc(code.text)}</b><small>1回だけ使えて、1日で切れます</small></div>` : ""}
      <button type="button" class="btn" data-sh="invite"${off}>相手のコードを出す</button><button type="button" class="btn" data-sh="invite" data-mine="1"${off}>自分の別の画面のコードを出す</button>
      <p class="note">名前と色、追加したピックも共有されます。JSONを読みこむと、相手の画面の記録も入れかわります。</p>
      <div class="row2"><button type="button" class="btn danger" data-sh="leave"${off}>共有をやめる</button><button type="button" class="btn" data-act="close">とじる</button></div></div>`;
  }
  const draw = typed => { if (sheet.querySelector(".shs")) sheet.innerHTML = html(typed); };
  btn.addEventListener("click", () => { code = null; openSheet(html()); });
  sheet.addEventListener("click", async e => {
    const b = e.target.closest("[data-sh]"); if (!b || busy) return;
    const act = b.dataset.sh, typed = (sheet.querySelector("#sh-code") || {}).value || "";
    if (act === "self") { self = b.dataset.who; draw(typed); return; }
    if (act === "leave" && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = "ほんとうにやめる"; return; }
    if (act === "join" && !typed.trim()) { toast("共有コードを入れてね"); return; }
    busy = true; if (act !== "leave") draw(typed);
    try {
      if (act === "join") { await sync.join(typed, self); toast("つながりました！"); }
      else if (act === "invite") code = {mine:!!b.dataset.mine, text:await sync.invite(!!b.dataset.mine)};
      else if (act === "leave") { await sync.leave(); closeSheet(); toast("共有をやめました。この端末の記録はのこっています", 3500); }
    } catch(err) { console.warn(err.message); say(err); }
    busy = false; draw(typed); paint();
  });
  paint(); return {paint};
}
