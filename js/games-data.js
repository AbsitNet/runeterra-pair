/* Пара из Рунтерры: данные для мини-игр.
   Год выхода чемпиона в игре — для «Угадай чемпиона» по параметрам.
   Эмодзи — для режима «По эмодзи»: открываются по одному, от самого туманного к самому явному. */

const CHAMP_YEAR = {
  Aurora:2024, Akali:2010, Ambessa:2024, Ahri:2011, Briar:2023, Vi:2012, Vayne:2011, Gwen:2021, Jinx:2013, Diana:2012,
  Janna:2009, Zyra:2012, Zeri:2022, Illaoi:2015, Irelia:2010, Kaisa:2018, Kalista:2014, Camille:2016, Karma:2011, Cassiopeia:2010,
  Katarina:2009, Quinn:2013, Kayle:2009, Caitlyn:2011, Qiyana:2019, Leblanc:2010, Leona:2011, Lissandra:2013, Lux:2010, MissFortune:2010,
  Morgana:2009, Mel:2025, Nami:2012, Nidalee:2009, Neeko:2018, Nilah:2022, Orianna:2011, Rell:2020, Renata:2022, Riven:2011,
  Samira:2020, Sejuani:2012, Senna:2019, Seraphine:2020, Sivir:2009, Syndra:2012, Sona:2010, Soraka:2009, Taliyah:2016, Fiora:2012,
  Xayah:2017, Shyvana:2011, Evelynn:2009, Elise:2012, Ashe:2009, Yunara:2025, Yone:2020, Akshan:2021, Aatrox:2013, Aphelios:2019,
  Braum:2014, Varus:2012, Viego:2021, Viktor:2011, Vladimir:2010, Gangplank:2009, Garen:2010, Gragas:2010, Graves:2011, Darius:2012,
  Jax:2009, JarvanIV:2011, Jayce:2012, Jhin:2016, Draven:2012, Zaahen:2025, Zed:2012, Zilean:2009, Yorick:2011, KSante:2022,
  Kayn:2017, Kassadin:2009, XinZhao:2010, LeeSin:2011, Locke:2026, Lucian:2013, Malzahar:2010, MasterYi:2009, Olaf:2010, Pyke:2018,
  Pantheon:2010, Rhaast:2017, Ryze:2009, Rakan:2017, Sylas:2019, Swain:2010, Sett:2020, Singed:2009, Talon:2011, Taric:2009,
  TwistedFate:2009, Tryndamere:2009, Udyr:2009, Hwei:2023, Shen:2010, Ezreal:2010, Yasuo:2013, Azir:2014, Alistar:2009, AurelionSol:2016,
  Belveth:2022, Brand:2011, Warwick:2009, Volibear:2011, KindredWolf:2015, MonkeyKing:2011, Hecarim:2012, DrMundo:2009, Xerath:2011, Ivern:2016,
  Khazix:2012, Karthus:2009, Mordekaiser:2010, Naafiri:2023, Nasus:2009, Nocturne:2011, KindredLamb:2015, Ornn:2017, Rengar:2012, Renekton:2011,
  Sion:2009, TahmKench:2015, Twitch:2009, Trundle:2010, Thresh:2013, Urgot:2010, Fiddlesticks:2009, Shaco:2009, Ekko:2015, Chogath:2009,
  Velkoz:2014, RekSai:2014, Galio:2010, Lillia:2020
};

