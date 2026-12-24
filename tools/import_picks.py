"""公式ページのHTMLから ID・名前・レア度・弾・imageUrl をぬき出して picks.json に入れる。

  python tools/import_picks.py page.html            ためすだけ（書きこまない）
  python tools/import_picks.py page.html --write    picks.json に書きこむ

画像はダウンロードしない。URL だけを記録する。
  --base URL   ページのURL（HTMLの一部だけを貼ったときに指定）
  --set KEY    弾（s1〜s5, bt1〜bt5, xt1〜, wonder, special）。番号からわかるときは不要
"""
import argparse, json, pathlib, re, sys
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import quote, unquote, urljoin

ROOT = pathlib.Path(__file__).resolve().parent.parent
KINDS = [("スーパートレジャー", "S"), ("レガシー", "L"), ("ワンダー", "W"), ("パラレルアート", "A"), ("いろちがい", "C"),
         ("スペシャル", "P"), ("★2", "N"), ("トレジャー", "T")]
RARITY = {"S": "★5", "T": "★4", "E": "★4", "N": "★2・★3", "A": "★2・★3", "C": "いろちがい", "L": "★5", "W": "★5", "P": "スペシャル"}


class Page(HTMLParser):
    """ピック一覧の <a data-img> の中にある <img> を、直前の見出しといっしょに集める"""
    def __init__(self):
        super().__init__()
        self.url, self.head, self.in_h, self.in_a, self.items = "", "", False, False, []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("property") == "og:url": self.url = a.get("content") or ""
        elif tag == "link" and a.get("rel") == "canonical": self.url = self.url or a.get("href") or ""
        elif tag in ("h2", "h3", "h4"): self.in_h, self.head = True, ""
        elif tag == "a": self.in_a = "data-img" in a or a.get("data-modal") == "friendapick"
        elif tag == "img" and self.in_a:
            src = a.get("src") or a.get("data-src")
            if src: self.items.append({"src": src, "name": (a.get("alt") or "").strip(), "w": a.get("width"), "h": a.get("height"), "head": self.head})

    def handle_endtag(self, tag):
        if tag in ("h2", "h3", "h4"): self.in_h = False
        elif tag == "a": self.in_a = False

    def handle_data(self, d):
        if self.in_h: self.head += d.strip()


def stem(url):
    return re.sub(r"(_kira|_thumb|_sp|@2x)+(-\w{8})?$", "", unquote(url).rsplit("/", 1)[-1].rsplit(".", 1)[0])


def set_of(pid, page_url, forced):
    if forced: return forced
    if "/wonder" in page_url or "-W" in pid: return "wonder"
    if "/special" in page_url: return "special"
    m = re.match(r"([123])-(\d+)-", pid)
    return {"1": "s", "2": "bt", "3": "xt"}[m[1]] + m[2] if m else ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("html"); ap.add_argument("--write", action="store_true"); ap.add_argument("--base", default=""); ap.add_argument("--set", default="")
    o = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    page = Page(); page.feed(pathlib.Path(o.html).read_text(encoding="utf-8"))
    base = o.base or page.url or "https://pokemonfrienda.com/new/"
    file = ROOT / "picks.json"
    picks = json.loads(file.read_text(encoding="utf-8")); by_id = {p["id"]: p for p in picks}
    by_img = {stem(p["imageUrl"]): p for p in picks if p["set"] == "special" and p["imageUrl"]}  # スペシャルは番号がないので画像の名前で見分ける
    done, added, changed, unsure = 0, [], [], []
    for it in page.items:
        url = urljoin(base, quote(unquote(it["src"]), safe="/:?=&%"))
        if not url.startswith("https://"): unsure.append((it["name"], "URLが https ではない")); continue
        pid = stem(url)
        if pid.startswith("btn_"): continue  # ピックではないボタン画像
        s = set_of(pid, base, o.set)
        kind = next((k for word, k in KINDS if word in it["head"]), "")
        if kind == "T" and s.startswith("xt"): kind = "E"
        p = by_img.get(pid) if s == "special" else by_id.get(pid)
        if p is None and s != "special":  # 番号で見つからなければ、同じ弾・同じ種類で名前が1つだけ合うものをさがす
            same = [q for q in picks if q["set"] == s and q["name"] == it["name"] and (not kind or q["kind"] == kind)]
            if len(same) == 1: p = same[0]
            elif same: unsure.append((pid, it["name"], f"同じ名前が{len(same)}件")); continue
        if p is None:
            if not (s and kind and it["name"]): unsure.append((pid, it["name"], "弾か種類がわからない")); continue
            p = {"id": pid, "name": it["name"], "rarity": RARITY[kind], "set": s, "imageUrl": "", "kind": kind, "no": "" if s == "special" else pid}
            at = max((i for i, q in enumerate(picks) if q["set"] == s), default=len(picks) - 1)
            picks.insert(at + 1, p); by_id[pid] = p; added.append((pid, it["name"]))
        if it["name"] and p["name"] != it["name"] and not re.fullmatch("メガ" + re.escape(it["name"]) + "[XY]?", p["name"]): changed.append((p["id"], p["name"], it["name"])); p["name"] = it["name"]
        p["imageUrl"] = url
        if "shape" not in p and (it["w"] or "").isdigit() and (it["h"] or "").isdigit(): p["shape"] = "t" if int(it["h"]) > int(it["w"]) else "w"
        done += 1
    print(f"画像URL {done}件 / 新しいピック {len(added)}件 / 名前の変更 {len(changed)}件 / 判断できない {len(unsure)}件")
    for t, l in (("新規", added), ("名前", changed), ("要確認", unsure)):
        for x in l: print(" ", t, *x)
    c = Counter(p["set"] for p in picks if p["imageUrl"]); print("画像がある弾:", dict(c))
    if o.write:
        file.write_text("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in picks) + "\n]\n", encoding="utf-8", newline="\n"); print("picks.json に書きこみました")
    else: print("ためしただけです。書きこむには --write をつけてください")


main()
