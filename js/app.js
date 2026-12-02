/* ================= Пара из Рунтерры: интерфейс ================= */
const BY = {};
CH.forEach(c => BY[c[0]] = {id:c[0], name:c[1], title:c[2], g:c[3], grp:c[4]});
const img = id => `img/${id}.webp`;
/* крупные портреты (дуэль, итог, профиль) — в двойном разрешении; если такого нет (нет сети и кэша), берётся обычный */
const imgHD = id => `img/hd/${id}.webp`;
const faceHD = (id, cls = '') => `<img class="${cls}" alt="" src="${imgHD(id)}" onerror="this.onerror=null;this.src='${img(id)}'">`;
function setHD(im, id){ im.onerror = () => { im.onerror = null; im.src = img(id); }; im.src = imgHD(id); }
const MIN_N = 8;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const touch = !!(window.matchMedia && matchMedia('(hover: none)').matches);

const PROMPTS = [
  'С кем — на свидание?', 'С кем провести вечер вдвоём?', 'Кому доверишь своё сердце?', 'С кем — в долгое путешествие?',
  'С кем встречать рассветы?', 'Кто ближе тебе как партнёр?', 'С кем жить под одной крышей?', 'Чьё признание ты ждёшь?'
];
const TIERS = [['S','Судьба','--tS'], ['A','Влюб­лён­ность','--tA'], ['B','Симпатия','--tB'], ['C','Дружба','--tC'], ['D','Не мой тип','--tD']];
const EGG = {};
EASTER.forEach(([a, b, t, rev]) => { EGG[a + '|' + b] = t; EGG[b + '|' + a] = rev || t; });   // rev — та же фраза, когда карточки стоят наоборот

/* ---------- хранилище ---------- */
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch(e){ return null; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
  del(k){ try { localStorage.removeItem(k); } catch(e){} }
};
const SOLO_KEY = 'rp-solo-v3';
/* побочные турниры — мини-турниры по темам и турнир свахи — лежат отдельно, у каждого свой результат.
   Основной турнир (свой или в комнате) они не заменяют */
const MINI_KEY = 'rp-minis';
const sideOf = v => v && v.cfg ? v.cfg.theme || v.cfg.side || null : null;
const miniAll = () => { const v = store.get(MINI_KEY); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
function miniRun(k){ const v = miniAll()[k]; return validTournament(v) && sideOf(v) === k ? v : null; }
const roomKey = code => 'rp-room-' + code + '-' + (sess ? sess.slot : 0);
const guessKey = code => 'rp-guess-' + code + '-' + (sess ? sess.slot : 0);
const pbetKey = code => 'rp-pbet-' + code + '-' + (sess ? sess.slot : 0);
const battleKey = code => 'rp-battle-' + code + '-' + (sess ? sess.slot : 0);
const syKey = code => 'rp-sync-' + code + '-' + (sess ? sess.slot : 0);
/* сессия комнаты: в локальном режиме проверки — своя у каждой вкладки */
const sstore = Room.localMode ? {
  get(k){ try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch(e){ return null; } },
  set(k, v){ try { sessionStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
  del(k){ try { sessionStorage.removeItem(k); } catch(e){} }
} : store;

/* ---------- состояние ---------- */
let S = {cfg:null, dec:[]};          // текущий турнир (свой или для комнаты)
let ctx = 'solo';                     // 'solo' | 'room'
let sess = sstore.get('rp-session');   // {code, slot, token, name}
let roomData = null, online = new Set(), sub = null, pollT = 0, saveT = 0;
let G = null;                         // «Угадай мой выбор»: {target, list, picks:[], done}
let PB = null;                        // ставка на партнёра: {id, on: слот партнёра}
let BT = null;                        // голос в битве вкусов: {key: «пара1|пара2», pick}
let RX = null;                        // последняя отправленная реакция: {to:{seed, idx}, e, at}
let WATCHING = false;                 // смотрю ли сейчас турнир партнёра
let HINT = null;                      // подсказка партнёру из просмотра: {to:{seed, idx}, side, at}
let CM = null;                        // быстрые фразы: мои последние сообщения {list:[{at, k:'p'|'s', v}]}
let LB = null;                        // ставки в прямом эфире: {bets:[{s:seed, i:дуэль, p:сторона, k:ставка, free, r:итог, w:угадано}]}
let SY = null;                        // общий турнир: {id, host, cfg, v:[[первый голос, переголосовка], …]}
const ui = {screen:'scr-start', cur:null, lock:false, ack:false, toastKey:'', introKey:'', off:new Set(), bet:null, betRoster:null, betRemoved:null, mode:'play', swipeHinted:false};

function validTournament(v){
  return !!(v && v.cfg && v.cfg.v === ENGINE_VERSION && Array.isArray(v.cfg.roster) && v.cfg.roster.length >= MIN_N &&
    v.cfg.roster.every(id => BY[id]) && Array.isArray(v.dec) && v.dec.every(d => d === 0 || d === 1) && MODES[v.cfg.mode]);
}
/* служебный режим проверки, только для разработчика: открывается секретной ссылкой #dev=<ключ>.
   В коде лежит лишь SHA-256 ключа; устройство, где ключ однажды подошёл, запоминается — дальше хватает ?tools */
const DEV_HASH = '855de0401810a660ec22632e2ddd646216b9cab5d7ac543f7873588e09117341';
let TOOLS = false;   // в режиме проверки ничего не сохраняем
let VIEW = null;     // чужой результат по ссылке: {name} — тоже ничего не сохраняем
async function sha256hex(t){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function devAccess(){
  const qs = new URLSearchParams(location.search), m = location.hash.match(/^#dev=([a-z0-9]{8,64})$/);
  /* убираем следы из адреса в любом случае */
  if (m || qs.has('tools')){ qs.delete('tools'); history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : '')); }
  try {
    if (m){
      const ok = await sha256hex(m[1]) === DEV_HASH;
      if (ok) store.set('rp-dev', DEV_HASH);
      return ok;
    }
    return store.get('rp-dev') === DEV_HASH;
  } catch(e){ return false; }
}
function saveLocal(){
  if (TOOLS || VIEW) return;
  const side = sideOf(S);
  if (side){ const all = miniAll(); all[side] = S; store.set(MINI_KEY, all); return; }
  store.set(ctx === 'room' && sess ? roomKey(sess.code) : SOLO_KEY, S); if (ctx === 'room') queueSync();
}
const mainKey = c => c === 'room' && sess ? roomKey(sess.code) : SOLO_KEY;
function loadFor(c){
  const key = mainKey(c), v = store.get(key);
  if (validTournament(v) && sideOf(v) && !TOOLS && !VIEW){
    /* раньше мини-турнир занимал место основного — переносим его к остальным побочным */
    const all = miniAll(); if (!all[sideOf(v)]){ all[sideOf(v)] = v; store.set(MINI_KEY, all); }
    store.del(key); S = {cfg:null, dec:[]}; return;
  }
  S = validTournament(v) ? v : {cfg:null, dec:[]};
}
/* основной турнир того контекста, откуда ушли в побочный */
function mainTour(){ const v = store.get(mainKey(ui.miniFrom || 'solo')); return validTournament(v) && !sideOf(v) ? v : null; }
function setCtx(c){ ctx = c; sstore.set('rp-ctx', c); loadFor(c); }

/* ---------- мелочи ---------- */
function show(id){
  const changed = ui.screen !== id;
  document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id);
  if (changed && !reduced){ const el = document.getElementById(id); if (el){ el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); } }
  ui.screen = id; document.body.dataset.screen = id; window.scrollTo(0, 0);
  if (id !== 'scr-duel') hideSwipeHint();
  if (id !== 'scr-duel') FX.setLevel(0);
}
let toastT = 0;
function toast(msg, ms = 3200){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
const name = id => BY[id].name;
const verb = (id, f, m) => BY[id].g === 'f' ? f : m;
function plural(n, one, few, many){ const a = n % 10, b = n % 100; return (a === 1 && b !== 11) ? one : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? few : many; }
const duelsWord = n => plural(n, 'дуэль', 'дуэли', 'дуэлей');
const minutes = n => Math.max(1, Math.round(n * 2.5 / 60));
function listNames(ids){ const a = ids.map(name); return a.length > 1 ? a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1] : a.join(''); }
const num = v => Number.isFinite(+v) ? Math.round(+v) : 0;   // числа из чужого состояния — только как числа
const duelsOf = n => n % 10 === 1 && n % 100 !== 11 ? 'дуэли' : 'дуэлей';   // «из 21 дуэли», «из 674 дуэлей»
/* порядок в сетках выбора: люди (сначала женщины, потом мужчины), затем нелюди, внутри — по алфавиту.
   Сам состав CH дополняется только в конец, поэтому для показа сортируем отдельно */
const SHOW_RANK = {};
CH.slice().sort((a, b) => (a[4] === 'core' ? 0 : 1) - (b[4] === 'core' ? 0 : 1) || (a[4] === 'core' ? (a[3] === 'f' ? 0 : 1) - (b[3] === 'f' ? 0 : 1) : 0) || a[1].localeCompare(b[1], 'ru'))
  .forEach((c, i) => { SHOW_RANK[c[0]] = i; });
const showOrder = ids => ids.slice().sort((a, b) => SHOW_RANK[a] - SHOW_RANK[b]);
const face = (id, cls = '') => `<img class="${cls}" loading="lazy" alt="" src="${img(id)}">`;

/* ================= главный экран: живое превью дуэли ================= */
/* главный экран: все лорные пары с их вопросами из EASTER, первыми всегда Каин и Рааст */
const hero = {pairs:[], k:0, t:0, busy:false};
const heroStill = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function heroInit(){
  const list = EASTER.filter(([a, b]) => BY[a] && BY[b]);
  const first = list.find(([a, b]) => a === 'Kayn' && b === 'Rhaast') || list[0];
  const rest = list.filter(x => x !== first);
  for (let i = rest.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  hero.pairs = [first, ...rest];
  heroPut(0);
  if (!heroStill()) heroLoop();
}
function heroPut(k){
  const [a, b, q] = hero.pairs[k];
  [[$('#hcA'), a], [$('#hcB'), b]].forEach(([card, id]) => {
    const imgs = card.querySelectorAll('img'), on = card.querySelector('img.on'), next = on === imgs[0] ? imgs[1] : imgs[0];
    setHD(next, id); next.classList.add('on'); if (on) on.classList.remove('on');
    card.querySelector('b').textContent = BY[id].name;
    card.querySelector('small').textContent = BY[id].title;
  });
  $('#heroQ span').textContent = q;
  hero.k = k;
}
function heroLoop(){
  clearTimeout(hero.t);
  hero.t = setTimeout(async () => {
    if (document.hidden || ui.screen !== 'scr-start'){ heroLoop(); return; }
    const k = (hero.k + 1) % hero.pairs.length, [a, b] = hero.pairs[k];
    /* сначала догружаем оба портрета, чтобы смена была без пустых кадров */
    await Promise.all([a, b].map(id => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = imgHD(id); })));
    const h = $('.hero'); h.classList.add('swap');
    setTimeout(() => { heroPut(k); h.classList.remove('swap'); heroLoop(); }, 360);
  }, 4600);
}

/* ================= установка как приложение ================= */
let installEvt = null;
const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function refreshInstall(){
  const box = $('#installBox'), btn = $('#installBtn'), t = $('#installText');
  if (standalone() || TOOLS || VIEW){ box.hidden = true; return; }
  if (installEvt){
    box.hidden = false; btn.hidden = false;
    t.textContent = 'Тест можно поставить как приложение: своя иконка, открывается на весь экран, а турнир в одиночку работает без интернета.';
  } else if (isIOS()){
    box.hidden = false; btn.hidden = true;
    t.textContent = 'На iPhone тест можно поставить как приложение: в Safari нажми «Поделиться» и выбери «На экран „Домой“». Он будет открываться на весь экран, а турнир в одиночку заработает без интернета.';
  } else box.hidden = true;
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; refreshInstall(); });
window.addEventListener('appinstalled', () => { installEvt = null; refreshInstall(); toast('Готово: иконка появилась на главном экране'); });
function registerSW(){
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  const go = () => navigator.serviceWorker.register('sw.js').catch(() => {});
  document.readyState === 'complete' ? go() : window.addEventListener('load', go);
}

/* ================= уведомление об обновлении сайта =================
   Раз в несколько минут и при возвращении на вкладку лёгкими HEAD-запросами проверяем, не поменялись ли файлы сайта.
   Если метка файла сменилась, скачиваем его и сравниваем содержимое с тем, что сейчас открыто:
   так новая публикация, в которой код не менялся (например, только README), не поднимает ложной тревоги. */
const UPD = {base:{}, tags:{}, last:0, ready:false, busy:false, seen:''};
const UPD_EVERY = 5 * 60 * 1000;
const updFiles = () => ['index.html']
  .concat([...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href')).filter(h => h && !/^https?:/.test(h)))
  .concat([...document.scripts].map(s => s.getAttribute('src')).filter(h => h && !/^https?:/.test(h)));
const updTag = r => [r.headers.get('etag'), r.headers.get('last-modified'), r.headers.get('content-length')].join('|');
async function updHash(r){
  const b = new Uint8Array(await r.arrayBuffer());
  let h1 = 2166136261, h2 = 5381;
  for (let i = 0; i < b.length; i++){ h1 ^= b[i]; h1 = Math.imul(h1, 16777619); h2 = (Math.imul(h2, 33) + b[i]) | 0; }
  return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16) + ':' + b.length;
}
async function updInit(){
  if (location.protocol === 'file:' || !window.fetch) return;
  const files = updFiles();
  /* что открыто сейчас: берём из кэша браузера, без лишней загрузки */
  await Promise.all(files.map(async f => {
    try { const r = await fetch(f, {cache:'force-cache'}); if (r.ok) UPD.base[f] = await updHash(r); } catch(e){}
    try { const h = await fetch(f, {method:'HEAD', cache:'no-store'}); if (h.ok) UPD.tags[f] = updTag(h); } catch(e){}
  }));
  UPD.ready = true; UPD.last = Date.now();
  setInterval(() => { if (!document.hidden) updCheck(); }, UPD_EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - UPD.last > 60000) updCheck(); });
  window.addEventListener('online', () => updCheck());
}
async function updCheck(){
  if (!UPD.ready || UPD.busy || !navigator.onLine) return;
  UPD.busy = true; UPD.last = Date.now();
  try {
    const changed = [];
    await Promise.all(Object.keys(UPD.base).map(async f => {
      try {
        const h = await fetch(f, {method:'HEAD', cache:'no-store'}); if (!h.ok) return;
        const t = updTag(h);
        if (t === UPD.tags[f]) return;
        UPD.tags[f] = t;
        const r = await fetch(f, {cache:'no-store'}); if (!r.ok) return;
        if (await updHash(r) !== UPD.base[f]) changed.push(f);
      } catch(e){}
    }));
    if (changed.length) updShow(changed.sort().join());
  } finally { UPD.busy = false; }
}
function updShow(sig){
  if (UPD.seen === sig && UPD.dismissed) return;
  UPD.seen = sig; UPD.dismissed = false;
  const el = $('#updBar'); if (!el.hidden) return;
  el.hidden = false; void el.offsetWidth; el.classList.add('on');
}
/* перед перезагрузкой обновляем файлы в кэше, иначе браузер может снова открыть старую версию */
async function updApply(){
  const b = $('#updGo'); b.disabled = true; b.textContent = 'Обновляем…';
  try { if (saveT) await pushState(true); } catch(e){}
  await Promise.all(updFiles().map(f => fetch(f, {cache:'reload'}).catch(() => null)));
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } catch(e){}
  location.reload();
}

/* ================= мини-турниры по темам ================= */
const NEW_SINCE_2019 = ['Qiyana','Senna','Aphelios','Sett','Yone','Lillia','Samira','Seraphine','Rell','Viego','Gwen','Akshan','Zeri','Renata','Belveth','Nilah','KSante','Naafiri','Briar','Hwei','Aurora','Ambessa','Mel','Yunara','Zaahen','Locke'];
/* порядок не менять: номер темы хранится в ссылке на результат; новые темы — только в конец */
const THEMES = [
  ['ion',  'Иония',           'Чемпионы из Ионии',                      id => PROFILE[id][0] === 'ion',  ['Ahri','Yasuo','Irelia']],
  ['nox',  'Ноксус',          'Чемпионы из Ноксуса',                    id => PROFILE[id][0] === 'nox',  ['Katarina','Darius','Swain']],
  ['dem',  'Демасия',         'Чемпионы из Демасии',                    id => PROFILE[id][0] === 'dem',  ['Lux','Garen','Fiora']],
  ['pz',   'Пилтовер и Заун', 'Город прогресса и его нижний город',     id => ['pil','zau'].includes(PROFILE[id][0]), ['Jinx','Jayce','Caitlyn']],
  ['dark', 'Злодеи',          'Опасные, порочные и загадочные',         id => PROFILE[id][2] === 'dark', ['Evelynn','Thresh','Leblanc']],
  ['mg',   'Маги',            'Все, кто колдует',                       id => PROFILE[id][1] === 'mg',   ['Syndra','Xerath','Seraphine']],
  ['as',   'Убийцы',          'Быстрые, тихие и смертельно обаятельные', id => PROFILE[id][1] === 'as', ['Akali','Zed','Qiyana']],
  ['new',  'Новые чемпионы',  'Вышли в 2019 году и позже',              id => NEW_SINCE_2019.includes(id), ['Aurora','Viego','Mel']]
];
const themeOf = k => THEMES.find(t => t[0] === k);
/* в мини-турнире все чемпионы темы, без случайной выборки; длина — всегда «Подробно» */
function themePool(k){ const t = themeOf(k); return t ? pool(settings()).filter(t[3]) : []; }
const sideEst = (m, n) => m ? lnShownEst(m, n) : Math.min(estimate(n, 'deep'), lnEstimate(n));
function renderMinis(){
  $('#miniGrid').innerHTML = THEMES.map(([k, t, d, , pics]) => {
    const r = miniRun(k), ids = r ? r.cfg.roster : themePool(k), n = ids.length, ok = !!r || n >= MIN_N;
    const m = r ? simulate(r.cfg, r.dec) : null, done = m && m.kind === 'done';
    const faces = [...new Set((done ? [m.champ] : []).concat(pics.filter(id => ids.includes(id)), ids))].slice(0, 3);
    const est = sideEst(m && !done ? m : null, n);
    const info = !ok ? 'Мало участников при этих настройках' : `${n} ${plural(n,'участник','участника','участников')} · ≈${est} ${duelsWord(est)} · ~${minutes(est)} мин`;
    const st = done ? `<span class="ln-st done">Пара: ${esc(name(m.champ))}</span>` : m ? `<span class="ln-st">Позади ${m.played} из ≈${est} ${duelsOf(est)}</span>` : '';
    return `<button type="button" class="mini${done ? ' is-done' : ''}" data-k="${k}" ${ok ? '' : 'disabled'}>
      <span class="mini-faces" aria-hidden="true">${faces.map(id => face(id)).join('')}</span>
      <b>${esc(t)}</b><small>${esc(d)}</small>
      <small class="mini-n">${done ? '' : info}</small>${st}</button>`;
  }).join('');
}
/* побочный турнир личный: в комнату он не идёт, поэтому играем его вне комнаты */
function sideCtx(){ ui.miniFrom = ctx; if (ctx === 'room') setCtx('solo'); }
function startMini(k, fresh){
  const r = !fresh && miniRun(k);
  if (r){ sideCtx(); S = r; ui.ack = false; ui.toastKey = ''; ui.introKey = ''; ui.mode = 'play'; preloadAll(S.cfg.roster); go(); return; }
  const ids = themePool(k); if (ids.length < MIN_N) return;
  openBet(ids.sort((a, b) => IDX[a] - IDX[b]), [], false, k);   // порядок как в составе — так его однозначно восстановит ссылка
}

/* ================= старт ================= */
function settings(){
  return {
    who: document.querySelector('input[name=who]:checked').value,
    extra: $('#extra').checked,
    mode: document.querySelector('input[name=mode]:checked').value,
    pre: $('#prefilter').checked
  };
}
function pool(s){ return CH.filter(c => (s.extra || c[4] === 'core') && (s.who === 'all' || c[3] === s.who)).map(c => c[0]); }
function refreshStart(){
  if (sideOf(S) && !VIEW && !TOOLS) loadFor(ctx);   // на главном экране — всегда основной турнир
  const s = settings();
  ['all','m','f'].forEach(w => $('#cnt-' + w).textContent = pool({...s, who:w}).length);
  const n = pool(s).length;
  ['fast','normal','deep'].forEach(m => { const t = estimate(n, m); $('#est-' + m).innerHTML = `≈ ${t} ${duelsWord(t)}<br>~${minutes(t)} мин`; });
  $('#startNote').textContent = s.pre ? 'После чистки дуэлей станет меньше.' : (S.cfg ? 'Новый турнир заменит сохранённый.' : '');
  const banner = $('#roomBanner');
  if (ctx === 'room' && sess){
    banner.hidden = false;
    banner.innerHTML = `<span>Турнир пойдёт в зачёт комнаты <b>${esc(sess.code)}</b>.</span><span class="banner-acts"><button class="btn" type="button" id="toRoomStartBtn">Открыть комнату</button><button class="btn ghost" type="button" id="soloBtn">Играть без комнаты</button></span>`;
    $('#toRoomStartBtn').onclick = () => enterRoom(false);
    $('#soloBtn').onclick = () => { setCtx('solo'); refreshStart(); };
  } else if (sess && !VIEW && !TOOLS){
    /* играем без комнаты, но комната никуда не делась — вернуться можно одной кнопкой */
    banner.hidden = false;
    banner.innerHTML = `<span>Сейчас игра без комнаты. Комната <b>${esc(sess.code)}</b> ждёт.</span><span class="banner-acts"><button class="btn ghost" type="button" id="backRoomBtn">Вернуться в комнату</button></span>`;
    $('#backRoomBtn').onclick = () => enterRoom(false);
  } else banner.hidden = true;
  const r = $('#resume');
  if (S.cfg){
    const m = simulate(S.cfg, S.dec);
    r.hidden = false;
    if (m.kind === 'done'){ $('#resumeText').innerHTML = `Прошлый турнир завершён. Твоя пара: <b>${esc(name(m.champ))}</b>.`; $('#resumeBtn').textContent = 'Открыть результат'; }
    else { $('#resumeText').innerHTML = `Есть незаконченный турнир: позади <b>${m.played}</b> из примерно ${m.est} ${duelsOf(m.est)}.`; $('#resumeBtn').textContent = 'Продолжить'; }
  } else r.hidden = true;
  refreshRoomBox();
  refreshInstall();
  renderMinis();
  svRenderCta();
  renderDaily($('#dailyBox'), false);
  collRenderCta();
  renderGames();
  lnRenderCta();
}
function startFlow(){
  ui.betTheme = null; ui.betSide = null;
  const s = settings();
  if (s.pre) return openFilter();
  openBet(pool(s), []);
}

