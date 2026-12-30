import { 场景, 通禁字, 通禁词, 只接, 名联, 现成 } from './data.js';
import { 版 } from './version.js';
const $ = id => document.getElementById(id), 框 = $('上联'), 提示 = $('提示'), 条 = $('条'), 手机 = matchMedia('(pointer: coarse)').matches;
const 净 = s => s.normalize('NFKC').replace(/[\s。.!?！？、;；:：]+$/g, '').replace(/[,;；、\s]+/g, '，').replace(/^，+|，+$/g, '');
// 源：下联的来历，空的就是 AI 现写的，“精选”是 AI 写好、团队挑过的
const 现 = { 场: '春节', 上: '', 下: '', 横: '', 源: '' };
let 备 = [], 出过 = new Set(), 横过 = new Set(), 单号 = 0, 忙 = false, 工 = null, 备好 = false, 字表 = null, 认得, 平声;
const 记着 = { 有() { try { return localStorage.menlian === 版; } catch { return false; } }, 记() { try { localStorage.menlian = 版; } catch { /* 隐私模式 */ } } };

const 滚到门 = () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
function 说(话, 错) { 提示.textContent = 话; 提示.classList.toggle('错', !!错); }
function 写联(el, 文, 落) {
  const 字 = [...文]; el.style.setProperty('--数', 字.reduce((a, c) => a + (c === '，' ? .35 : 1), 0));
  el.replaceChildren(...字.map((c, i) => { const b = document.createElement('b'); b.style.setProperty('--i', i); if (c === '，') b.className = '顿'; else b.textContent = c; return b; }));
  el.setAttribute('aria-label', 文.trim()); el.classList.remove('落'); if (落) { void el.offsetWidth; el.classList.add('落'); }
}
function 画(落) {
  写联($('右'), 现.上); 写联($('左'), 现.下 || [...现.上].map(c => c === '，' ? c : '　').join(''), 落);
  $('横批').setAttribute('aria-label', 现.横); $('横批').replaceChildren(...[...现.横].map(c => Object.assign(document.createElement('span'), { textContent: c })));
  $('贴法').textContent = `贴的时候面对着门，右边是上联，左边是下联。横批照老规矩从右往左念，这条是“${现.横}”。`;
}
function 锁() { $('对').disabled = 忙; $('换').disabled = $('存').disabled = 忙 || !现.下; $('停').hidden = 条.hidden = !(忙 && !备好); }
// 横批：先挑不跟两联重字的，再看哪条跟联里的意思近；一轮用完才重复
const 近 = [['财利富金', '财金进'], ['客宾友', '宾客商'], ['福祥瑞', '福瑞吉'], ['春花梅柳燕', '春花景'], ['家安', '家安和'], ['凤鸾鸳鸯琴瑟', '凤鸾琴'], ['心缘爱', '心缘好合'], ['羊', '羊']];
function 挑横批() {
  const 联 = 现.上 + 现.下, 分 = h => [...h].filter(c => 联.includes(c)).length * -3 + 近.reduce((a, [k, v]) => a + ([...k].some(c => 联.includes(c)) && [...v].some(c => h.includes(c)) ? 1 : 0), 0) + Math.random() * .9;
  let 余 = 场景[现.场].横批.filter(h => !横过.has(h)); if (!余.length) { 横过.clear(); 余 = 场景[现.场].横批.filter(h => h !== 现.横); }
  现.横 = 余.map(h => [分(h), h]).sort((a, b) => b[0] - a[0])[0][1]; 横过.add(现.横);
}
function 贴([下, 源], 秒) {
  现.下 = 下; 现.源 = 源; 出过.add(下); 挑横批(); 画(true); 锁();
  if ($('左').getBoundingClientRect().top < -120) 滚到门(); // 联贴好了却在屏幕外，滚回去
  const 末 = 现.上.at(-1);
  说((源 === '精选' ? '精选示例，AI 写的，我们挑过。' : 源 ? `下联是现成的，${源}。` : `AI 现写的，没人挑过${秒 ? `，用了 ${秒.toFixed(1)} 秒` : ''}。先读一遍，不通就再对一个。`) + (平声?.has(末) ? `上联一般用三声、四声的字收尾，“${末}”是平声，念着会有点别扭。` : ''));
}
function 收(话, 错) { 忙 = false; 锁(); 说(话, 错); }
function 查(上) {
  const 数 = [...上].filter(c => c !== '，').length;
  if (!数) return '先写一句上联，或者从下面挑一句。';
  if (/[^\u4e00-\u9fff，]/.test(上)) return '上联只能用汉字和逗号，数字请写成“一二三”。';
  if (数 < 4) return '太短了，至少写四个字。';
  if ([...上].length > 20) return '太长了，最多二十个字。';
}
function 关工() { 工?.terminate(); 工 = null; 备好 = false; }
function 开工() {
  if (工) return; 工 = new Worker(new URL('./worker.js?v=' + 版, import.meta.url), { type: 'module' });
  工.onerror = () => { 关工(); if (忙) 收('没跑起来。先看看网络，不行就换新版的 Safari 或 Chrome。', true); };
  工.onmessage = ({ data: d }) => {
    if (d.类 === '进度') { 条.value = d.到 / d.总; if (忙) 说(d.到 === d.总 ? '齐了，正在打开模型。' : `${d.缓 ? '正在读取模型' : '正在下载模型'}，${(d.到 / 1e6).toFixed(0)} / ${(d.总 / 1e6).toFixed(0)} MB`); return; }
    if (d.类 === '出错') { 关工(); if (忙) 收(`没对成：${d.话}。`, true); return; }
    备好 = true; 记着.记(); if (d.单号 !== 单号 || !忙) return;
    忙 = false; 备 = d.下联.filter(x => !出过.has(x)).map(x => [x, '']);
    备.length ? 贴(备.shift(), d.秒) : 收(现.下 ? '这一批没有新的，原来这副还在。' : '这句没对出合适的，换个说法试试。', !现.下);
  };
}
async function 请AI() {
  $('问').hidden = true; 忙 = true; const 号 = ++单号; 锁(); 说(备好 ? '正在对。' : '正在准备。');
  try { await 取字表(); } catch { if (号 === 单号) 收('字表没下载下来，看看网络再试一次。', true); return; }
  if (号 !== 单号) return; const 生 = [...new Set(现.上)].filter(c => c !== '，' && !认得.has(c));
  if (生.length) return 收(`“${生.join('')}”它不认识，换成常用的简体字试试。`, true);
  开工(); const s = 场景[现.场];
  工.postMessage({ 类: '对', 单号: 号, 字表, 上联: 现.上, 条数: 手机 ? 8 : 12, 温: .85, 禁字: 通禁字 + s.禁字, 禁词: [...通禁词, ...s.禁词], 只接, 偏爱: s.偏爱, 不要: [...出过] });
}
function 问() { if (备好 || 记着.有()) return 请AI(); $('问').hidden = false; 说(''); $('下').focus({ preventScroll: true }); $('问').scrollIntoView({ block: 'nearest' }); }
function 换上联(上) {
  现.上 = 上; 现.下 = 现.源 = ''; 出过 = new Set(); $('问').hidden = true;
  备 = [...(Object.hasOwn(名联, 上) ? [名联[上]] : []), ...(Object.hasOwn(现成, 上) ? 现成[上].map(x => [x, '精选']) : [])];
  if (备.length) return 贴(备.shift()); 画(); 锁(); 问();
}
function 对() {
  if (忙) return; const 上 = 净(框.value), 错 = 查(上); if (错) { 说(错, true); 框.focus(); return; }
  框.blur(); if (上 === 现.上 && 现.下) return 说('这副已经对好了，想换就点“再对一个”。'); 换上联(上);
}
function 换场(场) {
  单号++; 忙 = false; 现.场 = 场; 横过.clear(); const 例 = 场景[场].上联; 框.value = 例[0]; 换上联(例[0]);
  $('挑').replaceChildren(...例.map(t => { const l = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = t;
    b.onclick = () => { if (忙) return; 框.value = t; 对(); 滚到门(); }; l.append(b); return l; }));
}

