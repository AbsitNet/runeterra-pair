/* Пара из Рунтерры: «2048».
   На плитках не числа, а чемпионы. Две одинаковые плитки сливаются в следующую ступень лестницы из 11 героев.
   По топу — от 11-го места основного турнира до пары (её плитка и есть 2048).
   По региону — 11 чемпионов выбранного региона; если основной турнир пройден, они стоят в порядке твоего рейтинга.
   Маленькие регионы объединены по соседству или по лору: Пилтовер с Зауном, Таргон с Бездной и так далее. */

const G2_LANDS = [
  ['ion', 'Иония', ['ion']], ['nox', 'Ноксус', ['nox']], ['dem', 'Демасия', ['dem']], ['frl', 'Фрельйорд', ['frl']],
  ['pz', 'Пилтовер и Заун', ['pil', 'zau']], ['bs', 'Билджвотер и Сумрачные острова', ['bil', 'sha']],
  ['si', 'Шурима и Иштал', ['shu', 'ixt']], ['tv', 'Таргон и Бездна', ['tar', 'void']], ['rt', 'Странники Рунтерры', ['rt']]
];
const G2_WIN = 11;   // 2^11 = 2048
let G2 = null;       // {key, ladder, tiles:[{u, e, r, c}], score, won, over, uid}
let g2Busy = false;

const g2Sel = () => { const s = gmLoad().g2sel; return s && (s.mode === 'top' || s.mode === 'land') ? s : {mode:'top', land:'ion'}; };
const g2KeyOf = s => s.mode === 'top' ? 'top' : 'land:' + s.land;
const g2Val = e => 2 ** e;
const g2Champ = e => G2.ladder[Math.min(e, G2_WIN) - 1];

/* лестница: 11 чемпионов, первый — плитка «2», последний — «2048» */
function g2Ladder(sel){
  const order = gmMainOrder();
  if (sel.mode === 'top') return order && order.length >= 11 ? order.slice(0, 11).reverse() : null;
  const land = G2_LANDS.find(l => l[0] === sel.land) || G2_LANDS[0];
  const pool = CH.map(c => c[0]).filter(id => land[2].includes(P_(id)[0]));
  const ranked = order ? order.filter(id => pool.includes(id)) : [];
  const rest = gmShuffle(pool.filter(id => !ranked.includes(id)));
  return ranked.concat(rest).slice(0, 11).reverse();
}

function g2Open(){
  const body = gmShow('2048', '2048'), sel = g2Sel();
  body.innerHTML = `
    <div class="gm-bar">
      <div class="seg g2-seg" role="radiogroup" aria-label="Лестница">
        <label><input type="radio" name="g2mode" value="top"${sel.mode === 'top' ? ' checked' : ''}><span><b>По топу</b><small>11 любимцев</small></span></label>
        <label><input type="radio" name="g2mode" value="land"${sel.mode === 'land' ? ' checked' : ''}><span><b>По региону</b><small>чемпионы одного региона</small></span></label>
      </div>
      <label class="g2-land" ${sel.mode === 'land' ? '' : 'hidden'}><span class="muted">Регион</span>
        <select id="g2Land">${G2_LANDS.map(l => `<option value="${l[0]}"${l[0] === sel.land ? ' selected' : ''}>${l[1]}</option>`).join('')}</select></label>
    </div>
    <div class="g2-play" id="g2Play"></div>`;
  body.querySelectorAll('input[name=g2mode]').forEach(r => r.addEventListener('change', () => {
    const s = {...g2Sel(), mode:r.value}; gmPatch(g => g.g2sel = s);
    body.querySelector('.g2-land').hidden = s.mode !== 'land'; g2Load();
  }));
  $('#g2Land').addEventListener('change', e => { gmPatch(g => g.g2sel = {...g2Sel(), land:e.target.value}); g2Load(); });
  g2Load();
}

