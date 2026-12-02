/* Пара из Рунтерры: коллекция значков.
   Значки турниров копятся с каждым пройденным турниром, редкие — за особые случаи, легендарные — когда сходится всё сразу.
   Хранится в браузере; если устройства связаны кодом, коллекции с них складываются. */

const COLL_KEY = 'rp-collection';
const COLL_REGIONS = Object.keys(REGIONS).filter(k => k !== 'rt');

/* порядок — как в витрине; ключи не менять: по ним хранится собранное */
const COLL = [
  /* значки турниров: те же, что на экране итогов */
  {k:'region',      g:'t', icon:'♥', t:'Сердце региона',              h:'Трое из топ-10 родом из одного региона. Регионы копятся: всего их двенадцать', of:() => COLL_REGIONS.length, at:c => (c.regions || []).length},
  {k:'dark',        g:'t', icon:'☾', t:'Тянет на тёмную сторону',  h:'В топ-10 трое с типажом «Тёмный соблазн»'},
  {k:'knight',      g:'t', icon:'⛨', t:'Под надёжной защитой',     h:'В топ-10 трое с типажом «Благородный защитник»'},
  {k:'magic',       g:'t', icon:'✦', t:'Магия в крови',            h:'В топ-10 пять магов'},
  {k:'joy',         g:'t', icon:'☀', t:'Смех продлевает любовь',   h:'В топ-10 трое с типажом «Душа компании»'},
  {k:'tragic',      g:'t', icon:'❦', t:'Спасатель израненных душ', h:'В топ-10 трое с типажом «Раненое сердце»'},
  {k:'rebel',       g:'t', icon:'↯', t:'Против правил',            h:'В топ-10 трое с типажом «Свободная душа»'},
  {k:'sage',        g:'t', icon:'☯', t:'Тихая гавань',             h:'В топ-10 трое с типажом «Тихая мудрость»'},
  {k:'ruler',       g:'t', icon:'♚', t:'Корона к лицу',            h:'В топ-10 трое с типажом «Сила и власть»'},
  {k:'wild',        g:'t', icon:'❂', t:'Зов природы',              h:'В топ-10 трое с типажом «Дикая натура»'},
  {k:'brains',      g:'t', icon:'⚛', t:'Ум — это красиво',         h:'В топ-10 двое с типажом «Холодный разум»'},
  {k:'tr-dash',     g:'t', icon:'»', t:'Лови, если сможешь', h:'В топ-10 пятеро с типажом «Не догонишь»'},
  {k:'tr-kin',      g:'t', icon:'⚮', t:'Семейные драмы', h:'В топ-10 трое с типажом «Родня подвела»'},
  {k:'tr-relic',    g:'t', icon:'◬', t:'Антиквариат', h:'В топ-10 трое с типажом «Редкая штука»'},
  {k:'tr-undying',  g:'t', icon:'☥', t:'Смерти вопреки', h:'В топ-10 трое с типажом «Проблемы с бессмертием»'},
  {k:'tr-royal',    g:'t', icon:'♕', t:'Голубых кровей', h:'В топ-10 трое с типажом «Голубая кровь»'},
  {k:'tr-raid',     g:'t', icon:'✠', t:'Собирай команду', h:'В топ-10 трое с типажом «Рейд-босс»'},
  {k:'tr-divine',   g:'t', icon:'✵', t:'Ближе к небу', h:'В топ-10 трое с типажом «Почти божество»'},
  {k:'tr-outlaw',   g:'t', icon:'⊘', t:'По ту сторону закона', h:'В топ-10 трое с типажом «Вне закона»'},
  {k:'tr-revenge',  g:'t', icon:'†', t:'Ничего не забыто', h:'В топ-10 трое с типажом «Месть — блюдо холодное»'},
  {k:'allclass',    g:'t', icon:'⚖', t:'Все в сборе',              h:'В топ-10 есть все шесть классов: маг, убийца, боец, стрелок, поддержка и защитник'},
  {k:'monster',     g:'t', icon:'♞', t:'Монстры тоже люди',        h:'Пара — не совсем человек, или таких в топ-10 трое'},
  {k:'taken',       g:'t', icon:'⚭', t:'Занято!',                  h:'Пара, чьё сердце по лору уже занято'},
  {k:'sib-kayn',    g:'t', icon:'⚯', t:'Одно тело, две души',      h:'Каин и Рааст оба в топ-10'},
  {k:'sib-kindred', g:'t', icon:'⚯', t:'Вечные охотники',          h:'Волк и Овечка оба в топ-10'},
  {k:'sib-family',  g:'t', icon:'⚯', t:'Любовь — семейное дело',   h:'Двое родных вместе в топ-10 — например, Гарен и Люкс'},
  {k:'bet-win',     g:'t', icon:'◎', t:'Интуиция',                 h:'Поставить на пару перед турниром — и угадать'},
  {k:'bet-near',    g:'t', icon:'◔', t:'Почти в точку',            h:'Ставка перед турниром заняла 2-е или 3-е место'},
  {k:'bet-miss',    g:'t', icon:'✧', t:'Сердце удивило',           h:'Ставка перед турниром не попала даже в топ-10'},
  {k:'lower',       g:'t', icon:'↻', t:'Второй шанс',              h:'Пара проиграла в плей-офф, но победила через сетку второго шанса'},
  {k:'clean',       g:'t', icon:'★', t:'Без единой осечки',        h:'Пара не проиграла ни одной дуэли'},
  {k:'thorns',      g:'t', icon:'⚘', t:'Через тернии',             h:'Пара проиграла три дуэли или больше — и всё равно победила'},
  {k:'lorefinal',   g:'t', icon:'❧', t:'Сюжет из лора',            h:'В гранд-финале встретились двое, у которых общая история'},
  {k:'neighbors',   g:'t', icon:'⌂', t:'Земляки',                  h:'В гранд-финале встретились двое из одного региона'},
  {k:'podium',      g:'t', icon:'♜', t:'Свои люди',                h:'Все трое призёров — из одного региона'},
  {k:'world',       g:'t', icon:'✈', t:'Роман без границ',         h:'В топ-10 герои из семи разных регионов'},
  {k:'fresh',       g:'t', icon:'✺', t:'Свежая кровь',             h:'Пара — один из самых новых чемпионов'},
  /* редкие */
  {k:'same3',    g:'r', icon:'∞', t:'Верность',               h:'Одна и та же пара в трёх основных турнирах подряд'},
  {k:'deep',     g:'r', icon:'◈', t:'Без компромиссов',       h:'Пройти основной турнир в режиме «Подробно»'},
  {k:'minis',    g:'r', icon:'❖', t:'Знаток Рунтерры',        h:'Пройти все мини-турниры', of:() => THEMES.length, at:c => (c.themes || []).length},
  {k:'marathon', g:'r', icon:'⚑', t:'Марафон',                h:'Пройти десять любых турниров', of:() => 10, at:c => Math.min(10, collRuns(c))},
  {k:'duels',    g:'r', icon:'⚔', t:'Три тысячи свиданий',    h:'Сыграть три тысячи дуэлей — в любых турнирах и играх', of:() => 3000, at:c => Math.min(3000, c.duels || 0)},
  {k:'night',    g:'r', icon:'☽', t:'Полуночное свидание',    h:'Закончить турнир между полуночью и пятью утра'},
  {k:'svaha',    g:'r', icon:'✶', t:'Звёзды не лгут',         h:'Пара основного турнира — в тройке у Звёздной свахи'},
  {k:'mutual',   g:'r', icon:'♡', t:'Половинки',              h:'Взаимность 90% или выше'},
  {k:'sympathy', g:'r', icon:'❥', t:'Всеобщая симпатия',      h:'Взаимность 90% или выше с тремя разными героями', of:() => 3, at:c => Math.min(3, collMuCount(c))},
  {k:'date',     g:'r', icon:'❀', t:'Идеальное свидание',     h:'Первое свидание, где каждый выбор — в точку'},
  {k:'dates5',   g:'r', icon:'✿', t:'Сезон свиданий',         h:'Сходить на первое свидание с пятью разными героями', of:() => 5, at:c => Math.min(5, (c.fd || []).length)},
  {k:'wardrobe', g:'r', icon:'✄', t:'Модный приговор',        h:'Выбрать любимый образ у трёх разных чемпионов', of:() => 3, at:c => Math.min(3, (c.sk || []).length)},
  {k:'lines5',   g:'r', icon:'❋', t:'Ценитель образов',       h:'Пройти пять разных линеек образов', of:() => 5, at:c => Math.min(5, collLines(c).length)},
  {k:'tour',     g:'r', icon:'♫', t:'Мировое турне',          h:'Пройти линейку «Все музыкальные группы»'},
  {k:'room',     g:'r', icon:'☍', t:'Вдвоём веселее',         h:'Пройти свой турнир в комнате для двоих'},
  {k:'sync',     g:'r', icon:'⚇', t:'В четыре руки',          h:'Пройти «Общий турнир» вдвоём до самых итогов'},
  {k:'mind',     g:'r', icon:'◉', t:'Читаю мысли',            h:'Угадать хотя бы 80% выборов партнёра'},
  {k:'hearts',   g:'r', icon:'♦', t:'Азарт',                  h:'Выиграть пять ставок в прямом эфире', of:() => 5, at:c => Math.min(5, c.hearts || 0)},
  {k:'daily7',   g:'r', icon:'☼', t:'Каждый день — свидание', h:'Голосовать в дуэли дня семь дней подряд', of:() => 7, at:() => Math.min(7, collDailyRun())},
  {k:'daily30',  g:'r', icon:'◷', t:'Завсегдатай',            h:'Проголосовать в дуэли дня тридцать раз — не обязательно подряд', of:() => 30, at:() => Math.min(30, collDailyCount())},
  {k:'collector', g:'r', icon:'✪', t:'Коллекционер',          h:'Собрать десять разных значков турниров', of:() => 10, at:c => Math.min(10, COLL.filter(x => x.g === 't' && c.got[x.k]).length)},
  /* мини-игры */
  {k:'g-1024',   g:'g', icon:'▦', t:'Почти у цели',            h:'Собрать плитку 1024 в «2048»'},
  {k:'g-2048',   g:'g', icon:'▣', t:'Две тысячи сорок восемь', h:'Собрать плитку 2048 в «2048» — по топу или по региону'},
  {k:'g-memo',   g:'g', icon:'❏', t:'Цепкая память',           h:'Пройти «Найди чемпиона» на уровне «Восемь пар» меньше чем за минуту'},
  {k:'g-memo16', g:'g', icon:'◐', t:'Ни одного лишнего хода',  h:'Пройти «Найди чемпиона» на уровне «Восемь пар» не больше чем за 16 ходов'},
  {k:'g-dle',    g:'g', icon:'⊙', t:'Сыщик',                   h:'Угадать чемпиона по параметрам с трёх попыток или быстрее'},
  {k:'g-emoji',  g:'g', icon:'◕', t:'Смайлы не врут',          h:'Угадать чемпиона по эмодзи, пока открыто не больше двух'},
  {k:'g-daily5', g:'g', icon:'✷', t:'Загадка дня',             h:'Разгадать пять загадок дня в «Угадай чемпиона»', of:() => 5, at:() => Math.min(5, typeof dlDaysSolved === 'function' ? dlDaysSolved() : 0)},
  {k:'g-all',    g:'g', icon:'✥', t:'Игровой вечер',           h:'Доиграть до конца все три мини-игры'},
  /* легендарные: когда сходится всё сразу */
  {k:'destiny',   g:'l', icon:'☄', t:'Предначертано',          h:'Пара основного турнира — первая у Звёздной свахи, и взаимность с ней 90% или выше'},
  {k:'fairytale', g:'l', icon:'❁', t:'Долго и счастливо',      h:'С одним и тем же героем — идеальное первое свидание и взаимность 90% или выше'},
  {k:'soul',      g:'l', icon:'❣', t:'Одно сердце на двоих',   h:'Пройти «Общий турнир» вдвоём и сразу сойтись хотя бы в 90% дуэлей'},
  {k:'kindred',   g:'l', icon:'❈', t:'Родственные души',       h:'В комнате у вас с партнёром одна и та же пара, а вкусы совпали на 80% или больше'},
  {k:'legend',    g:'l', icon:'♛', t:'Легенда Рунтерры',       h:'Собрать все значки турниров и все редкие', of:() => COLL.filter(x => x.g === 't' || x.g === 'r').length, at:c => COLL.filter(x => (x.g === 't' || x.g === 'r') && c.got[x.k]).length}
];
const COLL_BY = Object.fromEntries(COLL.map(x => [x.k, x]));