/* ================= чистка состава ================= */
function openFilter(){
  const ids = pool(settings());
  ui.off = new Set();
  const g = $('#fgrid'); g.innerHTML = '';
  showOrder(ids).forEach(id => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gcard'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `${face(id)}<span>${esc(BY[id].name)}</span>`;
    b.title = `${BY[id].name} — ${BY[id].title}`;
    b.addEventListener('click', () => {
      ui.off.has(id) ? ui.off.delete(id) : ui.off.add(id);
      b.classList.toggle('off', ui.off.has(id)); b.setAttribute('aria-pressed', String(ui.off.has(id)));
      refreshFilter();
    });
    g.appendChild(b);
  });
  show('scr-filter'); refreshFilter();
}
function refreshFilter(){
  const ids = pool(settings()), left = ids.length - ui.off.size, t = estimate(Math.max(left, MIN_N), settings().mode);
  $('#fcnt').innerHTML = `В турнире: <b>${left}</b> · убрано: ${ui.off.size} · ≈ ${t} ${duelsWord(t)}`;
  $('#fstart').disabled = left < MIN_N;
  $('#fstart').textContent = left >= MIN_N ? `Дальше (${left})` : `Нужно минимум ${MIN_N}`;
}

/* ================= ставка ================= */
function betTexts(forPartner){
  ui.betFor = forPartner ? 'partner' : null;
  $('#betEyebrow').textContent = forPartner ? 'Ставка на партнёра' : 'Ставка на старте';
  $('#betTitle').innerHTML = forPartner ? 'Кто станет парой партнёра?' : 'Кто, <span class="nowrap">по-твоему,</span> победит?';
  $('#betText').textContent = forPartner ? 'Выбери, кто, по-твоему, окажется на первом месте у партнёра. Ставки принимаются, пока партнёр не вышел в плей-офф. Партнёр увидит ставку только после своего финала, а итог будет на экране сравнения.' : 'Выбери того, кого сердце называет заранее. В конце узнаешь, сработала ли интуиция.';
  $('#bskip').textContent = forPartner ? 'Отмена' : 'Без ставки';
  $('#bstart').textContent = forPartner ? 'Поставить' : 'Начать турнир';
}
function openBet(roster, removed, forPartner, theme){
  betTexts(forPartner);
  ui.betTheme = forPartner ? null : theme || null; ui.betSide = null;
  if (ui.betTheme) $('#betEyebrow').textContent = `Мини-турнир «${themeOf(ui.betTheme)[1]}»`;
  ui.betRoster = roster; ui.betRemoved = removed; ui.bet = null;
  const g = $('#bgrid'); g.innerHTML = '';
  showOrder(roster).forEach(id => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gcard'; b.dataset.id = id; b.dataset.q = BY[id].name.toLowerCase();
    b.innerHTML = `${face(id)}<span>${esc(BY[id].name)}</span>`;
    b.title = `${BY[id].name} — ${BY[id].title}`;
    b.addEventListener('click', () => {
      ui.bet = ui.bet === id ? null : id;
      g.querySelectorAll('.gcard').forEach(x => x.classList.toggle('sel', x.dataset.id === ui.bet));
      $('#bcnt').innerHTML = ui.bet ? `Ставка: <b>${esc(name(ui.bet))}</b>` : 'Ставка не выбрана';
      $('#bstart').disabled = !ui.bet;
    });
    g.appendChild(b);
  });
  $('#betSearch').value = ''; $('#bcnt').textContent = 'Ставка не выбрана'; $('#bstart').disabled = true;
  show('scr-bet');
  if (forPartner && PB && roster.includes(PB.id)) g.querySelector(`[data-id="${PB.id}"]`).click();
}
function newTournament(roster, removed, bet){
  const s = settings(), side = ui.betTheme || ui.betSide;
  if (side) sideCtx();
  S = {cfg:{v:ENGINE_VERSION, who:s.who, extra:s.extra, mode:ui.betTheme ? 'deep' : s.mode, seed:(Math.random() * 4294967296) >>> 0, roster, removed, bet:bet || null}, dec:[]};
  if (ui.betTheme) S.cfg.theme = ui.betTheme;
  else if (ui.betSide) S.cfg.side = ui.betSide;
  ui.ack = false; ui.toastKey = ''; ui.introKey = ''; ui.mode = 'play';
  saveLocal(); preloadAll(roster); go();
}

/* ================= ход турнира ================= */
function go(){
  if (WATCHING) stopWatch();
  ui.mode = 'play';
  const m = simulate(S.cfg, S.dec);
  ui.cur = m;
  if (m.kind === 'done') return renderResult(m);
  if (m.stage === 'ub' && m.first && !ui.ack) return renderInter(m);
  const key = m.label + ':' + m.k;
  if (m.level && m.k === 0 && ui.introKey !== key){
    ui.introKey = key;
    const title = m.stage === 'final' ? 'Гранд-финал' : m.stage === 'lb' ? 'Финал сетки второго шанса' : m.label.includes('Финал') ? 'Финал сетки победителей' : m.label.includes('четвертьфинал') ? 'Четвертьфинал' : 'Полуфинал';
    const sub = m.stage === 'final' ? `${name(m.a)} или ${name(m.b)}` : m.of > 1 ? `${m.of} ${duelsWord(m.of)} · ${m.stage === 'ub' ? 'сетка победителей' : 'сетка второго шанса'}` : 'Одна дуэль решит, кто пройдёт дальше';
    show('scr-duel'); renderDuel(m, true);
    FX.setLevel(m.level);
    FX.intro(m.level, title, sub).then(() => {});
    return;
  }
  renderDuel(m);
}
function stageLabel(m){
  if (m.stage === 'swiss') return `Отбор · круг ${m.round} из ${m.R}`;
  if (m.stage === 'battle') return `Битвы за место · раунд ${m.round}`;
  if (m.stage === 'dispute') return `Спорные места · ${m.line}`;
  return m.label;
}
function setCard(i, id){
  const c = BY[id], p = PROFILE[id], im = $('#img' + i);
  im.classList.remove('broken'); im.dataset.id = id; im.src = imgHD(id); im.alt = c.name;
  $('#nm' + i).textContent = c.name;
  $('#tt' + i).textContent = c.title;
  $('#ds' + i).textContent = p[3];
  const card = $('#card' + i); card.className = 'pick'; card.style.transform = '';
  card.setAttribute('aria-label', `Выбрать: ${c.name}, ${c.title}. ${p[3]}`);
  fitName($('#nm' + i));
}
/* имя не рвём посреди слова: если самое длинное слово не влезает, уменьшаем шрифт */
function fitName(el){
  el.style.fontSize = '';
  if (!el.clientWidth) return;
  let fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
  while (el.scrollWidth > el.clientWidth + 1 && fs > 12 && n++ < 40){ fs -= 1; el.style.fontSize = fs + 'px'; }
}
let fitT = 0;
const refitNames = () => { if (ui.screen === 'scr-duel'){ fitName($('#nm0')); fitName($('#nm1')); } };
window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(refitNames, 120); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(refitNames);
function renderDuel(m, silent){
  if (ui.screen !== 'scr-duel') show('scr-duel');
  $('#stage').textContent = stageLabel(m);
  const est = S.cfg && S.cfg.theme && S.cfg.mode === 'deep' ? sideEst(m, S.cfg.roster.length) : m.est;
  $('#counter').textContent = (m.of > 1 ? `Дуэль ${m.k + 1} из ${m.of}` : 'Решающая дуэль') + ` · всего ${m.played} из ≈${est}`;
  $('#barFill').style.width = Math.min(99.5, 100 * m.played / est).toFixed(2) + '%';
  const egg = EGG[m.a + '|' + m.b], p = $('#prompt'), sp = $('#subprompt');
  p.classList.toggle('final', m.stage === 'final');
  p.classList.toggle('egg', !!egg && m.stage !== 'final');
  if (m.stage === 'final'){ p.textContent = 'Гранд-финал. Кто твоя пара?'; sp.hidden = !egg; sp.textContent = egg || ''; }
  else { p.textContent = egg || ((m.stage === 'lb' && m.last) ? 'Кто выйдет в гранд-финал?' : PROMPTS[m.played % PROMPTS.length]); sp.hidden = true; }
  setCard(0, m.a); setCard(1, m.b);
  const ar = $('#arena');
  ar.className = 'arena' + (m.level ? ' lv' + m.level : '');
  void ar.offsetWidth; ar.classList.add('enter');
  FX.setLevel(m.level || 0);
  $('#undoBtn').hidden = false; $('#undoBtn').disabled = S.dec.length === 0;
  $('#watchBar').hidden = true;
  $('#bracketBtn').hidden = !['ub','lb','final'].includes(m.stage);
  $('#reveal').textContent = ''; $('#reveal').className = 'reveal';
  renderPartnerChip();
  applyHint();
  betWaitStart();
  if (!silent){
    const tk = m.stage + ':' + (m.round || m.label);
    if (m.k === 0 && ui.toastKey !== tk){
      ui.toastKey = tk;
      if (m.stage === 'swiss' && m.round > 1) toast(`Круг ${m.round}: теперь встречаются чемпионы с похожим счётом`);
      else if (m.stage === 'battle' && m.round === 1) toast('Битвы за место: дальше дерутся только те, чьё место ещё не ясно');
      else if (m.stage === 'dispute' && m.round === 1) toast('Спорные места: решаем, кто окажется выше границы тира');
      else if (m.stage === 'lb' && /раунд 1$/.test(m.label)) toast('Сетка второго шанса: проигравшие продолжают борьбу');
    }
    if (touch && !ui.swipeHinted && !store.get('rp-swipe-hint')){ ui.swipeHinted = true; store.set('rp-swipe-hint', 1); showSwipeHint(); }
  }
  preloadNext();
}
function preloadNext(){
  [0,1].forEach(d => { const n = simulate(S.cfg, S.dec.concat(d)); if (n.kind === 'duel'){ new Image().src = imgHD(n.a); new Image().src = imgHD(n.b); } });
}
function preloadAll(ids){ ids.forEach((id, i) => setTimeout(() => { new Image().src = img(id); }, 300 + i * 30)); }

function cardCenter(i){ const r = $('#card' + i).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .42]; }
function pick(side){
  if (ui.lock || ui.screen !== 'scr-duel' || !ui.cur || ui.cur.kind !== 'duel') return;
  if (ui.mode === 'play' && betWaiting()){ betWaitNudge(); return; }
  if (ui.mode === 'guess') return guessPick(side);
  if (ui.mode === 'battle') return battlePick(side);
  if (ui.mode === 'sync') return syncPick(side);
  if (ui.mode === 'watch') return watchHint(side);
  if (ui.mode === 'draft') return draftPick(side);
  if (ui.mode === 'skins') return skinPick(side);
  if (ui.mode === 'line') return linePick(side);
  ui.lock = true; hideSwipeHint();
  const m = ui.cur, cards = [$('#card0'), $('#card1')];
  cards.forEach(c => c.style.transform = '');
  cards[side].classList.add('chosen'); cards[1 - side].classList.add('lost');
  Sound.pick(m.level);
  if (m.level) FX.burst(...cardCenter(side), m.level);
  const final = m.stage === 'final';
  if (final){ Sound.fanfare(); FX.celebrate(); }
  $('#undoBtn').disabled = false;   // пока выбор не записан, его можно отменить
  ui.pickT = setTimeout(() => { ui.pickT = 0; S.dec.push(side); saveLocal(); ui.lock = false; if (ui.screen === 'scr-duel') go(); }, reduced ? 80 : final ? 1100 : m.level ? 520 : 340);
}
function undo(){
  if (ui.mode === 'skins') return skinUndo();
  if (ui.mode === 'line') return lineUndo();
  if (ui.mode !== 'play') return;
  /* «Назад» сразу после нажатия: выбор ещё не записан — просто отменяем его и остаёмся на этой же паре */
  if (ui.pickT){ clearTimeout(ui.pickT); ui.pickT = 0; ui.lock = false; go(); return; }
  if (ui.lock || !S.dec.length) return;
  S.dec.pop(); saveLocal();
  const m = simulate(S.cfg, S.dec);
  if (m.kind === 'duel' && ['swiss','battle','dispute'].includes(m.stage)) ui.ack = false;
  ui.introKey = '';
  go();
}

/* свайпы на телефоне */
let hintT = 0;
function showSwipeHint(){ const h = $('#swipeHint'); h.hidden = false; h.classList.remove('out'); clearTimeout(hintT); hintT = setTimeout(hideSwipeHint, 6000); }
function hideSwipeHint(){
  const h = $('#swipeHint'); if (h.hidden) return;
  clearTimeout(hintT); h.classList.add('out'); hintT = setTimeout(() => { h.hidden = true; h.classList.remove('out'); }, 300);
}
/* карта дуэли чуть наклоняется за курсором мыши, по ней бежит блик */
function bindTilt(){
  if (reduced || !(window.matchMedia && matchMedia('(hover: hover)').matches)) return;
  [0, 1].forEach(i => {
    const c = $('#card' + i);
    c.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || c.classList.contains('chosen') || c.classList.contains('lost')) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add('tilting');
      c.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 5).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('tilting'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
}
function bindSwipe(){
  const ar = $('#arena'); let x0 = null, y0 = 0, dx = 0, moved = false;
  ar.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; x0 = e.clientX; y0 = e.clientY; dx = 0; moved = false; hideSwipeHint(); });
  ar.addEventListener('pointermove', e => {
    if (x0 === null) return;
    dx = e.clientX - x0; const dy = e.clientY - y0;
    if (!moved && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { moved = true; ar.classList.add('swiping'); }
    if (!moved) return;
    const side = dx > 0 ? 1 : 0, k = Math.min(1, Math.abs(dx) / 90);
    [0,1].forEach(i => { const c = $('#card' + i); c.style.transform = i === side ? `translateY(${-6 * k}px) scale(${1 + .03 * k})` : `scale(${1 - .03 * k})`; c.classList.toggle('lean', i === side && k >= 1); });
  });
  const end = () => {
    if (x0 === null) return;
    const was = moved; x0 = null; ar.classList.remove('swiping');
    [0,1].forEach(i => { const c = $('#card' + i); c.classList.remove('lean'); });
    if (was && Math.abs(dx) >= 90){ ui.swallowClick = true; pick(dx > 0 ? 1 : 0); setTimeout(() => ui.swallowClick = false, 400); }
    else { [0,1].forEach(i => $('#card' + i).style.transform = ''); if (was){ ui.swallowClick = true; setTimeout(() => ui.swallowClick = false, 400); } }
  };
  ar.addEventListener('pointerup', end); ar.addEventListener('pointercancel', end);
}

/* ================= перед плей-офф ================= */
function renderInter(m){
  show('scr-inter');
  $('#interTitle').textContent = `В плей-офф выходят ${m.P}`;
  $('#interText').textContent = `Лучшие по рейтингу всех дуэлей. Плей-офф с двойным выбыванием: после первого поражения чемпион уходит в сетку второго шанса и продолжает бороться, вылетает только после второго. Впереди ${2 * m.P - 1} ${duelsWord(2 * m.P - 1)} вместе с гранд-финалом. Четвертьфинал, полуфинал и гранд-финал — с эффектами и звуком.`;
  $('#seedgrid').innerHTML = m.seeds.map((id, i) => `<div class="seed">${face(id)}<i>${i + 1}</i><span>${esc(BY[id].name)}</span></div>`).join('');
}

