// --- 0. PROFIL TRAINER (OT) & BACKGROUND ARENA ---
let trainerName = localStorage.getItem("pokerogue_ot_name") || "Trainer";
let trainerIdNo = localStorage.getItem("pokerogue_ot_id");
if (!trainerIdNo) {
  trainerIdNo = String(Math.floor(10000 + Math.random() * 89999));
  localStorage.setItem("pokerogue_ot_id", trainerIdNo);
}

function updateTrainerLabels() {
  const lbl = document.getElementById("title-ot-label");
  if (lbl) lbl.textContent = trainerName;
  const sumOt = document.getElementById("sum-ot");
  if (sumOt) sumOt.textContent = trainerName;
  const sumId = document.getElementById("sum-id-no");
  if (sumId) sumId.textContent = trainerIdNo;
}

function openTrainerModal() {
  const inp = document.getElementById("input-trainer-name");
  if (inp) inp.value = trainerName;
  document.getElementById("trainer-name-modal").classList.remove("hidden");
}

function closeTrainerModal() {
  document.getElementById("trainer-name-modal").classList.add("hidden");
}

function saveTrainerName() {
  const inp = document.getElementById("input-trainer-name");
  const clean = (inp ? inp.value.trim() : "") || "Trainer";
  trainerName = clean;
  localStorage.setItem("pokerogue_ot_name", trainerName);
  updateTrainerLabels();
  closeTrainerModal();
}

const ARENA_BACKGROUNDS = [
  { id: "plains", name: "Plains", desc: "Padang rumput hijau klasik",
    file: "assets/background/battle.png", fallbackColor: "#52b788" },
  { id: "volcano", name: "Volcano", desc: "Kawah merah & batu vulkanik",
    file: "assets/background/battle_volcano.png", fallbackColor: "#7f1d1d" },
  { id: "space", name: "Space", desc: "Langit kosmik & platform kristal",
    file: "assets/background/battle_space.png", fallbackColor: "#1e1b4b" },
  { id: "auto_cycle", name: "Auto Biome", desc: "Berubah otomatis tiap 5 wave",
    file: "assets/background/battle.png", fallbackColor: "#2b3040" }
];

const TYPE_ICONS = {
  ELECTR: { icon: "⚡", bg: "#eab308" },
  FIRE:   { icon: "🔥", bg: "#ef4444" },
  WATER:  { icon: "💧", bg: "#3b82f6" },
  GRASS:  { icon: "🌿", bg: "#22c55e" },
  BUG:    { icon: "🐞", bg: "#84cc16" },
  FIGHTING: { icon: "🥊", bg: "#c2410c" },
  POISON: { icon: "☠️", bg: "#9333ea" },
  STEEL: { icon: "⚔️", bg: "#64748b" },
  NORMAL: { icon: "⭐", bg: "#9ca3af" }
};

const NATURES = ["Hardy", "Adamant", "Modest", "Jolly", "Timid", "Bold", "Brave"];

let selectedBgId = "plains";
let isBgOpenedFromBattle = false;
let wave = 1;
let money = 1000;
let isBusy = false;
let forcedSwitch = false;
let selectedEnemyMode = "random";
let caughtSpeciesIds = new Set();
let candyCounts = { pikachu: 2, kartana: 2, zubat: 2, riolu: 2, chimchar: 2, charmander: 1, squirtle: 1, bulbasaur: 1 };
let dialogTypeTimer = null;

function getResolvedBackground() {
  if (selectedBgId === "auto_cycle") {
    const biomes = ARENA_BACKGROUNDS.filter(b => b.id !== "auto_cycle");
    return biomes[Math.floor((wave - 1) / 5) % biomes.length];
  }
  return ARENA_BACKGROUNDS.find(b => b.id === selectedBgId) || ARENA_BACKGROUNDS[0];
}

function applyArenaBackground() {
  const bg = getResolvedBackground();
  const field = document.getElementById("battle-field");
  if (field) {
    field.style.backgroundColor = bg.fallbackColor;
    field.style.backgroundImage = `url('${bg.file}')`;
  }
  const titleLbl = document.getElementById("title-bg-label");
  if (titleLbl) {
    const chosenObj = ARENA_BACKGROUNDS.find(b => b.id === selectedBgId) || bg;
    titleLbl.textContent = chosenObj.name;
  }
  const battleLbl = document.getElementById("battle-bg-label");
  if (battleLbl) battleLbl.textContent = bg.name;
}

function openBgModal(fromBattle) {
  if (fromBattle && isBusy) return;
  isBgOpenedFromBattle = fromBattle;

  const grid = document.getElementById("bg-select-grid");
  grid.innerHTML = "";

  ARENA_BACKGROUNDS.forEach(bg => {
    const isActive = selectedBgId === bg.id;
    const card = document.createElement("button");
    card.className = `bg-card ${isActive ? "active-bg" : ""}`;
    card.onclick = () => selectArenaBackground(bg.id);
    card.innerHTML =
      `<img src="${bg.file}" alt="${bg.name}" class="bg-thumb" />` +
      `<span>${bg.name} ${isActive ? "✓" : ""}</span>` +
      `<small>${bg.desc}</small>`;
    grid.appendChild(card);
  });

  document.getElementById("bg-select-modal").classList.remove("hidden");
}

function closeBgModal() {
  document.getElementById("bg-select-modal").classList.add("hidden");
}

function selectArenaBackground(bgId) {
  selectedBgId = bgId;
  applyArenaBackground();
  closeBgModal();
  if (isBgOpenedFromBattle) {
    setLog(`Arena berpindah ke biome ${getResolvedBackground().name}!`);
  }
}