function collLoad(){
  const c = store.get(COLL_KEY);
  return c && c.got ? c : {got:{}, regions:[], themes:[], hist:[], duels:0, hearts:0};
}
function collSave(c){ store.set(COLL_KEY, c); }
const collCount = c => COLL.filter(x => c.got[x.k]).length;

/* счётчики для значков с прогрессом */
const collRuns = c => Math.max(c.runs || 0, (c.hist || []).length);   // пройденные турниры любых видов
const collMuCount = c => Object.values(c.mu || {}).filter(v => v >= 90).length;
const collDailyCount = () => Object.keys(dailyMine()).length;
/* пройденные линейки: запомненные в коллекции плюс законченные сейчас (на случай, если линейку начали заново) */
function collLines(c){
  const now = typeof lnLoad === 'function' ? Object.keys(lnLoad().runs).filter(k => { const r = lnRun(k); return r && r.fin; }) : [];
  return [...new Set((c.lines || []).concat(now))];
}
/* сколько дней подряд (по сегодня или по вчера) был голос в дуэли дня */
function collDailyRun(){
  const mine = dailyMine(), d = new Date(dailyDay() + 'T00:00:00Z'), key = x => x.toISOString().slice(0, 10);
  if (!mine[key(d)]) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (mine[key(d)]){ n++; d.setUTCDate(d.getUTCDate() - 1); }
  return n;
}

