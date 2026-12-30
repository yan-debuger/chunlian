import { 版, 大小 } from './version.js';
// 在后台线程里跑 SongNet，页面不会卡。模型拆成两块：format 看格式，write 一个字一个字写，带缓存。
import * as ort from './ort/ort.wasm.min.mjs';
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
const 库名 = 'menlian-' + 版;
let 表, 号, 看, 写, 装;

// 三十秒一个字节都没来，就当断了
const 限时 = (事, 断) => { let t; return Promise.race([事, new Promise((_, 否) => { t = setTimeout(() => { 断?.abort(); 否(new Error('网络太慢，下载停住了。再点一次会接着试')); }, 30000); })]).finally(() => clearTimeout(t)); };
async function 取(名, 报) {
  const 总 = 大小[名], 址 = new URL(`./model/${名}?v=${版}`, import.meta.url).href;
  let 库; try { 库 = await caches.open(库名); } catch { /* 隐私模式没有缓存，照样能用 */ }
  const 存货 = 库 && await 库.match(址).catch(() => null);
  if (存货) { const 块 = new Uint8Array(await 存货.arrayBuffer()); if (块.length === 总) { 报(总, true); return 块; } await 库.delete(址); }
  const 断 = new AbortController(), 应 = await 限时(fetch(址, { signal: 断.signal }), 断).catch(e => { throw e.name === 'TypeError' ? new Error('网络断了，连上再试一次') : e; });
  if (!应.ok) throw new Error('模型文件没下载下来（' + 应.status + '）');
  const 块 = new Uint8Array(总), 读 = 应.body.getReader(); let 到 = 0;
  for (;;) {
    const { done, value } = await 限时(读.read(), 断).catch(e => { throw e.name === 'TypeError' ? new Error('下到一半网络断了，连上再试一次') : e; }); if (done) break;
    if (到 + value.length > 总) throw new Error('模型文件大小不对'); 块.set(value, 到); 到 += value.length; 报(value.length, false);
  }
  if (到 !== 总) throw new Error('模型只下了一半，请再试一次');
  if (库) await 库.put(址, new Response(块, { headers: { 'Content-Type': 'application/octet-stream' } })).catch(() => {});
  return 块;
}
async function 载入(字表) {
  try { for (const k of await caches.keys()) if (k.startsWith('menlian-') && k !== 库名) await caches.delete(k); } catch { /* 没有缓存可清 */ }
  const 总 = Object.values(大小).reduce((a, b) => a + b); let 到 = 0;
  const 报 = (n, 缓) => { 到 += n; postMessage({ 类: '进度', 到, 总, 缓 }); };
  表 = { 标: 字表.标, 字: [...字表.字], 调: [...字表.调].map(Number) };
  号 = new Map([...表.标, ...表.字].map((c, i) => [c, i]));
  // 权重单独放在 .bin 里，比塞在 .onnx 里省 90 MB 左右内存
  const 开 = async 名 => ort.InferenceSession.create(await 取(名 + '.onnx', 报), { executionProviders: ['wasm'], enableCpuMemArena: false, enableMemPattern: false, externalData: [{ path: 名 + '.bin', data: await 取(名 + '.bin', 报) }] });
  看 = await 开('format'); 写 = await 开('write');
}
const 整 = (a, d) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), d);