/* продолжить сохранённую партию этой лестницы или начать новую */
function g2Load(){
  const sel = g2Sel(), key = g2KeyOf(sel), saved = (gmLoad().g2 || {})[key];
  if (saved && Array.isArray(saved.ladder) && saved.ladder.length === 11 && saved.ladder.every(id => BY[id]) && Array.isArray(saved.tiles)){
    G2 = {...saved, key, uid:0}; G2.tiles = saved.tiles.map(t => ({...t, u:++G2.uid}));
    return g2Render();
  }
  g2New();
}
function g2New(){
  const sel = g2Sel(), ladder = g2Ladder(sel);
  if (!ladder){ G2 = null; return g2Render(); }
  G2 = {key:g2KeyOf(sel), ladder, tiles:[], score:0, won:false, over:false, uid:0};
  g2Spawn(); g2Spawn(); g2Save(); g2Render();
}
function g2Save(){
  if (!G2) return;
  gmPatch(g => {
    g.g2 = g.g2 || {};
    g.g2[G2.key] = {ladder:G2.ladder, tiles:G2.tiles.map(t => ({e:t.e, r:t.r, c:t.c})), score:G2.score, won:G2.won, over:G2.over};
    g.g2best = g.g2best || {}; g.g2best[G2.key] = Math.max(g.g2best[G2.key] || 0, G2.score);
    const top = Math.max(0, ...G2.tiles.map(t => t.e));
    g.g2tile = Math.max(g.g2tile || 0, top);
  });
}
function g2Spawn(){
  const busy = new Set(G2.tiles.map(t => t.r * 4 + t.c)), free = [];
  for (let i = 0; i < 16; i++) if (!busy.has(i)) free.push(i);
  if (!free.length) return null;
  const i = free[Math.floor(Math.random() * free.length)];
  const t = {u:++G2.uid, e:Math.random() < .9 ? 1 : 2, r:Math.floor(i / 4), c:i % 4, fresh:true};
  G2.tiles.push(t); return t;
}
function g2CanMove(){
  if (G2.tiles.length < 16) return true;
  const at = {}; G2.tiles.forEach(t => at[t.r * 4 + t.c] = t.e);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++){
    const e = at[r * 4 + c];
    if ((c < 3 && at[r * 4 + c + 1] === e) || (r < 3 && at[(r + 1) * 4 + c] === e)) return true;
  }
  return false;
}

/* ход: 0 — вверх, 1 — вправо, 2 — вниз, 3 — влево */
function g2Move(dir){
  if (!G2 || G2.over || g2Busy || G2.pause) return;
  const at = {}; G2.tiles.forEach(t => { at[t.r * 4 + t.c] = t; t.m = false; t.into = null; t.fresh = false; });
  let moved = false, gain = 0;
  const gone = [];
  for (let i = 0; i < 4; i++){
    const line = [];
    for (let j = 0; j < 4; j++) line.push(dir === 0 ? [j, i] : dir === 2 ? [3 - j, i] : dir === 3 ? [i, j] : [i, 3 - j]);
    const out = [];
    line.map(([r, c]) => at[r * 4 + c]).filter(Boolean).forEach(t => {
      const last = out[out.length - 1];
      if (last && !last.m && last.e === t.e){ last.m = true; last.e++; gain += g2Val(last.e); t.into = last; gone.push(t); }
      else out.push(t);
    });
    out.forEach((t, k) => { const [r, c] = line[k]; if (t.r !== r || t.c !== c){ moved = true; t.r = r; t.c = c; } });
  }
  gone.forEach(t => { t.r = t.into.r; t.c = t.into.c; moved = true; });
  if (!moved) return;
  G2.tiles = G2.tiles.filter(t => !t.into);
  G2.score += gain;
  const born = g2Spawn();
  if (!g2CanMove()) G2.over = true;
  g2Save();
  g2Animate(gone, born);
  const top = Math.max(...G2.tiles.map(t => t.e));
  if (top >= 10) collEvent('g-1024');
  if (top >= G2_WIN && !G2.won){
    G2.won = true; G2.pause = true; g2Save(); collEvent('g-2048'); gmDone('2048');
    setTimeout(() => g2Msg('win'), 260);
  } else if (G2.over){ gmDone('2048'); setTimeout(() => g2Msg('over'), 260); }
}

function g2Key(e){
  const k = e.code || e.key;
  const dir = {ArrowUp:0, KeyW:0, ArrowRight:1, KeyD:1, ArrowDown:2, KeyS:2, ArrowLeft:3, KeyA:3}[k];
  if (dir == null || e.target.closest('select,input,textarea')) return;
  e.preventDefault(); g2Move(dir);
}