/* открыть значок; новые сразу показываем всплывающим окошком */
function collUnlock(c, k, quiet){
  if (!COLL_BY[k]) return false;
  const was = c.got[k];
  c.got[k] = {at: was ? was.at : Date.now(), n: (was ? was.n : 0) + 1};
  if (!was && !quiet) collQueue.push(k);
  return !was;
}
function collMeta(c){
  const need = (k, ok) => { if (!c.got[k] && ok()) collUnlock(c, k); };
  need('collector', () => COLL.filter(x => x.g === 't' && c.got[x.k]).length >= 10);
  need('duels', () => (c.duels || 0) >= 3000);
  need('minis', () => THEMES.every(t => (c.themes || []).includes(t[0])));
  need('marathon', () => collRuns(c) >= 10);
  need('mutual', () => collMuCount(c) >= 1);
  need('sympathy', () => collMuCount(c) >= 3);
  need('dates5', () => (c.fd || []).length >= 5);
  need('wardrobe', () => (c.sk || []).length >= 3);
  need('lines5', () => collLines(c).length >= 5);
  need('tour', () => collLines(c).includes('bands'));
  need('daily30', () => collDailyCount() >= 30);
  need('destiny', () => collDestiny(c));
  /* «Долго и счастливо»: идеальное свидание и взаимность 90%+ — с одним и тем же героем */
  need('fairytale', () => (c.fdp || []).some(id => ((c.mu || {})[id] || 0) >= 90));
  /* последней — «Легенда»: она ждёт все остальные */
  if (!c.got.legend && COLL.filter(x => x.g === 't' || x.g === 'r').every(x => c.got[x.k])) collUnlock(c, 'legend');
}
/* «Предначертано»: пара последнего основного турнира — №1 у свахи, а взаимность с ней хоть раз была 90%+ */
function collDestiny(c){
  const last = c.hist.filter(x => !x.theme && !x.side).pop();
  return !!last && collSvahaTop3()[0] === last.c && ((c.mu || {})[last.c] || 0) >= 90;
}
/* взаимность: запоминаем лучший процент с каждым чемпионом */
function collMutual(id, pct){
  if (VIEW || TOOLS) return;
  const c = collLoad(); c.mu = c.mu || {};
  if (pct <= (c.mu[id] || 0)) return;
  c.mu[id] = pct; collMeta(c); collSave(c); collFlush();
}

