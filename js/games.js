/* Пара из Рунтерры: мини-игры — «2048», «Найди чемпиона» и «Угадай чемпиона».
   Всё работает без интернета: портреты, гербы и данные уже лежат в кэше сайта.
   Рекорды и начатые партии хранятся на устройстве, а если устройства связаны кодом — на всех. */

const GM_KEY = 'rp-games';
const gmLoad = () => { const g = store.get(GM_KEY); return g && typeof g === 'object' ? g : {}; };
function gmPatch(fn){ const g = gmLoad(); fn(g); store.set(GM_KEY, g); return g; }

const GAMES = [
  {k:'2048', t:'2048', d:'Сливай одинаковых чемпионов и поднимайся по лестнице: от 11-го места своего топа до пары или по чемпионам одного региона.', open:() => g2Open(), note:() => g2Note()},
  {k:'memo', t:'Найди чемпиона', d:'Переворачивай карточки и ищи пары одинаковых портретов. Чем меньше ходов, тем лучше.', open:() => mmOpen(), note:() => mmNote()},
  {k:'dle', t:'Угадай чемпиона', d:'Как в LoLdle: по параметрам (позиции, виды, ресурс, атака, регионы, типаж, год выхода) или по эмодзи, которые открываются по одному.', open:() => dlOpen(), note:() => dlNote()}
];

/* перемешать копию массива */
function gmShuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* минуты и секунды: 1:05 */
const gmTime = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* рейтинг основного турнира, если он закончен: свой или в комнате */
function gmMainOrder(){
  const pick = v => { if (!validTournament(v) || sideOf(v)) return null; const m = simulate(v.cfg, v.dec); return m.kind === 'done' ? m.order : null; };
  return pick(store.get(SOLO_KEY)) || (sess ? pick(store.get(roomKey(sess.code))) : null);
}

/* экран игры: заголовок и пустое тело, которое заполняет сама игра */
function gmShow(k, title){
  gmStop();
  ui.game = k; show('scr-game');
  $('#gmTitle').textContent = title;
  const body = $('#gmBody'); body.innerHTML = ''; body.dataset.game = k;
  return body;
}
/* таймеры текущей игры гасим при выходе */
const gmTimers = new Set();
function gmEvery(fn, ms){ const t = setInterval(fn, ms); gmTimers.add(t); return t; }
function gmStop(){ gmTimers.forEach(clearInterval); gmTimers.clear(); }
function gmLeave(){
  gmStop(); ui.game = null;
  show('scr-start'); refreshStart();
  const h = $('#gamesH'); if (h) h.scrollIntoView({block:'start'});
}
/* партия доиграна до конца — для «Игрового вечера» */
function gmDone(k){
  const g = gmPatch(g => { g.done = g.done || {}; g.done[k] = (g.done[k] || 0) + 1; });
  if (GAMES.every(x => g.done[x.k])) collEvent('g-all');
}

/* карточки на главном экране */
function renderGames(){
  const box = $('#gameGrid'); if (!box) return;
  box.innerHTML = GAMES.map(x => `<button class="mini gm-card" type="button" data-g="${x.k}">
      <b>${x.t}</b><small>${x.d}</small><span class="mini-n">${x.note()}</span></button>`).join('');
  box.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => GAMES.find(x => x.k === b.dataset.g).open()));
}

document.addEventListener('keydown', e => {
  if (ui.screen !== 'scr-game' || e.altKey || e.ctrlKey || e.metaKey || !$('#modal').hidden) return;
  if (ui.game === '2048') g2Key(e);
});