/* ---------- отрисовка ---------- */
function g2TileHTML(t){
  const id = g2Champ(t.e), over = t.e > G2_WIN;
  return `<div class="g2-tile g2-e${Math.min(t.e, 12)}${t.fresh ? ' g2-new' : ''}" data-u="${t.u}" style="--r:${t.r};--c:${t.c}" title="${esc(BY[id].name)}">
    <img src="${img(id)}" alt="" draggable="false"><span class="g2-v">${over ? '★ ' : ''}${g2Val(t.e)}</span></div>`;
}
function g2Render(){
  const play = $('#g2Play'); if (!play) return;
  if (!G2){
    play.innerHTML = `<div class="gm-empty"><p>Лестница «по топу» строится из твоих 11 любимцев: 11-е место — плитка «2», пара — «2048». Для этого нужен пройденный основной турнир.</p>
      <div class="gm-acts"><button class="btn primary" type="button" id="g2ToLand">Играть по региону</button></div></div>`;
    $('#g2ToLand').addEventListener('click', () => { const r = document.querySelector('input[name=g2mode][value=land]'); r.checked = true; r.dispatchEvent(new Event('change')); });
    return;
  }
  const best = (gmLoad().g2best || {})[G2.key] || 0;
  play.innerHTML = `
    <div class="g2-stats">
      <div><small>Счёт</small><b id="g2Score">${G2.score}</b></div>
      <div><small>Рекорд</small><b id="g2Best">${Math.max(best, G2.score)}</b></div>
      <button class="btn ghost" type="button" id="g2NewBtn">Новая игра</button>
    </div>
    <div class="g2-wrap">
      <div class="g2-board" id="g2Board" aria-label="Поле 4 на 4. Стрелки или свайп">${'<i class="g2-cell"></i>'.repeat(16)}${G2.tiles.map(g2TileHTML).join('')}</div>
      <div class="g2-msg" id="g2Msg" hidden></div>
    </div>
    <p class="g2-help muted">Стрелки или свайп. Две одинаковые плитки сливаются в следующего героя лестницы.</p>
    <div class="g2-ladder" id="g2Ladder" aria-label="Лестница"></div>`;
  $('#g2NewBtn').addEventListener('click', () => { G2.pause = false; g2New(); });
  g2Swipe($('#g2Board'));
  g2LadderRender();
  if (G2.over) g2Msg('over');
}
function g2LadderRender(){
  const top = Math.max(0, ...G2.tiles.map(t => t.e));
  $('#g2Ladder').innerHTML = G2.ladder.map((id, i) => `<div class="g2-step${i + 1 <= top ? ' on' : ''}${i === 10 ? ' last' : ''}" title="${esc(BY[id].name)}">
      <img src="${img(id)}" alt=""><small>${g2Val(i + 1)}</small><span>${esc(BY[id].name)}</span></div>`).join('');
}
/* плавно сдвинуть плитки, слить, показать новую */
function g2Animate(gone, born){
  const board = $('#g2Board'); if (!board) return;
  g2Busy = true;
  const els = {}; board.querySelectorAll('.g2-tile').forEach(el => els[el.dataset.u] = el);
  G2.tiles.forEach(t => { const el = els[t.u]; if (el && t !== born) el.style.cssText = `--r:${t.r};--c:${t.c}`; });
  gone.forEach(t => { const el = els[t.u]; if (el){ el.style.cssText = `--r:${t.r};--c:${t.c}`; el.classList.add('g2-gone'); } });
  setTimeout(() => {
    gone.forEach(t => { const el = els[t.u]; if (el) el.remove(); });
    G2.tiles.filter(t => t.m).forEach(t => {
      const el = els[t.u]; if (!el) return;
      const tmp = document.createElement('div'); tmp.innerHTML = g2TileHTML(t);
      const nu = tmp.firstElementChild; nu.classList.add('g2-pop'); el.replaceWith(nu);
    });
    if (born){ const tmp = document.createElement('div'); tmp.innerHTML = g2TileHTML(born); board.appendChild(tmp.firstElementChild); }
    $('#g2Score').textContent = G2.score;
    $('#g2Best').textContent = Math.max(+$('#g2Best').textContent, G2.score);
    g2LadderRender();
    g2Busy = false;
  }, reduced ? 0 : 110);
}
function g2Msg(kind){
  const box = $('#g2Msg'); if (!box) return;
  const champ = BY[G2.ladder[10]];
  box.innerHTML = kind === 'win'
    ? `<p class="eyebrow">2048</p><h3>${esc(champ.name)}!</h3><p>Вершина лестницы собрана. Можно играть дальше — за ней ещё 4096.</p>
       <div class="gm-acts"><button class="btn primary" type="button" id="g2Go">Играть дальше</button><button class="btn ghost" type="button" id="g2Again">Новая игра</button></div>`
    : `<p class="eyebrow">Ходов больше нет</p><h3>${G2.score} ${plural(G2.score, 'очко', 'очка', 'очков')}</h3><p>Лучшая плитка — ${esc(BY[g2Champ(Math.max(...G2.tiles.map(t => t.e)))].name)}.</p>
       <div class="gm-acts"><button class="btn primary" type="button" id="g2Again">Новая игра</button></div>`;
  box.hidden = false;
  if (kind === 'win') FX.celebrate && FX.celebrate();
  const go = $('#g2Go'); if (go) go.addEventListener('click', () => { box.hidden = true; G2.pause = false; });
  $('#g2Again').addEventListener('click', () => { G2.pause = false; g2New(); });
}
/* свайпы по полю: страница при этом не прокручивается */
function g2Swipe(board){
  let x0 = 0, y0 = 0, on = false;
  board.addEventListener('pointerdown', e => { on = true; x0 = e.clientX; y0 = e.clientY; board.setPointerCapture && board.setPointerCapture(e.pointerId); });
  board.addEventListener('pointerup', e => {
    if (!on) return; on = false;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    g2Move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
  });
  board.addEventListener('pointercancel', () => on = false);
}

/* подпись на карточке главного экрана */
function g2Note(){
  const g = gmLoad(), best = Math.max(0, ...Object.values(g.g2best || {}));
  return best ? `Рекорд: ${best} ${plural(best, 'очко', 'очка', 'очков')}${g.g2tile >= G2_WIN ? ' · 2048 собрано' : ''}` : 'Ещё не играли';
}