// --- 1. ROSTER KARAKTER & MUSUH ---
const HERO_ROSTER = [
  {
    id: "kartana", dexNum: "0798", dex: "No. 0798", name: "Kartana", type: "STEEL",
    ability: "Beast Boost",
    abilityDesc: "Drawn Sword Ultra Beast; boosts Attack when knocking out foes.",
    cost: 4, folder: "assets/kartana", baseHp: 33, baseAtk: 21,
    moves: [
      { name: "Leaf Blade",   power: 90, type: "attack", elem: "GRASS",  skillFolder: "leafblade", flash: "rgba(34, 197, 94, 0.55)" },
      { name: "Sacred Sword", power: 80, type: "attack", elem: "FIGHTING", skillFolder: "sacredsword_lore", flash: "rgba(250, 204, 21, 0.55)" },
      { name: "Swords Dance", power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",    flash: "rgba(250, 204, 21, 0.4)" }
    ]
  },
  {
    id: "zubat", dexNum: "0041", dex: "No. 0041", name: "Zubat", type: "POISON",
    ability: "Inner Focus",
    abilityDesc: "Emits ultrasonic waves; prevents flinching in battle.",
    cost: 2, folder: "assets/zubat", baseHp: 32, baseAtk: 15,
    moves: [
      { name: "Cross Poison", power: 70, type: "attack", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(168, 85, 247, 0.55)" },
      { name: "Air Cutter",   power: 60, type: "attack", elem: "NORMAL", skillFolder: "slash",      flash: "rgba(255, 255, 255, 0.45)" },
      { name: "Supersonic",   power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "supersonic_lore", flash: "rgba(232, 121, 249, 0.45)" }
    ]
  },
  {
    id: "riolu", dexNum: "0447", dex: "No. 0447", name: "Riolu", type: "FIGHTING",
    ability: "Inner Focus",
    abilityDesc: "Prevents flinching and focuses aura in battle.",
    cost: 3, folder: "assets/riolu", baseHp: 35, baseAtk: 17,
    moves: [
      { name: "Force Palm",   power: 60, type: "attack", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(56, 189, 248, 0.55)" },
      { name: "Quick Attack", power: 30, type: "attack", elem: "NORMAL",   skillFolder: "slash",    flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Screech",      power: 0,  type: "debuff", elem: "NORMAL",   skillFolder: "debuff",   flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "chimchar", dexNum: "0390", dex: "No. 0390", name: "Chimchar", type: "FIRE",
    ability: "Blaze",
    abilityDesc: "Powers up Fire-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/chimchar", baseHp: 36, baseAtk: 16,
    moves: [
      { name: "Flame Wheel", power: 60, type: "attack", elem: "FIRE",   skillFolder: "flamewheel", flash: "rgba(255, 115, 25, 0.55)" },
      { name: "Scratch",     power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",      flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Leer",        power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",     flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "pikachu", dexNum: "0025", dex: "No. 0025", name: "Pikachu", type: "ELECTR",
    ability: "Static",
    abilityDesc: "Contact with the Pokémon may cause paralysis.",
    cost: 4, folder: "assets/pikachu", baseHp: 35, baseAtk: 14,
    moves: [
      { name: "Volt Tackle",   power: 75, type: "attack", elem: "ELECTR", skillFolder: "volttackle", flash: "rgba(250, 204, 21, 0.6)" },
      { name: "Quick Attack",  power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",   flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Tail Whip",     power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",  flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "charmander", dexNum: "0004", dex: "No. 0004", name: "Charmander", type: "FIRE",
    ability: "Blaze",
    abilityDesc: "Powers up Fire-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/charmander", baseHp: 34, baseAtk: 16,
    moves: [
      { name: "Ember",   power: 45, type: "attack", elem: "FIRE",   skillFolder: "ember_lore", flash: "rgba(249, 115, 22, 0.55)" },
      { name: "Scratch", power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",  flash: "rgba(255, 100, 120, 0.4)" },
      { name: "Growl",   power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "squirtle", dexNum: "0007", dex: "No. 0007", name: "Squirtle", type: "WATER",
    ability: "Torrent",
    abilityDesc: "Powers up Water-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/squirtle", baseHp: 38, baseAtk: 13,
    moves: [
      { name: "Water Gun", power: 45, type: "attack", elem: "WATER",  skillFolder: "waterjet_lore", flash: "rgba(56, 189, 248, 0.55)" },
      { name: "Tackle",    power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",  flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Tail Whip", power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "bulbasaur", dexNum: "0001", dex: "No. 0001", name: "Bulbasaur", type: "GRASS",
    ability: "Overgrow",
    abilityDesc: "Powers up Grass-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/bulbasaur", baseHp: 40, baseAtk: 13,
    moves: [
      { name: "Vine Whip", power: 45, type: "attack", elem: "GRASS",  skillFolder: "vinewhip_lore", flash: "rgba(34, 197, 94, 0.5)" },
      { name: "Tackle",    power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",  flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Growl",     power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199, 125, 255, 0.35)" }
    ]
  }
];

const ENEMY_ROSTER = [
  { id: "enemy_kartana", name: "Kartana", elem: "STEEL", tag: "Ultra Beast", folder: "assets/kartana", filterCss: "none", baseHp: 36, baseAtk: 17, enemyMove: { name: "Leaf Blade", elem: "GRASS", skillFolder: "leafblade", flash: "rgba(34, 197, 94, 0.55)" } },
  { id: "enemy_zubat", name: "Zubat", elem: "POISON", tag: "Cave Bat", folder: "assets/zubat", filterCss: "none", baseHp: 32, baseAtk: 12, enemyMove: { name: "Cross Poison", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(168, 85, 247, 0.55)" } },
  { id: "enemy_riolu", name: "Riolu", elem: "FIGHTING", tag: "Aura Rival", folder: "assets/riolu", filterCss: "none", baseHp: 35, baseAtk: 14, enemyMove: { name: "Force Palm", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(56, 189, 248, 0.55)" } },
  { id: "enemy_chimchar", name: "Chimchar", elem: "FIRE", tag: "Sinnoh Rival", folder: "assets/chimchar", filterCss: "none", baseHp: 35, baseAtk: 13, enemyMove: { name: "Flame Wheel", skillFolder: "flamewheel", flash: "rgba(255, 115, 25, 0.55)" } },
  { id: "combee", name: "Combee", elem: "BUG", tag: "Bug/Flying",
    folder: "assets/enemy", filterCss: "none", baseHp: 28, baseAtk: 9,
    enemyMove: { name: "Attack Order", elem: "BUG", skillFolder: "beestorm_lore", flash: "rgba(250, 204, 21, 0.45)" } },
  { id: "enemy_charmander", name: "Charmander", elem: "FIRE", tag: "Fire Rival",
    folder: "assets/charmander", filterCss: "none", baseHp: 34, baseAtk: 12,
    enemyMove: { name: "Ember", skillFolder: "fire", flash: "rgba(255, 90, 40, 0.5)" } },
  { id: "enemy_squirtle", name: "Squirtle", elem: "WATER", tag: "Water Rival",
    folder: "assets/squirtle", filterCss: "none", baseHp: 36, baseAtk: 11,
    enemyMove: { name: "Water Gun", skillFolder: "water", flash: "rgba(72, 202, 228, 0.5)" } },
  { id: "enemy_bulbasaur", name: "Bulbasaur", elem: "GRASS", tag: "Grass Rival",
    folder: "assets/bulbasaur", filterCss: "none", baseHp: 38, baseAtk: 11,
    enemyMove: { name: "Vine Whip", skillFolder: "leaf", flash: "rgba(82, 183, 136, 0.45)" } },
  { id: "boss_combee", name: "Queen Combee", elem: "BUG", tag: "BOSS",
    folder: "assets/enemy", filterCss: "hue-rotate(-40deg) saturate(1.6)",
    baseHp: 56, baseAtk: 15,
    enemyMove: { name: "Queen Order", elem: "BUG", skillFolder: "beestorm_lore", flash: "rgba(234, 179, 8, 0.55)" } }
];

const SKILL_FOLDERS = ["beestorm_lore", "sacredsword_lore", "supersonic_lore", "vinewhip_lore", "waterjet_lore", "ember_lore", "volttackle", "thunder", "fire", "water", "leaf", "slash", "debuff"];

function getTypeMultiplier(moveElem, targetElem) {
  if (moveElem === "STEEL" && (targetElem === "GRASS" || targetElem === "BUG")) return 1.5;
  if (moveElem === "STEEL" && (targetElem === "FIRE" || targetElem === "WATER" || targetElem === "ELECTR" || targetElem === "STEEL")) return 0.65;
  if (moveElem === "POISON" && (targetElem === "GRASS" || targetElem === "BUG")) return 1.5;
  if (moveElem === "POISON" && targetElem === "POISON") return 0.65;
  if (moveElem === "FIGHTING" && targetElem === "NORMAL") return 1.5;
  if (moveElem === "FIGHTING" && targetElem === "BUG") return 0.65;
  if (moveElem === "ELECTR" && (targetElem === "WATER" || targetElem === "BUG")) return 1.5;
  if (moveElem === "FIRE"   && (targetElem === "GRASS" || targetElem === "BUG")) return 1.5;
  if (moveElem === "WATER"  && targetElem === "FIRE")  return 1.5;
  if (moveElem === "GRASS"  && targetElem === "WATER") return 1.5;
  if (moveElem === "FIRE"   && targetElem === "WATER") return 0.65;
  if (moveElem === "WATER"  && targetElem === "GRASS") return 0.65;
  if (moveElem === "GRASS"  && (targetElem === "FIRE" || targetElem === "BUG")) return 0.65;
  if (moveElem === "ELECTR" && targetElem === "GRASS") return 0.65;
  return 1.0;
}

// --- 2. ANIMASI SPRITE 6 FPS ---
const spriteCache = {};
let animTick = 0;
let activeSummaryMonId = null;

function registerFolderSequence(cacheKey, folderPath, fallbackImg) {
  spriteCache[cacheKey] = [fallbackImg];
  let index = 0;

  function tryLoadNext() {
    if (index > 99) return;
    const imgPath = `${folderPath}/${String(index).padStart(2, "0")}.png`;
    const tester = new Image();
    tester.onload = () => {
      if (index === 0) spriteCache[cacheKey] = [];
      spriteCache[cacheKey].push(imgPath);
      index++;
      tryLoadNext();
    };
    tester.onerror = () => {};
    tester.src = imgPath;
  }

  tryLoadNext();
}

HERO_ROSTER.forEach(h => registerFolderSequence(h.id, h.folder, "assets/pikachu/00.png"));
ENEMY_ROSTER.forEach(e => registerFolderSequence(e.id, e.folder, "assets/enemy/00.png"));
SKILL_FOLDERS.forEach(sk =>
  registerFolderSequence(`skill_${sk}`, `assets/skills/${sk}`, `assets/skills/${sk}/00.png`)
);

function getAnimatedSrc(cacheKey) {
  const frames = spriteCache[cacheKey] || ["assets/pikachu/00.png"];
  return frames[animTick % frames.length];
}

setInterval(() => {
  animTick++;

  const detailImg = document.getElementById("detail-sprite");
  if (detailImg && previewCharId) detailImg.src = getAnimatedSrc(previewCharId);

  const sumImg = document.getElementById("sum-sprite");
  if (sumImg && activeSummaryMonId) sumImg.src = getAnimatedSrc(activeSummaryMonId);

  for (let i = 0; i < 3; i++) {
    const slotImg = document.getElementById(`slot-img-${i}`);
    if (slotImg && selectedStarterIds[i]) slotImg.src = getAnimatedSrc(selectedStarterIds[i]);
  }

  HERO_ROSTER.forEach(h => {
    const gImg = document.getElementById(`grid-img-${h.id}`);
    if (gImg) gImg.src = getAnimatedSrc(h.id);
  });

  if (party.length > 0 && party[activePartyIndex]) {
    const pImg = document.getElementById("player-sprite");
    if (pImg) pImg.src = getAnimatedSrc(party[activePartyIndex].id);
  }

  if (enemy && enemy.id) {
    const eImg = document.getElementById("enemy-sprite");
    if (eImg) {
      eImg.src = getAnimatedSrc(enemy.id);
      eImg.style.filter = enemy.filterCss || "none";
    }
  }
}, 166);

// --- 3. LAYAR POKÉMON INFO «STATUS» ---
function openPokemonSummary(monData) {
  activeSummaryMonId = monData.id;

  document.getElementById("sum-dex").textContent = monData.dexNum || "0025";
  document.getElementById("sum-candy").textContent = candyCounts[monData.id] || 0;
  document.getElementById("sum-sprite").src = getAnimatedSrc(monData.id);
  document.getElementById("sum-name").textContent = monData.name;
  document.getElementById("sum-lv").textContent = monData.lv || 5;
  document.getElementById("sum-ot").textContent = trainerName;
  document.getElementById("sum-id-no").textContent = trainerIdNo;

  const badge = document.getElementById("sum-type-badge");
  const elem = monData.elem || monData.type || "ELECTR";
  badge.textContent = elem;
  badge.className = `type-badge type-${elem}`;

  document.getElementById("sum-ability-name").textContent = monData.ability || "Static";
  document.getElementById("sum-ability-desc").textContent =
    monData.abilityDesc || "Special passive battle trait.";

  document.getElementById("sum-nature").textContent = monData.nature || "Hardy";
  document.getElementById("sum-met-lv").textContent = monData.metLv || 5;
  document.getElementById("sum-met-loc").textContent =
    monData.metLoc || "Somewhere you can't remember.";

  const curHp = monData.hp !== undefined ? monData.hp : monData.baseHp;
  const maxHp = monData.maxHp !== undefined ? monData.maxHp : monData.baseHp;
  const atkVal = monData.atk !== undefined ? monData.atk : monData.baseAtk;
  const curExp = monData.exp !== undefined ? monData.exp : 0;
  const maxExp = monData.maxExp !== undefined ? monData.maxExp : 50;

  document.getElementById("sum-stats-box").innerHTML =
    `<div>HP: ${curHp} / ${maxHp}</div>` +
    `<div>Attack: ${atkVal}</div>` +
    `<div>EXP: ${curExp} / ${maxExp}</div>`;

  document.getElementById("sum-moves-box").innerHTML =
    (monData.moves || [])
      .map(m => `<div>• ${m.name} (${m.elem} - Pow ${m.power})</div>`)
      .join("");

  switchSummaryTab("STATUS");
  document.getElementById("pokemon-info-modal").classList.remove("hidden");
}

function openStarterSummary() {
  const c = HERO_ROSTER.find(item => item.id === previewCharId);
  if (c) {
    openPokemonSummary({
      ...c,
      lv: 5,
      nature: "Hardy",
      metLv: 5,
      metLoc: "Somewhere you can't remember."
    });
  }
}

function switchSummaryTab(tabName) {
  document.getElementById("summary-tab-name").textContent = tabName;
  const isStatus = tabName === "STATUS";
  document.getElementById("sum-pane-status").classList.toggle("hidden", !isStatus);
  document.getElementById("sum-pane-stats").classList.toggle("hidden", isStatus);
  document.getElementById("tab-btn-status").classList.toggle("active", isStatus);
  document.getElementById("tab-btn-stats").classList.toggle("active", !isStatus);
}

function closePokemonSummary() {
  document.getElementById("pokemon-info-modal").classList.add("hidden");
}

// --- 4. DIALOG TYPEWRITER KHAS POKÉMON ---
function setLog(text, instant = false) {
  const box = document.getElementById("battle-log");
  if (!box) return;
  if (dialogTypeTimer) clearInterval(dialogTypeTimer);

  if (instant) {
    box.textContent = text;
    return;
  }

  box.textContent = "";
  let i = 0;
  dialogTypeTimer = setInterval(() => {
    box.textContent += text.charAt(i);
    i++;
    if (i >= text.length) clearInterval(dialogTypeTimer);
  }, 18);
}

function hideAllBattleMenus() {
  document.getElementById("menu-main").classList.add("hidden");
  document.getElementById("menu-moves").classList.add("hidden");
  document.getElementById("menu-switch-prompt").classList.add("hidden");
}

function showMainMenu() {
  hideAllBattleMenus();
  document.getElementById("menu-main").classList.remove("hidden");
}

function showMoves() {
  if (isBusy) return;
  hideAllBattleMenus();
  document.getElementById("menu-moves").classList.remove("hidden");
}

function backToMain() {
  showMainMenu();
}

// --- 5. PEMILIHAN KARAKTER & MUSUH ---
let previewCharId = "pikachu";
let selectedStarterIds = ["pikachu"];
const MAX_POINTS = 10;

function switchScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function goToStarter() {
  switchScreen("screen-starter");
  renderStarterGrid();
  updateDetailPanel(previewCharId);
  updatePartySlotsUI();
}

function updateDetailPanel(charId) {
  previewCharId = charId;
  const c = HERO_ROSTER.find(item => item.id === charId);
  if (!c) return;

  document.getElementById("detail-dex").textContent = c.dex;
  document.getElementById("detail-name").textContent = c.name;

  const badge = document.getElementById("detail-type");
  badge.textContent = c.type;
  badge.className = `type-badge type-${c.type}`;

  document.getElementById("detail-stat").innerHTML =
    `Ability: ${c.ability}<br>Cost: ${c.cost} Pts`;

  document.getElementById("detail-sprite").src = getAnimatedSrc(charId);
}

function renderStarterGrid() {
  const grid = document.getElementById("starter-grid");
  grid.innerHTML = "";

  HERO_ROSTER.forEach(c => {
    const isSelected = selectedStarterIds.includes(c.id);
    const cell = document.createElement("div");
    cell.className = `grid-cell unlocked ${isSelected ? "selected" : ""}`;
    cell.onclick = () => toggleStarterCharacter(c.id);
    cell.innerHTML =
      `<span class="cost-num">${c.cost}</span> ` +
      `<img id="grid-img-${c.id}" src="${getAnimatedSrc(c.id)}" class="grid-img" />`;
    grid.appendChild(cell);
  });

  const extraSlots = Math.max(1, (4 - (HERO_ROSTER.length % 4)) % 4);
  for (let i = 0; i < extraSlots; i++) {
    const locked = document.createElement("div");
    locked.className = "grid-cell locked";
    locked.textContent = "?";
    grid.appendChild(locked);
  }
}

function getUsedPoints() {
  return selectedStarterIds.reduce((sum, id) => {
    const c = HERO_ROSTER.find(item => item.id === id);
    return sum + (c ? c.cost : 0);
  }, 0);
}

function toggleStarterCharacter(charId) {
  updateDetailPanel(charId);
  const idx = selectedStarterIds.indexOf(charId);

  if (idx !== -1) {
    selectedStarterIds.splice(idx, 1);
  } else {
    const charObj = HERO_ROSTER.find(c => c.id === charId);
    if (selectedStarterIds.length >= 3) return alert("Maksimal 3 Pokémon dalam 1 tim!");
    if (getUsedPoints() + charObj.cost > MAX_POINTS) return alert("Poin tidak cukup! Maksimal 10 poin.");
    selectedStarterIds.push(charId);
  }

  renderStarterGrid();
  updatePartySlotsUI();
}

function removePartySlot(slotIndex) {
  if (selectedStarterIds[slotIndex]) {
    selectedStarterIds.splice(slotIndex, 1);
    renderStarterGrid();
    updatePartySlotsUI();
  }
}

function updatePartySlotsUI() {
  for (let i = 0; i < 3; i++) {
    const slotEl = document.getElementById(`party-slot-${i}`);
    const charId = selectedStarterIds[i];
    if (charId) {
      slotEl.className = "party-slot filled";
      slotEl.innerHTML =
        `<img id="slot-img-${i}" src="${getAnimatedSrc(charId)}" class="slot-img" />`;
    } else {
      slotEl.className = "party-slot";
      slotEl.textContent = "?";
    }
  }
  document.getElementById("used-points").textContent = getUsedPoints();
  document.getElementById("btn-start-run").disabled = selectedStarterIds.length === 0;
}

function buildEnemyCards(containerId, onSelectCallback) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  const randomCard = document.createElement("button");
  randomCard.className = "enemy-card";
  randomCard.onclick = () => onSelectCallback("random");
  randomCard.innerHTML =
    `<div style="font-size:2rem;height:48px;display:flex;align-items:center;">🎲</div>` +
    `<span>Acak (Wave)</span>` +
    `<small>Musuh Berganti Tiap Wave</small>`;
  container.appendChild(randomCard);

  ENEMY_ROSTER.forEach(en => {
    const card = document.createElement("button");
    card.className = "enemy-card";
    card.onclick = () => onSelectCallback(en.id);
    card.innerHTML =
      `<img src="${getAnimatedSrc(en.id)}" style="width:48px;height:48px;filter:${en.filterCss}" />` +
      `<span>${en.name}</span>` +
      `<small>${en.tag}</small>`;
    container.appendChild(card);
  });
}

function openEnemySelect() {
  buildEnemyCards("enemy-select-grid", (chosenEnemyId) => {
    selectedEnemyMode = chosenEnemyId;
    document.getElementById("enemy-select-modal").classList.add("hidden");
    startBattleRun();
  });
  document.getElementById("enemy-select-modal").classList.remove("hidden");
}

function closeEnemySelect() {
  document.getElementById("enemy-select-modal").classList.add("hidden");
}

function openEnemySelectInBattle() {
  if (isBusy) return;
  buildEnemyCards("battle-enemy-grid", (chosenEnemyId) => {
    selectedEnemyMode = chosenEnemyId;
    document.getElementById("battle-enemy-modal").classList.add("hidden");
    spawnEnemy(false);
  });
  document.getElementById("battle-enemy-modal").classList.remove("hidden");
}

function closeEnemySelectInBattle() {
  document.getElementById("battle-enemy-modal").classList.add("hidden");
}

// --- 6. SISTEM PERTARUNGAN + INTRO ---
let party = [];
let activePartyIndex = 0;
let enemy = {};

function startBattleRun() {
  wave = 1;
  money = 1000;
  activePartyIndex = 0;

  party = selectedStarterIds.map((id, i) => {
    const base = HERO_ROSTER.find(c => c.id === id);
    return {
      id: base.id,
      dexNum: base.dexNum,
      name: base.name,
      elem: base.type,
      ability: base.ability,
      abilityDesc: base.abilityDesc,
      nature: NATURES[i % NATURES.length],
      metLv: 5,
      metLoc: "Somewhere you can't remember.",
      lv: 5,
      hp: base.baseHp,
      maxHp: base.baseHp,
      atk: base.baseAtk,
      exp: 0,
      maxExp: 50,
      moves: JSON.parse(JSON.stringify(base.moves))
    };
  });

  switchScreen("screen-battle");
  loadActiveCharacterUI();
  spawnEnemy(true);
}

function getActiveMon() {
  return party[activePartyIndex];
}

function loadActiveCharacterUI() {
  const mon = getActiveMon();
  document.getElementById("player-sprite").src = getAnimatedSrc(mon.id);

  const emblem = document.getElementById("player-type-emblem");
  const tInfo = TYPE_ICONS[mon.elem] || TYPE_ICONS.NORMAL;
  if (emblem) {
    emblem.textContent = tInfo.icon;
    emblem.style.background = tInfo.bg;
  }

  for (let i = 0; i < 3; i++) {
    const btn = document.getElementById(`move-btn-${i}`);
    btn.textContent = mon.moves[i] ? mon.moves[i].name : "-";
  }
  updateBattleHUD();
}

function spawnEnemy(isFirstIntro = false) {
  isBusy = true;
  hideAllBattleMenus();

  let template;
  if (selectedEnemyMode === "random") {
    if (wave % 5 === 0) {
      template = ENEMY_ROSTER.find(e => e.id === "boss_combee");
    } else {
      const normals = ENEMY_ROSTER.filter(e => e.id !== "boss_combee");
      template = normals[Math.floor(Math.random() * normals.length)];
    }
  } else {
    template = ENEMY_ROSTER.find(e => e.id === selectedEnemyMode) || ENEMY_ROSTER[0];
  }

  enemy = {
    id: template.id, name: template.name, elem: template.elem,
    filterCss: template.filterCss, enemyMove: template.enemyMove,
    lv: 4 + wave, maxHp: template.baseHp + (wave * 4), hp: template.baseHp + (wave * 4),
    atk: template.baseAtk + Math.floor(wave * 1.5), defMod: 1.0
  };

  applyArenaBackground();
  updateBattleHUD();

  const eImg = document.getElementById("enemy-sprite");
  const pImg = document.getElementById("player-sprite");
  const trImg = document.getElementById("trainer-intro-sprite");
  const eHud = document.getElementById("enemy-hud-box");
  const pHud = document.getElementById("player-hud-box");

  eImg.src = getAnimatedSrc(enemy.id);
  eImg.style.filter = enemy.filterCss;
  eImg.classList.remove("hidden", "enemy-sucked-in", "enemy-slide-in");
  void eImg.offsetWidth;
  eImg.classList.add("enemy-slide-in");
  eHud.classList.add("hud-hidden");

  if (isFirstIntro) {
    pImg.classList.add("hidden");
    pHud.classList.add("hud-hidden");
    trImg.classList.remove("hidden", "trainer-slide-out", "trainer-slide-in");
    void trImg.offsetWidth;
    trImg.classList.add("trainer-slide-in");
    setLog(`Wild ${enemy.name} appeared!`);

    setTimeout(() => {
      eHud.classList.remove("hud-hidden");
      setLog(`Go! ${getActiveMon().name}!`);
      trImg.classList.remove("trainer-slide-in");
      trImg.classList.add("trainer-slide-out");
    }, 950);

    setTimeout(() => {
      trImg.classList.add("hidden");
      pImg.classList.remove("hidden", "player-pop-out");
      void pImg.offsetWidth;
      pImg.classList.add("player-pop-out");
      pHud.classList.remove("hud-hidden");
    }, 1350);

    setTimeout(() => {
      finishSpawnPrompt();
    }, 1900);
  } else {
    setTimeout(() => {
      eHud.classList.remove("hud-hidden");
      pHud.classList.remove("hud-hidden");
      setLog(`Wild ${enemy.name} appeared!`);
    }, 350);

    setTimeout(() => {
      finishSpawnPrompt();
    }, 1050);
  }
}

function finishSpawnPrompt() {
  const aliveReserve = party.filter((p, idx) => p.hp > 0 && idx !== activePartyIndex);
  if (aliveReserve.length > 0) {
    setLog("Will you switch Pokémon?");
    hideAllBattleMenus();
    document.getElementById("menu-switch-prompt").classList.remove("hidden");
    isBusy = false;
  } else {
    isBusy = false;
    setLog(`What will ${getActiveMon().name} do?`);
    showMainMenu();
  }
}

function answerSwitchPrompt(wantSwitch) {
  hideAllBattleMenus();
  if (wantSwitch) {
    openPartyModal(false, true);
  } else {
    setLog(`What will ${getActiveMon().name} do?`);
    showMainMenu();
  }
}

function updateBattleHUD() {
  const mon = getActiveMon();
  document.getElementById("wave-num").textContent = wave;
  document.getElementById("money-num").textContent = money.toLocaleString("en-US");

  document.getElementById("player-name").textContent = mon.name;
  document.getElementById("player-lv").textContent = mon.lv;
  document.getElementById("player-hp-text").textContent = `${mon.hp}/${mon.maxHp}`;

  const pPct = Math.max(0, (mon.hp / mon.maxHp) * 100);
  const pBar = document.getElementById("player-hp-bar");
  pBar.style.width = `${pPct}%`;
  pBar.style.background = pPct > 50 ? "#22c55e" : pPct > 20 ? "#eab308" : "#ef4444";

  const expPct = Math.min(100, (mon.exp / mon.maxExp) * 100);
  document.getElementById("player-exp-bar").style.width = `${expPct}%`;

  document.getElementById("enemy-name").textContent = enemy.name;
  document.getElementById("enemy-lv").textContent = enemy.lv;

  const caughtDot = document.getElementById("enemy-caught-dot");
  if (caughtDot) {
    caughtDot.classList.toggle("is-caught", caughtSpeciesIds.has(enemy.id));
  }

  const ePct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
  const eBar = document.getElementById("enemy-hp-bar");
  eBar.style.width = `${ePct}%`;
  eBar.style.background = ePct > 50 ? "#22c55e" : ePct > 20 ? "#eab308" : "#ef4444";
}

// --- 7. EFEK SKILL & MODAL TIM (DENGAN TOMBOL INFO PROFIL) ---
function triggerFlash(color) {
  const flash = document.getElementById("screen-flash");
  flash.style.background = color;
  flash.classList.remove("flash-active");
  void flash.offsetWidth;
  flash.classList.add("flash-active");
}

function playFolderSkillAnimation(skillFolderName, flashColor, isPlayerAttacker) {
  const attackerEl = document.getElementById(isPlayerAttacker ? "player-sprite" : "enemy-sprite");
  const targetEl   = document.getElementById(isPlayerAttacker ? "enemy-sprite"  : "player-sprite");
  const fxImgEl    = document.getElementById(isPlayerAttacker ? "enemy-skill-fx" : "player-skill-fx");

  const lungeClass = isPlayerAttacker ? "lunge-player" : "lunge-enemy";
  attackerEl.classList.remove(lungeClass);
  void attackerEl.offsetWidth;
  attackerEl.classList.add(lungeClass);

  if (flashColor) triggerFlash(flashColor);

  const frames = spriteCache[`skill_${skillFolderName}`] ||
                 [`assets/skills/${skillFolderName}/00.png`];

  let step = 0;
  fxImgEl.src = frames[0];
  fxImgEl.classList.remove("hidden");

  const skillTimer = setInterval(() => {
    step++;
    if (step < frames.length) fxImgEl.src = frames[step];
    else {
      clearInterval(skillTimer);
      fxImgEl.classList.add("hidden");
    }
  }, 110);

  if (skillFolderName !== "debuff") {
    setTimeout(() => {
      targetEl.classList.remove("hit-anim");
      void targetEl.offsetWidth;
      targetEl.classList.add("hit-anim");
    }, 150);
  }
}

let isFreeIntroSwitch = false;

function openPartyModal(isForced, freeSwitch = false) {
  if (isBusy && !isForced) return;
  forcedSwitch = isForced;
  isFreeIntroSwitch = freeSwitch;

  const list = document.getElementById("party-switch-list");
  list.innerHTML = "";

  party.forEach((mon, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "party-card-wrap";

    const btn = document.createElement("button");
    const isCurrent = idx === activePartyIndex;
    const isFainted = mon.hp <= 0;

    btn.className = `switch-card ${isCurrent ? "active-mon" : ""}`;
    btn.disabled = isCurrent || isFainted;
    btn.onclick = () => switchActiveCharacter(idx);
    btn.innerHTML =
      `<img src="${getAnimatedSrc(mon.id)}" style="width:48px;height:48px;" />` +
      `<span>${mon.name}</span>` +
      `<small>Lv.${mon.lv} | HP: ${mon.hp}/${mon.maxHp}</small>` +
      `<small>${isFainted ? "(Pingsan)" : isCurrent ? "(Aktif)" : "Kirim"}</small>`;

    const infoBtn = document.createElement("button");
    infoBtn.className = "party-info-subbtn";
    infoBtn.textContent = "📋 Info Profil";
    infoBtn.onclick = () => openPokemonSummary(mon);

    wrap.appendChild(btn);
    wrap.appendChild(infoBtn);
    list.appendChild(wrap);
  });

  document.getElementById("btn-close-party").style.display = isForced ? "none" : "inline-block";
  document.getElementById("party-modal").classList.remove("hidden");
}

function closePartyModal() {
  if (forcedSwitch) return;
  document.getElementById("party-modal").classList.add("hidden");
  if (isFreeIntroSwitch) {
    isFreeIntroSwitch = false;
    setLog(`What will ${getActiveMon().name} do?`);
    showMainMenu();
  }
}

function switchActiveCharacter(newIndex) {
  document.getElementById("party-modal").classList.add("hidden");
  activePartyIndex = newIndex;
  loadActiveCharacterUI();

  const pImg = document.getElementById("player-sprite");
  pImg.classList.remove("player-pop-out");
  void pImg.offsetWidth;
  pImg.classList.add("player-pop-out");

  const mon = getActiveMon();
  setLog(`Go! ${mon.name}!`);

  if (forcedSwitch || isFreeIntroSwitch) {
    forcedSwitch = false;
    isFreeIntroSwitch = false;
    setTimeout(() => {
      isBusy = false;
      setLog(`What will ${mon.name} do?`);
      showMainMenu();
    }, 800);
  } else {
    isBusy = true;
    hideAllBattleMenus();
    setTimeout(enemyTurn, 1000);
  }
}

// --- 8. SERANGAN, GILIRAN MUSUH & TANGKAP POKÉMON ---
function useMove(index) {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const mon = getActiveMon();
  const move = mon.moves[index];

  playFolderSkillAnimation(move.skillFolder, move.flash, true);

  if (move.type === "attack") {
    const mult = getTypeMultiplier(move.elem, enemy.elem);
    const baseDmg =
      Math.floor(((mon.atk * move.power) / 35) * enemy.defMod * mult) +
      Math.floor(Math.random() * 4);
    enemy.hp = Math.max(0, enemy.hp - baseDmg);
    let effText = mult > 1.0
      ? " It's super effective!"
      : mult < 1.0
        ? " It's not very effective..."
        : "";
    setLog(`${mon.name} used ${move.name}! (-${baseDmg} HP)${effText}`);
  } else {
    enemy.defMod += 0.25;
    setLog(`${mon.name} used ${move.name}! ${enemy.name}'s Defense fell!`);
  }

  updateBattleHUD();

  setTimeout(() => {
    if (enemy.hp <= 0) handleEnemyDefeated();
    else enemyTurn();
  }, 1650);
}

function enemyTurn() {
  const mon = getActiveMon();
  const eMove = enemy.enemyMove || {
    name: "Tackle", skillFolder: "slash", flash: "rgba(255,255,255,0.4)"
  };

  playFolderSkillAnimation(eMove.skillFolder, eMove.flash, false);

  const dmg = Math.max(
    2,
    enemy.atk - Math.floor(mon.lv * 0.5) + Math.floor(Math.random() * 3)
  );
  mon.hp = Math.max(0, mon.hp - dmg);
  setLog(`Wild ${enemy.name} used ${eMove.name}! (-${dmg} HP)`);
  updateBattleHUD();

  setTimeout(() => {
    if (mon.hp <= 0) {
      const hasAlive = party.some(p => p.hp > 0);
      if (hasAlive) {
        setLog(`${mon.name} fainted! Choose next Pokémon!`);
        setTimeout(() => openPartyModal(true, false), 1000);
      } else {
        setLog("All Pokémon fainted! Game Over...");
        setTimeout(() => switchScreen("screen-title"), 1800);
      }
    } else {
      isBusy = false;
      setLog(`What will ${mon.name} do?`);
      showMainMenu();
    }
  }, 1650);
}

function handleEnemyDefeated() {
  const mon = getActiveMon();
  const gainedExp = 25 + (wave * 8);
  const gainedMoney = 150 + (wave * 50);
  mon.exp += gainedExp;
  money += gainedMoney;

  let msg = `Wild ${enemy.name} fainted! +${gainedExp} EXP & +₽${gainedMoney}.`;

  if (mon.exp >= mon.maxExp) {
    mon.exp -= mon.maxExp;
    mon.lv += 1;
    mon.maxHp += 6;
    mon.hp = Math.min(mon.maxHp, mon.hp + 10);
    mon.atk += 3;
    mon.maxExp = Math.floor(mon.maxExp * 1.25);
    msg += ` ${mon.name} grew to Lv. ${mon.lv}!`;
  }

  setLog(msg);
  updateBattleHUD();

  setTimeout(() => {
    openRandomRewardModal(true);
  }, 1250);
}

function pickReward(type) {
  document.getElementById("reward-modal").classList.add("hidden");
  const mon = getActiveMon();

  if (type === "potion") {
    party.forEach(p => { if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + 20); });
  } else if (type === "rarecandy") {
    mon.lv += 1; mon.maxHp += 6; mon.hp = mon.maxHp; mon.atk += 3;
    candyCounts[mon.id] = (candyCounts[mon.id] || 0) + 1;
  } else if (type === "protein") {
    mon.atk += 2;
  }

  wave += 1;
  spawnEnemy(false);
}

function throwBall() {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const ballEl = document.getElementById("catch-ball-sprite");
  const enemyEl = document.getElementById("enemy-sprite");
  const starsEl = document.getElementById("catch-stars");

  setLog('You threw a Poké Ball!');

  ballEl.className = "catch-ball-img ball-throw-arc";
  starsEl.classList.add("hidden");

  setTimeout(() => {
    enemyEl.classList.remove("enemy-slide-in", "enemy-break-out");
    enemyEl.classList.add("enemy-sucked-in");
  }, 550);

  setTimeout(() => {
    enemyEl.classList.add("hidden");
    ballEl.className = "catch-ball-img ball-drop-ground";
  }, 880);

  const catchChance = Math.min(0.95, (1 - (enemy.hp / enemy.maxHp)) + 0.25);
  const isCaught = Math.random() < catchChance;
  const wobbles = isCaught ? 3 : Math.floor(Math.random() * 2) + 1;

  for (let w = 0; w < wobbles; w++) {
    setTimeout(() => {
      ballEl.className = "catch-ball-img";
      void ballEl.offsetWidth;
      ballEl.className = "catch-ball-img ball-wobble";
    }, 1300 + (w * 650));
  }

  const endDelay = 1300 + (wobbles * 650) + 250;

  setTimeout(() => {
    if (isCaught) {
      caughtSpeciesIds.add(enemy.id);
      money += 300;
      updateBattleHUD();
      starsEl.classList.remove("hidden");
      setLog(`Gotcha! ${enemy.name} was caught! (+₽300)`);
      setTimeout(() => {
        ballEl.className = "catch-ball-img hidden";
        starsEl.classList.add("hidden");
        openRandomRewardModal(true);
      }, 1200);
    } else {
      ballEl.className = "catch-ball-img hidden";
      enemyEl.classList.remove("hidden", "enemy-sucked-in");
      enemyEl.classList.add("enemy-break-out");
      setLog("Oh no! The Pokémon broke free!");
      setTimeout(enemyTurn, 1050);
    }
  }, endDelay);
}

window.addEventListener("DOMContentLoaded", () => {
  applyArenaBackground();
  updateTrainerLabels();
});


// ============================================================================
// SISTEM 15 ITEM PASIF POKÉROGUE (ACAK 3 PILIHAN + REROLL + EFEK PASIF AKTIF)
// ============================================================================
const PASSIVE_ITEMS_POOL = [
  { id: "sitrus_berry", name: "Sitrus Berry", icon: "🍊", tier: "COMMON", weight: 14, maxStack: 3, desc: "Auto-heal 25% HP saat darah < 50%" },
  { id: "enigma_berry", name: "Enigma Berry", icon: "🫐", tier: "GREAT",  weight: 10, maxStack: 2, desc: "Auto-heal 25% HP saat kena Super Effective" },
  { id: "silk_scarf",   name: "Silk Scarf",   icon: "🧣", tier: "COMMON", weight: 12, maxStack: 5, desc: "+20% Power jurus tipe Normal" },
  { id: "dire_hit",     name: "Dire Hit",     icon: "🎯", tier: "GREAT",  weight: 10, maxStack: 3, desc: "+15% peluang Critical Hit (1.5x)" },
  { id: "nugget",       name: "Nugget",       icon: "🪙", tier: "COMMON", weight: 14, maxStack: 99, desc: "Langsung dapat +₽350 instan" },
  { id: "amulet_coin",  name: "Amulet Coin",  icon: "💰", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% hadiah uang tiap selesai wave" },
  { id: "magnet",       name: "Magnet",       icon: "🧲", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Electric" },
  { id: "charcoal",     name: "Charcoal",     icon: "🔥", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Fire" },
  { id: "mystic_water", name: "Mystic Water", icon: "💧", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Water" },
  { id: "miracle_seed", name: "Miracle Seed", icon: "🌱", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Grass" },
  { id: "shell_bell",   name: "Shell Bell",   icon: "🔔", tier: "ROGUE",  weight: 5,  maxStack: 3, desc: "Serap 20% damage serangan menjadi HP" },
  { id: "scope_lens",   name: "Scope Lens",   icon: "🔭", tier: "ULTRA",  weight: 7,  maxStack: 3, desc: "+20% peluang Critical Hit (1.5x)" },
  { id: "exp_share",    name: "Exp. Share",   icon: "📟", tier: "ULTRA",  weight: 7,  maxStack: 2, desc: "Tim cadangan ikut dapat 50% EXP" },
  { id: "golden_punch", name: "Golden Punch", icon: "🥊", tier: "ROGUE",  weight: 5,  maxStack: 3, desc: "Dapat +₽40 tiap kali menyerang musuh" },
  { id: "leftovers",    name: "Leftovers",    icon: "🍎", tier: "MASTER", weight: 3,  maxStack: 3, desc: "Pulihkan 10% Max HP tiap akhir giliran" }
];

let inventoryPassives = {};
let currentRewardChoices = [];
let rerollCost = 100;

function getItemCount(itemId) {
  return inventoryPassives[itemId] || 0;
}

function updateActiveItemsHUD() {
  let strip = document.getElementById("active-items-strip");
  if (!strip) {
    const field = document.getElementById("battle-field");
    if (!field) return;
    strip = document.createElement("div");
    strip.id = "active-items-strip";
    strip.className = "active-items-strip";
    field.appendChild(strip);
  }
  strip.innerHTML = "";
  PASSIVE_ITEMS_POOL.forEach(item => {
    const cnt = getItemCount(item.id);
    if (cnt > 0 && item.id !== "nugget") {
      const tag = document.createElement("span");
      tag.className = "held-badge";
      tag.title = `${item.name}: ${item.desc}`;
      tag.innerHTML = `<img src="assets/items/${item.id}.png" alt="${item.name}" class="held-item-mini-img" onerror="this.style.display='none'" /><span>x${cnt}</span>`;
      strip.appendChild(tag);
    }
  });
}

function rollRandomRewardItems(count = 3) {
  const available = PASSIVE_ITEMS_POOL.filter(it => getItemCount(it.id) < it.maxStack);
  const pool = [...(available.length >= count ? available : PASSIVE_ITEMS_POOL)];
  const picked = [];

  for (let i = 0; i < count && pool.length > 0; i++) {
    const totalWeight = pool.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * totalWeight;
    let chosenIdx = 0;
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].weight;
      if (r <= 0) {
        chosenIdx = j;
        break;
      }
    }
    picked.push(pool[chosenIdx]);
    pool.splice(chosenIdx, 1);
  }
  return picked;
}

function openRandomRewardModal(resetReroll = true) {
  if (resetReroll) rerollCost = 100;
  currentRewardChoices = rollRandomRewardItems(3);
  renderRewardCardsUI();
  document.getElementById("reward-modal").classList.remove("hidden");
}

function rerollRewardChoices() {
  if (money < rerollCost) return;
  money -= rerollCost;
  rerollCost = Math.floor(rerollCost * 1.5);
  updateBattleHUD();
  currentRewardChoices = rollRandomRewardItems(3);
  renderRewardCardsUI();
}

function renderRewardCardsUI() {
  const modalContent = document.querySelector("#reward-modal .modal-content");
  if (!modalContent) return;

  const cardsHtml = currentRewardChoices.map((item, idx) => {
    const owned = getItemCount(item.id);
    const stackLabel = item.id === "nugget"
      ? "Instan"
      : `Dimiliki: ${owned}/${item.maxStack}`;
    return `
      <button class="reward-card" onclick="selectRandomPassiveItem(${idx})">
        <span class="tier-tag tier-${item.tier}">${item.tier}</span>
        <div class="item-icon-big"><img src="assets/items/${item.id}.png" alt="${item.name}" class="item-sprite-64" /></div>
        <span>${item.name}</span>
        <small style="margin:3px 0;color:#334155;">${item.desc}</small>
        <small style="color:#0f766e;">${stackLabel}</small>
      </button>
    `;
  }).join("");

  modalContent.innerHTML = `
    <div class="reward-header-row">
      <h3>Wave ${wave} Selesai! Pilih 1 Item:</h3>
      <button class="reroll-btn" onclick="rerollRewardChoices()" ${money < rerollCost ? "disabled" : ""}>
        🎲 Reroll (₽${rerollCost})
      </button>
    </div>
    <div class="reward-cards">${cardsHtml}</div>
  `;
}

function selectRandomPassiveItem(choiceIdx) {
  const chosen = currentRewardChoices[choiceIdx];
  document.getElementById("reward-modal").classList.add("hidden");

  if (chosen) {
    inventoryPassives[chosen.id] = (inventoryPassives[chosen.id] || 0) + 1;
    if (chosen.id === "nugget") {
      const bonus = 350 * (1 + 0.25 * getItemCount("amulet_coin"));
      money += Math.floor(bonus);
    }
    updateActiveItemsHUD();
  }

  wave += 1;
  spawnEnemy(false);
}

// --- OVERRIDE PERTARUNGAN AGAR SEMUA 15 ITEM PASIF BEKERJA OTOMATIS ---
const _origStartBattleRun = startBattleRun;
startBattleRun = function() {
  inventoryPassives = {};
  updateActiveItemsHUD();
  _origStartBattleRun();
};

useMove = function(index) {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const mon = getActiveMon();
  const move = mon.moves[index];
  playFolderSkillAnimation(move.skillFolder, move.flash, true);

  let passiveNotes = [];

  if (move.type === "attack") {
    const mult = getTypeMultiplier(move.elem, enemy.elem);

    // 1. Bonus Type-Boosting Items (Silk Scarf, Magnet, Charcoal, Mystic Water, Miracle Seed)
    let typeBoost = 1.0;
    if (move.elem === "NORMAL" && getItemCount("silk_scarf") > 0)   typeBoost += 0.20 * getItemCount("silk_scarf");
    if (move.elem === "ELECTR" && getItemCount("magnet") > 0)       typeBoost += 0.25 * getItemCount("magnet");
    if (move.elem === "FIRE"   && getItemCount("charcoal") > 0)     typeBoost += 0.25 * getItemCount("charcoal");
    if (move.elem === "WATER"  && getItemCount("mystic_water") > 0) typeBoost += 0.25 * getItemCount("mystic_water");
    if (move.elem === "GRASS"  && getItemCount("miracle_seed") > 0) typeBoost += 0.25 * getItemCount("miracle_seed");

    // 2. Peluang Critical Hit (Dire Hit + Scope Lens)
    const critChance = 0.06 + (0.15 * getItemCount("dire_hit")) + (0.20 * getItemCount("scope_lens"));
    const isCrit = Math.random() < critChance;
    const critMult = isCrit ? 1.5 : 1.0;

    const baseDmg = Math.max(
      1,
      Math.floor(((mon.atk * move.power) / 35) * enemy.defMod * mult * typeBoost * critMult) +
      Math.floor(Math.random() * 4)
    );
    enemy.hp = Math.max(0, enemy.hp - baseDmg);

    // 3. Shell Bell (Lifesteal 20% per stack)
    const shellCnt = getItemCount("shell_bell");
    if (shellCnt > 0 && mon.hp < mon.maxHp) {
      const healAmt = Math.max(1, Math.floor(baseDmg * 0.20 * shellCnt));
      mon.hp = Math.min(mon.maxHp, mon.hp + healAmt);
      passiveNotes.push(`Shell Bell +${healAmt} HP`);
    }

    // 4. Golden Punch (+₽40 per stack setiap menyerang)
    const punchCnt = getItemCount("golden_punch");
    if (punchCnt > 0) {
      const goldGain = 40 * punchCnt;
      money += goldGain;
      passiveNotes.push(`+₽${goldGain}`);
    }

    let effText = mult > 1.0
      ? " Super effective!"
      : mult < 1.0
        ? " Not very effective..."
        : "";
    let critText = isCrit ? " Critical Hit!" : "";
    let noteText = passiveNotes.length > 0 ? ` [${passiveNotes.join(", ")}]` : "";
    setLog(`${mon.name} used ${move.name}! (-${baseDmg} HP)${critText}${effText}${noteText}`);
  } else {
    enemy.defMod += 0.25;
    setLog(`${mon.name} used ${move.name}! ${enemy.name}'s Defense fell!`);
  }

  updateBattleHUD();

  setTimeout(() => {
    if (enemy.hp <= 0) handleEnemyDefeated();
    else enemyTurn();
  }, 1650);
};

enemyTurn = function() {
  const mon = getActiveMon();
  const eMove = enemy.enemyMove || {
    name: "Tackle", elem: enemy.elem,
    skillFolder: "slash", flash: "rgba(255,255,255,0.4)"
  };
  playFolderSkillAnimation(eMove.skillFolder, eMove.flash, false);

  const dmg = Math.max(
    2,
    enemy.atk - Math.floor(mon.lv * 0.5) + Math.floor(Math.random() * 3)
  );
  mon.hp = Math.max(0, mon.hp - dmg);

  let berryLogs = [];

  // 5. Enigma Berry (Auto-heal 25% HP jika serangan musuh super efektif terhadap elemen pemain)
  if (mon.hp > 0 && getItemCount("enigma_berry") > 0) {
    const incomingMult = getTypeMultiplier(enemy.elem, mon.elem);
    if (incomingMult > 1.0) {
      const healEnigma = Math.max(2, Math.floor(mon.maxHp * 0.25));
      mon.hp = Math.min(mon.maxHp, mon.hp + healEnigma);
      inventoryPassives["enigma_berry"] -= 1;
      berryLogs.push(`Enigma Berry +${healEnigma} HP`);
    }
  }

  // 6. Sitrus Berry (Auto-heal 25% HP jika darah turun di bawah 50%)
  if (mon.hp > 0 && mon.hp < mon.maxHp * 0.5 && getItemCount("sitrus_berry") > 0) {
    const healSitrus = Math.max(2, Math.floor(mon.maxHp * 0.25));
    mon.hp = Math.min(mon.maxHp, mon.hp + healSitrus);
    inventoryPassives["sitrus_berry"] -= 1;
    berryLogs.push(`Sitrus Berry +${healSitrus} HP`);
  }

  // 7. Leftovers (Regenerasi 10% Max HP per stack di akhir giliran)
  const leftCnt = getItemCount("leftovers");
  if (mon.hp > 0 && leftCnt > 0 && mon.hp < mon.maxHp) {
    const healLeft = Math.max(1, Math.floor(mon.maxHp * 0.10 * leftCnt));
    mon.hp = Math.min(mon.maxHp, mon.hp + healLeft);
    berryLogs.push(`Leftovers +${healLeft} HP`);
  }

  updateActiveItemsHUD();
  const extraTxt = berryLogs.length > 0 ? ` [${berryLogs.join(", ")}]` : "";
  setLog(`Wild ${enemy.name} used ${eMove.name}! (-${dmg} HP)${extraTxt}`);
  updateBattleHUD();

  setTimeout(() => {
    if (mon.hp <= 0) {
      const hasAlive = party.some(p => p.hp > 0);
      if (hasAlive) {
        setLog(`${mon.name} fainted! Choose next Pokémon!`);
        setTimeout(() => openPartyModal(true, false), 1000);
      } else {
        setLog("All Pokémon fainted! Game Over...");
        setTimeout(() => switchScreen("screen-title"), 1800);
      }
    } else {
      isBusy = false;
      setLog(`What will ${mon.name} do?`);
      showMainMenu();
    }
  }, 1650);
};

handleEnemyDefeated = function() {
  const mon = getActiveMon();
  const gainedExp = 25 + (wave * 8);

  // 8. Amulet Coin (+25% uang hadiah per stack)
  const coinMult = 1 + (0.25 * getItemCount("amulet_coin"));
  const gainedMoney = Math.floor((150 + (wave * 50)) * coinMult);

  mon.exp += gainedExp;
  money += gainedMoney;

  // 9. Exp. Share (Anggota tim cadangan ikut dapat 50% EXP per stack)
  const shareCnt = getItemCount("exp_share");
  if (shareCnt > 0) {
    const sharedExp = Math.floor(gainedExp * 0.5 * shareCnt);
    party.forEach((p, idx) => {
      if (idx !== activePartyIndex && p.hp > 0) {
        p.exp += sharedExp;
        while (p.exp >= p.maxExp) {
          p.exp -= p.maxExp;
          p.lv += 1;
          p.maxHp += 6;
          p.hp = Math.min(p.maxHp, p.hp + 10);
          p.atk += 3;
          p.maxExp = Math.floor(p.maxExp * 1.25);
        }
      }
    });
  }

  let msg = `Wild ${enemy.name} fainted! +${gainedExp} EXP & +₽${gainedMoney}.`;

  if (mon.exp >= mon.maxExp) {
    mon.exp -= mon.maxExp;
    mon.lv += 1;
    mon.maxHp += 6;
    mon.hp = Math.min(mon.maxHp, mon.hp + 10);
    mon.atk += 3;
    mon.maxExp = Math.floor(mon.maxExp * 1.25);
    msg += ` ${mon.name} grew to Lv. ${mon.lv}!`;
  }

  setLog(msg);
  updateBattleHUD();

  setTimeout(() => {
    openRandomRewardModal(true);
  }, 1250);
};

// Ganti juga pemanggilan modal hadiah setelah menangkap Pokémon
throwBall = (function(origThrowBall) {
  return function() {
    origThrowBall();
  };
})(throwBall);


// ============================================================================
// UPGRADE TEMPO ANIMASI SKILL 4 FRAME (220ms PER FRAME = 880ms TOTAL)
// ============================================================================
const SKILL_FRAME_DELAY_MS = 220;
let activeSkillTimers = { enemy: null, player: null };

playFolderSkillAnimation = function(skillFolderName, flashColor, isPlayerAttacker) {
  const slotKey    = isPlayerAttacker ? "enemy" : "player";
  const attackerEl = document.getElementById(isPlayerAttacker ? "player-sprite" : "enemy-sprite");
  const targetEl   = document.getElementById(isPlayerAttacker ? "enemy-sprite"  : "player-sprite");
  const fxImgEl    = document.getElementById(isPlayerAttacker ? "enemy-skill-fx" : "player-skill-fx");

  if (activeSkillTimers[slotKey]) {
    clearInterval(activeSkillTimers[slotKey]);
    activeSkillTimers[slotKey] = null;
  }

  const lungeClass = isPlayerAttacker ? "lunge-player" : "lunge-enemy";
  attackerEl.classList.remove(lungeClass);
  void attackerEl.offsetWidth;
  attackerEl.classList.add(lungeClass);

  const cached = spriteCache[`skill_${skillFolderName}`];
  const frames = (cached && cached.length >= 4)
    ? cached
    : [0, 1, 2, 3].map(n => `assets/skills/${skillFolderName}/0${n}.png`);

  setTimeout(() => {
    if (flashColor) triggerFlash(flashColor);
    if (skillFolderName !== "debuff") {
      targetEl.classList.remove("hit-anim");
      void targetEl.offsetWidth;
      targetEl.classList.add("hit-anim");
    }

    let step = 0;
    fxImgEl.src = frames[0];
    fxImgEl.style.transform = "scale(0.9)";
    fxImgEl.classList.remove("hidden");

    activeSkillTimers[slotKey] = setInterval(() => {
      step++;
      if (step < frames.length) {
        fxImgEl.src = frames[step];
        fxImgEl.style.transform = `scale(${0.9 + step * 0.08})`;
      } else {
        clearInterval(activeSkillTimers[slotKey]);
        activeSkillTimers[slotKey] = null;
        fxImgEl.classList.add("hidden");
        fxImgEl.style.transform = "scale(1)";
      }
    }, SKILL_FRAME_DELAY_MS);
  }, 280);
};

// Auto-load seluruh folder efek jurus lore ke spriteCache
["volttackle", "flamewheel", "ember_lore", "waterjet_lore", "vinewhip_lore", "aurapalm", "poisonfang", "supersonic_lore", "leafblade", "sacredsword_lore", "beestorm_lore"].forEach(sk => {
    if (!window.spriteCache || !window.spriteCache[`skill_${sk}`]) {
        if (typeof registerFolderSequence === "function") {
            registerFolderSequence(`skill_${sk}`, `assets/skills/${sk}`, `assets/skills/${sk}/00.png`);
        }
    }
});

// ============================================================================
// SISTEM EVOLUSI POKÉMON OTOMATIS + LAYAR ANIMASI EVOLUSI
// ============================================================================
const EVOLUTION_DATA = {
  chimchar: {
    level: 7, toId: "monferno", toName: "Monferno", dexNum: "0391", elem: "FIRE",
    ability: "Blaze", hpBonus: 12, atkBonus: 6,
    newMove: { name: "Mach Punch", power: 65, type: "attack", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(249, 115, 22, 0.55)" }
  },
  monferno: {
    level: 11, toId: "infernape", toName: "Infernape", dexNum: "0392", elem: "FIRE",
    ability: "Blaze", hpBonus: 18, atkBonus: 9,
    newMove: { name: "Flare Blitz", power: 95, type: "attack", elem: "FIRE", skillFolder: "flamewheel", flash: "rgba(239, 68, 68, 0.65)" }
  },
  pikachu: {
    level: 8, toId: "raichu", toName: "Raichu", dexNum: "0026", elem: "ELECTR",
    ability: "Static", hpBonus: 15, atkBonus: 8,
    newMove: { name: "Thunderbolt", power: 90, type: "attack", elem: "ELECTR", skillFolder: "volttackle", flash: "rgba(250, 204, 21, 0.65)" }
  },
  charmander: {
    level: 7, toId: "charmeleon", toName: "Charmeleon", dexNum: "0005", elem: "FIRE",
    ability: "Blaze", hpBonus: 12, atkBonus: 6,
    newMove: { name: "Flamethrower", power: 75, type: "attack", elem: "FIRE", skillFolder: "ember_lore", flash: "rgba(249, 115, 22, 0.55)" }
  },
  charmeleon: {
    level: 11, toId: "charizard", toName: "Charizard", dexNum: "0006", elem: "FIRE",
    ability: "Blaze", hpBonus: 18, atkBonus: 9,
    newMove: { name: "Fire Blast", power: 95, type: "attack", elem: "FIRE", skillFolder: "ember_lore", flash: "rgba(239, 68, 68, 0.65)" }
  },
  squirtle: {
    level: 7, toId: "wartortle", toName: "Wartortle", dexNum: "0008", elem: "WATER",
    ability: "Torrent", hpBonus: 14, atkBonus: 5,
    newMove: { name: "Water Pulse", power: 70, type: "attack", elem: "WATER", skillFolder: "waterjet_lore", flash: "rgba(56, 189, 248, 0.55)" }
  },
  wartortle: {
    level: 11, toId: "blastoise", toName: "Blastoise", dexNum: "0009", elem: "WATER",
    ability: "Torrent", hpBonus: 20, atkBonus: 8,
    newMove: { name: "Hydro Pump", power: 95, type: "attack", elem: "WATER", skillFolder: "waterjet_lore", flash: "rgba(37, 99, 235, 0.65)" }
  },
  bulbasaur: {
    level: 7, toId: "ivysaur", toName: "Ivysaur", dexNum: "0002", elem: "GRASS",
    ability: "Overgrow", hpBonus: 14, atkBonus: 5,
    newMove: { name: "Razor Leaf", power: 70, type: "attack", elem: "GRASS", skillFolder: "vinewhip_lore", flash: "rgba(34, 197, 94, 0.55)" }
  },
  ivysaur: {
    level: 11, toId: "venusaur", toName: "Venusaur", dexNum: "0003", elem: "GRASS",
    ability: "Overgrow", hpBonus: 20, atkBonus: 8,
    newMove: { name: "Solar Beam", power: 95, type: "attack", elem: "GRASS", skillFolder: "vinewhip_lore", flash: "rgba(74, 222, 128, 0.65)" }
  },
  riolu: {
    level: 8, toId: "lucario", toName: "Lucario", dexNum: "0448", elem: "FIGHTING",
    ability: "Inner Focus", hpBonus: 15, atkBonus: 9,
    newMove: { name: "Aura Sphere", power: 85, type: "attack", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(56, 189, 248, 0.65)" }
  },
  zubat: {
    level: 8, toId: "golbat", toName: "Golbat", dexNum: "0042", elem: "POISON",
    ability: "Inner Focus", hpBonus: 13, atkBonus: 6,
    newMove: { name: "Poison Fang", power: 75, type: "attack", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(168, 85, 247, 0.55)" }
  },
  golbat: {
    level: 12, toId: "crobat", toName: "Crobat", dexNum: "0169", elem: "POISON",
    ability: "Inner Focus", hpBonus: 17, atkBonus: 9,
    newMove: { name: "Cross Poison+", power: 90, type: "attack", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(217, 70, 239, 0.65)" }
  }
};

Object.values(EVOLUTION_DATA).forEach(ev => {
  if (typeof registerFolderSequence === "function") {
    registerFolderSequence(ev.toId, `assets/${ev.toId}`, `assets/${ev.toId}/00.png`);
  }
});

let activeEvoAnimMonId = null;
setInterval(() => {
  const evoImg = document.getElementById("evo-sprite-img");
  const evoModal = document.getElementById("evolution-modal");
  if (evoImg && evoModal && !evoModal.classList.contains("hidden") && activeEvoAnimMonId) {
    if (typeof getAnimatedSrc === "function") {
      evoImg.src = getAnimatedSrc(activeEvoAnimMonId);
    }
  }
}, 166);

function checkAndRunEvolution(mon, onFinished) {
  const evo = EVOLUTION_DATA[mon.id];
  if (!evo || mon.lv < evo.level) {
    onFinished();
    return;
  }
  const modal = document.getElementById("evolution-modal");
  const box = modal.querySelector(".evo-screen-box");
  const glow = document.getElementById("evo-aura-glow");
  const sprite = document.getElementById("evo-sprite-img");
  const dialog = document.getElementById("evo-dialog-box");
  const oldName = mon.name;
  activeEvoAnimMonId = mon.id;

  box.classList.remove("evo-completed-bg");
  glow.classList.remove("active");
  sprite.className = "evo-sprite";
  sprite.src = typeof getAnimatedSrc === "function" ? getAnimatedSrc(mon.id) : "";
  dialog.textContent = `What?\n${oldName} is evolving!`;
  modal.classList.remove("hidden");

  setTimeout(() => {
    glow.classList.add("active");
    sprite.classList.add("evo-silhouette");
  }, 1100);

  setTimeout(() => {
    mon.id = evo.toId;
    mon.name = evo.toName;
    mon.dexNum = evo.dexNum;
    mon.elem = evo.elem;
    mon.ability = evo.ability;
    mon.maxHp += evo.hpBonus;
    mon.hp = Math.min(mon.maxHp, mon.hp + evo.hpBonus);
    mon.atk += evo.atkBonus;
    if (evo.newMove && mon.moves && mon.moves.length > 0) {
      mon.moves[0] = evo.newMove;
    }
    activeEvoAnimMonId = mon.id;
    sprite.src = typeof getAnimatedSrc === "function" ? getAnimatedSrc(mon.id) : "";
    sprite.className = "evo-sprite evo-burst";
    box.classList.add("evo-completed-bg");
    glow.classList.remove("active");
    dialog.textContent = `Congratulations! Your ${oldName} evolved into ${mon.name}!`;
  }, 2900);

  setTimeout(() => {
    sprite.className = "evo-sprite";
  }, 3500);

  setTimeout(() => {
    modal.classList.add("hidden");
    activeEvoAnimMonId = null;
    if (typeof loadActiveCharacterUI === "function") loadActiveCharacterUI();
    if (typeof updateBattleHUD === "function") updateBattleHUD();
    onFinished();
  }, 4700);
}

const _origHandleEnemyDefeated = handleEnemyDefeated;
handleEnemyDefeated = function() {
  const mon = getActiveMon();
  const gainedExp = 25 + (wave * 8);
  const coinMult = (typeof getItemCount === "function") ? (1 + 0.25 * getItemCount("amulet_coin")) : 1;
  const gainedMoney = Math.floor((150 + (wave * 50)) * coinMult);
  mon.exp += gainedExp;
  money += gainedMoney;

  if (typeof getItemCount === "function" && getItemCount("exp_share") > 0) {
    const sharedExp = Math.floor(gainedExp * 0.5 * getItemCount("exp_share"));
    party.forEach((p, idx) => {
      if (idx !== activePartyIndex && p.hp > 0) {
        p.exp += sharedExp;
        while (p.exp >= p.maxExp) {
          p.exp -= p.maxExp;
          p.lv += 1;
          p.maxHp += 6;
          p.hp = Math.min(p.maxHp, p.hp + 10);
          p.atk += 3;
          p.maxExp = Math.floor(p.maxExp * 1.25);
        }
      }
    });
  }

  let msg = `Wild ${enemy.name} fainted! +${gainedExp} EXP & +₽${gainedMoney}.`;
  while (mon.exp >= mon.maxExp) {
    mon.exp -= mon.maxExp;
    mon.lv += 1;
    mon.maxHp += 6;
    mon.hp = Math.min(mon.maxHp, mon.hp + 10);
    mon.atk += 3;
    mon.maxExp = Math.floor(mon.maxExp * 1.25);
    msg += ` ${mon.name} grew to Lv. ${mon.lv}!`;
  }
  setLog(msg);
  updateBattleHUD();

  setTimeout(() => {
    checkAndRunEvolution(mon, () => {
      if (typeof openRandomRewardModal === "function") {
        openRandomRewardModal(true);
      } else {
        document.getElementById("reward-modal").classList.remove("hidden");
      }
    });
  }, 1250);
};


// ============================================================================
// SISTEM KOIN TERSIMPAN, UPGRADE EVOLUSI BERBAYAR KOIN & GALERI EVOLUSI
// ============================================================================
const SAVED_MONEY_KEY = "pokerogue_saved_money_v1";

function loadSavedMoney() {
  const raw = localStorage.getItem(SAVED_MONEY_KEY);
  const parsed = raw !== null ? parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 1000;
}

function persistMoney() {
  localStorage.setItem(SAVED_MONEY_KEY, String(Math.max(0, Math.floor(money))));
  const titleCoinEl = document.getElementById("title-saved-money");
  if (titleCoinEl) titleCoinEl.textContent = money.toLocaleString("en-US");
  const shopCoinEl = document.getElementById("shop-saved-money");
  if (shopCoinEl) shopCoinEl.textContent = money.toLocaleString("en-US");
  const battleCoinEl = document.getElementById("money-num");
  if (battleCoinEl) battleCoinEl.textContent = money.toLocaleString("en-US");
}

money = loadSavedMoney();

const _prevStartBattleRun = startBattleRun;
startBattleRun = function() {
  const currentSaved = loadSavedMoney();
  _prevStartBattleRun();
  money = currentSaved;
  persistMoney();
};

const _prevUpdateBattleHUD = updateBattleHUD;
updateBattleHUD = function() {
  _prevUpdateBattleHUD();
  persistMoney();
};

if (typeof EVOLUTION_DATA !== "undefined") {
  const evoCosts = {
    chimchar: 500, monferno: 1200,
    pikachu: 600,
    charmander: 500, charmeleon: 1200,
    squirtle: 500, wartortle: 1200,
    bulbasaur: 500, ivysaur: 1200,
    riolu: 650,
    zubat: 450, golbat: 1100
  };
  Object.keys(EVOLUTION_DATA).forEach(k => {
    EVOLUTION_DATA[k].cost = evoCosts[k] || 500;
  });
}

if (typeof checkAndRunEvolution === "function") {
  checkAndRunEvolution = function(mon, onFinished) {
    const evo = (typeof EVOLUTION_DATA !== "undefined") ? EVOLUTION_DATA[mon.id] : null;
    if (evo && mon.lv >= evo.level) {
      setLog(`${mon.name} siap berevolusi ke ${evo.toName}! Buka menu [⬆️ Upgrade] untuk evolusi (₽${evo.cost}).`);
      setTimeout(onFinished, 1100);
    } else {
      onFinished();
    }
  };
}

function playEvolutionSequence({ fromId, fromName, toId, toName, isPreview = false, onComplete = null }) {
  const modal = document.getElementById("evolution-modal");
  if (!modal) {
    if (onComplete) onComplete();
    return;
  }
  const box = modal.querySelector(".evo-screen-box");
  const glow = document.getElementById("evo-aura-glow");
  const sprite = document.getElementById("evo-sprite-img");
  const dialog = document.getElementById("evo-dialog-box");

  activeEvoAnimMonId = fromId;
  box.classList.remove("evo-completed-bg");
  glow.classList.remove("active");
  sprite.className = "evo-sprite";
  sprite.src = getAnimatedSrc(fromId);
  dialog.textContent = isPreview
    ? `[Pratinjau Animasi Evolusi]\nWhat? ${fromName} is evolving!`
    : `What?\n${fromName} is evolving!`;
  modal.classList.remove("hidden");

  setTimeout(() => {
    glow.classList.add("active");
    sprite.classList.add("evo-silhouette");
  }, 1000);

  setTimeout(() => {
    activeEvoAnimMonId = toId;
    sprite.src = getAnimatedSrc(toId);
    sprite.className = "evo-sprite evo-burst";
    box.classList.add("evo-completed-bg");
    glow.classList.remove("active");
    dialog.textContent = `Congratulations! ${fromName} evolved into ${toName}!`;
  }, 2700);

  setTimeout(() => {
    sprite.className = "evo-sprite";
  }, 3300);

  setTimeout(() => {
    modal.classList.add("hidden");
    activeEvoAnimMonId = null;
    if (onComplete) onComplete();
  }, 4400);
}

function openEvolutionShopModal() {
  if (isBusy) return;
  persistMoney();
  const listEl = document.getElementById("evo-shop-list");
  if (!listEl) return;
  listEl.innerHTML = "";

  party.forEach((mon, idx) => {
    const evo = (typeof EVOLUTION_DATA !== "undefined") ? EVOLUTION_DATA[mon.id] : null;
    const card = document.createElement("div");
    card.className = "evo-item-card";

    if (!evo) {
      card.innerHTML = `
        <div class="evo-chain-row">
          <img src="${getAnimatedSrc(mon.id)}" alt="${mon.name}" />
          <div>
            <strong>${mon.name}</strong> (Lv.${mon.lv})<br/>
            <small style="color:#94a3b8;">Sudah mencapai bentuk maksimal</small>
          </div>
        </div>
        <button class="buy-evo-btn" disabled>Evolusi Maksimal</button>
      `;
    } else {
      const levelOk = mon.lv >= evo.level;
      const coinOk = money >= evo.cost;
      const canBuy = levelOk && coinOk;
      let btnLabel = `Evolusi ke ${evo.toName} (₽${evo.cost})`;
      if (!levelOk) btnLabel = `Butuh Lv.${evo.level} (Sekarang Lv.${mon.lv})`;
      else if (!coinOk) btnLabel = `Koin Kurang (Butuh ₽${evo.cost})`;

      card.innerHTML = `
        <div class="evo-chain-row">
          <div style="text-align:center;">
            <img src="${getAnimatedSrc(mon.id)}" alt="${mon.name}" />
            <div style="font-size:0.75rem;">${mon.name} Lv.${mon.lv}</div>
          </div>
          <span class="evo-arrow">➔</span>
          <div style="text-align:center;">
            <img src="${getAnimatedSrc(evo.toId)}" alt="${evo.toName}" />
            <div style="font-size:0.75rem;color:#fde047;">${evo.toName}</div>
          </div>
        </div>
        <div style="font-size:0.76rem;color:#cbd5e1;">
          Bonus: +${evo.hpBonus} Max HP, +${evo.atkBonus} Atk, Jurus: <b>${evo.newMove.name}</b>
        </div>
        <button class="buy-evo-btn" ${canBuy ? "" : "disabled"} onclick="purchasePokemonEvolution(${idx})">
          ${btnLabel}
        </button>
      `;
    }
    listEl.appendChild(card);
  });

  document.getElementById("evo-shop-modal").classList.remove("hidden");
}

function closeEvolutionShopModal() {
  document.getElementById("evo-shop-modal").classList.add("hidden");
}

function purchasePokemonEvolution(partyIdx) {
  const mon = party[partyIdx];
  if (!mon) return;
  const evo = EVOLUTION_DATA[mon.id];
  if (!evo || mon.lv < evo.level || money < evo.cost) return;

  money -= evo.cost;
  persistMoney();
  closeEvolutionShopModal();
  isBusy = true;

  const oldId = mon.id;
  const oldName = mon.name;

  playEvolutionSequence({
    fromId: oldId,
    fromName: oldName,
    toId: evo.toId,
    toName: evo.toName,
    isPreview: false,
    onComplete: () => {
      mon.id = evo.toId;
      mon.name = evo.toName;
      mon.dexNum = evo.dexNum;
      mon.elem = evo.elem;
      mon.ability = evo.ability;
      mon.maxHp += evo.hpBonus;
      mon.hp = Math.min(mon.maxHp, mon.hp + evo.hpBonus);
      mon.atk += evo.atkBonus;
      if (evo.newMove && mon.moves && mon.moves.length > 0) {
        mon.moves[0] = evo.newMove;
      }
      loadActiveCharacterUI();
      updateBattleHUD();
      isBusy = false;
      setLog(`${oldName} berhasil berevolusi menjadi ${mon.name}!`);
      showMainMenu();
    }
  });
}

const ALL_EVO_CHAINS = [
  { fromId: "chimchar",   fromName: "Chimchar",   toId: "monferno",   toName: "Monferno",   reqLv: 7,  cost: 500 },
  { fromId: "monferno",   fromName: "Monferno",   toId: "infernape",  toName: "Infernape",  reqLv: 11, cost: 1200 },
  { fromId: "pikachu",    fromName: "Pikachu",    toId: "raichu",     toName: "Raichu",     reqLv: 8,  cost: 600 },
  { fromId: "charmander", fromName: "Charmander", toId: "charmeleon", toName: "Charmeleon", reqLv: 7,  cost: 500 },
  { fromId: "charmeleon", fromName: "Charmeleon", toId: "charizard",  toName: "Charizard",  reqLv: 11, cost: 1200 },
  { fromId: "squirtle",   fromName: "Squirtle",   toId: "wartortle",  toName: "Wartortle",  reqLv: 7,  cost: 500 },
  { fromId: "wartortle",  fromName: "Wartortle",  toId: "blastoise",  toName: "Blastoise",  reqLv: 11, cost: 1200 },
  { fromId: "bulbasaur",  fromName: "Bulbasaur",  toId: "ivysaur",    toName: "Ivysaur",    reqLv: 7,  cost: 500 },
  { fromId: "ivysaur",    fromName: "Ivysaur",    toId: "venusaur",   toName: "Venusaur",   reqLv: 11, cost: 1200 },
  { fromId: "riolu",      fromName: "Riolu",      toId: "lucario",    toName: "Lucario",    reqLv: 8,  cost: 650 },
  { fromId: "zubat",      fromName: "Zubat",      toId: "golbat",     toName: "Golbat",     reqLv: 8,  cost: 450 },
  { fromId: "golbat",     fromName: "Golbat",     toId: "crobat",     toName: "Crobat",     reqLv: 12, cost: 1100 }
];

function openEvolutionGalleryModal() {
  const grid = document.getElementById("evo-gallery-list");
  if (!grid) return;
  grid.innerHTML = "";
  ALL_EVO_CHAINS.forEach((chain, idx) => {
    const card = document.createElement("div");
    card.className = "evo-item-card";
    card.innerHTML = `
      <div class="evo-chain-row">
        <div style="text-align:center;">
          <img src="${getAnimatedSrc(chain.fromId)}" alt="${chain.fromName}" />
          <div style="font-size:0.75rem;">${chain.fromName}</div>
        </div>
        <span class="evo-arrow">➔</span>
        <div style="text-align:center;">
          <img src="${getAnimatedSrc(chain.toId)}" alt="${chain.toName}" />
          <div style="font-size:0.75rem;color:#fde047;">${chain.toName}</div>
        </div>
      </div>
      <div style="font-size:0.75rem;color:#94a3b8;text-align:center;">
        Syarat Battle: Lv.${chain.reqLv} + Biaya Upgrade ₽${chain.cost}
      </div>
      <button class="watch-evo-btn" onclick="previewEvolutionChain(${idx})">
        ▶ Lihat Animasi Evolusi
      </button>
    `;
    grid.appendChild(card);
  });
  document.getElementById("evo-gallery-modal").classList.remove("hidden");
}

function closeEvolutionGalleryModal() {
  document.getElementById("evo-gallery-modal").classList.add("hidden");
}

function previewEvolutionChain(idx) {
  const chain = ALL_EVO_CHAINS[idx];
  if (!chain) return;
  closeEvolutionGalleryModal();
  playEvolutionSequence({
    fromId: chain.fromId,
    fromName: chain.fromName,
    toId: chain.toId,
    toName: chain.toName,
    isPreview: true,
    onComplete: () => {
      openEvolutionGalleryModal();
    }
  });
}

window.addEventListener("DOMContentLoaded", () => {
  const titleScreen = document.getElementById("screen-title");
  if (titleScreen && !document.getElementById("title-evo-bar")) {
    const bar = document.createElement("div");
    bar.id = "title-evo-bar";
    bar.style.cssText = "margin-top:10px;display:flex;flex-direction:column;align-items:center;gap:6px;z-index:5;";
    bar.innerHTML = `
      <div class="saved-coin-pill">💰 Koin Tersimpan: ₽<span id="title-saved-money">${money.toLocaleString("en-US")}</span></div>
      <button class="evo-gallery-btn" onclick="openEvolutionGalleryModal()">🧬 Galeri Animasi Evolusi</button>
    `;
    titleScreen.appendChild(bar);
  }

  const battleField = document.getElementById("battle-field");
  if (battleField && !document.getElementById("btn-battle-upgrade")) {
    const upgBtn = document.createElement("button");
    upgBtn.id = "btn-battle-upgrade";
    upgBtn.className = "battle-upgrade-btn";
    upgBtn.style.cssText = "position:absolute;top:46px;right:8px;z-index:8;padding:4px 9px;font-size:0.75rem;";
    upgBtn.textContent = "⬆️ Upgrade Evolusi";
    upgBtn.onclick = openEvolutionShopModal;
    battleField.appendChild(upgBtn);
  }

  if (!document.getElementById("evo-shop-modal")) {
    const shopModal = document.createElement("div");
    shopModal.id = "evo-shop-modal";
    shopModal.className = "upgrade-modal-overlay hidden";
    shopModal.innerHTML = `
      <div class="upgrade-panel">
        <div class="upgrade-panel-header">
          <div>
            <h3 style="margin:0;">⬆️ Upgrade Evolusi Pokémon</h3>
            <small style="color:#fde047;">Koin Tersimpan: ₽<span id="shop-saved-money">${money.toLocaleString("en-US")}</span></small>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="watch-evo-btn" style="width:auto;" onclick="closeEvolutionShopModal();openEvolutionGalleryModal();">🧬 Galeri</button>
            <button class="reroll-btn" onclick="closeEvolutionShopModal()">Tutup</button>
          </div>
        </div>
        <div id="evo-shop-list" class="evo-list-grid"></div>
      </div>
    `;
    document.body.appendChild(shopModal);
  }

  if (!document.getElementById("evo-gallery-modal")) {
    const galModal = document.createElement("div");
    galModal.id = "evo-gallery-modal";
    galModal.className = "upgrade-modal-overlay hidden";
    galModal.innerHTML = `
      <div class="upgrade-panel">
        <div class="upgrade-panel-header">
          <h3 style="margin:0;">🧬 Galeri Animasi Evolusi Pokémon</h3>
          <button class="reroll-btn" onclick="closeEvolutionGalleryModal()">Tutup</button>
        </div>
        <div id="evo-gallery-list" class="evo-list-grid"></div>
      </div>
    `;
    document.body.appendChild(galModal);
  }

  persistMoney();
});


// ============================================================================
// UPGRADE KAPASITAS TIM 5 POKÉMON & SISTEM PILIH MODE KHAS POKÉROGUE
// ============================================================================
const MAX_PARTY_SIZE = 5;

const POKEROGUE_MODES = {
  CLASSIC: {
    id: "CLASSIC",
    name: "Classic Mode",
    badge: "CLASSIC",
    maxWaves: 200,
    maxPoints: 10,
    desc: "Petualangan utama 200 Wave dengan Rival & Boss tiap kelipatan 5/10 wave. Batas poin starter: 10 Pts."
  },
  ENDLESS: {
    id: "ENDLESS",
    name: "Endless Mode",
    badge: "ENDLESS",
    maxWaves: 5850,
    maxPoints: 15,
    desc: "Bertahan tanpa batas (hingga Wave 5850) melawan Pokémon liar yang makin kuat. Batas poin starter: 15 Pts!"
  },
  DAILY: {
    id: "DAILY",
    name: "Daily Run",
    badge: "DAILY",
    maxWaves: 50,
    maxPoints: 15,
    desc: "Tantangan 50 Wave dengan tim preset acak harian dan hadiah koin +50% tiap wave!"
  },
  CHALLENGE: {
    id: "CHALLENGE",
    name: "Challenge (Hardcore)",
    badge: "CHALLENGE",
    maxWaves: 200,
    maxPoints: 10,
    desc: "Mode sulit: musuh memiliki +25% HP & Attack, hadiah koin 2x lipat!"
  }
};

let currentGameMode = "CLASSIC";

function getActiveModeConfig() {
  return POKEROGUE_MODES[currentGameMode] || POKEROGUE_MODES.CLASSIC;
}

function getEffectiveMaxPoints() {
  return getActiveModeConfig().maxPoints;
}

function ensureFivePartySlotsInDOM() {
  const container = document.querySelector(".party-slots");
  if (!container) return;
  if (container.querySelectorAll(".party-slot").length < MAX_PARTY_SIZE) {
    container.innerHTML = "";
    for (let i = 0; i < MAX_PARTY_SIZE; i++) {
      const slot = document.createElement("div");
      slot.id = `party-slot-${i}`;
      slot.className = "party-slot";
      slot.textContent = "?";
      slot.onclick = () => removePartySlot(i);
      container.appendChild(slot);
    }
  }
}

updatePartySlotsUI = function() {
  ensureFivePartySlotsInDOM();
  const maxPts = getEffectiveMaxPoints();

  for (let i = 0; i < MAX_PARTY_SIZE; i++) {
    const slotEl = document.getElementById(`party-slot-${i}`);
    if (!slotEl) continue;
    const charId = selectedStarterIds[i];
    if (charId) {
      slotEl.className = "party-slot filled";
      slotEl.innerHTML = `<img id="slot-img-${i}" src="${getAnimatedSrc(charId)}" class="slot-img" />`;
    } else {
      slotEl.className = "party-slot";
      slotEl.textContent = "?";
    }
  }

  const usedPtsEl = document.getElementById("used-points");
  if (usedPtsEl) {
    usedPtsEl.textContent = getUsedPoints();
    if (usedPtsEl.parentElement) {
      usedPtsEl.parentElement.innerHTML = `Points: <span id="used-points">${getUsedPoints()}</span> / ${maxPts} (Max ${MAX_PARTY_SIZE} Pokémon)`;
    }
  }

  const startBtn = document.getElementById("btn-start-run");
  if (startBtn) startBtn.disabled = selectedStarterIds.length === 0;
};

toggleStarterCharacter = function(charId) {
  updateDetailPanel(charId);
  const idx = selectedStarterIds.indexOf(charId);
  const maxPts = getEffectiveMaxPoints();

  if (idx !== -1) {
    selectedStarterIds.splice(idx, 1);
  } else {
    const charObj = HERO_ROSTER.find(c => c.id === charId);
    if (selectedStarterIds.length >= MAX_PARTY_SIZE) {
      return alert(`Maksimal ${MAX_PARTY_SIZE} Pokémon dalam 1 tim!`);
    }
    if (getUsedPoints() + charObj.cost > maxPts) {
      return alert(`Poin tidak cukup! Maksimal ${maxPts} poin di ${getActiveModeConfig().name}.`);
    }
    selectedStarterIds.push(charId);
  }

  renderStarterGrid();
  updatePartySlotsUI();
};

setInterval(() => {
  for (let i = 0; i < MAX_PARTY_SIZE; i++) {
    const slotImg = document.getElementById(`slot-img-${i}`);
    if (slotImg && selectedStarterIds[i]) {
      slotImg.src = getAnimatedSrc(selectedStarterIds[i]);
    }
  }
}, 166);

function addCaughtWildPokemonToParty(wildEnemy) {
  if (party.length >= MAX_PARTY_SIZE) {
    setLog(`Tim sudah penuh (${MAX_PARTY_SIZE}/${MAX_PARTY_SIZE})! ${wildEnemy.name} dikirim ke PC (+₽200 bonus).`);
    money += 200;
    if (typeof persistMoney === "function") persistMoney();
    return;
  }

  const cleanId = wildEnemy.id.replace(/^enemy_/, "");
  const heroTemplate = HERO_ROSTER.find(h => h.id === cleanId);

  const newMember = heroTemplate
    ? {
        id: heroTemplate.id,
        dexNum: heroTemplate.dexNum,
        name: heroTemplate.name,
        elem: heroTemplate.type,
        ability: heroTemplate.ability,
        abilityDesc: heroTemplate.abilityDesc,
        nature: NATURES[party.length % NATURES.length],
        metLv: wildEnemy.lv,
        metLoc: `${getResolvedBackground().name} (Wave ${wave})`,
        lv: wildEnemy.lv,
        hp: heroTemplate.baseHp + (wildEnemy.lv - 5) * 6,
        maxHp: heroTemplate.baseHp + (wildEnemy.lv - 5) * 6,
        atk: heroTemplate.baseAtk + (wildEnemy.lv - 5) * 3,
        exp: 0,
        maxExp: 50 + wildEnemy.lv * 10,
        moves: JSON.parse(JSON.stringify(heroTemplate.moves))
      }
    : {
        id: wildEnemy.id,
        dexNum: "0415",
        name: wildEnemy.name,
        elem: wildEnemy.elem,
        ability: "Honey Gather",
        abilityDesc: "Wild Pokémon caught during the run.",
        nature: NATURES[party.length % NATURES.length],
        metLv: wildEnemy.lv,
        metLoc: `${getResolvedBackground().name} (Wave ${wave})`,
        lv: wildEnemy.lv,
        hp: wildEnemy.maxHp,
        maxHp: wildEnemy.maxHp,
        atk: wildEnemy.atk,
        exp: 0,
        maxExp: 50 + wildEnemy.lv * 10,
        moves: [
          {
            name: wildEnemy.enemyMove ? wildEnemy.enemyMove.name : "Tackle",
            power: 45,
            type: "attack",
            elem: wildEnemy.elem,
            skillFolder: wildEnemy.enemyMove ? wildEnemy.enemyMove.skillFolder : "slash",
            flash: wildEnemy.enemyMove ? wildEnemy.enemyMove.flash : "rgba(255,255,255,0.4)"
          },
          { name: "Quick Attack", power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash", flash: "rgba(255,255,255,0.4)" },
          { name: "Growl", power: 0, type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199,125,255,0.35)" }
        ]
      };

  party.push(newMember);
  setLog(`${wildEnemy.name} bergabung ke tim aktif! (${party.length}/${MAX_PARTY_SIZE} Pokémon)`);
}

throwBall = function() {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const ballEl = document.getElementById("catch-ball-sprite");
  const enemyEl = document.getElementById("enemy-sprite");
  const starsEl = document.getElementById("catch-stars");

  setLog("You threw a Poké Ball!");
  ballEl.className = "catch-ball-img ball-throw-arc";
  starsEl.classList.add("hidden");

  setTimeout(() => {
    enemyEl.classList.remove("enemy-slide-in", "enemy-break-out");
    enemyEl.classList.add("enemy-sucked-in");
  }, 550);

  setTimeout(() => {
    enemyEl.classList.add("hidden");
    ballEl.className = "catch-ball-img ball-drop-ground";
  }, 880);

  const catchChance = Math.min(0.95, (1 - (enemy.hp / enemy.maxHp)) + 0.30);
  const isCaught = Math.random() < catchChance;
  const wobbles = isCaught ? 3 : Math.floor(Math.random() * 2) + 1;

  for (let w = 0; w < wobbles; w++) {
    setTimeout(() => {
      ballEl.className = "catch-ball-img";
      void ballEl.offsetWidth;
      ballEl.className = "catch-ball-img ball-wobble";
    }, 1300 + (w * 650));
  }

  const endDelay = 1300 + (wobbles * 650) + 250;
  setTimeout(() => {
    if (isCaught) {
      caughtSpeciesIds.add(enemy.id);
      money += 300;
      addCaughtWildPokemonToParty(enemy);
      updateBattleHUD();
      starsEl.classList.remove("hidden");
      setTimeout(() => {
        ballEl.className = "catch-ball-img hidden";
        starsEl.classList.add("hidden");
        if (typeof openRandomRewardModal === "function") openRandomRewardModal(true);
        else document.getElementById("reward-modal").classList.remove("hidden");
      }, 1300);
    } else {
      ballEl.className = "catch-ball-img hidden";
      enemyEl.classList.remove("hidden", "enemy-sucked-in");
      enemyEl.classList.add("enemy-break-out");
      setLog("Oh no! The Pokémon broke free!");
      setTimeout(enemyTurn, 1050);
    }
  }, endDelay);
};

function openGameModeModal() {
  const grid = document.getElementById("game-mode-grid");
  if (!grid) return;
  grid.innerHTML = "";
  Object.values(POKEROGUE_MODES).forEach(mode => {
    const card = document.createElement("button");
    card.className = "mode-card";
    card.onclick = () => selectGameMode(mode.id);
    card.innerHTML = `
      <div class="mode-card-top">
        <strong>${mode.name}</strong>
        <span class="mode-badge mode-${mode.badge}">${mode.maxWaves} WAVES</span>
      </div>
      <small style="color:#cbd5e1;line-height:1.35;">${mode.desc}</small>
      <small style="color:#fde047;font-weight:bold;">▶ Pilih Mode Ini</small>
    `;
    grid.appendChild(card);
  });
  document.getElementById("game-mode-modal").classList.remove("hidden");
}

function closeGameModeModal() {
  document.getElementById("game-mode-modal").classList.add("hidden");
}

function getDailySeededStarterIds() {
  const now = new Date();
  let seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const pool = [...HERO_ROSTER];
  const picked = [];
  let totalCost = 0;
  while (pool.length > 0 && picked.length < MAX_PARTY_SIZE) {
    seed = (seed * 9301 + 49297) % 233280;
    const idx = seed % pool.length;
    const candidate = pool.splice(idx, 1)[0];
    if (totalCost + candidate.cost <= 15) {
      picked.push(candidate.id);
      totalCost += candidate.cost;
    }
  }
  return picked.length > 0 ? picked : ["pikachu", "riolu", "zubat"];
}

function selectGameMode(modeId) {
  currentGameMode = modeId;
  closeGameModeModal();
  const modeLbl = document.getElementById("title-mode-label");
  if (modeLbl) modeLbl.textContent = getActiveModeConfig().name;

  if (modeId === "DAILY") {
    selectedStarterIds = getDailySeededStarterIds();
    selectedEnemyMode = "random";
    startBattleRun();
    setLog(`Daily Run dimulai dengan ${selectedStarterIds.length} Pokémon preset harian!`);
  } else {
    while (getUsedPoints() > getEffectiveMaxPoints() && selectedStarterIds.length > 1) {
      selectedStarterIds.pop();
    }
    goToStarter();
  }
}

const _origSpawnEnemyForMode = spawnEnemy;
spawnEnemy = function(isFirstIntro = false) {
  const cfg = getActiveModeConfig();
  if (wave > cfg.maxWaves) {
    alert(`Selamat! Kamu menamatkan ${cfg.name} (${cfg.maxWaves} Wave) dan mendapat bonus +₽2.000!`);
    money += 2000;
    if (typeof persistMoney === "function") persistMoney();
    switchScreen("screen-title");
    return;
  }
  _origSpawnEnemyForMode(isFirstIntro);
  if (currentGameMode === "CHALLENGE" && enemy && enemy.maxHp) {
    enemy.maxHp = Math.floor(enemy.maxHp * 1.25);
    enemy.hp = enemy.maxHp;
    enemy.atk = Math.floor(enemy.atk * 1.25);
    updateBattleHUD();
  }
  const hudBadge = document.getElementById("battle-mode-badge");
  if (hudBadge) hudBadge.textContent = `${cfg.badge} (${wave}/${cfg.maxWaves})`;
};

window.addEventListener("DOMContentLoaded", () => {
  ensureFivePartySlotsInDOM();
  const titleScreen = document.getElementById("screen-title");
  if (titleScreen && !document.getElementById("btn-open-modes")) {
    const modeBox = document.createElement("div");
    modeBox.style.cssText = "margin-top:8px;display:flex;gap:8px;align-items:center;justify-content:center;z-index:5;";
    modeBox.innerHTML = `
      <button id="btn-open-modes" class="evo-gallery-btn" style="background:linear-gradient(180deg,#38bdf8,#0284c7);color:#fff;border-color:#bae6fd;" onclick="openGameModeModal()">
        🎮 Pilih Mode: <span id="title-mode-label">Classic Mode</span>
      </button>
    `;
    titleScreen.appendChild(modeBox);
  }

  const topHud = document.querySelector(".battle-top-hud, #battle-hud, .top-bar");
  if (topHud && !document.getElementById("battle-mode-badge")) {
    const badge = document.createElement("span");
    badge.id = "battle-mode-badge";
    badge.className = "mode-pill-hud";
    badge.textContent = "CLASSIC (1/200)";
    topHud.appendChild(badge);
  }

  if (!document.getElementById("game-mode-modal")) {
    const m = document.createElement("div");
    m.id = "game-mode-modal";
    m.className = "upgrade-modal-overlay hidden";
    m.innerHTML = `
      <div class="upgrade-panel">
        <div class="upgrade-panel-header">
          <div>
            <h3 style="margin:0;">🎮 Pilih Mode Permainan PokéRogue</h3>
            <small style="color:#94a3b8;">Setiap mode memiliki batas wave & aturan poin tim berbeda</small>
          </div>
          <button class="reroll-btn" onclick="closeGameModeModal()">Tutup</button>
        </div>
        <div id="game-mode-grid" class="mode-select-grid"></div>
      </div>
    `;
    document.body.appendChild(m);
  }
});
