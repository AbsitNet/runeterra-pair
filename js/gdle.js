/* Пара из Рунтерры: «Угадай чемпиона» — как в LoLdle.
   По параметрам, как в LoLdle: вводишь любого чемпиона, и сайт показывает, что у него совпало с загаданным —
   пол, позиции, виды, ресурс, атака, регионы, типаж и год выхода. Зелёный — совпало целиком,
   жёлтый — частично (например, одна позиция из двух), красный — мимо; стрелка у года подсказывает, раньше или позже.
   По эмодзи: сначала открыт один смайл, с каждой ошибкой — ещё один, всего пять.
   Загадка дня одна на всех и считается из даты прямо в браузере, поэтому работает и без интернета. */

const DL_POOL = CH.map(c => c[0]).filter(id => CHAMP_LOL[id] && CHAMP_EMOJI[id]);   // Омика — не чемпион, её нет
const DL_MODES = {cls:'По параметрам', emo:'По эмодзи'};
const DL_RU = {
  g:{m:'Мужской', f:'Женский', o:'Другое'},
  pos:{Top:'Верхняя', Jungle:'Лес', Middle:'Средняя', Bottom:'Нижняя', Support:'Поддержка'},
  sp:{Human:'Человек', Vastayan:'Вастайя', Magicborn:'Маг от рождения', Spiritualist:'Спиритуалист', 'Magically Altered':'Изменён магией',
    'Chemically Altered':'Изменён химией', Aspect:'Аспект', Spirit:'Дух', God:'Бог', 'God-Warrior':'Бог-воин', Darkin:'Даркин', Golem:'Голем',
    'Void-Being':'Существо Бездны', Undead:'Нежить', Revenant:'Ревенант', Cyborg:'Киборг', Iceborn:'Ледорождённый', Celestial:'Небожитель',
    Dragon:'Дракон', Demon:'Демон', Minotaur:'Минотавр', Troll:'Тролль', Rat:'Крыса', Unknown:'Неизвестно'},
  res:{Mana:'Мана', Energy:'Энергия', Manaless:'Без ресурса', Health:'Здоровье', 'Health costs':'Затраты здоровья', Fury:'Ярость', Rage:'Гнев',
    Bloodthirst:'Жажда крови', Grit:'Стойкость', Flow:'Поток', Shield:'Щит', Ferocity:'Свирепость'},
  rng:{Melee:'Ближняя', Ranged:'Дальняя'},
  reg:{Ionia:'Иония', Noxus:'Ноксус', Demacia:'Демасия', Freljord:'Фрельйорд', Piltover:'Пилтовер', Zaun:'Заун', Bilgewater:'Билджвотер',
    Shurima:'Шурима', Targon:'Таргон', Ixtal:'Иштал', 'Shadow Isles':'Сумрачные острова', Void:'Бездна', Runeterra:'Рунтерра', Camavor:'Камавор', Icathia:'Икатия'}
};
/* параметры чемпиона: у каждого — список значений (позиций, видов и регионов бывает несколько) */
const dlInfo = id => {
  const [g, pos, sp, res, rng, reg, y] = CHAMP_LOL[id].split('|'), tr = (d, v) => v.split(',').map(x => DL_RU[d][x] || x);
  return {g:tr('g', g), pos:tr('pos', pos), sp:tr('sp', sp), res:tr('res', res), rng:tr('rng', rng), reg:tr('reg', reg), y:+y};
};
const DL_COLS = [
  ['Пол', id => dlInfo(id).g], ['Позиции', id => dlInfo(id).pos], ['Виды', id => dlInfo(id).sp], ['Ресурс', id => dlInfo(id).res],
  ['Атака', id => dlInfo(id).rng], ['Регионы', id => dlInfo(id).reg], ['Типаж', id => dlArch(id)]
];
const dlArch = id => [ARCH[P_(id)[2]][0]];
/* совпало целиком, частично или мимо */
const dlCmp = (a, b) => a.length === b.length && a.every(x => b.includes(x)) ? 'ok' : a.some(x => b.includes(x)) ? 'part' : 'no';
let DL = null;   // {mode, kind:'day'|'free', target, guesses:[], won, gave}