/* ================= сетка плей-офф ================= */
/* F — как показывать участника: по умолчанию чемпион, для турнира линейки — образ */
function bracketHTML(list, current, F = {face, name}){
  const by = side => { const r = {}; list.filter(x => x.side === side).forEach(x => (r[x.round] = r[x.round] || []).push(x)); return r; };
  const box = (x, extra = '') => `<div class="bm ${extra}">` + [x.a, x.b].map(id => `<div class="${x.w === id ? 'w' : ''}">${F.face(id)}<span>${esc(F.name(id))}</span></div>`).join('') + '</div>';
  const now = current && ['ub','lb','final'].includes(current.stage) ? `<div class="bm now">${[current.a, current.b].map(id => `<div>${F.face(id)}<span>${esc(F.name(id))}</span></div>`).join('')}</div>` : '';
  const side = (key, title) => {
    const rounds = by(key), keys = Object.keys(rounds).map(Number).sort((a,b) => a - b);
    const curHere = current && ((key === 'ub' && current.stage === 'ub') || (key === 'lb' && current.stage === 'lb') || (key === 'gf' && current.stage === 'final'));
    if (!keys.length && !curHere) return '';
    const cols = keys.map(k => `<div class="br-col"><small>${esc(rounds[k][0].name)}</small>${rounds[k].map(x => box(x, key === 'gf' ? 'gf' : '')).join('')}</div>`);
    if (curHere) cols.push(`<div class="br-col"><small>Сейчас</small>${now}</div>`);
    return `<div class="br-side"><h4>${title}</h4><div class="br-cols">${cols.join('')}</div></div>`;
  };
  const html = side('ub', 'Сетка победителей') + side('lb', 'Сетка второго шанса') + side('gf', 'Гранд-финал');
  return html ? `<div class="bracket">${html}</div>` : '<p class="muted">Плей-офф ещё не начался.</p>';
}
function openModal(html){ $('#modalBody').innerHTML = html; $('#modal').hidden = false; $('#modalClose').focus(); }
function closeModal(){ $('#modal').hidden = true; }
/* дополнительные типажи, которые чаще всего встречаются в топ-10 (не меньше двух раз) */
function tropeTop(order){
  const n = {}; order.slice(0, 10).forEach(id => tropesOf(id).forEach(k => n[k] = (n[k] || 0) + 1));
  return Object.entries(n).filter(e => e[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4);
}
function openProfile(id){
  const c = BY[id], p = PROFILE[id], place = ui.cur && ui.cur.order ? ui.cur.order.indexOf(id) + 1 : 0;
  openModal(`<div class="prof">${faceHD(id)}<div><p class="eyebrow">${place ? place + '-е место' : ''}</p><h3>${esc(c.name)}</h3><p class="muted">${esc(c.title)}</p>
    <div class="tags"><span>${esc(REGIONS[p[0]][0])}</span><span>${esc(CLASSES[p[1]][0])}</span><span>${esc(ARCH[p[2]][0])}</span>${tropesOf(id).map(k => `<span class="tr" title="${esc(TROPES[k][1])}">${esc(TROPES[k][0])}</span>`).join('')}</div>
    <p>${esc(p[4])}</p><p class="no">Почему может не сложиться: ${esc(p[5])}</p></div></div>`);
}

/* ================= итоги ================= */
function renderResult(m){
  show('scr-result'); FX.setLevel(0);
  const rk = S.cfg ? S.cfg.seed + ':' + m.champ : '';
  if (rk !== ui.revealKey && !reduced){ ui.revealKey = rk; const wn = $('#scr-result .winner'); wn.classList.remove('unveil'); void wn.offsetWidth; wn.classList.add('unveil'); }
  const w = BY[m.champ], pr = PROFILE[m.champ], V = !!VIEW;
  const th = S.cfg.theme && themeOf(S.cfg.theme), sv = S.cfg.side === 'sv';
  $('#wEyebrow').textContent = (V ? (VIEW.name ? `Выбор ${VIEW.name}` : 'Результат по ссылке') : th || sv ? 'Твоя пара' : 'Твоя пара в Рунтерре') + (th ? ` · мини-турнир «${th[1]}»` : sv ? ' · турнир звёздной свахи' : '');
  $('#typajH').textContent = V ? 'Типаж' : 'Твой типаж';
  if (V && VIEW.name) $('#certName').value = VIEW.name;
  setHD($('#wImg'), w.id); $('#wImg').alt = w.name;
  $('#wName').textContent = w.name; $('#wTitle').textContent = w.title;
  $('#wLong').textContent = pr[4];
  const q = quoteOf(m.champ), wq = $('#wQuote');
  wq.hidden = !q;
  if (q){
    wq.querySelector('p').innerHTML = q.lines.map(l => `<span>«${esc(l)}»</span>`).join('');
    wq.querySelector('cite').textContent = q.by ? `— ${q.by}` : '';
  }
  const beat = [...new Set(m.st[w.id].beat)].filter(id => id !== m.runner), lost = [...new Set(m.st[w.id].lost)], shown = beat.slice(-8);
  let path = '';
  if (shown.length) path += `По дороге к победе ${verb(w.id,'оказалась','оказался')} сильнее, чем ${listNames(shown)}${beat.length > shown.length ? ' и другие' : ''}. `;
  if (lost.length) path += `Сильнее ${lost.length > 1 ? 'были' : verb(lost[0],'была','был')} только ${listNames(lost)}, но второй шанс всё решил. `;
  path += `${verb(m.runner,'Последней соперницей','Последним соперником')} в гранд-финале ${verb(m.runner,'была','был')} ${name(m.runner)}.`;
  $('#wPath').textContent = path;
  const bl = $('#betLine');
  if (S.cfg.bet && BY[S.cfg.bet]){
    const place = m.order.indexOf(S.cfg.bet) + 1;
    bl.hidden = false;
    bl.innerHTML = `${face(S.cfg.bet)}<span>Ставка: <b>${esc(name(S.cfg.bet))}</b> — ${S.cfg.bet === m.champ ? 'интуиция сработала!' : place ? `${place}-е место` : 'убран(а) до турнира'}</span>`;
  } else bl.hidden = true;
  $('#podium').innerHTML = [[1,'2-е место'],[2,'3-е место']].filter(([i]) => m.order[i]).map(([i, lab]) => `<div class="pod">${face(m.order[i])}<div><small>${lab}</small><b>${esc(name(m.order[i]))}</b></div></div>`).join('');

  collTournament(m);
  dkTournament(m);
  if (ctx === 'room' && sess && !V) alSync(S);
  const badges = achievements(m, S.cfg), cf = ui.collFresh && ui.collFresh.seed === S.cfg.seed ? ui.collFresh.keys : [];
  $('#badgesSec').hidden = !badges.length && V;
  $('#badges').innerHTML = badges.map(b => `<div class="badge ${cf.includes(b.k) ? 'new' : ''}"><span class="hex" aria-hidden="true">${b.icon}</span><div><b>${esc(b.t)}</b><small>${esc(b.d)}</small>${cf.includes(b.k) ? '<em class="b-new">Новый в коллекции</em>' : ''}</div></div>`).join('')
    || '<p class="muted">В этот раз без значков: топ получился слишком разным. Попробуй ещё — их можно собирать.</p>';
  $('#collFromRes').hidden = V;

  const pf = profileOf(m.order), A = ARCH[pf.arch];
  $('#typaj').innerHTML = `<div><p class="eyebrow">${V ? 'Типаж' : 'Твой типаж'}</p><h3>${esc(A[0])}</h3><p style="margin-top:12px">${esc(A[1])}</p>
      ${pf.archSecond ? `<p class="muted" style="margin-top:10px">${V ? 'Ещё близко' : 'Ещё тебе близко'}: ${esc(ARCH[pf.archSecond][0].toLowerCase())}.</p>` : ''}
      ${pf.archWorst ? `<p class="muted">${V ? 'Совсем не то' : 'Совсем не твоё'}: ${esc(ARCH[pf.archWorst][0].toLowerCase())}.</p>` : ''}</div>
    <div class="facts">
      <div class="fact"><small>Самые яркие примеры в ${V ? 'топе' : 'твоём топе'}</small><b>${pf.archTop.length ? esc(listNames(pf.archTop)) : '—'}</b>${pf.archTop.length ? `<div class="faces">${pf.archTop.map(id => face(id)).join('')}</div>` : ''}</div>
      <div class="fact"><small>Любимый регион</small><b>${esc(REGIONS[pf.region][0])}: ${pf.regionTop.length} в топ-15</b><div class="faces">${pf.regionTop.map(id => face(id)).join('')}</div></div>
      ${(() => { const top = tropeTop(m.order); return top.length ? `<div class="fact"><small>Чаще всего в ${V ? 'топ-10' : 'твоём топ-10'}</small><div class="tr-chips">${top.map(([k, n]) => `<span title="${esc(TROPES[k][1])}">${esc(TROPES[k][0])} <b>${n}</b></span>`).join('')}</div></div>` : ''; })()}
      <div class="fact"><small>Любимый класс</small><b>${V ? esc(CLASSES[pf.cls][0]) : 'Ты выбираешь ' + esc(CLASSES[pf.cls][1])}</b><div class="faces">${pf.clsTop.map(id => face(id)).join('')}</div></div>
    </div>`;

  const t = $('#tiers'); t.innerHTML = `<h2>${V ? 'Тир-лист' : 'Твой тир-лист'}</h2>`;
  const sizes = tierSizesOf(m); let pos = 0;
  TIERS.forEach(([L, label, tok], ti) => { t.appendChild(tierRow(L, label, tok, m.order.slice(pos, pos + sizes[ti]), pos)); pos += sizes[ti]; });
  const removed = (S.cfg.removed || []).filter(id => BY[id]);
  if (removed.length) t.appendChild(tierRow('—', 'Сразу мимо', '--tX', removed, -1, true));

  $('#anti').innerHTML = antiTop(m.order).map(id => `<div class="card">${face(id)}<span class="stamp">НИ ЗА ЧТО</span><div class="txt"><b>${esc(name(id))}</b><p>${esc(PROFILE[id][5])}</p></div></div>`).join('');
  $('#bracketRes').innerHTML = bracketHTML(m.bracket);
  $('#copyFallback').hidden = true;
  $('#toRoomBtn').hidden = V || !(ctx === 'room' && sess);
  $('#selfBtn').hidden = !V; $('#shareBtn').hidden = V; $('#newBtn').hidden = V; $('#refinalBtn').hidden = V;
  /* побочный результат: можно пройти тему заново или вернуться к основному */
  $('#miniAgainBtn').hidden = V || !th;
  $('#mainResBtn').hidden = V || !sideOf(S) || !mainTour();
  $('#method').textContent = `${th ? `Мини-турнир «${th[1]}» на ${m.order.length} ${plural(m.order.length,'участника','участников','участников')}, у него свой результат: основной турнир он не заменяет. ` : sv ? 'Турнир звёздной свахи из лучших совпадений, у него свой результат: основной турнир он не заменяет. ' : ''}Режим «${MODES[S.cfg.mode].label}», ${m.total} ${duelsWord(m.total)}: ${m.R} ${plural(m.R,'круг','круга','кругов')} отбора, ${MODES[S.cfg.mode].L ? 'короткие битвы за выход в плей-офф' : 'битвы за место'}${MODES[S.cfg.mode].D ? ', спорные места' : ''} и плей-офф с двойным выбыванием на ${m.P}. Первые ${m.P} мест решены плей-офф, остальные стоят по рейтингу всех дуэлей с учётом силы соперников; если соседи по списку встречались, выше стоит победитель. ${V ? 'Результат открыт по ссылке и в этом браузере не сохраняется.' : 'Результат сохранён в этом браузере.'}`;
  drawCertPreview();
  renderMuCta(m);
  renderFdCta(m);
  renderSkCta(m);
  skWinnerImg(m);
  renderHeartMap(m);
  renderGlobalStats(m);
}
/* ================= взаимность: победитель задаёт вопросы, а ты отвечаешь ================= */
const MU_AX = ['brave','loyal','free','calm','fun','mind','dark','power'];
/* чего каждый типаж ждёт от пары */
const MU_PREF = {
  knight:{loyal:3, brave:2, calm:1}, dark:{dark:3, brave:2, free:1, power:1}, rebel:{free:3, brave:2, fun:2},
  sage:{calm:3, mind:2, loyal:1}, ruler:{power:3, loyal:2, mind:1}, joy:{fun:3, free:2, loyal:1},
  tragic:{loyal:3, calm:2, dark:1}, wild:{free:3, brave:2, dark:1}, mind:{mind:3, calm:1, power:2}
};
const MU_Q = [
  {q:() => 'Какое свидание тебе по душе?', o:[
    ['Ночная вылазка туда, куда нельзя', {brave:2, dark:1, free:1}], ['Тихий вечер и разговор до утра', {calm:2, loyal:1}],
    ['Шумный праздник и танцы до упаду', {fun:2, free:1}], ['Библиотека, музей или мастерская изобретателя', {mind:2, calm:1}]]},
  {q:id => `Я ${verb(id,'попала','попал')} в беду. Что ты сделаешь?`, o:[
    ['Брошусь на помощь, не раздумывая', {brave:2, loyal:1}], ['Составлю план и вытащу тебя с умом', {mind:2, power:1}],
    ['Буду рядом, что бы ни случилось', {loyal:2, calm:1}], ['Соберу друзей — вместе прорвёмся', {fun:2, loyal:1}]]},
  {q:() => 'Что для тебя важнее всего?', o:[
    ['Свобода', {free:2, brave:.5}], ['Верность', {loyal:2, calm:.5}], ['Сила и влияние', {power:2, brave:.5}], ['Знание', {mind:2, calm:.5}]]},
  {q:() => 'А если я покажу тебе свою тёмную сторону?', o:[
    ['Скажу, что она мне нравится', {dark:2, brave:1}], ['Приму тебя целиком, со всеми шрамами', {calm:2, loyal:1}],
    ['Помогу с ней справиться', {loyal:2, mind:1}], ['Покажу свою — у меня она не хуже', {fun:1, free:1, dark:1}]]},
  {q:() => 'Мы поспорили. Что дальше?', o:[
    ['Спорю до победы', {power:2, brave:1}], ['Ищу компромисс', {calm:1, loyal:1, mind:1}],
    ['Отшучусь — и мы уже смеёмся', {fun:2}], ['Уйду проветриться и вернусь, когда остыну', {free:2, calm:1}]]},
  {q:() => 'Где мы будем жить вместе?', o:[
    ['В шумном городе, где всё время что-то происходит', {mind:1, fun:1, power:1}, ['pil','zau','bil']],
    ['На краю света, только мы и дикая природа', {free:2, brave:1}, ['frl','ixt','void','sha']],
    ['Во дворце, поближе к власти', {power:2, dark:.5}, ['nox','dem','shu']],
    ['В тихом месте среди гор или у моря', {calm:2}, ['ion','tar']]]},
  {q:() => 'Какой подарок ты мне сделаешь?', o:[
    ['Оружие ручной работы', {brave:1, power:1}], ['Письмо, написанное от руки', {loyal:1, calm:1}],
    ['Билеты в неизвестность', {free:1, fun:1}], ['Редкую книгу или чертёж', {mind:2}]]}
];
const muVec = o => MU_AX.map(a => o[a] || 0);
function muCos(u, p){ let d = 0, a = 0, b = 0; for (let i = 0; i < u.length; i++){ d += u[i] * p[i]; a += u[i] * u[i]; b += p[i] * p[i]; } return a && b ? d / Math.sqrt(a * b) : 0; }
function muScore(id, ans){
  const pr = PROFILE[id] || [], p = muVec(MU_PREF[pr[2]] || MU_PREF.sage), u = MU_AX.map(() => 0), best = MU_AX.map(() => 0);
  MU_Q.forEach((q, i) => {
    muVec(q.o[ans[i]][1]).forEach((v, k) => u[k] += v);
    const sc = q.o.map(o => muCos(muVec(o[1]), p)); muVec(q.o[sc.indexOf(Math.max(...sc))][1]).forEach((v, k) => best[k] += v);
  });
  const r = Math.min(1, muCos(u, p) / (muCos(best, p) || 1));
  const home = MU_Q[5].o[ans[5]][2] || [], bonus = home.includes(pr[0]) ? 6 : 0;
  /* какой ответ понравился больше всего и какой меньше */
  const each = ans.map((a, i) => muCos(muVec(MU_Q[i].o[a][1]), p));
  const hi = each.indexOf(Math.max(...each)), lo = each.indexOf(Math.min(...each));
  return {pct:Math.min(99, Math.round(28 + 71 * Math.pow(r, 1.1)) + bonus), hi, lo, home:!!bonus};
}
function muVerdict(id, pct){
  const N = name(id);
  if (pct >= 90) return ['Взаимно!', `${N} ${verb(id,'выбрала','выбрал')} бы тебя в ответ — без единого сомнения.`];
  if (pct >= 75) return ['Почти взаимно', `${N} явно к тебе ${verb(id,'неравнодушна','неравнодушен')}. Ещё пара свиданий — и всё сложится.`];
  if (pct >= 55) return ['Есть искра', `${N} к тебе присматривается. Искра есть, но ${verb(id,'ей','ему')} нужно время.`];
  return ['Пока безответно', `${N} пока не ${verb(id,'уверена','уверен')}, что вы пара. Но сердце не всегда слушает ответы на вопросы.`];
}
const mu = {ans:[], champ:null, back:null};
function renderMuCta(m){
  const box = $('#muCta');
  if (VIEW){ box.hidden = true; return; }
  const r = S.mutual && S.mutual.champ === m.champ ? S.mutual : null, N = esc(name(m.champ));
  box.hidden = false;
  box.innerHTML = r
    ? `<p>Взаимность: <b>${r.pct}%</b> — ${esc(muVerdict(m.champ, r.pct)[0].toLowerCase().replace(/([^!?])$/, '$1.'))}</p><button class="btn ghost" type="button" id="muGo">Ответить заново</button>`
    : `<p><b>А это взаимно?</b> ${N} задаст тебе семь вопросов.</p><button class="btn" type="button" id="muGo">Узнать</button>`;
  $('#muGo').addEventListener('click', () => startMutual(m.champ));
}
function startMutual(id){
  mu.champ = id; mu.ans = [];
  show('scr-mutual'); FX.setLevel(0);
  const im = $('#muImg'); setHD(im, id); im.alt = name(id);
  renderMutual();
}
function renderMutual(){
  const id = mu.champ, i = mu.ans.length, body = $('#muBody');
  if (i >= MU_Q.length) return renderMutualResult();
  const q = MU_Q[i];
  body.innerHTML = `<p class="eyebrow">Взаимность · вопрос ${i + 1} из ${MU_Q.length}</p>
    <div class="bar" aria-hidden="true"><i style="width:${(100 * i / MU_Q.length).toFixed(1)}%"></i></div>
    <p class="mu-who">${face(id)}${esc(name(id))} спрашивает</p>
    <h2 class="mu-q">${esc(q.q(id))}</h2>
    <div class="mu-opts">${q.o.map((o, k) => `<button class="mu-opt" type="button" data-k="${k}"><i>${k + 1}</i><span>${esc(o[0])}</span></button>`).join('')}</div>
    <div class="res-actions"><button class="btn ghost" type="button" id="muBack">${i ? 'Назад' : 'К итогам'}</button></div>`;
  body.querySelectorAll('.mu-opt').forEach(b => b.addEventListener('click', () => muAnswer(+b.dataset.k)));
  $('#muBack').addEventListener('click', () => { if (mu.ans.length){ mu.ans.pop(); renderMutual(); } else go(); });
}
function muAnswer(k){
  if (mu.lock) return;
  const b = $(`#muBody .mu-opt[data-k="${k}"]`); if (!b) return;
  mu.lock = true; b.classList.add('on'); Sound.pick(0);
  setTimeout(() => { mu.lock = false; mu.ans.push(k); renderMutual(); }, reduced ? 60 : 260);
}
function renderMutualResult(){
  const id = mu.champ, r = muScore(id, mu.ans), [title, text] = muVerdict(id, r.pct), N = name(id);
  if (!VIEW && S.cfg){ S.mutual = {champ:id, a:mu.ans.slice(), pct:r.pct}; saveLocal(); }
  const hi = MU_Q[r.hi].o[mu.ans[r.hi]][0], lo = MU_Q[r.lo].o[mu.ans[r.lo]][0];
  const home = r.home ? ` А ещё ты угадываешь, где ${verb(id,'ей','ему')} хочется жить.` : '';
  const why = r.hi === r.lo ? (home ? `<p class="muted">${home.trim()}</p>` : '') : `<p class="muted">${esc(N)} особенно ${verb(id,'оценила','оценил')} ответ «${esc(hi)}», а вот «${esc(lo)}» ${verb(id,'её','его')} не впечатлил.${home}</p>`;
  $('#muBody').innerHTML = `<p class="eyebrow">Взаимность</p>
    <p class="mu-who">${face(id)}${esc(N)}</p>
    <p class="mu-pct">${r.pct}%</p>
    <h2>${esc(title)}</h2>
    <p>${esc(text)}</p>${why}
    <div class="res-actions"><button class="btn primary" type="button" id="muDone">К итогам</button><button class="btn ghost" type="button" id="muAgain">Ответить заново</button></div>`;
  if (!VIEW) collMutual(id, r.pct);
  if (r.pct >= 90){ Sound.fanfare(); FX.celebrate(); if (!VIEW) collEvent('mutual'); }
  $('#muDone').addEventListener('click', () => go());
  $('#muAgain').addEventListener('click', () => startMutual(id));
}

/* ================= карта сердца: откуда родом топ-20 ================= */
const REGION_TO = {ion:'в Ионию', nox:'в Ноксус', dem:'в Демасию', frl:'во Фрельйорд', pil:'в Пилтовер', zau:'в Заун', bil:'в Билджвотер',
  shu:'в Шуриму', tar:'на Таргон', ixt:'в Иштал', sha:'на Сумрачные острова', void:'в Бездну'};
let mapT = 0;
function renderHeartMap(m){
  const top = m.order.slice(0, 20), cnt = {};
  top.forEach(id => { const r = (PROFILE[id] || ['rt'])[0]; cnt[r] = (cnt[r] || 0) + 1; });
  const places = Object.keys(cnt).filter(k => k !== 'rt'), best = Math.max(0, ...places.map(k => cnt[k]));
  const lead = places.filter(k => cnt[k] === best), V = !!VIEW;
  $('#mapHead').textContent = best ? `Сердце тянется ${lead.map(k => REGION_TO[k]).join(' и ')}` : 'Сердце странствует';
  const parts = [];
  if (best) parts.push(lead.length > 1 ? `Оттуда по ${best} из ${top.length} ${V ? 'в топе' : 'в твоём топе'}.` : `${best} из ${top.length} ${V ? 'в топе' : 'в твоём топе'} — оттуда.`);
  parts.push(`Всего регионов: ${places.length}.`);
  if (cnt.rt) parts.push(cnt.rt === 1 ? 'Ещё один — странник без родного региона.' : `Ещё ${cnt.rt} — странники без родного региона.`);
  $('#mapText').textContent = parts.join(' ');
  clearTimeout(mapT);
  mapT = setTimeout(async () => {
    if (ui.cur !== m) return;
    const cv = await Share.heartMap(m, V && VIEW.name ? VIEW.name : '', 1), pv = $('#mapPreview');
    if (pv.width !== cv.width || pv.height !== cv.height){ pv.width = cv.width; pv.height = cv.height; }
    pv.getContext('2d').drawImage(cv, 0, 0);
  }, 260);
}
/* ================= статистика всех игроков: анонимно, только пара и топ-10 ================= */
const STATS_MIN_ROSTER = 40;   // совсем короткие составы в статистику основного турнира не идут
const newStatId = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
/* у основного турнира, каждого мини-турнира и турнира свахи статистика своя */
const statScope = T => sideOf(T) ? 'mini:' + sideOf(T) : 'main';
async function renderGlobalStats(m){
  const sec = $('#gSec'), box = $('#gStats');
  if (!Room.configured() || TOOLS){ sec.hidden = true; return; }
  const scope = statScope(S), main = scope === 'main', th = S.cfg.theme && themeOf(S.cfg.theme);
  const counted = !VIEW && (!main || S.cfg.roster.length >= STATS_MIN_ROSTER);
  $('#gTitle').textContent = th ? `Мини-турнир «${th[1]}» у всех игроков` : S.cfg.side === 'sv' ? 'Турнир свахи у всех игроков' : 'Среди всех игроков';
  sec.hidden = false; box.innerHTML = '<p class="muted">Считаем…</p>';
  try {
    if (counted){
      if (!S.statId){ S.statId = newStatId(); saveLocal(); }
      await Room.stats.submit({id:S.statId, scope, champ:m.champ, top:m.order.slice(0, 10), who:S.cfg.who, n:S.cfg.roster.length});
    }
    const g = await Room.stats.get(m.champ, scope);
    if (ui.cur !== m) return;
    box.innerHTML = statsHTML(m.champ, g, counted, scope);
  } catch(e){
    if (ui.cur === m) box.innerHTML = '<p class="muted">Статистика сейчас недоступна. Загляни позже.</p>';
  }
}
function statsHTML(id, g, counted, scope = 'main'){
  const total = +g.total || 0, mine = +g.mine || 0, nm = name(id), main = scope === 'main';
  const pc = n => { const v = total ? 100 * n / total : 0; return v > 0 && v < 1 ? '<1' : v.toLocaleString('ru-RU', {maximumFractionDigits: v < 10 ? 1 : 0}); };
  const note = `<p class="muted">Анонимно: в статистику попадают только итоговая пара и топ-10, без имён. ${main ? 'Мини-турниры, турнир свахи и турниры образов считаются отдельно.' : 'Здесь только этот же побочный турнир у других игроков, основной турнир считается отдельно.'}${counted ? '' : ' Результаты по ссылке не считаются.'}</p>`;
  if (!total) return `<div class="g-verdict"><h3>Пока пусто</h3><p>${main ? 'Полных турниров' : 'Результатов этого турнира'} в статистике ещё нет. Она появится, когда наберутся первые результаты.</p>${note}</div>`;
  const share = 100 * mine / total;
  let h, t;
  if (!mine){ h = 'Нетронутая пара'; t = `${nm} пока не ${verb(id,'стала','стал')} парой ни у кого из ${total} ${plural(total,'игрока','игроков','игроков')}.`; }
  else if (counted && mine === 1 && total >= 5){ h = 'Первооткрытие'; t = `${nm} — пара только у тебя из ${total} ${plural(total,'игрока','игроков','игроков')}.`; }
  else {
    h = share >= 15 ? 'Популярный выбор' : share >= 5 ? 'Частый выбор' : share >= 1.5 ? 'Редкий выбор' : 'Очень редкий выбор';
    t = `${nm} — пара у ${pc(mine)}% игроков (${mine} из ${total}), ${g.rank}-е место по популярности.`;
  }
  const top = +g.inTop > mine ? ` В топ-10 ${verb(id,'она попадает','он попадает')} у ${pc(+g.inTop)}% игроков.` : '';
  const early = total < 20 ? `<p class="muted">Статистика только начинает собираться: пока ${total} ${plural(total,'результат','результата','результатов')}.</p>` : '';
  const list = (g.top || []).filter(r => BY[r.id]).map(r => ({id:r.id, n:+r.n}));
  const max = Math.max(1, ...list.map(r => r.n));
  const row = (r, place) => `<div class="g-row ${r.id === id ? 'me' : ''}"><i>${place}</i>${face(r.id)}<b>${esc(name(r.id))}</b><small>${pc(r.n)}%</small><div class="g-bar"><span style="width:${(100 * r.n / max).toFixed(1)}%"></span></div></div>`;
  /* одинаковое число голосов — одно и то же место */
  let rows = list.map(r => row(r, 1 + list.filter(x => x.n > r.n).length)).join('');
  if (mine && !list.some(r => r.id === id)) rows += row({id, n:mine}, +g.rank);
  return `<div class="g-verdict"><h3>${h}</h3><p>${esc(t + top)}</p>${early}${note}</div>
    <div class="g-board"><p class="muted" style="font-size:13px">Чаще всего становятся парой</p>${rows}</div>`;
}
let certT = 0;
function drawCertPreview(){
  clearTimeout(certT);
  certT = setTimeout(async () => {
    const m = ui.cur; if (!m || m.kind !== 'done') return;
    const cv = await Share.certificate(m, $('#certName').value, 1);
    const pv = $('#certPreview'), cx = pv.getContext('2d');
    cx.clearRect(0, 0, pv.width, pv.height); cx.drawImage(cv, 0, 0, pv.width, pv.height);
  }, 200);
}
function tierRow(L, label, tok, ids, start, x){
  const row = document.createElement('div');
  row.className = 'tier' + (x ? ' x' : '');
  row.style.setProperty('--tc', `var(${tok})`);
  row.innerHTML = `<div class="tlab"><b>${L}</b><span>${label}</span></div><div class="tlist"></div>`;
  const list = row.querySelector('.tlist');
  ids.forEach((id, i) => {
    const d = document.createElement('button'); d.type = 'button'; d.className = 'th'; d.title = `${BY[id].name} — ${BY[id].title}`;
    d.style.cssText = 'padding:0;border:0;background:none;text-align:left;color:inherit;font:inherit';
    d.innerHTML = `${face(id)}${start >= 0 ? `<i>${start + i + 1}</i>` : ''}<span>${esc(BY[id].name)}</span>`;
    d.addEventListener('click', () => openProfile(id));
    list.appendChild(d);
  });
  return row;
}
function resultText(){
  const m = ui.cur; if (!m || m.kind !== 'done') return '';
  const sizes = tierSizesOf(m); let pos = 0;
  const lines = [`Пара из Рунтерры: ${name(m.champ)}`, `Типаж: ${ARCH[profileOf(m.order).arch][0]}`, ''];
  TIERS.forEach(([L, label], ti) => { const ids = m.order.slice(pos, pos + sizes[ti]); lines.push(`${L} · ${label.replace(/­/g,'')}: ${ids.map((id, i) => `${pos + i + 1}. ${name(id)}`).join(', ')}`); pos += sizes[ti]; });
  const removed = (S.cfg.removed || []).filter(id => BY[id]);
  if (removed.length) lines.push(`Сразу мимо: ${removed.map(name).join(', ')}`);
  return lines.join('\n');
}
/* ================= ссылка на результат =================
   Турнир детерминирован, поэтому в ссылку достаточно положить настройки, состав, сид, ставку и все выборы.
   Состав и выборы — битовые маски, всё вместе — base64url, около 200 символов. */
const SHARE_FMT = 1, MODE_KEYS = ['quick','normal','deep','fast'], WHO_KEYS = ['all','m','f'];   // порядок не менять: индекс хранится в ссылке
const IDX = {}; CH.forEach((c, i) => IDX[c[0]] = i);
function rosterHash(n){ let h = 2166136261; for (let i = 0; i < n; i++) for (const ch of CH[i][0]){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h & 0xffff; }
const b64u = bytes => { let t = ''; bytes.forEach(b => t += String.fromCharCode(b)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
function packResult(cfg, dec, who){
  const N = CH.length, L = Math.ceil(N / 8);
  const mask = ids => { const a = new Uint8Array(L); ids.forEach(id => { const i = IDX[id]; if (i != null) a[i >> 3] |= 1 << (i & 7); }); return a; };
  const d = new Uint8Array(Math.ceil(dec.length / 8)); dec.forEach((x, i) => { if (x) d[i >> 3] |= 1 << (i & 7); });
  const nm = who ? new TextEncoder().encode(who.slice(0, 40)) : new Uint8Array(0);
  const head = new Uint8Array(16), dv = new DataView(head.buffer);
  dv.setUint8(0, SHARE_FMT); dv.setUint8(1, cfg.v);
  dv.setUint8(2, Math.max(0, MODE_KEYS.indexOf(cfg.mode)) | (Math.max(0, WHO_KEYS.indexOf(cfg.who)) << 2) | ((cfg.extra ? 1 : 0) << 4));
  dv.setUint16(3, N); dv.setUint16(5, rosterHash(N)); dv.setUint32(7, cfg.seed >>> 0);
  dv.setUint16(11, cfg.bet && IDX[cfg.bet] != null ? IDX[cfg.bet] + 1 : 0); dv.setUint16(13, dec.length);
  dv.setUint8(15, cfg.theme ? THEMES.findIndex(t => t[0] === cfg.theme) + 1 : 0);   // тема мини-турнира
  const parts = [head, mask(cfg.roster), mask(cfg.removed || []), d, nm], out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let o = 0; parts.forEach(x => { out.set(x, o); o += x.length; });
  return b64u(out);
}
function unpackResult(t){
  const b = unb64u(t), dv = new DataView(b.buffer);
  if (b.length < 16 || dv.getUint8(0) !== SHARE_FMT) throw new Error('format');
  const v = dv.getUint8(1), fl = dv.getUint8(2), N = dv.getUint16(3);
  if (v !== ENGINE_VERSION || N > CH.length || rosterHash(N) !== dv.getUint16(5)) throw new Error('old');
  const L = Math.ceil(N / 8), nd = dv.getUint16(13), betI = dv.getUint16(11);
  const ids = a => { const r = []; for (let i = 0; i < N; i++) if (a[i >> 3] & (1 << (i & 7))) r.push(CH[i][0]); return r; };
  let o = 16;
  const roster = ids(b.subarray(o, o + L)); o += L;
  const removed = ids(b.subarray(o, o + L)); o += L;
  const db = b.subarray(o, o + Math.ceil(nd / 8)); o += Math.ceil(nd / 8);
  const dec = []; for (let i = 0; i < nd; i++) dec.push(db[i >> 3] & (1 << (i & 7)) ? 1 : 0);
  const who = o < b.length ? new TextDecoder().decode(b.subarray(o)).slice(0, 40) : '';
  const cfg = {v, who:WHO_KEYS[(fl >> 2) & 3] || 'all', extra:!!(fl & 16), mode:MODE_KEYS[fl & 3] || 'normal', seed:dv.getUint32(7), roster, removed, bet:betI && CH[betI - 1] ? CH[betI - 1][0] : null};
  const th = dv.getUint8(15); if (th && THEMES[th - 1]) cfg.theme = THEMES[th - 1][0];
  return {cfg, dec, who};
}
function resultLink(){
  const m = ui.cur; if (!m || m.kind !== 'done') return null;
  const code = packResult(S.cfg, S.dec, $('#certName').value.trim());
  /* самопроверка: ссылка должна воспроизводить ровно этот же результат */
  try { const r = unpackResult(code), mm = simulate(r.cfg, r.dec); if (mm.kind !== 'done' || mm.order.join() !== m.order.join()) return null; } catch(e){ return null; }
  return location.origin + location.pathname + '?r=' + code;
}
async function shareResult(){
  const url = resultLink(), m = ui.cur;
  if (!url) return toast('Не получилось собрать ссылку для этого турнира');
  if (navigator.share && touch){
    try { await navigator.share({title:'Пара из Рунтерры', text:`Моя пара в Рунтерре — ${name(m.champ)}. Весь тир-лист по ссылке:`, url}); return; }
    catch(e){ if (e && e.name === 'AbortError') return; }
  }
  const fallback = () => { const ta = $('#copyFallback'); ta.hidden = false; ta.value = url; ta.focus(); ta.select(); toast('Ссылка выделена, скопируй её вручную'); };
  try { navigator.clipboard.writeText(url).then(() => toast('Ссылка на результат скопирована'), fallback); } catch(e){ fallback(); }
}
function startView(code){
  let r = null;
  try { r = unpackResult(code); } catch(e){}
  if (!r || !validTournament(r) || simulate(r.cfg, r.dec).kind !== 'done'){ toast('Ссылка на результат повреждена или осталась от старой версии теста', 6000); return false; }
  VIEW = {name:r.who}; ctx = 'solo'; S = {cfg:r.cfg, dec:r.dec};
  go();
  return true;
}

function copyResult(){
  const text = resultText();
  const fallback = () => { const ta = $('#copyFallback'); ta.hidden = false; ta.value = text; ta.focus(); ta.select(); toast('Текст выделен, скопируй его вручную'); };
  try { navigator.clipboard.writeText(text).then(() => toast('Тир-лист скопирован'), fallback); } catch(e){ fallback(); }
}

/* ================= комната ================= */
function refreshRoomBox(){
  const box = $('#roomBox');
  if (!Room.configured()){
    box.hidden = false;
    $('#roomForms').hidden = true; $('#roomCurrent').hidden = true;
    $('#roomIntro').textContent = (window.RP_CONFIG && RP_CONFIG.roomNote) || 'Совместный режим ещё не подключён: в файле js/config.js нужно указать адрес и ключ Supabase.';
    return;
  }
  $('#roomIntro').textContent = 'Каждый проходит свой турнир на своём телефоне, а вы видите прогресс друг друга. В конце — сравнение вкусов и игра «Угадай мой выбор». А можно сыграть общий турнир: одна и та же пара у обоих одновременно.';
  const inRoom = !!sess, other = inRoom && ui.otherInvite && ui.otherInvite !== sess.code ? ui.otherInvite : null;
  $('#roomForms').hidden = inRoom && !other; $('#roomCurrent').hidden = !inRoom;
  if (inRoom) $('#roomCurrentText').innerHTML = other
    ? `Ссылка зовёт в комнату <b>${esc(other)}</b>, а ты сейчас в комнате <b>${esc(sess.code)}</b>. Если войдёшь в новую, вернуться в ${esc(sess.code)} с этого устройства будет нельзя.`
    : `Ты в комнате <b>${esc(sess.code)}</b> как ${esc(sess.name)}.`;
}
async function roomCreate(){
  const nm = $('#roomName').value.trim(); $('#roomErr').textContent = '';
  if (!nm) return $('#roomErr').textContent = 'Напиши своё имя — его увидит партнёр.';
  try { const r = await Room.create(nm); switchRoom({code:r.code, slot:r.slot, token:r.token, name:nm}); }
  catch(e){ $('#roomErr').textContent = e.message; }
}
async function roomJoin(){
  const nm = $('#roomName').value.trim(), code = $('#roomCode').value.trim().toUpperCase(); $('#roomErr').textContent = '';
  if (!nm) return $('#roomErr').textContent = 'Напиши своё имя — его увидит партнёр.';
  if (!/^[A-Z2-9]{6}$/.test(code)) return $('#roomErr').textContent = 'Код комнаты — 6 букв и цифр, например K7MPQ2.';
  try { const r = await Room.join(code, nm); switchRoom({code:r.code, slot:r.slot, token:r.token, name:nm}); }
  catch(e){ $('#roomErr').textContent = e.message; }
}
/* новая комната: всё, что осталось от прежней, сбрасываем */
function switchRoom(next){
  if (sub) sub.close(); sub = null;
  sess = next; sstore.set('rp-session', sess);
  roomData = null; online = new Set(); ui.otherInvite = null; WATCHING = false; HINT = null; RX = null;
  live.key = ''; live.shown = null;
  enterRoom(true);
}
/* stay — подключиться к комнате, но остаться на главном экране (так сайт открывается) */
function enterRoom(fresh, stay){
  setCtx('room');
  G = store.get(guessKey(sess.code)); PB = store.get(pbetKey(sess.code)); BT = store.get(battleKey(sess.code)); SY = store.get(syKey(sess.code));
  LB = store.get(lbKey()) || {bets:[]};
  CM = store.get(chatKey()) || {list:[]};
  DR = store.get(drKey());
  dkLoad();
  alLoad(); alSync(S);
  QZ = store.get(qzKey()); if (!(QZ && typeof QZ.id === 'string' && Array.isArray(QZ.a) && alDec(QZ.o))) QZ = null;
  if (sub) sub.close();
  sub = Room.subscribe(sess.code, sess, () => fetchRoom(), slots => { online = new Set(slots); if (ui.screen === 'scr-room') renderRoom(); renderPartnerChip(); });
  clearInterval(pollT); pollT = setInterval(() => { if (!document.hidden) fetchRoom(); }, 20000);
  if (stay){ show('scr-start'); refreshStart(); } else { show('scr-room'); renderRoom(); }
  fetchRoom().then(() => { if (fresh) pushState(true); });
}
/* выйти из комнаты насовсем: место в ней остаётся занятым, вернуться с этого устройства нельзя */
function confirmLeave(){
  if (!sess) return;
  openModal(`<p class="eyebrow">Комната ${esc(sess.code)}</p><h2>Выйти из комнаты?</h2>
    <p style="margin-top:12px">Вернуться в неё будет нельзя: твоё место останется занятым, и войти заново по коду не получится. Турнир комнаты, колода, драфт и переписка пропадут для тебя.</p>
    <p class="muted" style="margin-top:8px">Чтобы просто сыграть одному, выходить не нужно: на главном экране есть кнопка «Играть без комнаты».</p>
    <div class="res-actions" style="margin-top:16px"><button class="btn primary" type="button" id="leaveNo">Остаться</button><button class="btn ghost" type="button" id="leaveYes">Выйти насовсем</button></div>`);
  $('#leaveNo').addEventListener('click', closeModal);
  $('#leaveYes').addEventListener('click', () => { closeModal(); leaveRoom(); });
}
function leaveRoom(){
  if (sub) sub.close(); sub = null; clearInterval(pollT);
  sstore.del('rp-session'); sess = null; roomData = null; G = null; PB = null; BT = null; RX = null; SY = null; LB = null; CM = null; DR = null; DK = null; AL = null; QZ = null;
  hideLive(); live.key = ''; live.shown = null;
  setCtx('solo'); show('scr-start'); refreshStart();
}
async function fetchRoom(){
  if (!sess) return;
  try { roomData = await Room.get(sess.code); $('#rErr').textContent = ''; }
  catch(e){ $('#rErr').textContent = e.message; return; }
  if (ui.screen === 'scr-room') renderRoom();
  if (ui.screen === 'scr-compare') renderCompare();
  renderPartnerChip();
  live.resolved = lbResolve();
  betWaitCheck();
  checkChat();
  checkLive();
  syncOnFetch();
  draftOnFetch();
  deckOnFetch();
  quizOnFetch();
  if (ui.screen === 'scr-album') renderAlbum();
  if (ui.mode === 'watch') renderWatch();
  else applyHint();
}
const partner = () => roomData && sess && roomData.players.find(p => p.slot !== sess.slot);
/* турнир комнаты: если сейчас открыт одиночный («Играть без комнаты»), берём сохранённый турнир комнаты */
function roomTour(){
  if (ctx === 'room') return S;
  const v = sess && store.get(roomKey(sess.code));
  return validTournament(v) ? v : {cfg:null, dec:[]};
}
function myState(){
  const st = {v:ENGINE_VERSION, at:Date.now()}, T = roomTour();
  if (T.cfg){
    const m = simulate(T.cfg, T.dec);
    Object.assign(st, {cfg:T.cfg, dec:T.dec, played:m.played != null ? m.played : m.total, est:m.est || m.total, done:m.kind === 'done', champ:m.kind === 'done' ? m.champ : null});
  }
  if (G) st.guess = {target:G.target, seed:G.seed, total:G.list.length, correct:G.picks.filter(p => p.ok).length, answered:G.picks.length, done:!!G.done};
  if (PB) st.pbet = PB.id;
  if (BT) st.battle = BT;
  if (RX) st.react = RX;
  if (SY) st.sync = SY;
  if (DR) st.draft = DR;
  if (DK && Object.keys(DK.c).length) st.deck = {c:DK.c};
  alSync(T);
  if (AL && (AL.list.length || AL.q.length)) st.album = {list:AL.list, q:AL.q};
  if (QZ) st.quiz = QZ;
  if (T.cfg && T.skins && T.skins.fav != null && st.champ === T.skins.c) st.skin = {c:T.skins.c, n:T.skins.fav, name:skName(T.skins, T.skins.fav)};
  if (WATCHING) st.watching = true;
  if (HINT) st.hint = HINT;
  if (CM && CM.list.length) st.chat = CM.list.slice(-CHAT_KEEP);
  if (LB && LB.bets.length) st.hearts = lbSummary();
  if (liveOn()) st.news = true;   // партнёр видит новости из плей-офф — значит, может ставить
  const lastBet = LB && LB.bets.length ? LB.bets[LB.bets.length - 1] : null;
  if (lastBet && lastBet.r == null) st.lbet = {s:lastBet.s, i:lastBet.i};   // только сам факт ставки, без выбора
  const dm = dailyMine(), dk = Object.keys(dm).sort().slice(-60);
  if (dk.length){ st.daily = {}; dk.forEach(k => st.daily[k] = dm[k]); }
  return st;
}
/* если партнёр смотрит мой турнир, выбор уходит почти сразу, иначе — пачкой раз в секунду с небольшим */
const partnerWatching = () => { const pp = partner(); return !!(pp && pp.state && pp.state.watching && online.has(pp.slot)); };
function queueSync(){ if (!sess) return; clearTimeout(saveT); saveT = setTimeout(() => pushState(), partnerWatching() || ui.betWait ? 120 : 1200); }
async function pushState(quiet){
  if (!sess) return; clearTimeout(saveT);
  try { await Room.save(sess.code, sess.token, myState()); if (sub) sub.ping(); if (!quiet) fetchRoom(); }
  catch(e){ if (/не принимает изменения/.test(e.message) && !ui.badToken){ ui.badToken = true; toast(e.message, 6000); } }
}
function playerState(p){
  const s = p && p.state || {};
  if (!s.cfg || s.v !== ENGINE_VERSION || !validTournament({cfg:s.cfg, dec:s.dec || []})) return {status:'idle'};
  const m = simulate(s.cfg, s.dec || []);
  return m.kind === 'done' ? {status:'done', m, s} : {status:'play', m, s};
}
function renderRoom(){
  if (!sess) return;
  $('#rCode').textContent = sess.code;
  const players = roomData ? roomData.players : [{slot:sess.slot, name:sess.name, state:{}}];
  const pp = partner();
  $('#rHint').textContent = pp ? 'Вы оба в комнате. Каждый проходит свой турнир; прогресс обновляется сам.' : `Отправь партнёру приглашение со ссылкой или кодом ${sess.code}. Пока можно начинать свой турнир.`;
  const card = p => {
    const me = p.slot === sess.slot, ps = me ? (S.cfg ? {status: simulate(S.cfg, S.dec).kind === 'done' ? 'done' : 'play', m: simulate(S.cfg, S.dec)} : {status:'idle'}) : playerState(p);
    const on = me || online.has(p.slot);
    let body = '';
    if (ps.status === 'idle') body = '<p class="muted">Ещё не начал(а) турнир.</p>';
    if (ps.status === 'play') body = `<p>Позади ${ps.m.played} из ≈${ps.m.est} ${duelsOf(ps.m.est)}</p><div class="pbar"><i style="width:${Math.min(100, 100 * ps.m.played / ps.m.est).toFixed(1)}%"></i></div>`;
    if (ps.status === 'done'){
      const sv = me ? (S.skins && S.skins.c === ps.m.champ && S.skins.fav != null ? {n:S.skins.fav, name:skName(S.skins, S.skins.fav)} : null)
        : (p.state && p.state.skin && p.state.skin.c === ps.m.champ && Number.isInteger(p.state.skin.n) && typeof p.state.skin.name === 'string' ? p.state.skin : null);
      body = `<div class="champ">${sv && sv.n ? `<img src="${skinArt(ps.m.champ, sv.n)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${img(ps.m.champ)}'">` : face(ps.m.champ)}<div><small class="muted">Пара в Рунтерре</small><br><b>${esc(name(ps.m.champ))}</b>${sv ? `<br><small class="muted">Любимый образ: ${esc(sv.name.slice(0, 80))}</small>` : ''}</div></div>`;
    }
    /* «Угадай мой выбор» считается только по текущему турниру того, чьи выборы угадывали */
    const gs = me ? (guessFresh() && {correct:G.picks.filter(x => x.ok).length, total:G.list.length, done:G.done})
      : (p.state && p.state.guess && (p.state.guess.seed == null || (roomTour().cfg && p.state.guess.seed === roomTour().cfg.seed)) ? p.state.guess : null);
    if (gs && gs.done) body += `<p class="muted">Угадал(а) выборы партнёра: ${num(gs.correct)} из ${num(gs.total)}</p>`;
    const hs = me ? (LB && LB.bets.length ? lbSummary() : null) : (p.state && p.state.hearts);
    if (hs && hs.bal != null) body += `<p class="muted">Ставки в плей-офф: <b class="hearts">${num(hs.bal)} ❤</b>${num(hs.n) ? ` · угадано ${num(hs.won)} из ${num(hs.n)}` : ''}</p>`;
    if (me && PB && BY[PB.id]){
      const pst = playerState(partner());
      body += `<p class="muted">Ставка на пару партнёра: <b>${esc(name(PB.id))}</b>${pst.status === 'done' ? ' — ' + (PB.id === pst.m.champ ? 'угадано!' : (pst.m.order.indexOf(PB.id) + 1 ? `${pst.m.order.indexOf(PB.id) + 1}-е место` : 'не участвовал(а)')) : ''}</p>`;
    }
    if (!me && p.state && p.state.pbet && BY[p.state.pbet]){
      const myDone = !!S.cfg && simulate(S.cfg, S.dec).kind === 'done';
      body += `<p class="muted">Сделал(а) ставку на твою пару${myDone ? `: <b>${esc(name(p.state.pbet))}</b>` : ' — узнаешь после своего финала'}</p>`;
    }
    return `<div class="pcard ${me ? 'me' : ''}"><div class="who"><span class="dot ${on ? 'on' : ''}"></span>${esc(p.name)} ${me ? '<small>это ты</small>' : on ? '<small>в сети</small>' : ''}</div>${body}</div>`;
  };
  renderSyncBox();
  renderDraftBox();
  renderQuizBox();
  renderChat();
  renderDeckBox();
  renderDaily($('#rDaily'), true);
  $('#rPlayers').innerHTML = players.map(card).join('') + (pp ? '' : '<div class="pcard"><div class="who"><span class="dot"></span>Ждём партнёра…</div><p class="muted">Когда партнёр войдёт по коду, он появится здесь.</p></div>');
  const mine = S.cfg ? simulate(S.cfg, S.dec) : null, their = playerState(pp);
  const acts = [];
  if (!mine) acts.push(`<button class="btn primary" type="button" data-act="start">Начать свой турнир</button>`);
  else if (mine.kind === 'duel') acts.push(`<button class="btn primary" type="button" data-act="resume">Продолжить (${mine.played} из ≈${mine.est})</button>`);
  else acts.push(`<button class="btn primary" type="button" data-act="result">Мой результат</button>`);
  if (pp && their.status === 'done'){
    if (!guessFresh() || !G.done) acts.push(`<button class="btn" type="button" data-act="guess">${guessFresh() && G.picks.length ? 'Продолжить угадывать' : 'Угадать выборы: ' + esc(pp.name)}</button>`);
  }
  const bx = battleInfo();
  if (bx && !bx.same && !bx.my) acts.push(`<button class="btn" type="button" data-act="battle">Битва вкусов</button>`);
  if (pp && their.status === 'play') acts.push(`<button class="btn" type="button" data-act="watch">Смотреть турнир: ${esc(pp.name)}</button>`);
  if (pp && (their.status === 'idle' || (their.status === 'play' && !inPlayoff(their.m) && store.get(watchedKey()) !== their.s.cfg.seed))) acts.push(`<button class="btn" type="button" data-act="pbet">${PB ? 'Изменить ставку на пару партнёра' : 'Поставить на пару партнёра'}</button>`);
  if (pp && syncStatus().state === 'none') acts.push(`<button class="btn" type="button" data-act="sync-new">Общий турнир</button>`);
  if (pp && draftStatus().state === 'none') acts.push(`<button class="btn" type="button" data-act="draft-new">Драфт пары</button>`);
  if (pp && quizStatus().state === 'none' && quizReady()) acts.push(`<button class="btn" type="button" data-act="quiz-new">Викторина «Знаю тебя»</button>`);
  if (alCount()) acts.push(`<button class="btn" type="button" data-act="album">Альбом пары</button>`);
  if (mine && mine.kind === 'done' && their.status === 'done') acts.push(`<button class="btn" type="button" data-act="compare">Сравнить результаты</button>`);
  else if (pp) acts.push(`<button class="btn ghost" type="button" disabled>Сравнение откроется, когда оба закончат</button>`);
  $('#rActions').innerHTML = acts.join('');
  $('#rActions').querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => roomAction(b.dataset.act)));
}
/* ставка на партнёра: пока партнёр не закончил, можно поставить и передумать */
function openPartnerBet(){
  const pp = partner(), ps = playerState(pp);
  if (!pp) return toast('Сначала дождись партнёра в комнате');
  if (ps.status === 'done') return toast('Партнёр уже закончил — ставки закрыты');
  if (inPlayoff(ps.m)) return toast('Партнёр уже в плей-офф — ставки закрыты');
  if (ps.status === 'play' && store.get(watchedKey()) === ps.s.cfg.seed) return toast('Ты уже смотрел(а) этот турнир — ставка на пару закрыта');
  const roster = ps.status === 'play' ? ps.s.cfg.roster.slice() : CH.map(c => c[0]);
  openBet(roster, [], true);
}
function savePartnerBet(id){
  const pp = partner(); if (!pp || !id) return;
  PB = {id, on:pp.slot}; store.set(pbetKey(sess.code), PB); pushState(true);
  show('scr-room'); renderRoom(); toast('Ставка принята');
}
function betRows(){
  const pp = partner(), mine = S.cfg ? simulate(S.cfg, S.dec) : null, their = playerState(pp), rows = [];
  const verdict = (id, m) => { const pl = m.order.indexOf(id) + 1; return id === m.champ ? 'угадано!' : pl ? `${pl}-е место` : 'не участвовал(а)'; };
  if (PB && their.status === 'done') rows.push({who:sess.name, id:PB.id, txt:verdict(PB.id, their.m), win:PB.id === their.m.champ});
  const tb = pp && pp.state && pp.state.pbet;
  if (tb && BY[tb] && mine && mine.kind === 'done') rows.push({who:pp.name, id:tb, txt:verdict(tb, mine), win:tb === mine.champ});
  return rows;
}

function roomAction(a){
  if (a === 'start'){ setCtx('room'); show('scr-start'); refreshStart(); }
  if (a === 'resume' || a === 'result'){ setCtx('room'); preloadAll(S.cfg.roster); go(); }
  if (a === 'guess') startGuess();
  if (a === 'pbet') openPartnerBet();
  if (a === 'battle') startBattle();
  if (a === 'compare'){ show('scr-compare'); renderCompare(); }
  if (a === 'sync-new') syncSetup();
  if (a === 'watch') startWatch();
  if (a === 'sync-join') syncJoin();
  if (a === 'sync-go') startSync();
  if (a === 'sync-res') renderSyncResult();
  if (a === 'draft-new') draftSetup();
  if (a === 'draft-join') draftJoin();
  if (a === 'draft-no') draftDecline();
  if (a === 'draft-cancel') draftCancel();
  if (a === 'draft-open') openDraft();
  if (a === 'album') openAlbum();
  if (a === 'quiz-new') quizSetup();
  if (a === 'quiz-join') quizJoin();
  if (a === 'quiz-no') quizDecline();
  if (a === 'quiz-cancel') quizCancel();
  if (a === 'quiz-open') openQuiz();
  if (a === 'sync-cancel'){ SY = null; store.del(syKey(sess.code)); pushState(true); renderRoom(); }
}
function renderPartnerChip(){
  const chip = $('#partnerChip');
  if (!(ctx === 'room' && sess && ui.screen === 'scr-duel' && ui.mode === 'play')){ chip.hidden = true; return; }
  const pp = partner();
  if (!pp){ chip.hidden = false; chip.innerHTML = '<span class="dot"></span>Ждём партнёра'; return; }
  const ps = playerState(pp), on = online.has(pp.slot);
  chip.hidden = false;
  chip.innerHTML = `<span class="dot ${on ? 'on' : ''}"></span><b>${esc(pp.name)}</b> ` + (partnerWatching() ? '· смотрит твой турнир' : ps.status === 'done' ? '· уже нашёл(ла) пару' : ps.status === 'play' ? `· ${ps.m.played}/≈${ps.m.est}` : '· ещё не начал(а)') + CHIP_SAY;
}

/* сравнение */
function renderCompare(){
  const pp = partner(), mine = S.cfg ? simulate(S.cfg, S.dec) : null, their = playerState(pp);
  if (!pp || !mine || mine.kind !== 'done' || their.status !== 'done'){ $('#cTitle').textContent = 'Сравнение пока недоступно'; return; }
  const c = compareOrders(mine.order, their.m.order);
  /* «Родственные души»: одна пара на двоих и вкусы совпали на 80%+ */
  if (mine.champ === their.m.champ && c.percent >= 80) collEvent('kindred');
  $('#cTitle').textContent = `${sess.name} и ${pp.name}`;
  $('#cHead').innerHTML = `<div class="cmp-p">${face(mine.champ)}<small>${esc(sess.name)} · пара в Рунтерре</small><b>${esc(name(mine.champ))}</b></div>
    <div class="cmp-pct">${c.percent}%<small>совпадение вкусов</small></div>
    <div class="cmp-p">${face(their.m.champ)}<small>${esc(pp.name)} · пара в Рунтерре</small><b>${esc(name(their.m.champ))}</b></div>`;
  $('#cNote').textContent = mine.champ === their.m.champ ? 'Невероятно: у вас одна и та же пара! Придётся делиться.' : `Сравнение по ${c.n} персонажам, которые были у обоих. 50% — вкусы никак не связаны, 100% — полностью одинаковые.`;
  const row = (id, txt) => `<div class="lrow">${face(id)}<b>${esc(name(id))}</b><small>${txt}</small></div>`;
  const pos = (o, id) => o.indexOf(id) + 1;
  $('#cBoth').innerHTML = c.both.slice(0, 8).map(id => row(id, `#${pos(mine.order,id)} и #${pos(their.m.order,id)}`)).join('') || '<p class="muted">Общих любимцев в верхней пятой части нет.</p>';
  $('#cFights').innerHTML = c.fights.map(f => row(f.id, `${esc(sess.name)}: #${pos(mine.order,f.id)} · ${esc(pp.name)}: #${pos(their.m.order,f.id)}`)).join('');
  $('#cHate').innerHTML = c.hate.slice(0, 6).map(id => row(id, `#${pos(mine.order,id)} и #${pos(their.m.order,id)}`)).join('') || '<p class="muted">Общих аутсайдеров нет.</p>';
  const myG = guessFresh() && G.done ? `<p>${esc(sess.name)} угадывает выборы партнёра: <b>${G.picks.filter(x => x.ok).length} из ${G.list.length}</b>.</p>` : '';
  const thG = pp.state && pp.state.guess && pp.state.guess.done && (pp.state.guess.seed == null || pp.state.guess.seed === S.cfg.seed) ? `<p>${esc(pp.name)} угадывает выборы партнёра: <b>${+pp.state.guess.correct || 0} из ${+pp.state.guess.total || 0}</b>.</p>` : '';
  $('#cGuess').innerHTML = (myG + thG) || '<p class="muted">Пока никто не сыграл. Кнопка «Угадать выборы» — в комнате.</p>';
  const bh = battleHTML();
  $('#cBattleSec').hidden = !bh; $('#cBattle').innerHTML = bh;
  const bgo = $('#cBattleGo'); if (bgo) bgo.addEventListener('click', startBattle);
  const br = betRows();
  $('#cBetSec').hidden = !br.length;
  $('#cBets').innerHTML = br.map(r => `<div class="lrow bet-row ${r.win ? 'win' : ''}">${face(r.id)}<div><small class="who">${esc(r.who)} ставит</small><b>${esc(name(r.id))}</b></div><small>${r.txt}</small></div>`).join('');
  drawPairPreview();
}
/* данные для общего сертификата */
function pairData(){
  const pp = partner(), mine = S.cfg ? simulate(S.cfg, S.dec) : null, their = playerState(pp);
  if (!pp || !mine || mine.kind !== 'done' || their.status !== 'done') return null;
  const c = compareOrders(mine.order, their.m.order), skip = new Set([mine.champ, their.m.champ]);
  const ra = {}, rb = {}; mine.order.forEach((id, i) => ra[id] = i); their.m.order.forEach((id, i) => rb[id] = i);
  let wit = c.both.filter(id => !skip.has(id));
  if (wit.length < 2) wit = wit.concat(mine.order.filter(id => rb[id] != null && !skip.has(id) && !wit.includes(id)).sort((x, y) => (ra[x] + rb[x]) - (ra[y] + rb[y])));
  const me = sess.slot === 1;   // слева всегда тот, кто создал комнату
  const A = {name:sess.name, champ:mine.champ}, B = {name:pp.name, champ:their.m.champ};
  return {a: me ? A : B, b: me ? B : A, percent:c.percent, witnesses:wit.slice(0, 2), same: mine.champ === their.m.champ};
}
let pairT = 0;
function drawPairPreview(){
  clearTimeout(pairT);
  pairT = setTimeout(async () => {
    const d = pairData(); if (!d) return;
    const cv = await Share.pairCertificate(d, 1), pv = $('#pairPreview'), cx = pv.getContext('2d');
    cx.clearRect(0, 0, pv.width, pv.height); cx.drawImage(cv, 0, 0, pv.width, pv.height);
  }, 150);
}

/* ================= битва вкусов: победители встречаются в одной дуэли, голосуют оба ================= */
function battleInfo(){
  const pp = partner(), mine = S.cfg ? simulate(S.cfg, S.dec) : null, their = playerState(pp);
  if (!pp || !mine || mine.kind !== 'done' || their.status !== 'done') return null;
  const first = sess.slot === 1;
  const a = first ? mine.champ : their.m.champ, b = first ? their.m.champ : mine.champ, key = a + '|' + b;
  const tb = pp.state && pp.state.battle;
  return {a, b, key, same:a === b, A: first ? sess.name : pp.name, B: first ? pp.name : sess.name, pp,
    myChamp:mine.champ, theirChamp:their.m.champ,
    my: BT && BT.key === key ? BT.pick : null, their: tb && tb.key === key && (tb.pick === a || tb.pick === b) ? tb.pick : null};
}
function battleVerdict(x){
  if (!x.my || !x.their) return null;
  if (x.my === x.their) return {title:`Общая пара: ${name(x.my)}`, text: x.my === x.myChamp ? 'Голос партнёра — за твою пару. Решено!' : 'Твой голос — за пару партнёра. Решено!', win:x.my};
  if (x.my === x.myChamp) return {title:'Каждый остался при своём', text:'Никто не уступил. Похоже, вкусы у вас и правда разные — и это нормально.'};
  return {title:'Вы выбрали пары друг друга', text:'Каждый проголосовал за пару партнёра. Очень мило — или очень дипломатично.'};
}
function startBattle(){
  const x = battleInfo(); if (!x || x.same) return;
  ui.mode = 'battle'; show('scr-duel');
  ui.cur = {kind:'duel', a:x.a, b:x.b, level:3, stage:'tastes'};
  $('#stage').textContent = 'Битва вкусов';
  $('#counter').textContent = 'Одна дуэль · голоса откроются, когда проголосуют оба';
  $('#barFill').style.width = '100%';
  const p = $('#prompt'); p.className = 'prompt final'; p.textContent = 'Чья пара лучше?';
  const sp = $('#subprompt'); sp.hidden = false; sp.textContent = `${x.A} — слева, ${x.B} — справа`;
  setCard(0, x.a); setCard(1, x.b);
  const ar = $('#arena'); ar.className = 'arena lv3'; void ar.offsetWidth; ar.classList.add('enter');
  FX.setLevel(3);
  $('#undoBtn').hidden = true; $('#bracketBtn').hidden = true; $('#partnerChip').hidden = true;
  $('#reveal').textContent = ''; $('#reveal').className = 'reveal';
  FX.intro(3, 'Битва вкусов', `${name(x.a)} или ${name(x.b)}`, 'Вдвоём');
}
function battlePick(side){
  const x = battleInfo(); if (!x) return;
  ui.lock = true;
  const id = side ? x.b : x.a, cards = [$('#card0'), $('#card1')];
  cards[side].classList.add('chosen'); cards[1 - side].classList.add('lost');
  Sound.pick(3); FX.burst(...cardCenter(side), 3);
  BT = {key:x.key, pick:id}; store.set(battleKey(sess.code), BT); pushState(true);
  collDuels('bt:' + sess.code + ':' + x.key, 1);
  const r = $('#reveal'); r.className = 'reveal ok';
  r.textContent = x.their ? 'Голос принят — смотрим итог' : `Голос принят. Ждём, что выберет ${x.pp.name}`;
  setTimeout(() => {
    ui.lock = false; ui.mode = 'play'; show('scr-compare'); renderCompare();
    if (x.their){ Sound.fanfare(); FX.celebrate(); $('#cBattleSec').scrollIntoView({block:'center'}); }
  }, 1300);
}
function battleHTML(){
  const x = battleInfo(); if (!x) return '';
  if (x.same) return '<p class="muted">У вас одна и та же пара — сражаться не с кем.</p>';
  const faces = `<div class="bt-pair">${face(x.a)}<span>или</span>${face(x.b)}</div>`;
  if (!x.my) return `${faces}<p class="muted">Ваши пары встречаются в одной дуэли, голосуете оба. Голоса откроются, когда проголосуют оба.</p><div class="res-actions"><button class="btn primary" type="button" id="cBattleGo">Проголосовать</button></div>`;
  if (!x.their) return `${faces}<p class="muted">Твой голос принят: <b>${esc(name(x.my))}</b>. Ждём, что выберет ${esc(x.pp.name)}.</p>`;
  const v = battleVerdict(x), first = sess.slot === 1;
  const votes = [[first ? sess.name : x.pp.name, first ? x.my : x.their], [first ? x.pp.name : sess.name, first ? x.their : x.my]];
  return `<div class="bt-verdict"><h3>${esc(v.title)}</h3><p class="muted">${esc(v.text)}</p></div>
    <div class="list">${votes.map(([who, id]) => `<div class="lrow bet-row ${v.win === id ? 'win' : ''}">${face(id)}<div><small class="who">${esc(who)} голосует</small><b>${esc(name(id))}</b></div><small></small></div>`).join('')}</div>`;
}

/* ================= новости из плей-офф партнёра и реакции на них ================= */
const REACTS = ['❤️', '😍', '😱', '🙄'];
const live = {key:'', shown:null, t:0};
const liveOn = () => store.get('rp-live') !== false;
const inPlayoff = m => !!m && m.kind === 'duel' && ['ub','lb','final'].includes(m.stage);
const reactSeenKey = () => 'rp-react-seen-' + sess.code + '-' + sess.slot;
function liveWhere(m){
  if (m.stage === 'final') return 'в гранд-финале';
  if (m.stage === 'lb') return m.last ? 'в финале сетки второго шанса' : 'в сетке второго шанса';
  if (/1\/8/.test(m.label)) return 'в 1/8 финала';
  if (/четвертьфинал/.test(m.label)) return 'в четвертьфинале';
  if (/полуфинал/.test(m.label)) return 'в полуфинале';
  return 'в финале сетки победителей';
}
function checkLive(){
  if (!sess || ctx !== 'room' || TOOLS) return;
  const pp = partner(); if (!pp) return;
  checkReaction(pp);
  const ps = playerState(pp);
  if (ps.status === 'idle'){ live.key = ''; live.shown = null; return; }
  const dec = ps.s.dec || [], seed = ps.s.cfg.seed, key = seed + ':' + dec.length;
  if (key === live.key) return;
  const prev = live.shown; live.key = key;
  /* что партнёр выбрал в дуэли, которую мы только что показывали */
  const chose = prev && prev.seed === seed && dec.length === prev.idx + 1 ? (dec[prev.idx] ? prev.b : prev.a) : null;
  if (ps.status === 'done'){
    live.shown = null;
    if (chose && liveOn()) showLive({pp, done:true, champ:ps.m.champ, to:{seed, idx:dec.length}});
    return;
  }
  if (!inPlayoff(ps.m)){ live.shown = null; return; }
  live.shown = {seed, idx:dec.length, a:ps.m.a, b:ps.m.b};
  if (liveOn() && ui.mode !== 'watch') showLive({pp, m:ps.m, chose, to:{seed, idx:dec.length}});
}
function showLive(o){
  const el = $('#live');
  const faces = o.done ? face(o.champ) : face(o.m.a) + face(o.m.b);
  const top = o.done ? `${esc(o.pp.name)} нашёл(ла) пару` : `${esc(o.pp.name)} ${liveWhere(o.m)}`;
  const main = o.done ? esc(name(o.champ)) : `${esc(name(o.m.a))} или ${esc(name(o.m.b))}?`;
  const was = o.chose && !o.done ? `<small class="live-was">Выбор: ${esc(name(o.chose))}${lbLine()}</small>` : o.done && lbText() ? `<small class="live-was">${lbText()}</small>` : '';
  el.innerHTML = `<div class="live-faces">${faces}</div>
    <div class="live-txt">${was}<small>${top}</small><b>${main}</b>
      ${o.done ? '' : '<div class="lb" id="liveLb"></div>'}
      <div class="live-re">${REACTS.map(r => `<button type="button" data-r="${r}" aria-label="Ответить реакцией ${r}">${r}</button>`).join('')}</div>
      ${o.done ? '' : '<button class="live-watch" type="button">Смотреть вживую</button>'}
      <button class="live-off" type="button">Выключить эти новости</button>
    </div>
    <button class="live-x" type="button" aria-label="Скрыть">×</button>`;
  el.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => sendReaction(o, b.dataset.r)));
  el.querySelector('.live-x').addEventListener('click', hideLive);
  const lw = el.querySelector('.live-watch'); if (lw) lw.addEventListener('click', () => { hideLive(); startWatch(); });
  if (!o.done) lbRender($('#liveLb'), o.to.seed, o.to.idx, o.m.a, o.m.b);
  el.querySelector('.live-off').addEventListener('click', () => { setLive(false); toast('Новости из плей-офф выключены. Включить можно в комнате'); });
  el.hidden = false; void el.offsetWidth; el.classList.add('on');
  clearTimeout(live.t); live.t = setTimeout(hideLive, o.done ? 16000 : 14000);
}
function hideLive(){
  const el = $('#live'); clearTimeout(live.t);
  if (el.hidden) return;
  el.classList.remove('on'); live.t = setTimeout(() => { el.hidden = true; }, 260);
}
function setLive(on){
  store.set('rp-live', !!on); $('#liveToggle').checked = !!on;
  if (!on) hideLive(); else { live.key = ''; checkLive(); }
}
function sendReaction(o, e){
  RX = {to:o.to, e, at:Date.now()}; pushState(true);
  const re = $('#live .live-re'); if (re) re.innerHTML = `<span class="sent">${e} отправлено</span>`;
  clearTimeout(live.t); live.t = setTimeout(hideLive, 2200);
}
function checkReaction(pp){
  const r = pp.state && pp.state.react;
  if (!r || !r.at || !r.to || !S.cfg || r.to.seed !== S.cfg.seed || !REACTS.includes(r.e)) return;
  if (r.at <= (store.get(reactSeenKey()) || 0)) return;
  store.set(reactSeenKey(), r.at);
  if (Date.now() - r.at > 15 * 60 * 1000) return;      // старые реакции не показываем
  const m = simulate(S.cfg, S.dec.slice(0, Math.max(0, +r.to.idx || 0)));
  const about = m.kind === 'duel' ? `на «${name(m.a)} или ${name(m.b)}»` : `на твою пару: ${name(m.champ)}`;
  showReaction(pp.name, r.e, about);
}
let rxT = 0;
function showReaction(who, e, about){
  const el = $('#reactFx');
  el.innerHTML = `<span class="rx-e" aria-hidden="true">${e}</span><span class="rx-t"><b>${esc(who)}</b> отвечает ${esc(about)}</span>`;
  el.setAttribute('aria-label', `${who} отвечает ${about}: ${e}`);
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  Sound.pick(1);
  clearTimeout(rxT); rxT = setTimeout(() => { el.classList.remove('on'); rxT = setTimeout(() => { el.hidden = true; }, 260); }, 4600);
  if (reduced) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 5; i++){
    const f = document.createElement('span');
    f.className = 'rx-float'; f.textContent = e; f.setAttribute('aria-hidden', 'true');
    f.style.left = (r.left + 10 + Math.random() * Math.max(40, r.width - 40)) + 'px';
    f.style.top = (r.top + (r.top > innerHeight / 2 ? -10 : r.height + 140)) + 'px';
    f.style.animationDelay = (i * 120) + 'ms';
    document.body.appendChild(f); setTimeout(() => f.remove(), 2800 + i * 120);
  }
}

