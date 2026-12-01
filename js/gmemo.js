/* Пара из Рунтерры: «Найди чемпиона».
   Карточки лежат рубашкой вверх, за ход открываются две. Совпали — остаются открытыми. */

const MM_LEVELS = [
  {k:'six', t:'Шесть пар', d:'одинаковые портреты', pairs:6},
  {k:'eight', t:'Восемь пар', d:'одинаковые портреты', pairs:8}
];
let MM = null;   // {lv, cards:[{id, p}], open:[], found:Set, moves, t0, t1, lock}

const mmLevel = () => MM_LEVELS.find(l => l.k === gmLoad().mmLevel) || MM_LEVELS[0];

function mmOpen(){
  const body = gmShow('memo', 'Найди чемпиона'), lv = mmLevel();
  body.innerHTML = `
    <div class="gm-bar">
      <div class="seg mm-seg" role="radiogroup" aria-label="Уровень">${MM_LEVELS.map(l => `
        <label><input type="radio" name="mmLv" value="${l.k}"${l.k === lv.k ? ' checked' : ''}><span><b>${l.t}</b><small>${l.d}</small></span></label>`).join('')}
      </div>
    </div>
    <div class="mm-stats"><div><small>Ходы</small><b id="mmMoves">0</b></div><div><small>Время</small><b id="mmTime">0:00</b></div><div><small>Лучшее</small><b id="mmBest">—</b></div>
      <button class="btn ghost" type="button" id="mmNew">Перемешать</button></div>
    <div class="mm-grid" id="mmGrid"></div>
    <div class="mm-win" id="mmWin" hidden></div>`;
  body.querySelectorAll('input[name=mmLv]').forEach(r => r.addEventListener('change', () => { gmPatch(g => g.mmLevel = r.value); mmNew(); }));
  $('#mmNew').addEventListener('click', mmNew);
  mmNew();
}

function mmNew(){
  gmStop();
  const lv = mmLevel();
  const cards = gmShuffle(CH.map(c => c[0])).slice(0, lv.pairs).flatMap((id, p) => [{id, p}, {id, p}]);
  MM = {lv, cards:gmShuffle(cards), open:[], found:new Set(), moves:0, t0:0, t1:0, lock:false};
  $('#mmWin').hidden = true;
  const grid = $('#mmGrid');
  grid.className = `mm-grid mm-n${MM.cards.length}`;
  grid.innerHTML = MM.cards.map((c, i) => `<button class="mm-card" type="button" data-i="${i}" aria-label="Карточка ${i + 1}">
      <span class="mm-in"><span class="mm-back" aria-hidden="true"></span>
      <span class="mm-front"><img src="${img(c.id)}" alt="" draggable="false"><small>${esc(BY[c.id].name)}</small></span></span></button>`).join('');
  grid.querySelectorAll('.mm-card').forEach(b => b.addEventListener('click', () => mmFlip(+b.dataset.i)));
  mmStats();
}
function mmStats(){
  $('#mmMoves').textContent = MM.moves;
  $('#mmTime').textContent = gmTime(MM.t0 ? (MM.t1 || Date.now()) - MM.t0 : 0);
  const b = (gmLoad().mm || {})[MM.lv.k];
  $('#mmBest').textContent = b ? `${gmTime(b.time)} · ${b.moves} ${plural(b.moves, 'ход', 'хода', 'ходов')}` : '—';
}
function mmFlip(i){
  if (!MM || MM.lock || MM.t1 || MM.found.has(i) || MM.open.includes(i)) return;
  if (!MM.t0){ MM.t0 = Date.now(); gmEvery(mmStats, 500); }
  const el = c => $(`#mmGrid .mm-card[data-i="${c}"]`);
  MM.open.push(i); el(i).classList.add('on');
  if (MM.open.length < 2) return;
  MM.moves++;
  const [a, b] = MM.open;
  if (MM.cards[a].p === MM.cards[b].p){
    MM.found.add(a); MM.found.add(b); MM.open = [];
    [a, b].forEach(x => el(x).classList.add('got')); Sound.pick && Sound.pick();
    if (MM.found.size === MM.cards.length) mmWin();
  } else {
    MM.lock = true;
    setTimeout(() => { [a, b].forEach(x => el(x).classList.remove('on')); MM.open = []; MM.lock = false; }, reduced ? 500 : 850);
  }
  mmStats();
}
function mmWin(){
  MM.t1 = Date.now(); gmStop();
  const time = MM.t1 - MM.t0, k = MM.lv.k;
  const old = (gmLoad().mm || {})[k];
  gmPatch(g => { g.mm = g.mm || {}; g.mm[k] = {time:Math.min(time, old ? old.time : Infinity), moves:Math.min(MM.moves, old ? old.moves : Infinity)}; });
  if (k === 'eight' && time < 60000) collEvent('g-memo');
  if (k === 'eight' && MM.moves <= 16) collEvent('g-memo16');
  gmDone('memo');
  mmStats();
  const rec = !old || time < old.time || MM.moves < old.moves;
  $('#mmWin').innerHTML = `<p class="eyebrow">${rec ? 'Новый рекорд' : 'Все пары найдены'}</p>
    <h3>${gmTime(time)} · ${MM.moves} ${plural(MM.moves, 'ход', 'хода', 'ходов')}</h3>
    <div class="gm-acts"><button class="btn primary" type="button" id="mmAgain">Ещё раз</button></div>`;
  $('#mmWin').hidden = false;
  $('#mmAgain').addEventListener('click', mmNew);
  FX.celebrate && FX.celebrate();
}

function mmNote(){
  const m = gmLoad().mm || {}, k = ['eight', 'six'].find(x => m[x]);
  return k ? `${MM_LEVELS.find(l => l.k === k).t}: ${gmTime(m[k].time)}` : 'Ещё не играли';
}