const CHAMP_EMOJI = {
  Aurora:'🌀 👻 ❄️ 🦌 🐰', Akali:'🌫️ 🎤 🔪 💚 🥷', Ambessa:'🏛️ ⚔️ 👩‍👧 🐺 👑', Ahri:'🔮 💋 ✨ 🌙 🦊', Briar:'🍽️ ⛓️ 🦷 🩸 🧛‍♀️',
  Vi:'🔧 🚔 💗 💪 🥊', Vayne:'🌑 🦇 🕶️ 🎯 🏹', Gwen:'🌫️ 🎀 🧸 🧵 ✂️', Jinx:'💙 💥 🔫 🦈 🚀', Diana:'⛰️ ⚪ ⚔️ 🌕 🌙',
  Janna:'🕊️ 🍃 🌪️ 💨 🌬️', Zyra:'🌱 🍃 🥀 🌿 🌹', Zeri:'🏃‍♀️ 💚 🔋 🔫 ⚡', Illaoi:'🌊 🗿 🙏 ⚓ 🐙', Irelia:'🌸 💃 🌀 🔪 🗡️',
  Kaisa:'🌌 🦋 🎤 💜 👾', Kalista:'🤝 ⚖️ 💀 👻 🔱', Camille:'🍵 🎩 ✂️ 🔍 🦵', Karma:'🍃 ☯️ 🔥 🌸 🧘‍♀️', Cassiopeia:'👁️ 💄 🏜️ 💚 🐍',
  Katarina:'🌀 ❤️ 🩸 🔪 🗡️', Quinn:'🌳 🪶 🏹 🐦 🦅', Kayle:'⚖️ 🔥 🕊️ 🗡️ 😇', Caitlyn:'🔍 👮‍♀️ 🎩 🔫 🎯', Qiyana:'💍 🌿 🌊 🌋 👑',
  Leblanc:'🌹 💜 🃏 🪞 🎭', Leona:'⛰️ 🌅 ⚔️ 🛡️ ☀️', Lissandra:'🙈 👑 🏰 ❄️ 🧊', Lux:'🌈 🏰 ✨ 💡 🌟', MissFortune:'💋 🍀 🏴‍☠️ 💰 🔫',
  Morgana:'⚖️ 🖤 ⛓️ 🦇 😈', Mel:'🗣️ 🏛️ 💛 🪞 ✨', Nami:'🐚 🌙 🐟 🌊 🧜‍♀️', Nidalee:'🌿 🍃 🩹 🐾 🐆', Neeko:'🌈 👀 🎭 🌸 🦎',
  Nilah:'😄 🎉 🗡️ 💧 🌊', Orianna:'🎼 💃 ⚙️ 🤖 🔵', Rell:'🔩 🛡️ ⚔️ 🐴 🧲', Renata:'💼 💰 🔥 🧪 💊', Riven:'🍃 🏃‍♀️ 💔 ⚔️ 🗡️',
  Samira:'😎 🏍️ 💃 🗡️ 🔫', Sejuani:'🏔️ 🛡️ ⛓️ 🧊 🐗', Senna:'💍 🌫️ 👻 ⚫ 🔫', Seraphine:'🎹 💕 🌟 🎶 🎤', Sivir:'🏜️ 💰 🛡️ ⚔️ 🪃',
  Syndra:'😤 🏯 💜 🔮 ⚫', Sona:'🤫 🎶 🎼 🎵 🎹', Soraka:'🌟 💫 🙏 🍌 🦄', Taliyah:'🏜️ 🐐 🧶 🌊 🪨', Fiora:'🏰 💪 🌹 ⚔️ 🤺',
  Xayah:'💞 💜 🗡️ 🐦 🪶', Shyvana:'🏰 💪 🔥 🐲 🐉', Evelynn:'🖤 👀 👠 💄 💋', Elise:'🍷 🌹 👸 🕸️ 🕷️', Ashe:'👑 🐦 ❄️ 🧊 🏹',
  Yunara:'🙏 📿 🌸 🏯 🏹', Yone:'⚰️ 🌬️ 👺 ⚔️ 👹', Akshan:'😎 🧣 🏜️ 🪝 🔫', Aatrox:'🪽 🩸 👹 😡 🗡️', Aphelios:'🤐 👭 🌙 🌑 🔫',
  Braum:'🥛 💪 🥸 🚪 🛡️', Varus:'💔 🩸 💜 😈 🏹', Viego:'💍 💔 🌫️ 💚 👑', Viktor:'🔬 ⚙️ 🧬 🦾 🤖', Vladimir:'🍷 🌹 🧛 💉 🩸',
  Gangplank:'💣 🔫 🏴‍☠️ ☠️ 🍊', Garen:'💙 🏰 🛡️ ⚔️ 🌀', Gragas:'❄️ 💨 🛢️ 🤪 🍺', Graves:'🃏 💰 🚬 🧔 🔫', Darius:'🔴 💀 🩸 🛡️ 🪓',
  Jax:'🙋 👊 🌀 🛡️ 🦯', JarvanIV:'🐉 🛡️ 👑 🔱 🚩', Jayce:'💡 🏙️ 💙 🔫 🔨', Jhin:'🎻 🌹 🎭 🔫 4️⃣', Draven:'🥳 🧔 😎 🔄 🪓',
  Zaahen:'🪽 🛡️ 💔 🩸 ⚔️', Zed:'🌑 👤 🗡️ ⭐ 🥷', Zilean:'👴 💣 ⌛ 🕰️ ⏰', Yorick:'🌫️ ⚰️ 👻 🪦 ⛏️', KSante:'🏜️ 💪 👑 💅 🛡️',
  Kayn:'😏 🚪 🌑 💙 🗡️', Kassadin:'👨‍👧 🚶 🌌 🌀 💜', XinZhao:'🏟️ ⛓️ 🛡️ 🐉 🔱', LeeSin:'🔔 🦵 🥋 🐉 🙈', Locke:'🕯️ 👹 📿 🔥 ⚱️',
  Lucian:'💍 💔 ⚪ 🧔🏾 🔫', Malzahar:'🏜️ 👳 📜 🗣️ 👁️', MasterYi:'🍃 🧘 🥽 ⚡ ⚔️', Olaf:'🍺 💀 😡 🧔 🪓', Pyke:'📜 🌊 🦈 💀 ⚓',
  Pantheon:'⛰️ 🍞 💪 🛡️ 🔱', Rhaast:'🩸 🗣️ 😈 🔴 🗡️', Ryze:'📜 🧔 💙 🎒 🧙‍♂️', Rakan:'🎉 💞 🪶 🐦 🕺', Sylas:'🏰 ✊ 🔓 🔗 ⛓️',
  Swain:'👁️ 🖤 🦾 🪶 🐦', Sett:'🏟️ 💪 👩‍👦 💰 👊', Singed:'🧪 🏃‍♂️ ☣️ ☁️ 💨', Talon:'🏚️ 🧥 ✖️ 🔪 🗡️', Taric:'⛰️ 🌸 🛡️ 💅 💎',
  TwistedFate:'🚬 💰 🎩 🎲 🃏', Tryndamere:'❄️ 👑 🩸 😡 🗡️', Udyr:'🧔 🦶 🐢 🐯 🐻', Hwei:'🎭 🌑 🖼️ 🎨 🖌️', Shen:'⚖️ 🧘 👁️ 🌀 🛡️',
  Ezreal:'🧤 🎒 ✨ 🧭 🗺️', Yasuo:'🍶 🎋 🗡️ 💨 🌪️', Azir:'🏛️ 🏜️ 👑 🪖 🦅', Alistar:'🔗 💪 🥛 🐄 🐂', AurelionSol:'👑 🌌 ☄️ 🌠 ⭐',
  Belveth:'🌊 💜 👸 🦑 🦂', Brand:'📜 💀 😡 🌋 🔥', Warwick:'🧪 👃 🩸 💉 🐺', Volibear:'⛈️ 🧊 🐻 ⚡ 🐻‍❄️', KindredWolf:'💀 🌑 🏃 🐑 🐺',
  MonkeyKing:'☁️ 🦯 🐵 🍑 🐒', Hecarim:'⚔️ 🌫️ 👻 💚 🐎', DrMundo:'🗣️ 💪 🧪 🩺 💉', Xerath:'🏺 🏜️ 🔵 ⚡ 🌩️', Ivern:'🍄 🦗 🌱 🌼 🌳',
  Khazix:'🌙 🧬 👁️ 🪲 🦗', Karthus:'📖 🌫️ 🎸 🎵 💀', Mordekaiser:'⚙️ 🏰 🌑 💀 🔨', Naafiri:'🏜️ 🗡️ 🦴 🐺 🐕', Nasus:'🏜️ 📚 ⌛ 🦴 🐶',
  Nocturne:'😴 🌑 👁️ 😱 🌙', KindredLamb:'💀 🌕 🏹 🐺 🐑', Ornn:'🌋 🐏 🔥 🔨 ⚒️', Rengar:'🌿 👁️ 🦴 🏆 🦁', Renekton:'🏜️ 😡 ⚔️ 💪 🐊',
  Sion:'💀 ⚡ 🪓 🏃 🧟', TahmKench:'🎩 🐟 🎵 👅 🐸', Twitch:'🧀 ☣️ 💨 🏹 🐀', Trundle:'🧊 🦴 👑 🏏 🦷', Thresh:'😈 ⛓️ 💚 👻 🏮',
  Urgot:'🔗 🏭 🦵 🔫 🦀', Fiddlesticks:'🌽 😱 🐦 🌾 🎃', Shaco:'🎭 📦 🔪 🃏 🤡', Ekko:'🛹 🎨 ⚙️ ⏱️ ⏪', Chogath:'🍖 😋 🌌 📈 🦖',
  Velkoz:'📚 🔬 ⚡ 👁️ 🦑', RekSai:'🏜️ 👂 🕳️ 🐛 🦈', Galio:'🏰 🪽 💪 🦇 🗿', Lillia:'🌙 🌸 😳 💤 🦌'
};