/* ================= дуэль дня: одна пара в сутки для всех игроков ================= */
const DAILY_KEY = 'rp-daily';
const dailyDay = (shift = 0) => new Date(Date.now() + 3 * 3600e3 + shift * 864e5).toISOString().slice(0, 10);   // сутки — по Москве
const dailyDate = d => new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'long', timeZone:'UTC'}).format(new Date(d + 'T00:00:00Z'));
/* новые участники попадают в дуэль дня со следующего дня после добавления — иначе пара текущего дня сменилась бы на ходу */
const DAILY_FROM = {Ekko:'2026-11-27', Omika:'2026-11-27', Lillia:'2026-11-28'};
function dailyPair(day){
  let h = 2166136261; for (const ch of 'rp-daily:' + day){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const r = mulberry32(h >>> 0), ids = CH.filter(c => c[4] === 'core' && !(DAILY_FROM[c[0]] > day)).map(c => c[0]);
  const a = ids[Math.floor(r() * ids.length)]; let b = a;
  while (b === a) b = ids[Math.floor(r() * ids.length)];
  return [a, b];
}
const dailyMine = () => store.get(DAILY_KEY) || {};
function voterId(){
  let v = store.get('rp-voter');
  if (!v){ v = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)); store.set('rp-voter', v); }
  return v;
}
/* выбор партнёра по дням: только из комнаты */
const dailyTheirs = () => {
  const pp = partner(), d = pp && pp.state && pp.state.daily, out = {};
  if (d && typeof d === 'object') Object.keys(d).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && BY[d[k]]) out[k] = d[k]; });
  return out;
};
function dailyStreak(mine, theirs){
  const key = d => d.toISOString().slice(0, 10), d = new Date(dailyDay() + 'T00:00:00Z');
  if (!(mine[key(d)] && theirs[key(d)])) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (mine[key(d)] && mine[key(d)] === theirs[key(d)]){ n++; d.setUTCDate(d.getUTCDate() - 1); }
  return n;
}
let dailyStats = {day:'', data:null};
async function dailyLoad(day){
  if (!Room.configured()) return null;
  dailyStats = {day, data:dailyStats.day === day ? dailyStats.data : null};   // помечаем день сразу, чтобы не грузить дважды
  try { dailyStats = {day, data:await Room.daily.get(day)}; } catch(e){}
  return dailyStats.data;
}
async function dailyVote(side){
  const day = dailyDay(), pair = dailyPair(day), mine = dailyMine();
  if (mine[day]) return;
  const pick = pair[side];
  mine[day] = pick;
  const keep = Object.keys(mine).sort().slice(-90), trimmed = {}; keep.forEach(k => trimmed[k] = mine[k]);
  store.set(DAILY_KEY, trimmed);
  Sound.pick(1);
  renderDailyAll();
  collDaily(); collDuels('day:' + day, 1);
  if (sess) dkDaily(day, pick);
  if (sess) pushState(true);
  if (Room.configured()){ try { await Room.daily.vote(day, voterId(), pick); } catch(e){} await dailyLoad(day); renderDailyAll(); }
}
function renderDailyAll(){
  renderDaily($('#dailyBox'), false);
  if (sess) renderDaily($('#rDaily'), true);
}
function renderDaily(box, inRoom){
  if (!box) return;
  const day = dailyDay(), [a, b] = dailyPair(day), mine = dailyMine()[day] || null;
  const pp = inRoom ? partner() : null, theirs = pp ? dailyTheirs() : {}, their = theirs[day] || null;
  if (mine && Room.configured() && dailyStats.day !== day) dailyLoad(day).then(renderDailyAll);   // общий счёт — только после своего голоса
  const data = dailyStats.day === day ? dailyStats.data : null, total = data ? data.total : 0;
  const pct = id => total ? Math.round(100 * ((data.picks || {})[id] || 0) / total) : 0;
  const card = (id, side) => {
    const c = BY[id], tags = (mine === id ? '<em class="me">Ты</em>' : '') + (mine && their === id ? `<em>${esc(pp.name)}</em>` : '');
    return `<button type="button" class="dcard ${mine ? (mine === id ? 'mine' : 'other') : ''}" data-side="${side}" ${mine ? 'disabled' : ''} aria-label="Выбрать: ${esc(c.name)}">
      <img src="${img(id)}" alt="" loading="lazy">${tags ? `<span class="dwho">${tags}</span>` : ''}
      ${mine && total ? `<span class="dpct">${pct(id)}%</span>` : ''}
      <span class="dcap"><b>${esc(c.name)}</b><small>${esc(c.title)}</small></span>
      ${mine && total ? `<span class="dbar"><i style="--p:${pct(id)}%"></i></span>` : ''}
    </button>`;
  };
  let note;
  if (!mine) note = 'С кем бы ты провёл(а) сегодняшний вечер? После голоса покажем, что выбрали остальные.' + (their ? ` ${esc(pp.name)} уже проголосовал(а) — узнаешь, за кого, после своего голоса.` : '');
  else {
    const p = pct(mine);
    note = total ? `${p >= 50 ? 'Ты с большинством' : 'Ты в меньшинстве'}: так же проголосовали ${p}% из ${total} ${plural(total,'игрока','игроков','игроков')}.` : 'Голос принят.';
    if (pp) note += their ? (their === mine ? ` ${esc(pp.name)} голосует так же — совпали!` : ` ${esc(pp.name)} голосует иначе: ${esc(name(their))}.`) : ` ${esc(pp.name)} ещё не голосовал(а).`;
  }
  const streak = pp ? dailyStreak(dailyMine(), theirs) : 0;
  box.hidden = false;
  box.innerHTML = `<div class="daily-txt">
      <h2>Дуэль дня</h2>
      <p class="daily-date">${dailyDate(day)} · новая пара в полночь по Москве</p>
      <p>${note}</p>
      ${streak > 1 ? `<p class="daily-streak">Серия совпадений: ${streak} ${plural(streak,'день','дня','дней')} подряд</p>` : ''}
    </div>
    <div class="daily-duel">${card(a, 0)}<span class="dvs" aria-hidden="true"><span>или</span></span>${card(b, 1)}</div>`;
  box.querySelectorAll('.dcard:not(:disabled)').forEach(btn => btn.addEventListener('click', () => dailyVote(+btn.dataset.side)));
}