async function 对({ 上联, 条数, 温, 禁字, 禁词, 只接, 偏爱, 不要 }) {
  const 上 = [...上联], L = 上.length, 标 = 表.标.length, n = 条数, i号 = c => 号.get(c) ?? 1;
  const 点 = 上.map(c => c === '，'), 首位 = 上.map(c => 上.indexOf(c)), 调 = 上.map(c => 点[上.indexOf(c)] ? 0 : 表.调[i号(c) - 标]);
  const 模 = [], 段 = [], 位 = [];
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < L; i++) { 模.push(点[i] ? '<c0>' : i === L - 1 ? '<c2>' : '<c1>'); 段.push(`<s${k}>`); 位.push(`<p${L - i - 1}>`); }
    for (const z of [模, 段, 位]) z.push('</s>');
  }
  const 式 = [模, 段, 位].map(z => z.map(i号)), 眼 = i号('<eoc>'), 完 = 表.标.indexOf('<eos>');
  const { mem } = await 看.run({ xs: 整(式.flatMap(z => [眼, ...z, 完]), [1, 3, 式[0].length + 2]) });
  // 上联只算一遍，再把缓存复制成 n 份
  const 头 = [表.标.indexOf('<bos>'), ...上.map(i号), i号('</s>')]; let P = 头.length;
  let o = await 写.run({ ys: 整(头, [1, P]), fmt: 整(式.flatMap(z => z.slice(0, P)), [1, 3, P]), pos: 整(头.map((_, i) => i), [P]), past: new ort.Tensor('float32', new Float32Array(0), [24, 1, 12, 0, 64]), mem });
  const 单 = o.kv.data, 份 = 单.length / 24, 多 = new Float32Array(单.length * n);
  for (let l = 0; l < 24; l++) for (let b = 0; b < n; b++) 多.set(单.subarray(l * 份, (l + 1) * 份), (l * n + b) * 份);
  let 记 = new ort.Tensor('float32', 多, [24, n, 12, P, 64]), 分表 = o.logits.data, 共用 = true;
  const V = 表.字.length, 字号 = new Map(表.字.map((c, i) => [c, i])), 禁 = new Uint8Array(V), 加 = new Float32Array(V);
  for (const c of 上联 + 禁字) if (字号.has(c)) 禁[字号.get(c)] = 1;
  for (const c of 偏爱) if (字号.has(c)) 加[字号.get(c)] = 0.5;
  const 词尾 = new Map(); for (const w of 禁词) { const e = 字号.get(w.at(-1)); if (e != null) 词尾.set(e, [...(词尾.get(e) || []), w.slice(0, -1)]); }
  const 文 = Array(n).fill(''), 选过 = Array.from({ length: n }, () => []), 分 = new Float64Array(n), 活 = Array(n).fill(true); let 待 = Array.from({ length: n }, () => []);
  for (let p = 0; p < L; p++) {
    if (点[p]) { for (let b = 0; b < n; b++) { 文[b] += '，'; 选过[b].push(-1); 待[b].push(i号('，')); } continue; }
    if (待[0].length) {
      const T = 待[0].length;
      o = await 写.run({ ys: 整(待.flat(), [n, T]), fmt: 整(Array.from({ length: n }, () => 式.flatMap(z => z.slice(P, P + T))).flat(), [n, 3, T]), pos: 整(Array.from({ length: T }, (_, i) => P + i), [T]), past: 记, mem });
      记 = o.kv; 分表 = o.logits.data; 共用 = false; P += T; 待 = 待.map(() => []);
    }
    let 句头 = p; while (句头 > 0 && !点[句头 - 1]) 句头--;
    const 尾 = p === L - 1, 要反 = !尾 && (p - 句头) % 2 === 1 && !点[p + 1] && 调[p] !== 3;
    for (let b = 0; b < n; b++) {
      const g = 共用 ? 分表 : 分表.subarray(b * V, (b + 1) * V); let 大 = -Infinity, 和 = 0;
      for (let i = 0; i < V; i++) if (g[i] > 大) 大 = g[i];
      for (let i = 0; i < V; i++) 和 += Math.exp(g[i] - 大);
      const 归 = 大 + Math.log(和), 选 = [];
      if (活[b]) for (let i = 0; i < V; i++) {
        if (禁[i] || g[i] < 大 - 14) continue;
        const t = 表.调[i];
        if (首位[p] < p ? 选过[b][首位[p]] !== i : 选过[b].includes(i)) continue;
        if (尾 && t === 2 || 要反 && t === 调[p]) continue;
        if (只接[表.字[i]] && (尾 || 点[p + 1])) continue;
        const 前 = 文[b].at(-1); if (Object.hasOwn(只接, 前) && !只接[前].includes(表.字[i])) continue;
        if (词尾.get(i)?.some(w => 文[b].endsWith(w))) continue;
        选.push([g[i] + 加[i], i, g[i] - 归]);
      }
      if (!选.length) { 活[b] = false; 文[b] += '？'; 选过[b].push(-2); 待[b].push(1); continue; }
      选.sort((a, c) => c[0] - a[0]); 选.length = Math.min(40, 选.length);
      const w = 选.map(x => Math.exp((x[0] - 选[0][0]) / 温)); let u = Math.random() * w.reduce((a, c) => a + c, 0), q = 0;
      while (q < w.length - 1 && (u -= w[q]) > 0) q++;
      文[b] += 表.字[选[q][1]]; 选过[b].push(选[q][1]); 待[b].push(选[q][1] + 标); 分[b] += 选[q][2] + 加[选[q][1]];
    }
  }
  const 出 = new Map(); 文.forEach((t, b) => 活[b] && !不要.includes(t) && 出.set(t, 分[b] / L));
  return [...出].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
let 队 = Promise.resolve();
onmessage = ({ data }) => { 队 = 队.then(async () => {
  try {
    装 ||= 载入(data.字表); await 装;
    const 生 = [...data.上联].filter(c => !号.has(c)); if (生.length) throw new Error(`“${生.join('')}”它不认识`);
    const t = performance.now(), 下联 = await 对(data); postMessage({ 类: '对好', 单号: data.单号, 下联, 秒: (performance.now() - t) / 1000 });
  } catch (e) { postMessage({ 类: '出错', 单号: data.单号, 话: String(e?.message || e) }); } // 页面收到就把这个线程整个重开
}); };