/* пройденный турнир: один раз на турнир, переигровка финала не считается новым */
function collTournament(m){
  if (VIEW || TOOLS || !S.cfg || m.kind !== 'done') return;
  const c = collLoad(), seed = S.cfg.seed, old = c.hist.find(h => h.s === seed);
  if (old){ if (old.c !== m.champ){ old.c = m.champ; collSave(c); } return; }
  c.runs = collRuns(c) + 1;
  c.hist.push({s:seed, at:Date.now(), c:m.champ, mode:S.cfg.mode, theme:S.cfg.theme || null, side:S.cfg.side || null, room:ctx === 'room' && !!sess});
  c.hist = c.hist.slice(-30);
  c.duels = (c.duels || 0) + S.dec.length;
  if (S.cfg.theme && !c.themes.includes(S.cfg.theme)) c.themes.push(S.cfg.theme);
  const fresh = [];
  achievements(m, S.cfg).forEach(b => {
    if (!b.k) return;
    const newRegion = b.k === 'region' && b.r && !c.regions.includes(b.r);
    if (newRegion) c.regions.push(b.r);
    if (collUnlock(c, b.k, true) || newRegion) fresh.push(b.k);
  });
  /* «Верность», «Без компромиссов» и совпадение со свахой — только за основные турниры, побочные результаты здесь не считаются */
  const main = !S.cfg.theme && !S.cfg.side, last3 = c.hist.filter(x => !x.theme && !x.side).slice(-3);
  if (main && last3.length === 3 && last3.every(x => x.c === m.champ)) collUnlock(c, 'same3');
  if (main && S.cfg.mode === 'deep') collUnlock(c, 'deep');
  if (ctx === 'room' && sess) collUnlock(c, 'room');
  const hr = new Date().getHours(); if (hr < 5) collUnlock(c, 'night');
  if (main && collSvahaTop3().includes(m.champ)) collUnlock(c, 'svaha');
  collMeta(c);
  collSave(c);
  ui.collFresh = {seed, keys:fresh};
  if (fresh.length) collQueue.unshift({fresh:fresh.length});
  collFlush();
}
/* тройка Звёздной свахи по последним ответам */
function collSvahaTop3(){
  const last = store.get(SV_KEY);
  if (!last || !Array.isArray(last.ans)) return [];
  try { return svMatch(last.ans).list.slice(0, 3).map(r => r.id); } catch(e){ return []; }
}
/* разовые события из других режимов */
function collEvent(k){
  if (VIEW || TOOLS) return;
  const c = collLoad();
  if (k === 'svaha-done'){
    const last = c.hist.filter(x => !x.theme && !x.side).pop();
    k = last && collSvahaTop3().includes(last.c) ? 'svaha' : null;
  }
  /* даже если значок уже есть, проверяем легендарные: свахе могли ответить заново */
  if (k && !c.got[k]) collUnlock(c, k);
  collMeta(c); collSave(c); collFlush();
}
/* дуэли из остальных режимов — общий турнир, линейки, образы, угадайка, драфт, битва вкусов, дуэль дня.
   Каждый прогон засчитывается один раз: по своему ключу */