const dlEmoji = id => CHAMP_EMOJI[id].split(' ');
const dlNorm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9 ]/g, '');
/* загадка дня: из даты по Москве, у каждого режима своя */
function dlDaily(mode, day = dailyDay()){
  let h = 2166136261;
  for (const ch of day + ':' + mode) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return DL_POOL[h % DL_POOL.length];
}
const dlDaysSolved = () => Object.keys(gmLoad().dlDays || {}).length;
const dlSel = () => { const s = gmLoad().dlSel || {}; return {mode:DL_MODES[s.mode] ? s.mode : 'cls', kind:s.kind === 'free' ? 'free' : 'day'}; };

function dlOpen(){
  const body = gmShow('dle', 'Угадай чемпиона'), s = dlSel();
  body.innerHTML = `
    <div class="gm-bar dl-bar">
      <div class="seg dl-seg" role="radiogroup" aria-label="Режим">
        <label><input type="radio" name="dlMode" value="cls"${s.mode === 'cls' ? ' checked' : ''}><span><b>По параметрам</b><small>позиции, регионы, год…</small></span></label>
        <label><input type="radio" name="dlMode" value="emo"${s.mode === 'emo' ? ' checked' : ''}><span><b>По эмодзи</b><small>открываются по одному</small></span></label>
      </div>
      <div class="seg dl-seg" role="radiogroup" aria-label="Какая загадка">
        <label><input type="radio" name="dlKind" value="day"${s.kind === 'day' ? ' checked' : ''}><span><b>Загадка дня</b><small>одна на всех</small></span></label>
        <label><input type="radio" name="dlKind" value="free"${s.kind === 'free' ? ' checked' : ''}><span><b>Свободная игра</b><small>сколько угодно</small></span></label>
      </div>
    </div>
    <div id="dlArea"></div>`;
  body.querySelectorAll('input[name=dlMode],input[name=dlKind]').forEach(r => r.addEventListener('change', () => {
    gmPatch(g => g.dlSel = {...dlSel(), [r.name === 'dlMode' ? 'mode' : 'kind']:r.value});
    dlLoad();
  }));
  dlLoad();
}

/* поднять сохранённую загадку (или загадать новую) */
function dlLoad(){
  const {mode, kind} = dlSel(), g = gmLoad();
  if (kind === 'day'){
    const day = dailyDay(), st = ((g.dlDay || {})[day] || {})[mode] || {};
    DL = {mode, kind, day, target:dlDaily(mode, day), guesses:(st.g || []).filter(id => BY[id]), won:!!st.won};
  } else {
    const st = (g.dlFree || {})[mode];
    DL = st && DL_POOL.includes(st.t) ? {mode, kind, target:st.t, guesses:(st.g || []).filter(id => BY[id]), won:!!st.won, gave:!!st.gave} : dlFresh(mode);
  }
  dlRender();
}
function dlFresh(mode){
  const st = {mode, kind:'free', target:DL_POOL[Math.floor(Math.random() * DL_POOL.length)], guesses:[], won:false, gave:false};
  DL = st; dlSave(); return st;
}
function dlSave(){
  gmPatch(g => {
    if (DL.kind === 'day'){
      g.dlDay = g.dlDay || {};
      const keep = Object.keys(g.dlDay).sort().slice(-14); g.dlDay = Object.fromEntries(keep.map(k => [k, g.dlDay[k]]));   // хватит двух недель
      g.dlDay[DL.day] = {...(g.dlDay[DL.day] || {}), [DL.mode]:{g:DL.guesses, won:DL.won}};
    } else {
      g.dlFree = g.dlFree || {};
      g.dlFree[DL.mode] = {t:DL.target, g:DL.guesses, won:DL.won, gave:DL.gave};
    }
  });
}