/* ================= окно для ставок: в плей-офф партнёр успевает поставить сердечки до твоего выбора =================
   Ждём, только если партнёр в сети и следит за плей-офф (новости включены или он смотрит твой турнир).
   Ожидание заканчивается, как только партнёр поставил, или по таймеру. Его окно чуть короче — с запасом на задержку сети. */
const BET_WAIT = 12000, BET_WINDOW = 10000;
const betWaitDone = new Set();
const betKey = () => S.cfg ? S.cfg.seed + ':' + S.dec.length : '';
function partnerBetFor(key){
  const pp = partner(), b = pp && pp.state && pp.state.lbet;
  return !!(b && S.cfg && b.s === S.cfg.seed && b.i === S.dec.length && key === betKey());
}
function betWaitStart(){
  const m = ui.cur;
  if (ui.betWait && ui.betWait.key === betKey()) return;   // та же дуэль после перерисовки
  betWaitEnd(true);
  if (!(ctx === 'room' && sess && ui.mode === 'play' && m && m.kind === 'duel' && inPlayoff(m))) return;
  const pp = partner(), st = pp && pp.state || {};
  if (!pp || !online.has(pp.slot) || !(st.watching || st.news === true)) return;
  const key = betKey();
  if (betWaitDone.has(key) || partnerBetFor(key)) return;
  ui.betWait = {key, until:Date.now() + BET_WAIT, name:pp.name};
  $('#arena').classList.add('betwait');
  pushState(true);   // новая пара должна дойти до партнёра сразу, а не через секунду
  betWaitTick(); ui.betWaitT = setInterval(betWaitTick, 250);
}
const betWaiting = () => !!(ui.betWait && ui.betWait.key === betKey() && Date.now() < ui.betWait.until);
function betWaitTick(){
  const w = ui.betWait; if (!w) return;
  if (ui.screen !== 'scr-duel' || ui.mode !== 'play' || w.key !== betKey()) return betWaitEnd(true);
  const left = Math.ceil((w.until - Date.now()) / 1000);
  if (left <= 0) return betWaitEnd();
  const r = $('#reveal'); r.className = 'reveal wait';
  r.textContent = `${w.name} ставит сердечки на твой выбор · 0:${String(left).padStart(2, '0')}`;
}
function betWaitEnd(silent, text){
  clearInterval(ui.betWaitT);
  const w = ui.betWait; ui.betWait = null;
  $('#arena').classList.remove('betwait');
  if (!w) return;
  betWaitDone.add(w.key);
  if (silent || ui.screen !== 'scr-duel' || w.key !== betKey()) return;
  const r = $('#reveal'); r.className = 'reveal ok'; r.textContent = text || 'Можно выбирать';
  setTimeout(() => { if (r.textContent === (text || 'Можно выбирать')){ r.textContent = ''; r.className = 'reveal'; } }, 1800);
}
/* партнёр поставил или ушёл из сети — дальше не ждём */
function betWaitCheck(){
  const w = ui.betWait; if (!w) return;
  const pp = partner();
  if (partnerBetFor(w.key)) betWaitEnd(false, `${w.name} поставил(а) — выбирай!`);
  else if (!pp || !online.has(pp.slot)) betWaitEnd(false);
}
function betWaitNudge(){
  const r = $('#reveal'); r.classList.remove('nudge'); void r.offsetWidth; r.classList.add('nudge');
}