function collDuels(key, n){
  if (VIEW || TOOLS || !n) return;
  const c = collLoad(); c.dk = c.dk || [];
  if (c.dk.includes(key)) return;
  c.dk.push(key); c.dk = c.dk.slice(-400);
  c.duels = (c.duels || 0) + n;
  if (/^(ln|sy|sk):/.test(key)) c.runs = collRuns(c) + 1;   // линейка, общий турнир, турнир образов — тоже турниры
  collMeta(c); collSave(c); collFlush();
}
/* запомнить в коллекции: пройденную линейку, чемпиона с выбранным любимым образом, героя первого свидания */
function collAdd(field, v){
  if (VIEW || TOOLS || v == null) return;
  const c = collLoad(); c[field] = c[field] || [];
  if (!c[field].includes(v)) c[field].push(v);
  collMeta(c); collSave(c); collFlush();
}
const collLineDone = k => collAdd('lines', k);
const collSkinDone = id => collAdd('sk', id);
function collDateDone(id, perfect){
  if (VIEW || TOOLS) return;
  if (perfect){ const c = collLoad(); c.fdp = c.fdp || []; if (!c.fdp.includes(id)) c.fdp.push(id); if (!c.got.date) collUnlock(c, 'date'); collSave(c); }
  collAdd('fd', id);
}
function collHearts(won){
  if (!won || VIEW || TOOLS) return;
  const c = collLoad(); c.hearts = (c.hearts || 0) + won;
  if (c.hearts >= 5) collUnlock(c, 'hearts');
  collMeta(c); collSave(c); collFlush();
}
function collDaily(){
  collEvent(collDailyRun() >= 7 ? 'daily7' : null);
}