/* ---------- отрисовка ---------- */
function dlRender(){
  const area = $('#dlArea'); if (!area) return;
  const done = DL.won || DL.gave;
  area.innerHTML = `
    ${DL.mode === 'emo' ? `<div class="dl-emo" id="dlEmo" aria-label="Эмодзи"></div>` : ''}
    <div class="dl-in" ${done ? 'hidden' : ''}>
      <input id="dlInput" type="text" autocomplete="off" spellcheck="false" placeholder="Начни вводить имя чемпиона" aria-label="Имя чемпиона">
      <div class="dl-sug" id="dlSug" role="listbox" hidden></div>
      <p class="dl-hint muted" id="dlHint">${DL.kind === 'day' ? `Загадка на ${dlDayWord()}. ` : ''}Попыток: <b id="dlTries">${DL.guesses.length}</b>${DL.kind === 'free' ? ` · <button class="gm-lnk" type="button" id="dlGive">Сдаться</button>` : ''}</p>
    </div>
    <div class="dl-win" id="dlWin" hidden></div>
    ${DL.mode === 'cls' ? `<div class="dl-tab" id="dlTab"></div>` : `<div class="dl-list" id="dlList"></div>`}
    ${DL.mode === 'cls' ? `<p class="dl-legend muted"><i class="ok"></i> совпало <i class="part"></i> частично <i class="no"></i> мимо · ↑ загаданный вышел позже, ↓ — раньше</p>` : ''}`;
  if (!done){
    const inp = $('#dlInput');
    inp.addEventListener('input', dlSuggest);
    inp.addEventListener('keydown', dlKeys);
    inp.addEventListener('blur', () => setTimeout(() => { const s = $('#dlSug'); if (s) s.hidden = true; }, 150));
    const give = $('#dlGive'); if (give) give.addEventListener('click', dlGiveUp);
    if (matchMedia('(hover:hover)').matches) inp.focus();
  }
  dlRows(); dlEmoRender();
  if (done) dlWinRender();
}
const dlDayWord = () => new Date(DL.day + 'T12:00:00Z').toLocaleDateString('ru-RU', {day:'numeric', month:'long'});
function dlEmoRender(){
  const box = $('#dlEmo'); if (!box) return;
  const em = dlEmoji(DL.target), shown = DL.won || DL.gave ? 5 : Math.min(5, 1 + DL.guesses.length);
  box.innerHTML = em.map((e, i) => `<span class="${i < shown ? 'on' : ''}">${i < shown ? e : '?'}</span>`).join('');
}
function dlRows(){
  const tab = $('#dlTab'), list = $('#dlList');
  if (tab){
    const head = `<div class="dl-row dl-head"><span>Чемпион</span>${DL_COLS.map(c => `<span>${c[0]}</span>`).join('')}<span>Год выхода</span></div>`;
    tab.innerHTML = DL.guesses.length ? head + DL.guesses.slice().reverse().map((id, i) => dlRow(id, i === 0 && !dlRows.quiet)).join('') : '';
  }
  if (list){
    list.innerHTML = DL.guesses.slice().reverse().map(id => `<span class="dl-chip ${id === DL.target ? 'ok' : 'no'}"><img src="${img(id)}" alt="">${esc(BY[id].name)}</span>`).join('');
  }
  dlRows.quiet = false;
}
function dlRow(id, fresh){
  const t = DL.target, cells = DL_COLS.map(([, f]) => { const v = f(id); return `<span class="${dlCmp(v, f(t))}">${esc(v.join(', '))}</span>`; });
  const y = dlInfo(id).y, ty = dlInfo(t).y;
  cells.push(`<span class="${y === ty ? 'ok' : 'no'}">${y}${y === ty ? '' : ty > y ? ' ↑' : ' ↓'}</span>`);
  return `<div class="dl-row${fresh ? ' fresh' : ''}${id === t ? ' hit' : ''}"><span class="dl-who"><img src="${img(id)}" alt=""><small>${esc(BY[id].name)}</small></span>${cells.join('')}</div>`;
}