/* ================= быстрые фразы: готовые реплики и стикеры с чемпионами, без свободного текста ================= */
const PHRASES = ['Ты где? Жду в комнате', 'Начинаем?', 'Я уже в плей-офф!', 'Не подглядывай!', 'Посмотри мой турнир', 'Давай общий турнир',
  'Какой сложный выбор…', 'Вот это финал!', 'Спорим, угадаю твою пару?', 'Скорее заканчивай!', 'Ха-ха, серьёзно?', 'Люблю тебя ❤'];
const STICKERS = [['Braum', 'Я рядом'], ['Rakan', 'Скучаю'], ['Xayah', 'Ревную!'], ['Ahri', 'Подмигну'],
  ['Jinx', 'Бум!'], ['Ivern', 'Обнимаю'], ['Seraphine', 'Пою для тебя'], ['Gragas', 'Отметим!']];
const CHAT_KEEP = 10, CHAT_GAP = 1500;
const CHIP_SAY = '<svg class="chip-say" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';
const chatKey = () => 'rp-chat-' + (sess ? sess.code + '-' + sess.slot : '');
const chatSeenKey = () => 'rp-chat-seen-' + (sess ? sess.code + '-' + sess.slot : '');
const chatOk = c => c && c.at > 0 && ((c.k === 'p' && PHRASES[c.v] != null) || (c.k === 's' && STICKERS[c.v] && BY[STICKERS[c.v][0]]));
const chatText = c => c.k === 'p' ? PHRASES[c.v] : STICKERS[c.v][1];
const chatTheirs = () => { const pp = partner(), l = pp && pp.state && pp.state.chat; return Array.isArray(l) ? l.filter(chatOk).slice(-CHAT_KEEP) : []; };
function chatSend(k, v){
  if (!sess || !partner()) return toast('Сначала дождись партнёра в комнате');
  const now = Date.now(), last = CM.list.length ? CM.list[CM.list.length - 1].at : 0;
  if (now - last < CHAT_GAP || CM.list.filter(c => now - c.at < 60000).length >= 8) return toast('Не так быстро — подожди пару секунд');
  CM.list.push({at:now, k, v}); CM.list = CM.list.slice(-CHAT_KEEP);
  store.set(chatKey(), CM); Sound.pick(0); pushState(true);
  renderChat(true);
  return true;
}
/* лента и выбор фразы: в комнате и во всплывающем окне с любого экрана */
function chatFeedHTML(){
  const pp = partner(); if (!pp) return '';
  const all = CM.list.map(c => ({...c, me:true})).concat(chatTheirs().map(c => ({...c, me:false}))).sort((x, y) => x.at - y.at).slice(-8);
  if (!all.length) return '<p class="muted chat-empty">Здесь будут ваши фразы. Выбери любую ниже — партнёр увидит её на любом экране.</p>';
  return all.map(c => {
    const who = c.me ? 'Ты' : esc(pp.name);
    return c.k === 's'
      ? `<div class="msg st ${c.me ? 'me' : ''}"><img src="${img(STICKERS[c.v][0])}" alt=""><span><small>${who}</small><b>${esc(chatText(c))}</b></span></div>`
      : `<div class="msg ${c.me ? 'me' : ''}"><small>${who}</small><b>${esc(chatText(c))}</b></div>`;
  }).join('');
}
function chatPickHTML(){
  return `<div class="chat-ph">${PHRASES.map((t, i) => `<button type="button" data-ck="p" data-cv="${i}">${esc(t)}</button>`).join('')}</div>
    <div class="chat-st" role="group" aria-label="Стикеры">${STICKERS.map(([id, t], i) => `<button type="button" data-ck="s" data-cv="${i}" aria-label="Стикер: ${esc(name(id))}, ${esc(t)}"><img src="${img(id)}" alt="" loading="lazy"><small>${esc(t)}</small></button>`).join('')}</div>`;
}
function bindChatPick(root, after){
  root.querySelectorAll('[data-ck]').forEach(b => b.addEventListener('click', () => { if (chatSend(b.dataset.ck, +b.dataset.cv) && after) after(); }));
}
function renderChat(sent){
  const box = $('#rChat'); if (!box) return;
  const pp = partner();
  if (!pp || !CM){ box.hidden = true; return; }
  box.hidden = false;
  if (!box.querySelector('.chat-feed')){
    box.innerHTML = `<h2>Быстрые фразы</h2><div class="chat-feed" id="chatFeed" aria-live="polite"></div><div class="chat-pick">${chatPickHTML()}</div>`;
    bindChatPick(box);
  }
  const feed = $('#chatFeed'); feed.innerHTML = chatFeedHTML();
  feed.scrollTop = feed.scrollHeight;
  if (sent){ const l = feed.lastElementChild; if (l) l.classList.add('fresh'); }
}
function openChat(){
  if (ctx !== 'room' || !sess) return;
  if (!partner()) return toast('Сначала дождись партнёра в комнате');
  openModal(`<h2>Фраза для: ${esc(partner().name)}</h2><div class="chat-feed in-modal">${chatFeedHTML()}</div><div class="chat-pick">${chatPickHTML()}</div>`);
  const f = $('#modalBody .chat-feed'); f.scrollTop = f.scrollHeight;
  bindChatPick($('#modalBody'), () => { closeModal(); toast('Отправлено'); });
}
/* новые фразы партнёра: в комнате — в ленте, на других экранах — всплывающим окошком */
function checkChat(){
  const pp = partner(); if (!pp || !CM) return;
  const seen = store.get(chatSeenKey()) || 0, fresh = chatTheirs().filter(c => c.at > seen);
  if (!fresh.length) return;
  store.set(chatSeenKey(), Math.max(...fresh.map(c => c.at)));
  const c = fresh[fresh.length - 1];
  if (Date.now() - c.at > 15 * 60 * 1000) return;       // старые фразы только в ленте
  if (ui.screen === 'scr-room'){
    renderChat(); const l = $('#chatFeed').lastElementChild; if (l) l.classList.add('fresh');
    Sound.pick(1); return;
  }
  const el = $('#reactFx');
  el.innerHTML = c.k === 's'
    ? `<img class="rx-st" src="${img(STICKERS[c.v][0])}" alt=""><span class="rx-t"><b>${esc(pp.name)}</b>: ${esc(chatText(c))}</span>`
    : `<span class="rx-e" aria-hidden="true">💬</span><span class="rx-t"><b>${esc(pp.name)}</b>: ${esc(chatText(c))}</span>`;
  el.setAttribute('aria-label', `${pp.name}: ${chatText(c)}`);
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  Sound.pick(1);
  clearTimeout(rxT); rxT = setTimeout(() => { el.classList.remove('on'); rxT = setTimeout(() => { el.hidden = true; }, 260); }, 5200);
}

/* ================= ставки в прямом эфире: сердечки на выбор партнёра в плей-офф ================= */
const LB_START = 10;
const lbKey = () => 'rp-lbets-' + (sess ? sess.code + '-' + sess.slot : '');
const lbBalance = () => LB_START + (LB ? LB.bets.reduce((t, b) => t + (b.r || 0), 0) : 0);
/* сколько можно поставить прямо сейчас: ставки, которые ещё ждут выбора партнёра, уже на кону */
const lbAvail = () => lbBalance() - (LB ? LB.bets.filter(b => b.r == null && !b.free).reduce((t, b) => t + b.k, 0) : 0);
const lbSummary = () => ({bal:lbBalance(), won:LB.bets.filter(b => b.w).length, n:LB.bets.filter(b => b.r != null && !b.v).length});
const lbFind = (seed, idx) => LB && LB.bets.find(b => b.s === seed && b.i === idx);
/* разбираем ставки, по которым партнёр уже сделал выбор; если он начал турнир заново, ставка возвращается */
function lbResolve(){
  if (!LB || !LB.bets.length) return [];
  const ps = playerState(partner()), out = [];
  LB.bets.forEach(b => {
    if (b.r != null || !ps.s) return;
    if (ps.s.cfg.seed !== b.s){ b.r = 0; b.v = true; return; }
    const dec = ps.s.dec || [];
    if (dec.length > b.i){ b.w = dec[b.i] === b.p; b.r = b.w ? b.k : b.free ? 0 : -b.k; out.push(b); }
  });
  collHearts(out.filter(b => b.w).length);
  if (out.length || LB.bets.some(b => b.v)){ LB.bets = LB.bets.slice(-200); store.set(lbKey(), LB); if (out.length) pushState(true); }
  return out;
}
/* строчка про только что разыгранную ставку */
function lbText(){
  const b = (live.resolved || [])[0]; if (!b) return '';
  return b.w ? `Ставка сыграла: +${b.k} ❤` : b.free ? 'Ставка не сыграла' : `Ставка не сыграла: −${b.k} ❤`;
}
const lbLine = () => lbText() ? ' · ' + lbText().toLowerCase() : '';
function lbRender(box, seed, idx, a, bId){
  if (!box || !LB) return;
  const bet = lbFind(seed, idx), bal = lbAvail(), key = seed + ':' + idx;
  ui.lbSeen = ui.lbSeen || {};
  if (!ui.lbSeen[key]) ui.lbSeen[key] = Date.now();
  const leftMs = BET_WINDOW - (Date.now() - ui.lbSeen[key]);
  clearInterval(box.lbT);
  if (!bet && leftMs <= 0){ box.innerHTML = '<span class="lb-h lb-closed">Ставки на эту дуэль закрыты — жди следующую</span>'; return; }
  if (!bet){
    box.lbT = setInterval(() => {
      const ms = BET_WINDOW - (Date.now() - ui.lbSeen[key]), t = box.querySelector('.lb-t');
      if (!box.isConnected || lbFind(seed, idx)) return clearInterval(box.lbT);
      if (ms <= 0){ clearInterval(box.lbT); return lbRender(box, seed, idx, a, bId); }
      if (t) t.textContent = `0:${String(Math.ceil(ms / 1000)).padStart(2, '0')}`;
    }, 250);
  }
  if (bet){ box.innerHTML = `<span class="lb-h">Ставка: ${bet.k} ❤ — ${esc(name(bet.p ? bId : a))}${bet.free ? ' (бесплатная)' : ''} · свободно ${Math.max(0, bal)} ❤</span>`; return; }
  const k = Math.max(1, Math.min(ui.lbK || 1, bal || 1));
  box.innerHTML = `<span class="lb-h">${bal > 0 ? `Поставь сердечки на выбор · у тебя ${bal} ❤` : 'Сердечки кончились, но одна ставка — бесплатно'} · <b class="lb-t">0:${String(Math.ceil(leftMs / 1000)).padStart(2, '0')}</b></span>
    <span class="lb-k" role="group" aria-label="Сколько сердечек" ${bal > 0 ? '' : 'hidden'}>${[1, 2, 3].map(n => `<button type="button" data-k="${n}" class="${n === k ? 'on' : ''}" ${n > Math.max(1, bal) ? 'disabled' : ''}>${n}</button>`).join('')}</span>
    <span class="lb-p"><button type="button" data-p="0">❤ ${esc(name(a))}</button><button type="button" data-p="1">❤ ${esc(name(bId))}</button></span>`;
  box.querySelectorAll('[data-k]').forEach(btn => btn.addEventListener('click', () => { ui.lbK = +btn.dataset.k; lbRender(box, seed, idx, a, bId); }));
  box.querySelectorAll('[data-p]').forEach(btn => btn.addEventListener('click', () => {
    if (lbFind(seed, idx)) return;
    if (BET_WINDOW - (Date.now() - ui.lbSeen[key]) <= 0) return lbRender(box, seed, idx, a, bId);
    const cur = lbAvail(), free = cur <= 0;
    LB.bets.push({s:seed, i:idx, p:+btn.dataset.p, k:free ? 1 : Math.min(k, cur), free});
    store.set(lbKey(), LB); Sound.pick(0); pushState(true);
    lbRender(box, seed, idx, a, bId);
    if (box.id === 'liveLb'){ clearTimeout(live.t); live.t = setTimeout(hideLive, 6000); }
  }));
}