async function 存图() {
  const 副 = { ...现 }; // 先抄一份，等字体的时候用户换了联也不会画串
  await document.fonts.load('80px "MenLian Kai"', 副.上 + 副.下 + 副.横); const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1440, g = c.getContext('2d');
  g.fillStyle = '#8fa3a6'; g.fillRect(0, 0, W, H); g.fillStyle = '#75898d'; for (let y = 0; y < H; y += 48) g.fillRect(0, y, W, 4);
  g.fillStyle = '#0f332b'; g.fillRect(290, 330, 500, H - 330); g.fillStyle = '#17463c'; g.fillRect(310, 350, 226, H); g.fillRect(544, 350, 226, H);
  g.strokeStyle = '#d9a441'; g.lineWidth = 11; for (const x of [492, 588]) { g.beginPath(); g.arc(x, 880, 26, 0, 7); g.stroke(); }
  const 纸 = (x, y, w, h) => { g.fillStyle = '#c4261d'; g.fillRect(x, y, w, h); g.fillStyle = '#d9a44190'; for (let i = 0; i < w * h / 2600; i++) g.fillRect(x + Math.random() * (w - 3), y + Math.random() * (h - 3), 3, 3); g.fillStyle = '#1c0f0a'; };
  g.textAlign = 'center'; g.textBaseline = 'middle'; const 笔 = n => { g.font = `${n}px "MenLian Kai", KaiTi, serif`; };
  纸(240, 90, 600, 180); 笔(132); [...副.横].forEach((t, i) => g.fillText(t, 762 - i * 148, 182));
  for (const [x, 文] of [[850, 副.上], [50, 副.下]]) { 纸(x, 330, 180, 1010); const 字 = [...文], 数 = 字.reduce((a, t) => a + (t === '，' ? .35 : 1), 0), 格 = 970 / 数; 笔(Math.min(146, 格 * .92)); let y = 350; for (const t of 字) { if (t === '，') { y += 格 * .35; continue; } g.fillText(t, x + 90, y + 格 / 2); y += 格; } }
  g.fillStyle = '#ffffff'; g.font = '26px -apple-system, "PingFang SC", sans-serif'; g.fillText(副.源 === '精选' ? '下联由 AI 生成，精选示例' : 副.源 || '下联由 AI 生成', W / 2, H - 40);
  const 块 = await new Promise(r => c.toBlob(r, 'image/png')), 文件 = new File([块], '对联.png', { type: 'image/png' });
  if (手机 && navigator.canShare?.({ files: [文件] })) { try { await navigator.share({ files: [文件] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(块); a.download = '对联.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
let 取着;
const 取字表 = () => 取着 ||= fetch('model/vocab.json?v=' + 版).then(r => { if (!r.ok) throw r; return r.json(); }).then(v => { const 字 = [...v.字]; 认得 = new Set(字); 平声 = new Set(字.filter((_, i) => v.调[i] === '1')); 字表 = v; }).catch(e => { 取着 = null; throw e; });
$('表').addEventListener('submit', e => { e.preventDefault(); 对(); });
$('表').addEventListener('change', e => { if (e.target.name === '场') 换场(e.target.value); });
$('换').onclick = () => { if (!忙) 备.length ? 贴(备.shift()) : 问(); };
$('换横').onclick = () => { 挑横批(); 画(); };
$('存').onclick = () => 存图().catch(() => 说('图没存下来，可以直接截屏。', true));
$('下').onclick = 请AI; $('不下').onclick = () => { $('问').hidden = true; 说('没下载。下面挑一句就能用，都是精选示例。'); };
$('停').onclick = () => { 单号++; 关工(); 收('停了，下好的部分留着。'); };
换场(document.querySelector('input[name=场]:checked').value); 取字表().catch(() => {});
