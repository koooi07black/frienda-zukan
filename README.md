# フレンダピック図鑑

ポケモンフレンダのピックを2人で記録する、スマホ向けの非公式コレクション帳です。

## ファイル

| ファイル | 中身 |
| --- | --- |
| `index.html` / `css/style.css` / `js/app.js` | 画面 |
| `js/storage.js` | 所持データの読み書き |
| `js/sync.js` / `js/share.js` / `js/config.js` | 2人での共有（通信 / 画面 / つなぎ先） |
| `supabase/setup.sql` | 共有用のデータベースの準備 |
| `picks.json` | ピックの一覧 |
| `manifest.json` / `sw.js` / `icons/` | ホーム画面用の設定、オフライン対応 |
| `js/photo.js` / `js/vision.js` / `js/vision-worker.js` | 写真でゲット（画面 / 見分け / 裏で動かす部分） |
| `pick-vision.bin` | 見分け用の数字のデータ（画像は入っていない） |
| `tools/build_vision.py` | `pick-vision.bin` を作りなおす道具 |
| `tools/import_picks.py` | 公式ページのHTMLから `picks.json` へ取りこむ道具 |

パスはすべて相対パスなので、`https://ユーザー名.github.io/リポジトリ名/` でもそのまま動きます。

## 手元で動かす

```
python -m http.server 8000
```

http://localhost:8000 を開きます（`index.html` を直接開いても動きません）。

## picks.json

1行が1ピックです。

```json
{"id":"3-2-001","name":"アルセウス","rarity":"★5","set":"xt2","imageUrl":"https://…","kind":"S","no":"3-2-001","shape":"w"}
```

- `imageUrl`: 外部の画像URL。空か、読みこめないときは、名前とレア度の色の仮カードになります。
- `kind`: S=スーパートレジャー、T=トレジャー、E=エクストレジャー、N=★2・★3、A=パラレルアート、C=いろちがい、L=レガシー、W=ワンダー、P=スペシャル
- `shape`: `t`=たて、`w`=よこ
- `crop`: ピック以外も写っている画像で、ピックの部分だけを見せる位置です。`[中心の横, 中心のたて, 幅, かたむき（度）]` で、かたむき以外は画像全体を1とした割合です。
- `giant`: `true` なら、ダイマックス・キョダイマックス用の大きなゲット演出になります。
- `id` は所持データと結びついています。あとから変えないでください。

新しい弾は、`js/app.js` の `SETS` にも1行足します。

### 公式ページから取りこむ

```
python tools/import_picks.py page.html
python tools/import_picks.py page.html --write
```

1つ目はためすだけ、2つ目で書きこみます。画像はダウンロードせず、URLだけを記録します。

## 写真でゲット

写真の中のピックを見つけて、`picks.json` のどれかを見分けます。計算はすべてスマホの中で行い、写真は保存も送信もしません。

新しい弾を足したら、見分けデータも作りなおします。

```
python tools/build_vision.py 作業フォルダ
```

作業フォルダには公式画像を一時保存します。リポジトリの外を指定して、終わったら消してください。

## 所持データ

記録はブラウザの LocalStorage に保存しています。ブラウザのデータを消すと消えるので、画面の下の「JSONを書き出す」でバックアップしてください。iPhoneでは、ホーム画面に入れたものとSafariとで記録が別々です。

### 2人で共有

`js/sync.js` が、数秒ごとに Supabase と記録をそろえます。つなぎ先は `js/config.js` に書きます（公開してよい Publishable key だけ。secret キーは書かないこと）。

準備は、`supabase/setup.sql` を Supabase の SQL Editor で1回実行するだけです。結果に、2人の共有コードが出ます。コードを入れた端末だけが、記録を読み書きできます。

## 権利

ファンメイドの非公式ツールです。公式とは関係ありません。画像ファイルは含みません。
ピックの一覧は、公式サイトと[ポケモンフレンダ攻略WIKI](https://pokearcade.jp/)をもとにしました。