/* ================= совместный просмотр: турнир партнёра в прямом эфире ================= */
const watchedKey = () => 'rp-watched-' + (sess ? sess.code + '-' + sess.slot : '');
function startWatch(){
  const pp = partner(); if (!pp) return toast('Сначала дождись партнёра в комнате');
  const ps = playerState(pp);
  if (ps.status === 'idle') return toast(`${pp.name} ещё не начал(а) турнир`);
  if (ps.status === 'done') return toast(`${pp.name} уже нашёл(ла) пару`);
  if (!PB) store.set(watchedKey(), ps.s.cfg.seed);   // посмотрев ход турнира, ставить на пару уже нечестно
  ui.mode = 'watch'; ui.watch = null; ui.watchAnim = false; ui.lock = false;
  WATCHING = true; pushState(true);
  show('scr-duel'); renderWatch();
}
function stopWatch(){
  WATCHING = false; clearTimeout(ui.watchPoll); $('#watchBar').hidden = true; clearVtags();
  pushState(true);
}
function renderWatch(){
  if (ui.mode !== 'watch' || ui.watchAnim) return;
  const pp = partner();
  if (!pp){ stopWatch(); ui.mode = 'play'; show('scr-room'); renderRoom(); return; }
  clearTimeout(ui.watchPoll); ui.watchPoll = setTimeout(() => { if (ui.mode === 'watch') fetchRoom(); }, 4000);
  const ps = playerState(pp), dec = ps.s ? ps.s.dec || [] : [], seed = ps.s ? ps.s.cfg.seed : 0, prev = ui.watch;
  const cards = [$('#card0'), $('#card1')], r = $('#reveal');
  /* партнёр только что выбрал — показываем, кого */
  if (prev && prev.seed === seed && dec.length === prev.idx + 1){
    const side = dec[prev.idx];
    ui.watchAnim = true; ui.watch = null;
    cards[side].classList.add('chosen'); cards[1 - side].classList.add('lost');
    r.className = 'reveal ok'; r.textContent = `${pp.name} ${ps.status === 'done' ? 'нашёл(ла) пару' : 'выбрал(а)'}: ${name(side ? prev.b : prev.a)}`;
    const wl = $('#watchLb'), lt = lbText();
    if (lt && !wl.hidden) wl.innerHTML = `<span class="lb-h lb-res${live.resolved[0].w ? ' win' : ''}">${lt} · у тебя ${lbBalance()} ❤</span>`;
    Sound.pick(prev.level || 0);
    if (ps.status === 'done'){ Sound.fanfare(); FX.celebrate(); }
    setTimeout(() => { ui.watchAnim = false; renderWatch(); }, ps.status === 'done' ? 2600 : lt ? 2200 : 1100);
    return;
  }
  if (ps.status !== 'play'){
    stopWatch(); ui.mode = 'play'; show('scr-room'); renderRoom();
    toast(ps.status === 'done' ? `${pp.name} нашёл(ла) пару: ${name(ps.m.champ)}` : `${pp.name} пока не играет`);
    return;
  }
  const m = ps.m, fresh = !prev || prev.seed !== seed || prev.idx !== dec.length;
  if (ui.screen !== 'scr-duel') show('scr-duel');
  if (fresh){
    setCard(0, m.a); setCard(1, m.b);
    const ar = $('#arena'); ar.className = 'arena' + (m.level ? ' lv' + m.level : ''); void ar.offsetWidth; ar.classList.add('enter');
    FX.setLevel(m.level || 0);
    r.className = 'reveal'; r.textContent = '';
  }
  ui.watch = {seed, idx:dec.length, a:m.a, b:m.b, level:m.level};
  ui.cur = {kind:'duel', a:m.a, b:m.b, level:m.level, stage:'watch'};
  $('#stage').textContent = `Смотришь: ${pp.name} · ${stageLabel(m)}`;
  $('#counter').textContent = `Дуэль ${m.played + 1} из ≈${m.est}`;
  $('#barFill').style.width = Math.min(99.5, 100 * m.played / m.est).toFixed(2) + '%';
  const p = $('#prompt'); p.classList.toggle('final', m.stage === 'final'); p.classList.remove('egg');
  p.textContent = m.stage === 'final' ? `Гранд-финал. Кого выберет ${pp.name}?` : `Кого выберет ${pp.name}?`;
  $('#subprompt').hidden = true;
  const hinted = HINT && HINT.to.seed === seed && HINT.to.idx === dec.length ? HINT.side : -1;
  [0, 1].forEach(sd => { $('#vt' + sd).innerHTML = sd === hinted ? '<b class="mine">Твоя подсказка</b>' : ''; });
  $('#undoBtn').hidden = true; $('#bracketBtn').hidden = true;
  const chip = $('#partnerChip'), on = online.has(pp.slot); chip.hidden = false;
  chip.innerHTML = `<span class="dot ${on ? 'on' : ''}"></span><b>${esc(pp.name)}</b> · ${on ? 'в сети' : 'не в сети — ждём'}` + CHIP_SAY;
  const wb = $('#watchBar'); wb.hidden = false;
  const wl = $('#watchLb'); wl.hidden = !inPlayoff(m); if (inPlayoff(m)) lbRender(wl, seed, dec.length, m.a, m.b);
  if (fresh || !$('#watchRe').childElementCount) $('#watchRe').innerHTML = REACTS.map(e => `<button type="button" data-r="${e}" aria-label="Реакция ${e}">${e}</button>`).join('');
  $('#watchRe').querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    sendReaction({to:{seed, idx:dec.length}}, b.dataset.r);
    $('#reveal').className = 'reveal'; $('#reveal').textContent = `${b.dataset.r} отправлено`;
  });
}
function watchHint(side){
  const w = ui.watch; if (!w) return;
  HINT = {to:{seed:w.seed, idx:w.idx}, side, at:Date.now()}; pushState(true);
  [0, 1].forEach(sd => { $('#vt' + sd).innerHTML = sd === side ? '<b class="mine">Твоя подсказка</b>' : ''; });
  $('#reveal').className = 'reveal'; $('#reveal').textContent = 'Подсказка отправлена: она появится на карте у партнёра';
  Sound.pick(0);
}
/* у игрока: подсказка партнёра на карте текущей дуэли */
function applyHint(){
  if (ctx !== 'room' || !sess || ui.mode !== 'play' || ui.screen !== 'scr-duel' || !S.cfg) return;
  const pp = partner(), h = pp && pp.state && pp.state.hint;
  const ok = h && h.to && h.to.seed === S.cfg.seed && h.to.idx === S.dec.length && (h.side === 0 || h.side === 1) && Date.now() - h.at < 10 * 60 * 1000;
  [0, 1].forEach(sd => { $('#vt' + sd).innerHTML = ok && h.side === sd ? `<b class="hint">${esc(pp.name)} советует</b>` : ''; });
}

/* ================= общий турнир: одна и та же пара у обоих, выбор втайне, ответы открываются разом ================= */
/* длина общего турнира: сколько участников и в каком режиме движка */
const SYNC_LEN = {fast:{n:16, mode:'fast', label:'Быстро'}, normal:{n:16, mode:'normal', label:'Обычно'}, deep:{n:32, mode:'normal', label:'Подробно'}};
const syncMin = d => Math.max(1, Math.round(d * 5 / 60));   // вдвоём дуэль идёт дольше: ждёте друг друга и смотрите на раскрытие
const syncOf = p => { const y = p && p.state && p.state.sync; return y && y.id && y.cfg && Array.isArray(y.cfg.roster) && validTournament({cfg:y.cfg, dec:[]}) ? y : null; };
function syncStatus(){
  const pp = partner(), th = syncOf(pp);
  if (!pp) return {state:'none'};
  if (SY && th && th.id === SY.id) return {state:'on', pp, th};
  if (th && th.host === pp.slot && (!SY || SY.id !== th.id)) return {state:'invited', pp, th};
  if (SY && SY.host === sess.slot) return {state:'waiting', pp};
  return {state:'none', pp};
}
const syncTitle = cfg => { const n = cfg.roster.length; return cfg.theme && themeOf(cfg.theme) ? `«${themeOf(cfg.theme)[1]}»` : `на ${n} ${plural(n,'случайного чемпиона','случайных чемпиона','случайных чемпионов')}`; };
const syncSize = cfg => { const n = cfg.roster.length, d = estimate(n, cfg.mode); return `${n} ${plural(n,'участник','участника','участников')}, примерно ${d} ${duelsWord(d)}, ~${syncMin(d)} мин`; };
/* кто за что голосовал и чем решилась каждая дуэль; одинаково считается у обоих */
function syncCalc(){
  const st = syncStatus(); if (st.state !== 'on') return null;
  const first = sess.slot === 1, mine = SY.v || [], theirs = st.th.v || [];
  const va = first ? mine : theirs, vb = first ? theirs : mine, dec = [], log = [];
  const g = tournament(SY.cfg); let r = g.next();
  for (let i = 0; !r.done; i++){
    const a = va[i], b = vb[i]; let d, how;
    if (!a || !b) break;
    if (a[0] === b[0]){ d = a[0]; how = 'agree'; }
    else if (a[1] == null || b[1] == null) break;
    else if (a[1] === b[1]){ d = a[1]; how = 'revote'; }
    else { d = mulberry32((SY.cfg.seed ^ Math.imul(i + 1, 2654435761)) >>> 0)() < .5 ? 0 : 1; how = 'coin'; }   // жребий
    d = d ? 1 : 0; dec.push(d); log.push({how, a, b}); r = g.next(d);
  }
  const m = Object.assign({kind: r.done ? 'done' : 'duel'}, r.value), i = dec.length, my = mine[i] || null, th = theirs[i] || null;
  const phase = m.kind === 'done' ? 'done' : !my ? 'pick1' : !th ? 'wait1' : my[1] == null ? 'pick2' : 'wait2';
  return {pp:st.pp, m, dec, log, i, my, th, phase, first};
}
function syncSetup(){
  const pp = partner(); if (!pp) return toast('Сначала дождись партнёра в комнате');
  openModal(`<p class="eyebrow">Вдвоём</p><h2>Общий турнир</h2>
    <p style="margin-top:12px">Одна и та же пара у вас обоих одновременно. Каждый выбирает втайне, ответы открываются разом. Если разошлись, можно один раз переголосовать, а дальше решает жребий. В конце — общий тир-лист пары и процент согласия.</p>
    <fieldset class="sy-len"><legend>Длина</legend><div class="seg">
      ${Object.entries(SYNC_LEN).map(([k, L], i) => { const d = estimate(L.n, L.mode); return `<label><input type="radio" name="syLen" value="${k}" ${i ? '' : 'checked'}><span><b>${L.label}</b><small>≈ ${d} ${duelsWord(d)}<br>~${syncMin(d)} мин<br>${L.n} чемп.</small></span></label>`; }).join('')}
    </div></fieldset>
    <p class="muted" style="margin-top:4px">Играйте, когда оба в сети. В небольших темах участников может быть меньше.</p>
    <div class="sy-pick">
      <button type="button" class="mini" data-k=""><span class="mini-faces" aria-hidden="true">${['Ahri','Garen','Jinx'].map(id => face(id)).join('')}</span><b>Случайные</b><small>Чемпионы наугад из всех</small></button>
      ${THEMES.map(([k, t, d, f, pics]) => `<button type="button" class="mini" data-k="${k}"><span class="mini-faces" aria-hidden="true">${pics.map(id => face(id)).join('')}</span><b>${esc(t)}</b><small>${esc(d)}</small></button>`).join('')}
    </div>`);
  $('#modalBody').querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
    const len = ($('#modalBody input[name=syLen]:checked') || {}).value || 'fast';
    syncCreate(b.dataset.k || null, len);
  }));
}
function syncCreate(k, len = 'fast'){
  const L = SYNC_LEN[len] || SYNC_LEN.fast;
  const t = k && themeOf(k), ids = CH.map(c => c[0]).filter(id => !t || t[3](id));
  for (let i = ids.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const roster = ids.slice(0, L.n).sort((a, b) => IDX[a] - IDX[b]);
  /* в маленькой теме «Подробно» добирает длину не составом, а дополнительными дуэлями */
  const mode = len === 'deep' && roster.length < L.n ? 'deep' : L.mode;
  const id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).slice(0, 12);
  SY = {id, host:sess.slot, at:Date.now(), cfg:{v:ENGINE_VERSION, who:'all', extra:true, mode, seed:(Math.random() * 4294967296) >>> 0, roster, removed:[], bet:null}, v:[]};
  if (k) SY.cfg.theme = k;
  store.set(syKey(sess.code), SY); pushState(true); closeModal(); preloadAll(roster);
  show('scr-room'); renderRoom();
  toast('Приглашение отправлено. Турнир начнётся, когда партнёр присоединится');
}
function syncJoin(){
  const st = syncStatus(); if (st.state !== 'invited') return;
  SY = {id:st.th.id, host:st.th.host, at:Date.now(), cfg:st.th.cfg, v:[]};
  store.set(syKey(sess.code), SY); pushState(true); startSync();
}
function startSync(){
  if (syncStatus().state !== 'on') return;
  ui.mode = 'sync'; ui.sy = null; ui.syAnim = false; ui.lock = false;
  show('scr-duel'); preloadAll(SY.cfg.roster); renderSync();
}
function syncPick(side){
  const x = syncCalc(); if (!x || ui.syAnim) return;
  const v = SY.v || (SY.v = []);
  if (x.phase === 'pick1') v[x.i] = [side, null];
  else if (x.phase === 'pick2') v[x.i] = [v[x.i][0], side];
  else return;
  store.set(syKey(sess.code), SY); pushState(true);
  Sound.pick(x.m.level || 0);
  renderSync();
}
function syncOnFetch(){
  const st = syncStatus();
  if (st.state === 'invited' && ui.syInvite !== st.th.id){
    ui.syInvite = st.th.id;
    if (ui.screen !== 'scr-room') toast(`${st.pp.name} зовёт в общий турнир — загляни в комнату`, 5000);
  }
  /* партнёр принял приглашение: если ждём в комнате, начинаем сразу */
  if (st.state === 'on' && SY.host === sess.slot && !(SY.v || []).length && ui.syStarted !== SY.id){
    ui.syStarted = SY.id;
    if (ui.screen === 'scr-room'){ toast(`${st.pp.name} в игре — начинаем!`); startSync(); return; }
  }
  if (ui.mode === 'sync' && ui.screen === 'scr-duel') renderSync();
}
function clearVtags(){ $('#vt0').innerHTML = ''; $('#vt1').innerHTML = ''; }
/* ярлыки с именами на картах: кто за кого */
function putVtags(myS, thS, pp){
  const tag = (who, me) => `<b class="${me ? 'me' : ''}">${esc(who)}</b>`;
  [0, 1].forEach(sd => { $('#vt' + sd).innerHTML = (myS === sd ? tag('Ты', true) : '') + (thS === sd ? tag(pp.name) : ''); });
}
function renderSync(){
  if (ui.syAnim) return;
  const x = syncCalc();
  if (!x){ ui.mode = 'play'; clearVtags(); show('scr-room'); renderRoom(); return; }
  if (ui.sy && ui.sy.i === x.i - 1 && x.log[x.i - 1] && ui.screen === 'scr-duel') return syncReveal(x);
  if (x.phase === 'done'){ ui.mode = 'play'; clearVtags(); return renderSyncResult(); }
  const m = x.m, pp = x.pp, fresh = !ui.sy || ui.sy.i !== x.i;
  if (ui.screen !== 'scr-duel') show('scr-duel');
  ui.cur = {kind:'duel', a:m.a, b:m.b, level:m.level, stage:'sync'};
  if (fresh){
    setCard(0, m.a); setCard(1, m.b);
    const ar = $('#arena'); ar.className = 'arena' + (m.level ? ' lv' + m.level : ''); void ar.offsetWidth; ar.classList.add('enter');
    FX.setLevel(m.level || 0);
    if (x.i === 0) FX.intro(1, 'Общий турнир', syncTitle(SY.cfg), 'Вдвоём');
    else if (m.stage === 'final') FX.intro(3, 'Гранд-финал', `${name(m.a)} или ${name(m.b)}`, 'Вдвоём');
    [0, 1].forEach(i => { const n = simulate(SY.cfg, x.dec.concat(i)); if (n.kind === 'duel'){ new Image().src = imgHD(n.a); new Image().src = imgHD(n.b); } });
  }
  ui.sy = {i:x.i, a:m.a, b:m.b};
  const agree = x.log.filter(l => l.how === 'agree').length, on = online.has(pp.slot);
  $('#stage').textContent = 'Общий турнир · ' + stageLabel(m);
  $('#counter').textContent = `Дуэль ${x.i + 1} из ≈${m.est}` + (x.i ? ` · совпали ${agree} из ${x.i}` : '');
  $('#barFill').style.width = Math.min(99.5, 100 * x.i / m.est).toFixed(2) + '%';
  const p = $('#prompt'), sp = $('#subprompt'), egg = EGG[m.a + '|' + m.b];
  p.classList.toggle('final', m.stage === 'final'); p.classList.toggle('egg', !!egg && m.stage !== 'final');
  const cards = [$('#card0'), $('#card1')];
  cards.forEach(c => { c.classList.remove('chosen', 'lost'); c.style.transform = ''; });
  const r = $('#reveal'); r.className = 'reveal';
  if (x.phase === 'pick1' || x.phase === 'wait1'){
    p.textContent = m.stage === 'final' ? 'Гранд-финал. Какой будет ваша общая пара?' : egg || PROMPTS[x.i % PROMPTS.length];
    sp.hidden = true; clearVtags();
    if (x.phase === 'wait1'){ cards[x.my[0]].classList.add('chosen'); cards[1 - x.my[0]].classList.add('lost'); }
    r.textContent = x.phase === 'pick1' ? (x.th ? `${pp.name} уже выбрал(а) — твой ход` : '') : on ? `Ждём, что выберет ${pp.name}…` : `${pp.name} сейчас не в сети. Продолжите, когда оба будете здесь`;
  } else {
    p.textContent = 'Вы разошлись. Переголосуете?'; p.classList.remove('egg');
    sp.hidden = false; sp.textContent = 'Можно остаться при своём или уступить. Если снова разойдётесь, решит жребий.';
    putVtags(x.my[0], x.th[0], pp);
    if (x.phase === 'wait2'){ cards[x.my[1]].classList.add('chosen'); cards[1 - x.my[1]].classList.add('lost'); }
    r.textContent = x.phase === 'pick2' ? `${pp.name}: ${name(x.th[0] ? m.b : m.a)}, ты: ${name(x.my[0] ? m.b : m.a)}` : on ? `Ждём, что решит ${pp.name}…` : `${pp.name} сейчас не в сети`;
  }
  $('#undoBtn').hidden = true; $('#bracketBtn').hidden = true;
  /* пока ждём партнёра, подстрахуемся частым опросом на случай, если живое обновление потерялось */
  clearTimeout(ui.syPoll);
  if (x.phase === 'wait1' || x.phase === 'wait2') ui.syPoll = setTimeout(() => { if (ui.mode === 'sync') fetchRoom(); }, 3000);
  const chip = $('#partnerChip'); chip.hidden = false;
  const done = x.phase === 'wait1' || x.phase === 'pick1' ? !!x.th : x.th[1] != null;
  chip.innerHTML = `<span class="dot ${on ? 'on' : ''}"></span><b>${esc(pp.name)}</b> · ${done ? 'выбор сделан' : 'выбирает'}` + CHIP_SAY;
}
/* предыдущая дуэль решилась — коротко показываем, как именно */
function syncReveal(x){
  const L = x.log[x.i - 1], d = x.dec[x.i - 1], prev = ui.sy, cards = [$('#card0'), $('#card1')];
  ui.syAnim = true; ui.lock = true; ui.sy = null;
  cards.forEach(c => c.classList.remove('chosen', 'lost'));
  cards[d].classList.add('chosen'); cards[1 - d].classList.add('lost');
  const mine = x.first ? L.a : L.b, theirs = x.first ? L.b : L.a, k = L.how === 'agree' ? 0 : 1;
  putVtags(mine[k], theirs[k], x.pp);
  const who = name(d ? prev.b : prev.a), r = $('#reveal');
  r.className = 'reveal ' + (L.how === 'coin' ? 'no' : 'ok');
  r.textContent = L.how === 'agree' ? 'Совпали!' : L.how === 'revote' ? `Договорились: ${who}` : `Не договорились. Жребий: ${who}`;
  $('#subprompt').hidden = true;
  Sound.pick(L.how === 'agree' ? 2 : 0);
  if (L.how === 'agree') FX.burst(...cardCenter(d), 1);
  const end = x.m.kind === 'done';
  if (end){ Sound.fanfare(); FX.celebrate(); }
  setTimeout(() => { ui.syAnim = false; ui.lock = false; clearVtags(); renderSync(); }, end ? 1900 : L.how === 'agree' ? 1100 : 1700);
}
function renderSyncBox(){
  const box = $('#rSync'), st = syncStatus(); let h = '';
  if (st.state === 'invited') h = `<h3>${esc(st.pp.name)} зовёт в общий турнир ${esc(syncTitle(st.th.cfg))}</h3>
      <p>Одна и та же пара у обоих, выбор втайне, ответы открываются разом. ${esc(syncSize(st.th.cfg))}.</p>
      <div class="res-actions"><button class="btn primary" type="button" data-act="sync-join">Присоединиться</button></div>`;
  if (st.state === 'waiting') h = `<h3>Общий турнир ${esc(syncTitle(SY.cfg))}</h3>
      <p>Приглашение отправлено: ${esc(syncSize(SY.cfg))}. Турнир начнётся, когда ${esc(st.pp.name)} присоединится.</p>
      <div class="res-actions"><button class="btn ghost" type="button" data-act="sync-cancel">Отменить</button></div>`;
  if (st.state === 'on'){
    const x = syncCalc();
    h = x.phase === 'done'
      ? `<h3>Общий турнир: ваша пара — ${esc(name(x.m.champ))}</h3><p>Совпали с первого раза в ${x.log.filter(l => l.how === 'agree').length} из ${x.log.length} ${duelsOf(x.log.length)}.</p>
         <div class="res-actions"><button class="btn primary" type="button" data-act="sync-res">Итог общего турнира</button><button class="btn" type="button" data-act="sync-new">Ещё один</button></div>`
      : `<h3>Общий турнир ${esc(syncTitle(SY.cfg))}</h3><p>Позади ${x.i} из ≈${x.m.est} ${duelsOf(x.m.est)}.</p>
         <div class="res-actions"><button class="btn primary" type="button" data-act="sync-go">${x.i ? 'Продолжить' : 'Начать'}</button></div>`;
  }
  box.hidden = !h; box.innerHTML = h;
  box.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => roomAction(b.dataset.act)));
}
function renderSyncResult(){
  const x = syncCalc(); if (!x || x.phase !== 'done') return;
  ui.cur = null; show('scr-sync'); FX.setLevel(0);
  collEvent('sync'); collDuels('sy:' + SY.cfg.seed, x.log.length);
  /* «Одно сердце на двоих»: совпали с первого раза хотя бы в 90% дуэлей */
  if (x.log.length >= 20 && x.log.filter(l => l.how === 'agree').length >= .9 * x.log.length) collEvent('soul');
  dkSync(x);
  const it = $('#intro'); if (!it.hidden && it.onclick) it.onclick();
  const m = x.m, w = BY[m.champ], pp = x.pp, n = x.log.length;
  const agree = x.log.filter(l => l.how === 'agree').length, re = x.log.filter(l => l.how === 'revote').length, coin = n - agree - re;
  $('#syHead').innerHTML = `<div class="wimg">${faceHD(w.id).replace('alt=""', `alt="${esc(w.name)}"`)}</div>
    <div class="wtext"><p class="eyebrow">Общий турнир ${esc(syncTitle(SY.cfg))}</p><h1>${esc(w.name)}</h1><p class="ttl">${esc(w.title)}</p>
      <p class="path">Общая пара: ${esc(sess.name)} и ${esc(pp.name)}. ${PROFILE[m.champ] ? esc(PROFILE[m.champ][3]) : ''}</p></div>`;
  $('#syStats').innerHTML = [[Math.round(100 * agree / Math.max(1, n)) + '%', `согласие: совпали с первого раза в ${agree} из ${n} ${duelsOf(n)}`], [re, `${plural(re,'раз','раза','раз')} договорились после переголосовки`], [coin, `${plural(coin,'раз','раза','раз')} решал жребий`]]
    .map(([b, t]) => `<div class="sy-stat"><b>${b}</b><small>${t}</small></div>`).join('');
  const t = $('#syTiers'); t.innerHTML = '<h2>Общий тир-лист</h2>';
  const sizes = tierSizesOf(m); let pos = 0;
  TIERS.forEach(([L, label, tok], ti) => { t.appendChild(tierRow(L, label, tok, m.order.slice(pos, pos + sizes[ti]), pos)); pos += sizes[ti]; });
  const dl = duelLog(SY.cfg, x.dec), fights = [];
  x.log.forEach((l, i) => { if (l.how !== 'agree') fights.push({i, l, a:dl[i].a, b:dl[i].b, d:x.dec[i]}); });
  $('#syFightsSec').hidden = !fights.length;
  const nm = (v, f) => name(v ? f.b : f.a);
  $('#syFights').innerHTML = fights.slice(-8).reverse().map(f => {
    const mine = x.first ? f.l.a : f.l.b, theirs = x.first ? f.l.b : f.l.a;
    return `<div class="lrow sy-f">${face(f.d ? f.b : f.a)}<div><b>${esc(name(f.a))} или ${esc(name(f.b))}</b><small>${esc(sess.name)}: ${esc(nm(mine[0], f))}, ${esc(pp.name)}: ${esc(nm(theirs[0], f))}. ${f.l.how === 'coin' ? 'Решил жребий' : 'Договорились'}: ${esc(nm(f.d, f))}</small></div></div>`;
  }).join('');
}