/* всплывающие окошки о новых значках — по одному */
const collQueue = [];
let collT = 0;
function collFlush(){
  if (collT || !collQueue.length) return;
  const x = collQueue.shift(), el = $('#achFx');
  if (x.fresh){
    el.innerHTML = `<span class="hex" aria-hidden="true">+${x.fresh}</span><span><small>Коллекция</small><b>${x.fresh === 1 ? 'Новый значок турнира' : `Новые значки турниров: ${x.fresh}`}</b></span>`;
  } else {
    const a = COLL_BY[x], leg = a.g === 'l';
    el.classList.toggle('leg', leg);
    el.innerHTML = `<span class="hex ${leg ? 'leg' : 'rare'}" aria-hidden="true">${a.icon}</span><span><small>${leg ? 'Легендарный значок' : a.g === 'g' ? 'Значок мини-игры' : 'Редкий значок'}</small><b>${esc(a.t)}</b></span>`;
    Sound.fanfare && Sound.fanfare();
    if (leg) FX.celebrate();
  }
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  collT = setTimeout(() => {
    el.classList.remove('on');
    collT = setTimeout(() => { el.hidden = true; collT = 0; collFlush(); }, 280);
  }, 3400);
}

/* ================= витрина ================= */
const collDate = t => new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'long'}).format(new Date(t));
function collCard(x, c){
  const got = c.got[x.k], prog = x.of ? `<span class="cl-prog"><i style="width:${(100 * x.at(c) / x.of()).toFixed(1)}%"></i></span><small class="cl-n">${x.at(c)} из ${x.of()}</small>` : '';
  const meta = got ? (x.g === 't' && got.n > 1 ? `${got.n} ${plural(got.n, 'раз', 'раза', 'раз')} · впервые ${collDate(got.at)}` : collDate(got.at)) : '';
  return `<div class="cl ${got ? 'got' : ''} ${x.g === 'r' ? 'rare' : x.g === 'l' ? 'leg' : ''}">
    <span class="hex" aria-hidden="true">${got ? x.icon : '?'}</span>
    <div><b>${esc(x.t)}</b><small>${esc(x.h)}</small>${got ? `<small class="cl-meta">${meta}</small>` : ''}${x.of && !(got && x.k !== 'region') ? prog : ''}</div>
  </div>`;
}
function renderCollection(){
  const c = collLoad(), n = collCount(c);
  show('scr-collect');
  $('#clSum').innerHTML = `<b>${n}</b> из ${COLL.length}`;
  $('#clBar').style.width = (100 * n / COLL.length).toFixed(1) + '%';
  $('#clTour').innerHTML = COLL.filter(x => x.g === 't').map(x => collCard(x, c)).join('');
  $('#clRare').innerHTML = COLL.filter(x => x.g === 'r').map(x => collCard(x, c)).join('');
  $('#clLeg').innerHTML = COLL.filter(x => x.g === 'l').map(x => collCard(x, c)).join('');
  $('#clGames').innerHTML = COLL.filter(x => x.g === 'g').map(x => collCard(x, c)).join('');
  const done = collRuns(c);
  $('#clNote').textContent = done ? `Пройдено турниров: ${done}. Дуэлей всего: ${c.duels || 0}.` : 'Значки появляются после каждого пройденного турнира. Первые — уже в конце твоего.';
}
/* полоска на главном экране */
function collRenderCta(){
  const box = $('#collCta'); if (!box) return;
  const c = collLoad(), n = collCount(c);
  const recent = COLL.filter(x => c.got[x.k]).sort((a, b) => c.got[b.k].at - c.got[a.k].at).slice(0, 6);
  $('#collHex').innerHTML = recent.length
    ? recent.map(x => `<span class="hex ${x.g === 'r' ? 'rare' : x.g === 'l' ? 'leg' : ''}" title="${esc(x.t)}">${x.icon}</span>`).join('')
    : '<span class="hex off">?</span><span class="hex off">?</span><span class="hex off">?</span>';
  $('#collTxt').innerHTML = n ? `Собрано <b>${n}</b> из ${COLL.length}` : `Всего ${COLL.length} ${plural(COLL.length, 'значок', 'значка', 'значков')}: за характер топа, ставки, турниры вдвоём, мини-игры и редкие случаи`;
}
