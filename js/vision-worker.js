/* 見分けの計算は重いので、画面が止まらないように別の場所で動かす */
import {loadModel, findPicks, findAt} from "./vision.js";
let model = null;
onmessage = async ({data:{job, kind, img, x, y, L}}) => {
  try {
    if (!model) { const r = await fetch(new URL("../pick-vision.bin", import.meta.url)); if (!r.ok) throw new Error("model " + r.status); model = loadModel(await r.arrayBuffer()); }
    postMessage({job, ok:true, result:kind === "at" ? findAt(model, img, x, y, L) : findPicks(model, img)});
  } catch(e) { postMessage({job, ok:false, error:String(e)}); }
};