/* подсказки по мере ввода: имя целиком, любое слово имени или английский ключ */
function dlMatches(q){
  q = dlNorm(q.trim()); if (!q) return [];
  return DL_POOL.filter(id => !DL.guesses.includes(id)).map(id => {
    const n = dlNorm(BY[id].name), words = n.split(' ');
    const rank = n.startsWith(q) ? 0 : words.some(w => w.startsWith(q)) ? 1 : id.toLowerCase().startsWith(q) ? 2 : -1;
    return [id, rank];
  }).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1] || BY[a[0]].name.localeCompare(BY[b[0]].name, 'ru')).slice(0, 7).map(x => x[0]);
}
function dlSuggest(){
  const box = $('#dlSug'), list = dlMatches($('#dlInput').value);
  dlSuggest.act = 0;
  box.innerHTML = list.map((id, i) => `<button type="button" role="option" class="${i === 0 ? 'act' : ''}" data-id="${id}"><img src="${img(id)}" alt=""><span>${esc(BY[id].name)}</span><small>${esc(BY[id].title || '')}</small></button>`).join('');
  box.hidden = !list.length;
  box.querySelectorAll('button').forEach(b => b.addEventListener('mousedown', e => { e.preventDefault(); dlGuess(b.dataset.id); }));
}
function dlKeys(e){
  const box = $('#dlSug'), items = [...box.querySelectorAll('button')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
    if (!items.length) return;
    e.preventDefault();
    dlSuggest.act = (dlSuggest.act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items.forEach((b, i) => b.classList.toggle('act', i === dlSuggest.act));
  } else if (e.key === 'Enter'){
    e.preventDefault();
    if (items.length) dlGuess(items[dlSuggest.act || 0].dataset.id);
  } else if (e.key === 'Escape'){ box.hidden = true; }
}

function dlGuess(id){
  if (!DL || DL.won || DL.gave || DL.guesses.includes(id)) return;
  DL.guesses.push(id);
  const hit = id === DL.target;
  if (hit) DL.won = true;
  dlSave();
  const inp = $('#dlInput'); inp.value = ''; $('#dlSug').hidden = true;
  $('#dlTries').textContent = DL.guesses.length;
  dlRows(); dlEmoRender();
  if (hit) dlWin(); else { Sound.pick && Sound.pick(); inp.focus(); }
}
function dlGiveUp(){
  if (!DL || DL.won) return;
  DL.gave = true; dlSave(); gmDone('dle');
  dlRender();
}
function dlWin(){
  const n = DL.guesses.length;
  gmPatch(g => {
    g.dlStat = g.dlStat || {}; const s = g.dlStat[DL.mode] || {won:0, sum:0, best:0};
    s.won++; s.sum += n; s.best = s.best ? Math.min(s.best, n) : n; g.dlStat[DL.mode] = s;
    if (DL.kind === 'day'){ g.dlDays = g.dlDays || {}; g.dlDays[DL.day] = 1; }
  });
  if (DL.mode === 'cls' && n <= 3) collEvent('g-dle');
  if (DL.mode === 'emo' && n <= 2) collEvent('g-emoji');
  if (DL.kind === 'day' && dlDaysSolved() >= 5) collEvent('g-daily5');
  gmDone('dle');
  Sound.fanfare && Sound.fanfare();
  $('.dl-in').hidden = true;
  dlEmoRender(); dlWinRender();
}
function dlWinRender(){
  const box = $('#dlWin'), c = BY[DL.target], n = DL.guesses.length;
  box.innerHTML = `<img src="${img(DL.target)}" alt="">
    <div><p class="eyebrow">${DL.won ? (DL.kind === 'day' ? 'Загадка дня разгадана' : 'Угадано') : 'Ответ'}</p>
      <h3>${esc(c.name)}</h3><p class="muted">${esc(c.title || '')}</p>
      <p>${DL.won ? (n === 1 ? 'С первой попытки!' : `С ${n}-й попытки.`) : 'В следующий раз получится.'}${DL.kind === 'day' ? ' Новая загадка — завтра.' : ''}</p>
      <div class="gm-acts">${DL.kind === 'free' ? `<button class="btn primary" type="button" id="dlNext">Загадать ещё</button>` : `<button class="btn" type="button" id="dlToFree">Свободная игра</button>`}</div></div>`;
  box.hidden = false;
  const nx = $('#dlNext'); if (nx) nx.addEventListener('click', () => { dlFresh(DL.mode); dlRender(); });
  const tf = $('#dlToFree'); if (tf) tf.addEventListener('click', () => { const r = document.querySelector('input[name=dlKind][value=free]'); r.checked = true; r.dispatchEvent(new Event('change')); });
}

function dlNote(){
  const g = gmLoad(), day = ((g.dlDay || {})[dailyDay()]) || {};
  const solved = ['cls', 'emo'].filter(m => day[m] && day[m].won).length;
  return solved === 2 ? 'Обе загадки дня разгаданы' : solved ? 'Одна загадка дня разгадана' : 'Загадки дня ждут';
}