/* «Угадай мой выбор» */
/* игра «Угадай мой выбор» относится к текущему турниру партнёра; после его нового турнира начинается заново */
function guessFresh(){
  const ps = playerState(partner());
  return !!(G && ps.status !== 'idle' && G.target === partner().slot && G.seed === ps.s.cfg.seed);
}
function startGuess(){
  const pp = partner(), ps = playerState(pp);
  if (ps.status !== 'done') return toast('Партнёр ещё не закончил турнир');
  if (!G || G.target !== pp.slot || G.seed !== ps.s.cfg.seed){
    G = {target:pp.slot, seed:ps.s.cfg.seed, list:guessSet(ps.s.cfg, ps.s.dec), picks:[], done:false};
    store.set(guessKey(sess.code), G);
  }
  ui.mode = 'guess'; show('scr-duel'); renderGuess();
}
function renderGuess(){
  const pp = partner(), i = G.picks.length;
  if (i >= G.list.length){
    G.done = true; store.set(guessKey(sess.code), G); pushState(true);
    const ok = G.picks.filter(p => p.ok).length;
    ui.mode = 'play'; show('scr-room'); renderRoom();
    collDuels('gs:' + G.target + ':' + G.seed, G.list.length);
    if (ok >= G.list.length * .8) collEvent('mind');
    toast(`Угадано ${ok} из ${G.list.length}. ${ok >= G.list.length * .8 ? 'Вы прекрасно друг друга знаете!' : ok >= G.list.length * .6 ? 'Неплохо!' : 'Есть куда расти — и о чём поговорить.'}`, 6000);
    return;
  }
  const x = G.list[i];
  ui.cur = {kind:'duel', a:x.a, b:x.b, level:x.level, stage:'guess'};
  $('#stage').textContent = `Угадай мой выбор · ${x.stage === 'final' ? 'гранд-финал' : x.label || 'дуэль турнира'}`;
  $('#counter').textContent = `Вопрос ${i + 1} из ${G.list.length} · угадано ${G.picks.filter(p => p.ok).length}`;
  $('#barFill').style.width = (100 * i / G.list.length).toFixed(1) + '%';
  $('#prompt').textContent = `Кого выберет ${pp ? pp.name : 'партнёр'}?`; $('#prompt').className = 'prompt';
  $('#subprompt').hidden = true;
  setCard(0, x.a); setCard(1, x.b);
  const ar = $('#arena'); ar.className = 'arena' + (x.level ? ' lv' + Math.min(2, x.level) : ''); void ar.offsetWidth; ar.classList.add('enter');
  FX.setLevel(0);
  $('#undoBtn').hidden = true; $('#bracketBtn').hidden = true; $('#partnerChip').hidden = true;
  $('#reveal').textContent = ''; $('#reveal').className = 'reveal';
}
function guessPick(side){
  ui.lock = true;
  const x = G.list[G.picks.length], ok = side === x.d, cards = [$('#card0'), $('#card1')];
  cards[side].classList.add(ok ? 'right' : 'lost'); if (!ok) cards[x.d].classList.add('chosen');
  const r = $('#reveal'); r.className = 'reveal ' + (ok ? 'ok' : 'no');
  r.textContent = ok ? 'Угадано!' : `Мимо! Правильный ответ: ${name(x.d === 0 ? x.a : x.b)}`;
  Sound.pick(ok ? 2 : 0); if (ok) FX.burst(...cardCenter(side), 1);
  G.picks.push({i:x.i, pick:side, ok}); store.set(guessKey(sess.code), G); queueSync();
  setTimeout(() => { ui.lock = false; renderGuess(); }, ok ? 900 : 1700);
}

/* ================= связывание ================= */
function bind(){
  $('#setup').addEventListener('change', refreshStart);
  $('#setup').addEventListener('submit', e => { e.preventDefault(); startFlow(); });
  $('#resumeBtn').addEventListener('click', () => { if (S.cfg){ preloadAll(S.cfg.roster); go(); } });
  $('#fback').addEventListener('click', () => { show('scr-start'); refreshStart(); });
  $('#freset').addEventListener('click', () => { ui.off.clear(); document.querySelectorAll('#fgrid .gcard').forEach(b => { b.classList.remove('off'); b.setAttribute('aria-pressed','false'); }); refreshFilter(); });
  $('#fstart').addEventListener('click', () => {
    const ids = pool(settings()), keep = ids.filter(id => !ui.off.has(id));
    if (keep.length >= MIN_N) openBet(keep, ids.filter(id => ui.off.has(id)));
  });
  $('#betSearch').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('#bgrid .gcard').forEach(b => b.hidden = !!q && !b.dataset.q.includes(q)); });
  $('#bskip').addEventListener('click', () => { if (ui.betFor === 'partner'){ show('scr-room'); renderRoom(); } else newTournament(ui.betRoster, ui.betRemoved, null); });
  $('#bstart').addEventListener('click', () => { if (ui.betFor === 'partner') savePartnerBet(ui.bet); else newTournament(ui.betRoster, ui.betRemoved, ui.bet); });
  $('#card0').addEventListener('click', () => { if (!ui.swallowClick) pick(0); });
  $('#card1').addEventListener('click', () => { if (!ui.swallowClick) pick(1); });
  $('#undoBtn').addEventListener('click', undo);
  $('#menuBtn').addEventListener('click', () => { if (ui.mode === 'line') return lnLeave(); if (ui.mode === 'skins'){ clearTimeout(ui.skT); ui.lock = false; ui.mode = 'play'; go(); return; } if (ui.mode === 'draft'){ ui.mode = 'play'; openDraft(); return; } if (ui.mode === 'watch') stopWatch(); if (ui.mode === 'guess' || ui.mode === 'battle' || ui.mode === 'sync' || ui.mode === 'watch'){ ui.mode = 'play'; clearVtags(); show('scr-room'); renderRoom(); return; } if (ctx === 'room' && sess){ show('scr-room'); renderRoom(); } else { show('scr-start'); refreshStart(); } });
  $('#interGo').addEventListener('click', () => { ui.ack = true; go(); });
  $('#interBack').addEventListener('click', undo);
  $('#copyBtn').addEventListener('click', copyResult);
  $('#shareBtn').addEventListener('click', shareResult);
  $('#miniGrid').addEventListener('click', e => { const b = e.target.closest('.mini'); if (b && !b.disabled) startMini(b.dataset.k); });
  $('#installBtn').addEventListener('click', async () => { if (!installEvt) return; const e = installEvt; installEvt = null; e.prompt(); try { await e.userChoice; } catch(err){} refreshInstall(); });
  $('#selfBtn').addEventListener('click', () => { location.href = location.pathname; });
  $('#newBtn').addEventListener('click', () => { show('scr-start'); refreshStart(); });
  $('#miniAgainBtn').addEventListener('click', () => { if (S.cfg && S.cfg.theme) startMini(S.cfg.theme, true); });
  $('#mainResBtn').addEventListener('click', () => { setCtx(ui.miniFrom === 'room' && sess ? 'room' : 'solo'); if (S.cfg){ preloadAll(S.cfg.roster); go(); } else { show('scr-start'); refreshStart(); } });
  $('#toRoomBtn').addEventListener('click', () => { show('scr-room'); renderRoom(); fetchRoom(); });
  $('#refinalBtn').addEventListener('click', undo);
  $('#certName').addEventListener('input', drawCertPreview);
  const saveImage = async (cv, file, done) => {
    if (window.RP_CONFIG && RP_CONFIG.inlineSave){
      openModal(`<p class="eyebrow">Картинка готова</p><p class="muted" style="margin:6px 0 12px">Нажми и удерживай картинку (на компьютере — правая кнопка мыши), чтобы сохранить её.</p><img alt="Готовая картинка" src="${cv.toDataURL('image/png')}" style="width:100%;height:auto;border:1px solid var(--gold-lo)">`);
      return;
    }
    const r = await Share.save(cv, file); if (r === 'saved') toast(done);
  };
  $('#certBtn').addEventListener('click', async () => { const m = ui.cur; if (m && m.kind === 'done') saveImage(await Share.certificate(m, $('#certName').value), 'para-iz-runterry-sertifikat.png', 'Сертификат сохранён'); });
  $('#pairCertBtn').addEventListener('click', async () => { const d = pairData(); if (d) saveImage(await Share.pairCertificate(d), 'para-iz-runterry-na-dvoih.png', 'Сертификат на двоих сохранён'); });
  $('#tierImgBtn').addEventListener('click', async () => { const m = ui.cur; if (m && m.kind === 'done') saveImage(await Share.tierList(m, (S.cfg.removed || []).filter(id => BY[id]), $('#certName').value.trim()), 'para-iz-runterry-tir-list.png', 'Тир-лист сохранён'); });
  $('#soundBtn').addEventListener('click', () => { const on = Sound.toggle(); $('#soundBtn').setAttribute('aria-pressed', String(on)); $('#soundWaves').style.display = on ? '' : 'none'; });
  $('#soundBtn').setAttribute('aria-pressed', String(Sound.on)); $('#soundWaves').style.display = Sound.on ? '' : 'none';
  $('#bracketBtn').addEventListener('click', () => { const m = ui.cur; openModal(`<p class="eyebrow">Плей-офф</p><h2 style="font-size:32px;margin:4px 0 14px">Сетка</h2><div class="bracket-wrap">${bracketHTML(m.bracket || [], m, ui.mode === 'line' ? LN_F : undefined)}</div>`); });
  $('#modalClose').addEventListener('click', closeModal);
  $('#drGo').addEventListener('click', () => draftAct(ui.drSel));
  $('#dkBack').addEventListener('click', () => { show('scr-room'); renderRoom(); });
  $('#alBack').addEventListener('click', () => { show('scr-room'); renderRoom(); });
  $('#qzBack').addEventListener('click', () => { clearInterval(ui.qzTick); clearTimeout(ui.qzPoll); clearInterval(ui.qzCount); show('scr-room'); renderRoom(); });
  $('#drBack').addEventListener('click', () => { clearInterval(ui.drTick); show('scr-room'); renderRoom(); });
  $('#drSearch').addEventListener('input', () => {
    const q = $('#drSearch').value.trim().toLowerCase().replace(/ё/g, 'е');
    $('#drGrid').querySelectorAll('.dr-c').forEach(b => { b.hidden = !!q && !b.dataset.q.includes(q); });
  });
  const openColl = () => { ui.collFrom = ui.screen; renderCollection(); };
  $('#collOpen').addEventListener('click', openColl);
  $('#gmBack').addEventListener('click', gmLeave);
  $('#collFromRes').addEventListener('click', openColl);
  $('#clBack').addEventListener('click', () => { if (ui.collFrom === 'scr-result' && S.cfg){ go(); return; } show('scr-start'); refreshStart(); });
  const chipEl = $('#partnerChip');
  chipEl.addEventListener('click', openChat);
  chipEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openChat(); } });
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  $('#roomCreate').addEventListener('click', roomCreate);
  $('#roomJoin').addEventListener('click', roomJoin);
  $('#roomOpen').addEventListener('click', () => enterRoom(false));
  $('#rLeave').addEventListener('click', confirmLeave);
  $('#rHome').addEventListener('click', () => { setCtx('solo'); show('scr-start'); refreshStart(); });
  $('#liveToggle').checked = liveOn();
  $('#syImg').addEventListener('click', async () => { const x = syncCalc(); if (x && x.phase === 'done') saveImage(await Share.tierList(x.m, [], `${sess.name} и ${x.pp.name}`), 'para-iz-runterry-obshchiy-tir-list.png', 'Общий тир-лист сохранён'); });
  $('#syAgain').addEventListener('click', syncSetup);
  $('#svGo').addEventListener('click', startSvaha);
  $('#lnGo').addEventListener('click', lnCtaGo);
  $('#lnList').addEventListener('click', e => { const b = e.target.closest('.ln-card'); if (b && !b.disabled) startLine(b.dataset.k); });
  document.querySelectorAll('input[name=lnWho]').forEach(x => x.addEventListener('change', () => { if (x.checked) lnSetWho(x.value); }));
  $('#lnBack').addEventListener('click', () => { show('scr-start'); refreshStart(); });
  $('#lnAgain').addEventListener('click', () => { if (LN) startLine(LN.k, true); });
  $('#lnAll').addEventListener('click', openLines);
  $('#lnHome').addEventListener('click', () => { show('scr-start'); refreshStart(); });
  $('#mapBtn').addEventListener('click', async () => { const m = ui.cur; if (m && m.kind === 'done') saveImage(await Share.heartMap(m, VIEW && VIEW.name ? VIEW.name : ''), 'para-iz-runterry-karta-serdca.png', 'Карта сердца сохранена'); });
  $('#syRoom').addEventListener('click', () => { show('scr-room'); renderRoom(); });
  $('#liveToggle').addEventListener('change', e => setLive(e.target.checked));
  $('#rCopy').addEventListener('click', () => {
    const link = location.origin + location.pathname + '?room=' + sess.code;
    const text = `Заходи в нашу комнату «Пара из Рунтерры»: ${link} (код ${sess.code})`;
    try { navigator.clipboard.writeText(text).then(() => toast('Приглашение скопировано'), () => toast(text, 8000)); } catch(e){ toast(text, 8000); }
  });
  $('#cBack').addEventListener('click', () => { show('scr-room'); renderRoom(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#modal').hidden) return closeModal();
    if (e.altKey || e.ctrlKey || e.metaKey || !$('#modal').hidden || !$('#intro').hidden) return;
    if (ui.screen === 'scr-mutual' && /^[1-4]$/.test(e.key)){ e.preventDefault(); muAnswer(+e.key - 1); }
    if (ui.screen === 'scr-date' && /^[1-4]$/.test(e.key) && !fd.open){ e.preventDefault(); fdAnswer(+e.key - 1); }
    if (ui.screen === 'scr-svaha' && /^[1-4]$/.test(e.key) && !$('#svWrap').hidden){ e.preventDefault(); svAnswer(+e.key - 1); }
    if (ui.screen === 'scr-duel'){
      if (e.key === 'ArrowLeft' || e.key === '1'){ e.preventDefault(); pick(0); }
      else if (e.key === 'ArrowRight' || e.key === '2'){ e.preventDefault(); pick(1); }
      else if (e.key === 'Backspace'){ e.preventDefault(); undo(); }
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) pushState(true); else if (!document.hidden && sess) fetchRoom(); });
  /* крупный портрет не загрузился — пробуем обычный, а если нет и его, прячем картинку */
  document.querySelectorAll('.pick img').forEach(im => im.addEventListener('error', () => { if (im.src.includes('/hd/') && im.dataset.id) im.src = img(im.dataset.id); else im.classList.add('broken'); }));
  bindSwipe();
  bindTilt();
  $('#updGo').addEventListener('click', updApply);
  $('#updX').addEventListener('click', () => { UPD.dismissed = true; const el = $('#updBar'); el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 260); });
}

function start(){
  document.body.dataset.screen = ui.screen;
  bind();
  registerSW();
  (document.readyState === 'complete' ? Promise.resolve() : new Promise(r => window.addEventListener('load', r))).then(() => setTimeout(updInit, 1500));
  heroInit();
  const rCode = new URLSearchParams(location.search).get('r');
  if (rCode && startView(rCode)) return;
  const askDev = /^#dev=/.test(location.hash) || new URLSearchParams(location.search).has('tools');
  if (askDev && window.crypto && crypto.subtle){ devAccess().then(ok => ok ? startTools() : startNormal()); return; }
  startNormal();
}
function startTools(){
  TOOLS = true; ctx = 'solo'; S = {cfg:null, dec:[]};
  refreshStart(); show('scr-start');
  const s = document.createElement('script'); s.src = 'js/tools.js'; document.body.appendChild(s);
}
function startNormal(){
  const qs = new URLSearchParams(location.search), inv = (qs.get('room') || '').toUpperCase();
  if (inv) $('#roomCode').value = inv;
  /* сайт всегда открывается главным экраном; комната подключается в фоне, войти в неё — одной кнопкой */
  if (sess && (!inv || inv === sess.code) && Room.configured()){ enterRoom(false, true); return; }
  if (inv && sess && inv !== sess.code){ ui.otherInvite = inv; $('#roomName').value = sess.name; }   // текущую комнату не бросаем, пока игрок сам не войдёт в новую
  setCtx(sstore.get('rp-ctx') === 'room' && sess ? 'room' : 'solo');
  refreshStart(); show('scr-start');
  if (inv){ $('#roomBox').scrollIntoView({block:'center'}); $('#roomName').focus(); }
}
/* сначала подтягиваем прогресс со связанных устройств, потом запускаемся */
linkBoot().then(() => { start(); linkAfterStart(); });
