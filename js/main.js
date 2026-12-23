(() => {
  const { Config, SoundFX, Storage, Renderer } = window.GoldMiner;
  const {
    W,
    H,
    GROUND_Y,
    BASE_ROPE_LEN,
    MAX_ROPE_LEN,
    LEVEL_EVENTS,
    LEVEL_CATALOG,
    BOUNTY_TEMPLATES,
    ITEM_TYPES,
    ACHIEVEMENTS,
    TECH_UPGRADES,
    RUN_TALENTS,
    HAT_SKINS,
    CLAW_SKINS,
    DEFAULT_KEY_BINDINGS,
    formatKeyCode,
    getTodayDateKey,
    createSeededRng,
    SHOPKEEPER_QUOTES,
    SHOPKEEPER_SVG,
    SHOP_ITEM_SVGS,
    SHOP_CATALOG,
    getBiome,
    getTargetForLevel,
    getStarThresholds,
  } = Config;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  function setupHiDPICanvas(el, cssW, cssH, maxDpr = 2) {
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    if (el) {
      el.width = Math.round(cssW * dpr);
      el.height = Math.round(cssH * dpr);
    }
    return dpr;
  }
  const skinPreviewCanvasEl = document.getElementById('skinPreviewCanvas');
  const titleMascotCanvas = document.getElementById('titleMascotCanvas');
  const titleMascotCtx = titleMascotCanvas ? titleMascotCanvas.getContext('2d') : null;

  let needsCanvasRedraw = true;
  function setupHiDPI() {
    const dpr = setupHiDPICanvas(canvas, W, H, 1.5);
    setupHiDPICanvas(skinPreviewCanvasEl, 240, 190, 2);
    setupHiDPICanvas(titleMascotCanvas, 96, 90, 2);
    needsCanvasRedraw = true;
    return dpr;
  }
  let currentDPR = setupHiDPI();
  window.addEventListener('resize', () => {
    currentDPR = setupHiDPI();
  });

  // Event-gated Gamepad presence flag (avoids IPC polling every frame when no gamepad is connected)
  let hasGamepad = false;
  window.addEventListener('gamepadconnected', () => { hasGamepad = true; });
  window.addEventListener('gamepaddisconnected', () => {
    const pads = (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function')
      ? (navigator.getGamepads() || [])
      : [];
    hasGamepad = Array.from(pads).some(Boolean);
  });

  // UI Elements
  const gameWrapper = document.getElementById('gameWrapper');
  const scoreLabel = document.getElementById('scoreLabel');
  const scoreDisplay = document.getElementById('scoreDisplay');
  const targetItem = document.getElementById('targetItem');
  const targetDisplay = document.getElementById('targetDisplay');
  const levelLabel = document.getElementById('levelLabel');
  const levelDisplay = document.getElementById('levelDisplay');
  const comboBadge = document.getElementById('comboBadge');
  const comboDisplay = document.getElementById('comboDisplay');
  const feverBadge = document.getElementById('feverBadge');
  const freezeBadge = document.getElementById('freezeBadge');
  const freezeTimerDisplay = document.getElementById('freezeTimerDisplay');
  const timeDisplay = document.getElementById('timeDisplay');
  const finishEarlyBtn = document.getElementById('finishEarlyBtn');
  const freezeCountEl = document.getElementById('freezeCount');
  const freezeBtn = document.getElementById('freezeBtn');
  const dynamiteCountEl = document.getElementById('dynamiteCount');
  const dynamiteBtn = document.getElementById('dynamiteBtn');
  const volumeBtn = document.getElementById('volumeBtn');
  const volumePopover = document.getElementById('volumePopover');
  const sfxVolumeSlider = document.getElementById('sfxVolumeSlider');
  const sfxVolumeText = document.getElementById('sfxVolumeText');
  const bgmVolumeSlider = document.getElementById('bgmVolumeSlider');
  const bgmVolumeText = document.getElementById('bgmVolumeText');
  const shakeToggle = document.getElementById('shakeToggle');
  const aimScaleToggle = document.getElementById('aimScaleToggle');
  const musicBtn = document.getElementById('musicBtn');
  const soundBtn = document.getElementById('soundBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const pauseBtn = document.getElementById('pauseBtn');

  const progressWrap = document.getElementById('progressWrap');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const pkScoreBar = document.getElementById('pkScoreBar');
  const pkP1Score = document.getElementById('pkP1Score');
  const pkP2Score = document.getElementById('pkP2Score');
  const pkBarP1 = document.getElementById('pkBarP1');
  const bountyBadge = document.getElementById('bountyBadge');
  const bountyText = document.getElementById('bountyText');
  const biomeTraitBadge = document.getElementById('biomeTraitBadge');
  const biomeTraitText = document.getElementById('biomeTraitText');
  const buffsBar = document.getElementById('buffsBar');
  const canvasContainer = document.getElementById('canvasContainer');

  const achievementToast = document.getElementById('achievementToast');
  const toastTitle = document.getElementById('toastTitle');
  const toastDesc = document.getElementById('toastDesc');
  const recordBanner = document.getElementById('recordBanner');

  const saveSelectOverlay = document.getElementById('saveSelectOverlay');
  const saveSlotsGrid = document.getElementById('saveSlotsGrid');
  const startOverlay = document.getElementById('startOverlay');
  const activeSlotLabel = document.getElementById('activeSlotLabel');
  const switchSaveSlotBtn = document.getElementById('switchSaveSlotBtn');
  const levelSelectOverlay = document.getElementById('levelSelectOverlay');
  const skinsOverlay = document.getElementById('skinsOverlay');
  const techOverlay = document.getElementById('techOverlay');
  const keysOverlay = document.getElementById('keysOverlay');
  const guideOverlay = document.getElementById('guideOverlay');
  const achievementsOverlay = document.getElementById('achievementsOverlay');
  const saveTransferOverlay = document.getElementById('saveTransferOverlay');
  const saveTransferTitle = document.getElementById('saveTransferTitle');
  const saveTransferDesc = document.getElementById('saveTransferDesc');
  const saveTransferText = document.getElementById('saveTransferText');
  const saveImportFile = document.getElementById('saveImportFile');
  const saveTransferStatus = document.getElementById('saveTransferStatus');
  const toggleTransferFormatBtn = document.getElementById('toggleTransferFormatBtn');
  const copySaveJsonBtn = document.getElementById('copySaveJsonBtn');
  const downloadSaveJsonBtn = document.getElementById('downloadSaveJsonBtn');
  const pickImportFileBtn = document.getElementById('pickImportFileBtn');
  const confirmImportSaveBtn = document.getElementById('confirmImportSaveBtn');
  const closeSaveTransferBtn = document.getElementById('closeSaveTransferBtn');
  const talentOverlay = document.getElementById('talentOverlay');
  const talentGrid = document.getElementById('talentGrid');
  const helpOverlay = document.getElementById('helpOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const shopOverlay = document.getElementById('shopOverlay');
  const victoryOverlay = document.getElementById('victoryOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');

  const highScoreDisplay = document.getElementById('highScoreDisplay');
  const totalGoldDisplay = document.getElementById('totalGoldDisplay');
  const achCountDisplay = document.getElementById('achCountDisplay');
  const continueSaveBtn = document.getElementById('continueSaveBtn');
  const continueSaveMeta = document.getElementById('continueSaveMeta');
  const seedBar = document.getElementById('seedBar');
  const customSeedInput = document.getElementById('customSeedInput');
  const randomSeedBtn = document.getElementById('randomSeedBtn');
  const startBtn = document.getElementById('startBtn');
  const controlsGuideText = document.getElementById('controlsGuideText');
  const saveTagClassic = document.getElementById('saveTag_classic');
  const saveTagCoop = document.getElementById('saveTag_coop');
  const saveTagPk = document.getElementById('saveTag_pk');
  const saveTagEndless = document.getElementById('saveTag_endless');
  const saveTagDaily = document.getElementById('saveTag_daily');
  const dailyBestTag = document.getElementById('dailyBestTag');

  const abyssRecordBanner = document.getElementById('abyssRecordBanner');
  const abyssBestLevel = document.getElementById('abyssBestLevel');
  const enterAbyssBtn = document.getElementById('enterAbyssBtn');
  const levelProgressText = document.getElementById('levelProgressText');
  const tabClassicBtn = document.getElementById('tabClassicBtn');
  const tabCoopBtn = document.getElementById('tabCoopBtn');
  const levelGrid = document.getElementById('levelGrid');

  const skinsTotalGold = document.getElementById('skinsTotalGold');
  const skinTabP1 = document.getElementById('skinTabP1');
  const skinTabP2 = document.getElementById('skinTabP2');
  const skinPreviewCanvas = document.getElementById('skinPreviewCanvas');
  const skinPreviewCtx = skinPreviewCanvas ? skinPreviewCanvas.getContext('2d') : null;
  const skinPreviewBadge = document.getElementById('skinPreviewBadge');
  const previewHatName = document.getElementById('previewHatName');
  const previewHatDesc = document.getElementById('previewHatDesc');
  const previewClawName = document.getElementById('previewClawName');
  const previewClawDesc = document.getElementById('previewClawDesc');
  const previewActionBtn = document.getElementById('previewActionBtn');
  const skinPreviewLockNote = document.getElementById('skinPreviewLockNote');
  const hatSkinsGrid = document.getElementById('hatSkinsGrid');
  const clawSkinsGrid = document.getElementById('clawSkinsGrid');

  const techAvailableGold = document.getElementById('techAvailableGold');
  const techGrid = document.getElementById('techGrid');
  const keysList = document.getElementById('keysList');

  const guideGrid = document.getElementById('guideGrid');
  const careerStatsBar = document.getElementById('careerStatsBar');
  const pkStatsBar = document.getElementById('pkStatsBar');
  const leaderboardList = document.getElementById('leaderboardList');
  const achievementsGrid = document.getElementById('achievementsGrid');
  const exportSaveBtn = document.getElementById('exportSaveBtn');
  const importSaveBtn = document.getElementById('importSaveBtn');
  const resetSaveBtn = document.getElementById('resetSaveBtn');

  const pauseStarGuide = document.getElementById('pauseStarGuide');
  const restartLevelBtn = document.getElementById('restartLevelBtn');
  const helpFromPauseBtn = document.getElementById('helpFromPauseBtn');
  const saveFromPauseBtn = document.getElementById('saveFromPauseBtn');
  const saveFromShopBtn = document.getElementById('saveFromShopBtn');

  const clearedLevelNum = document.getElementById('clearedLevelNum');
  const shopClearSummary = document.getElementById('shopClearSummary');
  const shopkeeperPortrait = document.getElementById('shopkeeperPortrait');
  const shopkeeperQuote = document.getElementById('shopkeeperQuote');
  const shopMoneyDisplay = document.getElementById('shopMoneyDisplay');
  const shopDynamiteDisplay = document.getElementById('shopDynamiteDisplay');
  const shopFreezeDisplay = document.getElementById('shopFreezeDisplay');
  const nextTargetPreview = document.getElementById('nextTargetPreview');
  const nextLevelNum = document.getElementById('nextLevelNum');
  const shopEquippedBar = document.getElementById('shopEquippedBar');
  const shopItemsContainer = document.getElementById('shopItemsContainer');
  const refreshShopBtn = document.getElementById('refreshShopBtn');

  const victoryModeEl = document.getElementById('victoryMode');
  const victoryScoreEl = document.getElementById('victoryScore');
  const victoryComboEl = document.getElementById('victoryCombo');

  const gameOverTitle = document.getElementById('gameOverTitle');
  const gameOverReason = document.getElementById('gameOverReason');
  const finalModeEl = document.getElementById('finalMode');
  const finalLevelEl = document.getElementById('finalLevel');
  const finalScoreEl = document.getElementById('finalScore');
  const coopBreakdownRow = document.getElementById('coopBreakdownRow');
  const coopBreakdownText = document.getElementById('coopBreakdownText');
  const finalMaxComboEl = document.getElementById('finalMaxCombo');
  const finalHighScoreEl = document.getElementById('finalHighScore');

  const touchControls = document.getElementById('touchControls');
  const touchP1Hook = document.getElementById('touchP1Hook');
  const touchP1Label = document.getElementById('touchP1Label');
  const touchFreezeBtn = document.getElementById('touchFreezeBtn');
  const touchBombBtn = document.getElementById('touchBombBtn');
  const touchP2Hook = document.getElementById('touchP2Hook');

  const sfx = new SoundFX();
  Storage.migrateLegacySaves();
  let activeSlotId = Storage.getActiveSlotId();
  let profile = Storage.loadSlot(activeSlotId);

  function applySettingsToUI() {
    const st = profile.settings || {};
    sfx.sfxVolume = typeof st.sfxVolume === 'number' ? st.sfxVolume : 0.8;
    sfx.bgmVolume = typeof st.bgmVolume === 'number' ? st.bgmVolume : 0.6;
    sfx.enabled = st.sfxEnabled !== false;
    sfx.bgmEnabled = Boolean(st.bgmEnabled);
    sfxVolumeSlider.value = Math.round(sfx.sfxVolume * 100);
    sfxVolumeText.textContent = `${sfxVolumeSlider.value}%`;
    bgmVolumeSlider.value = Math.round(sfx.bgmVolume * 100);
    bgmVolumeText.textContent = `${bgmVolumeSlider.value}%`;
    soundBtn.textContent = sfx.enabled ? '🔊' : '🔇';
    soundBtn.classList.toggle('muted', !sfx.enabled);
    musicBtn.classList.toggle('muted', !sfx.bgmEnabled);
    if (shakeToggle) shakeToggle.checked = st.screenShake !== false;
    if (aimScaleToggle) aimScaleToggle.checked = st.aimScale !== false;
    if (activeSlotLabel) activeSlotLabel.textContent = profile.slotName || Storage.defaultSlotName(activeSlotId);
  }
  applySettingsToUI();

  let toastQueue = [];
  let toastActive = false;
  let resetConfirmTimer = null;
  let confirmingReset = false;
  let slotDeleteConfirmId = null;
  let slotDeleteTimer = null;
  let renamingSlotId = null;
  let transferMode = 'export';
  let transferFormat = 'code'; // 'code' (GM3:...) | 'json'
  let transferTargetSlotId = activeSlotId;
  let recordBannerTimer = null;
  let gpPrevButtons = [{}, {}];
  let rockTipShown = false;
  let currentShopStock = [];
  let levelSelectTab = 'classic';
  const PREVIEW_MODES = [
    { id: 'swing', label: '🎬 演示：摆动瞄准' },
    { id: 'extend', label: '🎬 演示：出钩绳索' },
    { id: 'grab', label: '🎬 演示：抓宝收钩' },
  ];
  let skinEditSlot = 'p1';
  let skinPreviewModeIdx = 0;
  let skinPreviewOverride = { hat: null, claw: null };
  let listeningKeyAction = null;
  let levelStartSnapshot = null;

  function isDualMode(mode = state.mode) {
    return mode === 'coop' || mode === 'pk';
  }

  function getTechLevel(id) {
    return (profile.techLevels && profile.techLevels[id]) || 0;
  }

  function getSpendableGold() {
    return Math.max(0, profile.totalGold - (profile.spentGold || 0));
  }

  function createMiner(index, pivotX, shirtColor, label, initDynamite = 1) {
    return {
      index,
      pivotX,
      shirtColor,
      label,
      mood: 'normal',
      moodTimer: 0,
      winchSfxTimer: 0,
      webbedTime: 0,
      earned: 0,
      combo: 0,
      maxCombo: 0,
      dynamite: initDynamite,
      hook: {
        angle: index === 0 ? -0.35 : 0.35,
        swingDir: index === 0 ? 1 : -1,
        swingSpeed: 1.85,
        length: BASE_ROPE_LEN,
        status: 'swinging',
        grabbedItem: null,
        assistTarget: null,
        assistedBy: null,
        hasWarped: false,
        portalWarp: null,
        extendSpeed: 500,
        baseRetractSpeed: 560,
        winchRot: 0,
      },
    };
  }

  const state = {
    mode: 'classic', // 'classic' | 'coop' | 'pk' | 'endless' | 'daily'
    phase: 'start',
    level: 1,
    score: 0,
    displayedScore: 0,
    target: 650,
    timeLeft: 60,
    levelElapsed: 0,
    levelEarned: 0,
    lastWholeSec: 60,
    maxCombo: 0,
    freezes: 0,
    freezeTime: 0,
    hitstopTime: 0,
    transitionTimer: 0,
    tutorialTip: '',
    customSeed: '',
    runTalents: [],
    startHighScore: 0,
    newRecordShown: false,
    pkFinaleSpawned: false,
    wasFever: false,
    wasUrgent: false,
    lastClearSummary: null,
    victoryShown: false,
    shakeTime: 0,
    shakeIntensity: 0,
    elapsed: 0,
    autoSaveTimer: 5,
    currentEvent: LEVEL_EVENTS[0],
    bounty: null,
    miners: [createMiner(0, W / 2, '#1565c0', '1P', 1)],
    buffs: {
      strength: false,
      clover: false,
      diamondPolish: false,
      rockBook: false,
      aimGuide: false,
      extraTime: false,
      magnet: false,
      turbo: false,
    },
    items: [],
    geysers: [],
    portals: [],
    particles: [],
    ripples: [],
    flyingCoins: [],
    popups: [],
    ambientParticles: [],
    lastTime: 0,
    soilSpecks: [],
    stars: [],
    clouds: [],
  };

  for (let i = 0; i < 26; i++) {
    state.ambientParticles.push({
      x: Math.random() * W,
      y: GROUND_Y + Math.random() * (H - GROUND_Y),
      r: 1.5 + Math.random() * 2.2,
      phase: Math.random() * 10,
      speed: 14 + Math.random() * 24,
    });
  }

  for (let i = 0; i < 160; i++) {
    state.soilSpecks.push({
      x: Math.random() * W,
      y: GROUND_Y + 12 + Math.random() * (H - GROUND_Y - 16),
      r: 1 + Math.random() * 3,
      alpha: 0.08 + Math.random() * 0.16,
      dark: Math.random() > 0.4,
    });
  }
  for (let i = 0; i < 36; i++) {
    state.stars.push({
      x: Math.random() * W,
      y: 8 + Math.random() * (GROUND_Y - 30),
      r: 0.8 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 4; i++) {
    state.clouds.push({
      x: Math.random() * W,
      y: 16 + Math.random() * 44,
      scale: 0.7 + Math.random() * 0.5,
      speed: 8 + Math.random() * 10,
    });
  }

  function isAnyFever() {
    return state.phase === 'playing' && state.miners.some((m) => m.combo >= 3);
  }

  function hasTalent(id) {
    return Array.isArray(state.runTalents) && state.runTalents.includes(id);
  }

  function isSkinUnlocked(skin) {
    if (!skin) return false;
    if (skin.unlockType === 'clear_12') {
      const c12 = profile.modeStars && profile.modeStars.classic && profile.modeStars.classic[12] > 0;
      const co12 = profile.modeStars && profile.modeStars.coop && profile.modeStars.coop[12] > 0;
      return Boolean(c12 || co12 || profile.bestLevel > 12);
    }
    if (skin.unlockType === 'ach') {
      return Boolean(profile.unlocked && profile.unlocked.includes(skin.unlockAch));
    }
    return profile.totalGold >= (skin.req || 0);
  }

  function getSkinLockReason(skin) {
    if (!skin) return '';
    return skin.unlockLabel || `需累计 $${skin.req}`;
  }

  function checkNewRecord() {
    if (state.mode === 'pk' || state.newRecordShown) return;
    if (state.startHighScore > 0 && state.score > state.startHighScore) {
      state.newRecordShown = true;
      sfx.achievement();
      if (recordBanner) {
        recordBanner.classList.remove('hidden');
        clearTimeout(recordBannerTimer);
        recordBannerTimer = setTimeout(() => {
          recordBanner.classList.add('hidden');
        }, 2800);
      }
      addPopup(W / 2, GROUND_Y + 42, '🏆 刷新历史最高纪录！', '#ffd700');
    }
  }

  function getBgmState() {
    return {
      phase: state.phase,
      level: state.level,
      mode: state.mode,
      isFever: isAnyFever(),
      isUrgent: state.phase === 'playing' && state.timeLeft <= 10 && state.freezeTime <= 0,
    };
  }

  function formatUpdatedTime(ts) {
    if (!ts) return '尚未游玩';
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function renderSaveSlots() {
    const slots = Storage.listSlots();
    saveSlotsGrid.innerHTML = '';

    slots.forEach((info, idx) => {
      const card = document.createElement('div');
      card.className = `save-slot-card ${info.exists ? '' : 'empty-slot'}`;

      if (!info.exists) {
        card.innerHTML = `
          <div class="empty-slot-icon">➕</div>
          <div class="empty-slot-title">存档位 ${idx + 1}（空）</div>
          <div class="empty-slot-sub">点击创建全新独立存档</div>
          <div class="slot-btn-group">
            <button class="primary-btn slot-enter-btn" data-act="create">🆕 新建并进入</button>
            <button class="slot-mini-btn" data-act="import">📥 导入备份</button>
          </div>
        `;
        card.querySelectorAll('button').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (btn.dataset.act === 'create') selectSaveSlot(info.slotId);
            else if (btn.dataset.act === 'import') openSaveTransfer('import', info.slotId);
          });
        });
      } else {
        const isDeleting = slotDeleteConfirmId === info.slotId;
        const isRenaming = renamingSlotId === info.slotId;
        card.innerHTML = `
          <div class="slot-head">
            <div class="slot-portrait-wrap">
              <canvas width="64" height="64"></canvas>
            </div>
            <div class="slot-title-area">
              <div class="slot-index-tag">槽位 #${idx + 1}</div>
              ${isRenaming
                ? `<input type="text" class="slot-rename-input" maxlength="14" value="${info.slotName.replace(/"/g, '&quot;')}" />`
                : `<div class="slot-name-row"><span class="slot-name-text">${info.slotName}</span></div>`
              }
            </div>
          </div>
          <div class="slot-stats-grid">
            <div class="slot-stat-item"><span>累计</span><strong>$${info.totalGold}</strong></div>
            <div class="slot-stat-item"><span>最高</span><strong>$${info.highScore}</strong></div>
            <div class="slot-stat-item"><span>单人</span><strong>${info.clearedClassic}/12</strong></div>
            <div class="slot-stat-item"><span>双人</span><strong>${info.clearedCoop}/12</strong></div>
            <div class="slot-stat-item"><span>成就</span><strong>${info.achCount}/12</strong></div>
            <div class="slot-stat-item"><span>续玩</span><strong>${info.activeRunsCount}份</strong></div>
          </div>
          <div class="slot-updated-at">上次保存：${formatUpdatedTime(info.updatedAt)}</div>
          <div class="slot-btn-group">
            ${info.latestRun ? `<button class="slot-quick-resume-btn" data-act="quick_resume">⚡ 续玩：${({ classic: '单人', coop: '双人', pk: 'PK', endless: '狂潮', daily: '每日' }[info.latestRun.mode] || '单人')} 第${info.latestRun.level}关 ($${info.latestRun.score})</button>` : ''}
            <button class="primary-btn slot-enter-btn" data-act="enter">${isRenaming ? '💾 保存名称并进入' : '▶ 进入存档'}</button>
            <div class="slot-mini-actions">
              <button class="slot-mini-btn" data-act="rename">${isRenaming ? '✓ 确认' : '✏️ 改名'}</button>
              <button class="slot-mini-btn" data-act="export">📤 导出</button>
              <button class="slot-mini-btn danger" data-act="delete">${isDeleting ? '⚠️ 确认' : '🗑️ 删除'}</button>
            </div>
          </div>
        `;

        const portraitCanvas = card.querySelector('canvas');
        if (portraitCanvas && portraitCanvas.getContext) {
          setupHiDPICanvas(portraitCanvas, 64, 64);
          Renderer.renderMiniMinerPortrait(portraitCanvas.getContext('2d'), 64, 64, info.profile, state.elapsed, currentDPR, false);
        }

        const renameInput = isRenaming ? card.querySelector('input') : null;
        const commitRename = () => {
          if (renameInput) {
            Storage.renameSlot(info.slotId, renameInput.value);
          }
          renamingSlotId = null;
        };

        card.querySelectorAll('button').forEach((btn) => {
          btn.addEventListener('click', () => {
            const act = btn.dataset.act;
            if (act === 'enter') {
              if (isRenaming) commitRename();
              selectSaveSlot(info.slotId);
            } else if (act === 'quick_resume' && info.latestRun) {
              selectSaveSlot(info.slotId);
              state.mode = info.latestRun.mode;
              document.querySelectorAll('.mode-btn').forEach((b) => {
                b.classList.toggle('active', b.dataset.mode === state.mode);
              });
              setupMinersForMode();
              resumeSavedRun();
            } else if (act === 'rename') {
              if (isRenaming) {
                commitRename();
                renderSaveSlots();
              } else {
                renamingSlotId = info.slotId;
                renderSaveSlots();
              }
            } else if (act === 'export') {
              openSaveTransfer('export', info.slotId);
            } else if (act === 'delete') {
              if (slotDeleteConfirmId !== info.slotId) {
                slotDeleteConfirmId = info.slotId;
                clearTimeout(slotDeleteTimer);
                slotDeleteTimer = setTimeout(() => {
                  slotDeleteConfirmId = null;
                  renderSaveSlots();
                }, 3000);
                renderSaveSlots();
                return;
              }
              clearTimeout(slotDeleteTimer);
              slotDeleteConfirmId = null;
              Storage.deleteSlot(info.slotId);
              renderSaveSlots();
            }
          });
        });
      }

      saveSlotsGrid.appendChild(card);
    });
  }

  function openSaveSelectScreen() {
    state.phase = 'start';
    sfx.stopBGM();
    hideAllOverlays();
    gameWrapper.classList.add('at-title');
    renamingSlotId = null;
    slotDeleteConfirmId = null;
    renderSaveSlots();
    saveSelectOverlay.classList.remove('hidden');
  }

  function selectSaveSlot(slotId) {
    activeSlotId = slotId;
    profile = Storage.loadSlot(slotId);
    skinPreviewOverride = { hat: null, claw: null };
    applySettingsToUI();
    setupMinersForMode();
    hideAllOverlays();
    gameWrapper.classList.add('at-title');
    startOverlay.classList.remove('hidden');
    persistProfile();
    updateBuffsBar();
    updateTouchControls();
    forceUpdateHUD();
  }

  function refreshExportContent() {
    const targetProf = transferTargetSlotId === activeSlotId ? profile : Storage.loadSlot(transferTargetSlotId);
    if (transferFormat === 'code') {
      saveTransferText.value = Storage.exportSlotCode(targetProf);
      saveTransferDesc.textContent = '已生成紧凑继承码（GM3:...），可直接复制或下载为 .gmsave 备份文件';
      toggleTransferFormatBtn.textContent = '🔄 格式：继承码';
      downloadSaveJsonBtn.textContent = '💾 下载 .gmsave';
    } else {
      saveTransferText.value = Storage.exportSlotJson(targetProf);
      saveTransferDesc.textContent = '已切换为标准 JSON 明文格式，也可下载为 .json 文件';
      toggleTransferFormatBtn.textContent = '🔄 格式：JSON';
      downloadSaveJsonBtn.textContent = '💾 下载 .json';
    }
  }

  function openSaveTransfer(mode, targetSlotId = activeSlotId) {
    transferMode = mode;
    transferTargetSlotId = targetSlotId;
    saveTransferStatus.textContent = '';
    saveTransferStatus.classList.remove('error');

    if (mode === 'export') {
      const targetProf = targetSlotId === activeSlotId ? profile : Storage.loadSlot(targetSlotId);
      saveTransferTitle.textContent = `📤 导出「${targetProf.slotName}」备份`;
      refreshExportContent();
      toggleTransferFormatBtn.classList.remove('hidden');
      copySaveJsonBtn.classList.remove('hidden');
      downloadSaveJsonBtn.classList.remove('hidden');
      pickImportFileBtn.classList.add('hidden');
      confirmImportSaveBtn.classList.add('hidden');
    } else {
      const slotName = Storage.defaultSlotName(targetSlotId);
      saveTransferTitle.textContent = `📥 导入备份至「${slotName}」`;
      saveTransferDesc.textContent = '粘贴 GM3: 继承码 / JSON 内容，或选择本地 .gmsave / .json 文件覆盖导入';
      saveTransferText.value = '';
      toggleTransferFormatBtn.classList.add('hidden');
      copySaveJsonBtn.classList.add('hidden');
      downloadSaveJsonBtn.classList.add('hidden');
      pickImportFileBtn.classList.remove('hidden');
      confirmImportSaveBtn.classList.remove('hidden');
    }
    saveTransferOverlay.classList.remove('hidden');
  }

  function updateControlsHint() {
    const kb = profile.keyBindings || DEFAULT_KEY_BINDINGS;
    controlsGuideText.textContent = `操作：空格/${formatKeyCode(kb.p1Hook)}/点击 发射 · ${formatKeyCode(kb.p1Bomb)} 炸药 · ${formatKeyCode(kb.freeze)} 冻结 · 双人 1P[${formatKeyCode(kb.p1Hook)}/${formatKeyCode(kb.p1Bomb)}] 2P[${formatKeyCode(kb.p2Hook)}/${formatKeyCode(kb.p2Bomb)}] · ${formatKeyCode(kb.pause)} 暂停`;
  }

  function persistProfile() {
    Storage.saveSlot(activeSlotId, profile);
    highScoreDisplay.textContent = `$${profile.highScore}`;
    totalGoldDisplay.textContent = `$${profile.totalGold}`;
    achCountDisplay.textContent = `${profile.unlocked.length}/${ACHIEVEMENTS.length}`;
    if (activeSlotLabel) activeSlotLabel.textContent = profile.slotName || Storage.defaultSlotName(activeSlotId);
    updateControlsHint();
    updateContinueButton();
  }

  function updateContinueButton() {
    const savedRuns = profile.savedRuns || {};
    saveTagClassic.classList.toggle('hidden', !savedRuns.classic);
    saveTagCoop.classList.toggle('hidden', !savedRuns.coop);
    saveTagPk.classList.toggle('hidden', !savedRuns.pk);
    saveTagEndless.classList.toggle('hidden', !savedRuns.endless);
    saveTagDaily.classList.toggle('hidden', !savedRuns.daily);

    const todayKey = getTodayDateKey();
    const todayBest = (profile.dailyRecords && profile.dailyRecords[todayKey]) || 0;
    dailyBestTag.textContent = todayBest > 0
      ? `${todayKey} · 今日最佳 $${todayBest}`
      : `${todayKey} · 固定种子矿洞 90s！`;

    const run = savedRuns[state.mode];
    if (run) {
      continueSaveBtn.classList.remove('hidden');
      startBtn.textContent = '🆕 开始新游戏';
      const modeNames = { classic: '单人闯关', coop: '双人合作', pk: '双人PK', endless: '淘金狂潮', daily: '每日挑战' };
      const modeLabel = modeNames[run.mode] || '单人闯关';
      if (run.savedAt === 'shop') {
        continueSaveMeta.textContent = `${modeLabel} · 第 ${run.level} 关商店 · $${run.score}`;
      } else {
        const unit = run.mode === 'endless' ? '波' : (run.mode === 'daily' ? '挑战' : '关');
        continueSaveMeta.textContent = `${modeLabel} · 第 ${run.level} ${unit} · ${Math.max(0, Math.ceil(run.timeLeft || 0))}s · $${run.score}`;
      }
    } else {
      continueSaveBtn.classList.add('hidden');
      startBtn.textContent = '▶ 开始游戏';
    }
  }

  function clearSavedRun(mode = state.mode) {
    if (!profile.savedRuns) profile.savedRuns = {};
    profile.savedRuns[mode] = null;
    persistProfile();
  }

  function captureFlatSnapshot(stage) {
    const snap = {
      savedAt: stage,
      mode: state.mode,
      level: state.level,
      score: state.score,
      target: state.target,
      timeLeft: state.timeLeft,
      levelElapsed: state.levelElapsed,
      levelEarned: state.levelEarned,
      maxCombo: state.maxCombo,
      freezes: state.freezes,
      freezeTime: state.freezeTime,
      victoryShown: state.victoryShown,
      customSeed: state.customSeed || '',
      runTalents: [...(state.runTalents || [])],
      buffs: { ...state.buffs },
      bounty: state.bounty ? { ...state.bounty } : null,
      miners: state.miners.map((m) => ({
        dynamite: m.dynamite,
        earned: m.earned,
        combo: m.combo,
        maxCombo: m.maxCombo,
        webbedTime: m.webbedTime,
        hook: {
          angle: m.hook.angle,
          swingDir: m.hook.swingDir,
          length: m.hook.length,
          status: m.hook.status,
          winchRot: m.hook.winchRot,
          hasWarped: Boolean(m.hook.hasWarped),
          portalWarp: m.hook.portalWarp ? { ...m.hook.portalWarp } : null,
          grabbedItem: m.hook.grabbedItem ? { ...m.hook.grabbedItem } : null,
        },
      })),
    };

    if (stage === 'shop') {
      snap.shopStock = currentShopStock.map(({ id, originalPrice, price, isDiscount, bought }) => ({
        id,
        originalPrice,
        price,
        isDiscount,
        bought,
      }));
    } else {
      snap.eventId = state.currentEvent ? state.currentEvent.id : 'normal';
      snap.geysers = state.geysers.map((g) => ({ ...g }));
      snap.portals = state.portals.map((p) => ({ ...p }));
      snap.items = state.items.map((it) => ({ ...it }));
    }
    return snap;
  }

  function saveCurrentRun(stage) {
    if (!profile.savedRuns) profile.savedRuns = {};
    const snapshot = captureFlatSnapshot(stage);
    // Persist the true start-of-level snapshot reference (already flat & never mutated)
    if (stage === 'playing' && levelStartSnapshot) {
      snapshot.levelStartSnapshot = levelStartSnapshot;
    }
    profile.savedRuns[state.mode] = snapshot;
    persistProfile();
  }

  function resumeSavedRun() {
    const run = profile.savedRuns && profile.savedRuns[state.mode];
    if (!run) return;
    sfx.init();

    state.mode = run.mode || state.mode;
    document.querySelectorAll('.mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === state.mode);
    });

    setupMinersForMode();
    if (Array.isArray(run.miners)) {
      state.miners.forEach((m, idx) => {
        const sm = run.miners[idx];
        if (!sm) return;
        m.dynamite = typeof sm.dynamite === 'number' ? sm.dynamite : m.dynamite;
        m.earned = sm.earned || 0;
        m.combo = sm.combo || 0;
        m.maxCombo = sm.maxCombo || 0;
        m.webbedTime = sm.webbedTime || 0;
      });
    }

    state.level = run.level || 1;
    state.score = run.score || 0;
    state.displayedScore = state.score;
    state.target = run.target || getTargetForLevel(state.level, state.mode);
    state.levelElapsed = run.levelElapsed || 0;
    state.levelEarned = run.levelEarned || 0;
    state.maxCombo = run.maxCombo || 0;
    state.freezes = run.freezes || 0;
    state.freezeTime = run.freezeTime || 0;
    state.bounty = run.bounty ? { ...run.bounty } : null;
    state.wasFever = false;
    state.victoryShown = Boolean(run.victoryShown);
    state.customSeed = run.customSeed || '';
    state.runTalents = Array.isArray(run.runTalents) ? [...run.runTalents] : [];
    state.startHighScore = profile.highScore || 0;
    state.newRecordShown = state.score > state.startHighScore;
    state.tutorialTip = '';
    state.transitionTimer = 0;
    state.buffs = {
      strength: false,
      clover: false,
      diamondPolish: false,
      rockBook: false,
      aimGuide: false,
      extraTime: false,
      magnet: false,
      turbo: false,
      ...(run.buffs || {}),
    };

    if (run.savedAt === 'shop') {
      const hydrated = (run.shopStock || [])
        .map((entry) => {
          const cat = SHOP_CATALOG.find((c) => c.id === entry.id);
          if (!cat) return null;
          return {
            ...cat,
            originalPrice: entry.originalPrice,
            price: entry.price,
            isDiscount: entry.isDiscount,
            bought: Boolean(entry.bought),
          };
        })
        .filter(Boolean);
      if (hydrated.length > 0) currentShopStock = hydrated;
      else rollShopStock();

      state.phase = 'shop';
      gameWrapper.classList.remove('at-title');
      hideAllOverlays();
      clearedLevelNum.textContent = state.level;
      nextLevelNum.textContent = state.level + 1;
      nextTargetPreview.textContent = `$${getTargetForLevel(state.level + 1, state.mode)}`;
      shopkeeperPortrait.innerHTML = SHOPKEEPER_SVG;
      shopkeeperQuote.textContent = '“欢迎回来！上次留下的货物还给你摆在货架上呢！”';
      renderShop();
      shopOverlay.classList.remove('hidden');
      updateBuffsBar();
      updateTouchControls();
      forceUpdateHUD();
    } else {
      state.timeLeft = typeof run.timeLeft === 'number' ? run.timeLeft : 60;
      state.lastWholeSec = Math.ceil(state.timeLeft);
      state.currentEvent = LEVEL_EVENTS.find((e) => e.id === run.eventId) || LEVEL_EVENTS[0];
      state.geysers = (run.geysers || []).map((g) => ({ ...g }));
      state.portals = (run.portals || []).map((p) => ({ ...p }));
      state.items = (run.items || []).map((it) => ({ ...it }));
      state.particles = [];
      state.ripples = [];
      state.flyingCoins = [];
      state.popups = [];

      state.miners.forEach((m, idx) => {
        const sm = Array.isArray(run.miners) ? run.miners[idx] : null;
        if (sm && sm.hook) {
          m.hook.angle = sm.hook.angle;
          m.hook.swingDir = sm.hook.swingDir;
          m.hook.length = sm.hook.length;
          m.hook.status = sm.hook.status;
          m.hook.winchRot = sm.hook.winchRot || 0;
          m.hook.hasWarped = Boolean(sm.hook.hasWarped);
          m.hook.portalWarp = sm.hook.portalWarp ? { ...sm.hook.portalWarp } : null;
          m.hook.grabbedItem = sm.hook.grabbedItem ? { ...sm.hook.grabbedItem } : null;
        }
        m.mood = (m.hook.grabbedItem && m.hook.grabbedItem.weight >= 4) ? 'pulling' : 'normal';
        m.moodTimer = 0;
      });

      levelStartSnapshot = run.levelStartSnapshot
        ? JSON.parse(JSON.stringify(run.levelStartSnapshot))
        : captureFlatSnapshot('playing');

      state.phase = 'playing';
      gameWrapper.classList.remove('at-title');
      hideAllOverlays();
      updateBuffsBar();
      updateTouchControls();
      forceUpdateHUD();
      sfx.startBGM(getBgmState);
      addPopup(W / 2, H / 2 - 30, '📂 已恢复上次进度!', '#81c784');
    }
  }

  function recordLeaderboard(mode, score, level) {
    if (score <= 0 || mode === 'pk') return;
    const modeNames = { classic: '单人闯关', coop: '双人合作', endless: '淘金狂潮', daily: '每日挑战' };
    const now = new Date();
    const dateStr = `${now.getMonth() + 1}/${now.getDate()}`;
    profile.leaderboard.push({ mode: modeNames[mode] || mode, score, level, date: dateStr });
    profile.leaderboard.sort((a, b) => b.score - a.score);
    profile.leaderboard = profile.leaderboard.slice(0, 5);
    persistProfile();
  }

  function showNextToast() {
    if (toastActive || toastQueue.length === 0) return;
    toastActive = true;
    const ach = toastQueue.shift();
    toastTitle.textContent = `🏆 解锁成就：${ach.title}`;
    toastDesc.textContent = ach.desc;
    achievementToast.classList.remove('hidden');
    sfx.achievement();

    setTimeout(() => {
      achievementToast.classList.add('hidden');
      toastActive = false;
      showNextToast();
    }, 2800);
  }

  function unlockAchievement(id) {
    if (profile.unlocked.includes(id)) return;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    profile.unlocked.push(id);
    persistProfile();
    toastQueue.push(ach);
    showNextToast();
  }

  // Modal Renderers
  function renderGuide() {
    guideGrid.innerHTML = '';
    Object.entries(ITEM_TYPES).forEach(([key, item]) => {
      const card = document.createElement('div');
      card.className = 'guide-item';
      const valText = item.value > 0
        ? `$${item.value}`
        : (key === 'hard_rock' ? '敲碎出宝' : (key === 'bat' ? '-$80' : (key === 'spider' ? '减速2.2s' : '随机奖励')));
      card.innerHTML = `
        <div class="guide-item-canvas-wrap">
          <canvas width="44" height="44"></canvas>
        </div>
        <div class="guide-item-body">
          <div class="guide-item-head">
            <span>${item.label}</span>
            <span>${valText}</span>
          </div>
          <div class="guide-item-meta">重量等级：${item.weight}</div>
          <div class="guide-item-desc">${item.desc}</div>
        </div>
      `;
      Renderer.drawItemIconToCanvas(card.querySelector('canvas'), key, item);
      guideGrid.appendChild(card);
    });
  }

  function renderTitleMascotFrame() {
    if (!titleMascotCtx || !titleMascotCanvas) return;
    Renderer.renderMiniMinerPortrait(titleMascotCtx, 96, 90, profile, state.elapsed, currentDPR, false);
  }

  function renderSkinPreviewFrame() {
    if (!skinPreviewCtx || !skinPreviewCanvas) return;
    Renderer.renderSkinPreview(
      skinPreviewCtx,
      240,
      190,
      skinEditSlot,
      profile,
      state.elapsed,
      PREVIEW_MODES[skinPreviewModeIdx].id,
      currentDPR,
      (skinPreviewOverride.hat || skinPreviewOverride.claw) ? skinPreviewOverride : null
    );
  }

  function renderSkinsWorkshop() {
    skinsTotalGold.textContent = `$${profile.totalGold}`;
    skinTabP1.classList.toggle('active', skinEditSlot === 'p1');
    skinTabP2.classList.toggle('active', skinEditSlot === 'p2');
    const slotSkins = profile.equippedSkins[skinEditSlot] || { hat: 'classic', claw: 'steel' };

    const shownHatId = skinPreviewOverride.hat || slotSkins.hat;
    const shownClawId = skinPreviewOverride.claw || slotSkins.claw;
    const hatObj = HAT_SKINS.find((s) => s.id === shownHatId) || HAT_SKINS[0];
    const clawObj = CLAW_SKINS.find((s) => s.id === shownClawId) || CLAW_SKINS[0];
    const hatLocked = !isSkinUnlocked(hatObj);
    const clawLocked = !isSkinUnlocked(clawObj);

    skinPreviewBadge.textContent = (hatLocked || clawLocked)
      ? `${skinEditSlot === 'p2' ? '🔴 2P' : '🔵 1P'} 试穿中`
      : (skinEditSlot === 'p2' ? '🔴 2P 实时预览' : '🔵 1P 实时预览');
    previewHatName.textContent = `${hatObj.icon} ${hatObj.name}${hatLocked ? ' (试穿)' : ''}`;
    previewHatDesc.textContent = hatObj.desc || '';
    previewClawName.textContent = `${clawObj.icon} ${clawObj.name}${clawLocked ? ' (试穿)' : ''}`;
    previewClawDesc.textContent = clawObj.desc || '';
    previewActionBtn.textContent = PREVIEW_MODES[skinPreviewModeIdx].label;

    if (skinPreviewLockNote) {
      if (hatLocked || clawLocked) {
        const reason = hatLocked ? getSkinLockReason(hatObj) : getSkinLockReason(clawObj);
        skinPreviewLockNote.textContent = `🔒 试穿预览（${reason}）`;
        skinPreviewLockNote.classList.remove('hidden');
      } else {
        skinPreviewLockNote.classList.add('hidden');
      }
    }

    const renderGroup = (container, list, slotKey) => {
      container.innerHTML = '';
      list.forEach((skin) => {
        const unlocked = isSkinUnlocked(skin);
        const equipped = slotSkins[slotKey] === skin.id;
        const previewing = skinPreviewOverride[slotKey] === skin.id && !unlocked;
        const lockLabel = getSkinLockReason(skin);
        const swatchBg = slotKey === 'hat'
          ? `linear-gradient(90deg, ${skin.hatColor}, ${skin.outfitColor || (skinEditSlot === 'p2' ? '#c62828' : '#1565c0')}, ${skin.accentColor || skin.lampColor})`
          : `linear-gradient(90deg, ${skin.ropeColor}, ${skin.clawColor}, ${skin.hubColor || skin.ropeAccent})`;
        const btn = document.createElement('button');
        btn.className = `skin-card ${equipped ? 'equipped' : ''} ${unlocked ? '' : 'locked'} ${previewing ? 'previewing' : ''}`;
        btn.disabled = false;
        btn.innerHTML = `
          <div class="skin-icon">${skin.icon}</div>
          <div class="skin-swatch-bar" style="background: ${swatchBg}"></div>
          <div class="skin-name">${skin.name}</div>
          <div class="skin-status">${equipped ? '✓ 已穿戴' : (unlocked ? '点击穿戴' : (previewing ? '👁️ 试穿中' : `🔒 ${lockLabel}`))}</div>
        `;
        btn.addEventListener('click', () => {
          if (unlocked) {
            if (!profile.equippedSkins[skinEditSlot]) {
              profile.equippedSkins[skinEditSlot] = { hat: 'classic', claw: 'steel' };
            }
            profile.equippedSkins[skinEditSlot][slotKey] = skin.id;
            skinPreviewOverride[slotKey] = null;
            persistProfile();
            sfx.collect(false);
          } else {
            skinPreviewOverride[slotKey] = skin.id;
            sfx.shoot();
          }
          renderSkinsWorkshop();
        });
        container.appendChild(btn);
      });
    };
    renderGroup(hatSkinsGrid, HAT_SKINS, 'hat');
    renderGroup(clawSkinsGrid, CLAW_SKINS, 'claw');
    renderSkinPreviewFrame();
  }

  function renderTechTree() {
    const avail = getSpendableGold();
    techAvailableGold.textContent = `$${avail}`;
    techGrid.innerHTML = '';

    TECH_UPGRADES.forEach((tech) => {
      const lvl = getTechLevel(tech.id);
      const isMax = lvl >= tech.maxLevel;
      const cost = tech.baseCost + lvl * tech.stepCost;
      const canBuy = !isMax && avail >= cost;

      const card = document.createElement('div');
      card.className = 'tech-card';
      const pipsHtml = Array.from({ length: tech.maxLevel }, (_, i) =>
        `<span class="tech-pip ${i < lvl ? 'filled' : ''}"></span>`
      ).join('');

      card.innerHTML = `
        <div class="tech-card-head">
          <span>${tech.icon} ${tech.name}</span>
          <span>Lv.${lvl}/${tech.maxLevel}</span>
        </div>
        <div class="tech-card-desc">${tech.desc}</div>
        <div class="tech-pips">${pipsHtml}</div>
        <button class="shop-buy-btn" ${canBuy ? '' : 'disabled'}>
          ${isMax ? '已满级 ✓' : `升级 $${cost}`}
        </button>
      `;

      card.querySelector('button').addEventListener('click', () => {
        if (!isMax && getSpendableGold() >= cost) {
          profile.spentGold = (profile.spentGold || 0) + cost;
          profile.techLevels[tech.id] = lvl + 1;
          sfx.upgrade();
          persistProfile();
          renderTechTree();
        }
      });

      techGrid.appendChild(card);
    });
  }

  const KEY_ACTION_LABELS = [
    { key: 'p1Hook', label: '1P / 单人 发射钩爪' },
    { key: 'p1Bomb', label: '1P / 单人 使用炸药' },
    { key: 'p2Hook', label: '2P 发射钩爪' },
    { key: 'p2Bomb', label: '2P 使用炸药' },
    { key: 'freeze', label: '时间冻结技能' },
    { key: 'pause', label: '暂停 / 继续游戏' },
  ];

  function renderKeyBindings() {
    const kb = profile.keyBindings || DEFAULT_KEY_BINDINGS;
    keysList.innerHTML = '';
    KEY_ACTION_LABELS.forEach(({ key, label }) => {
      const row = document.createElement('div');
      row.className = 'key-row';
      const isListening = listeningKeyAction === key;
      row.innerHTML = `
        <span>${label}</span>
        <button class="key-bind-btn ${isListening ? 'listening' : ''}">
          ${isListening ? '请按键...' : formatKeyCode(kb[key])}
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        listeningKeyAction = isListening ? null : key;
        renderKeyBindings();
      });
      keysList.appendChild(row);
    });
  }

  function renderAchievements() {
    careerStatsBar.innerHTML = `
      <div class="stat-box"><span>累计淘金</span><strong>$${profile.totalGold}</strong></div>
      <div class="stat-box"><span>游玩局数</span><strong>${profile.gamesPlayed}</strong></div>
      <div class="stat-box"><span>最高关卡</span><strong>第 ${profile.bestLevel} 关</strong></div>
      <div class="stat-box"><span>最高连击</span><strong>x${profile.bestCombo}</strong></div>
    `;

    const pks = profile.pkStats || { p1Wins: 0, p2Wins: 0, draws: 0 };
    pkStatsBar.innerHTML = `⚔️ 双人 PK 战绩：1P 胜 <strong>${pks.p1Wins}</strong> 场 · 2P 胜 <strong>${pks.p2Wins}</strong> 场 · 平局 <strong>${pks.draws}</strong> 场 · 已完成悬赏 <strong>${profile.bountiesCompleted || 0}</strong> 次`;

    if (profile.leaderboard.length === 0) {
      leaderboardList.innerHTML = '<div class="lb-row"><span>暂无记录，快去完成一局游戏吧！</span></div>';
    } else {
      leaderboardList.innerHTML = profile.leaderboard
        .map((entry, idx) => `
          <div class="lb-row">
            <span>#${idx + 1} · ${entry.mode}（第 ${entry.level} 关 · ${entry.date}）</span>
            <strong>$${entry.score}</strong>
          </div>
        `)
        .join('');
    }

    achievementsGrid.innerHTML = '';
    ACHIEVEMENTS.forEach((ach) => {
      const isUnlocked = profile.unlocked.includes(ach.id);
      const card = document.createElement('div');
      card.className = `ach-card ${isUnlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="ach-icon">${isUnlocked ? ach.icon : '🔒'}</div>
        <div class="ach-info">
          <strong>${ach.title}</strong>
          <span>${ach.desc}</span>
        </div>
      `;
      achievementsGrid.appendChild(card);
    });
  }

  function isLevelUnlocked(mode, lvl) {
    if (lvl <= 1) return true;
    const starsMap = (profile.modeStars && profile.modeStars[mode]) || {};
    return (starsMap[lvl - 1] || 0) > 0;
  }

  function renderLevelSelect() {
    tabClassicBtn.classList.toggle('active', levelSelectTab === 'classic');
    tabCoopBtn.classList.toggle('active', levelSelectTab === 'coop');

    const starsMap = (profile.modeStars && profile.modeStars[levelSelectTab]) || {};
    const cleared12 = (starsMap[12] || 0) > 0;
    if (cleared12 || profile.bestLevel > 12) {
      abyssRecordBanner.classList.remove('hidden');
      abyssBestLevel.textContent = Math.max(13, profile.bestLevel);
      enterAbyssBtn.classList.toggle('hidden', !cleared12);
    } else {
      abyssRecordBanner.classList.add('hidden');
    }

    const clearedCount = LEVEL_CATALOG.filter((l) => (starsMap[l.level] || 0) > 0).length;
    levelProgressText.textContent = `${clearedCount}/${LEVEL_CATALOG.length}`;

    levelGrid.innerHTML = '';
    LEVEL_CATALOG.forEach((lvlInfo) => {
      const unlocked = isLevelUnlocked(levelSelectTab, lvlInfo.level);
      const target = getTargetForLevel(lvlInfo.level, levelSelectTab);
      const thresholds = getStarThresholds(target);
      const startGold = lvlInfo.level === 1 ? 0 : getTargetForLevel(lvlInfo.level - 1, levelSelectTab);
      const stars = starsMap[lvlInfo.level] || 0;
      const starStr = unlocked
        ? (stars > 0 ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆')
        : '🔒';

      const node = document.createElement('button');
      node.className = `level-node ${lvlInfo.biomeClass} ${unlocked ? '' : 'locked'}`;
      node.disabled = !unlocked;
      node.innerHTML = `
        <div class="level-node-top">
          <span class="level-num">${lvlInfo.biomeIcon} 第 ${lvlInfo.level} 关</span>
          <span class="level-stars">${starStr}</span>
        </div>
        <div class="level-name">${lvlInfo.name}</div>
        <div class="level-meta">
          ${unlocked
            ? `初始 $${startGold} · 目标 <strong>$${target}</strong><br/>${lvlInfo.desc}`
            : `<span class="level-lock-tag">需先通过第 ${lvlInfo.level - 1} 关</span><br/>目标 $${target}`
          }
        </div>
        ${unlocked ? `<div class="level-stars-guide">2★ $${thresholds.s2} · 3★ $${thresholds.s3}</div>` : ''}
      `;
      if (unlocked) {
        node.addEventListener('click', () => startFromLevel(lvlInfo.level, levelSelectTab));
      }
      levelGrid.appendChild(node);
    });
  }

  // World & Item Generation (supports optional seeded RNG for Daily Challenge)
  function rollLevelEvent(lvl, rng = Math.random) {
    if (lvl === 1) return LEVEL_EVENTS[0];
    const pool = LEVEL_EVENTS.slice(1);
    return rng() < 0.72 ? pool[Math.floor(rng() * pool.length)] : LEVEL_EVENTS[0];
  }

  function rollBounty(rng = Math.random) {
    if (state.mode === 'pk') return null;
    const tpl = BOUNTY_TEMPLATES[Math.floor(rng() * BOUNTY_TEMPLATES.length)];
    return { ...tpl, progress: 0, done: false };
  }

  function createItemObj(type, x, y, customProps = {}, rng = Math.random) {
    const def = ITEM_TYPES[type];
    let vx = 0;
    let vy = 0;
    if (type === 'mole') vx = rng() > 0.5 ? 78 : -78;
    if (type === 'piggy') vx = rng() > 0.5 ? 105 : -105;
    if (type === 'minecart') vx = rng() > 0.5 ? 92 : -92;
    if (type === 'bat') vx = rng() > 0.5 ? 112 : -112;
    if (type === 'spider') vy = rng() > 0.5 ? 48 : -48;

    return {
      id: Math.random().toString(36).slice(2),
      type,
      x,
      y,
      baseY: y,
      radius: def.radius,
      weight: def.weight,
      value: def.value,
      color: def.color,
      valuable: def.valuable,
      rot: rng() * Math.PI * 2,
      vx,
      vy,
      sparkleOffset: rng() * Math.PI * 2,
      ...(type === 'boss_crystal' ? { hp: 3, maxHp: 3, shieldCount: 0, shieldAngle: 0, shieldSpeed: 1.45 } : {}),
      ...customProps,
    };
  }

  function generateGeysers(lvl, rng = Math.random) {
    const geysers = [];
    const count = lvl >= 2 ? (lvl >= 7 ? 2 : 1) : 0;
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? (240 + rng() * 420) : (i === 0 ? 180 + rng() * 180 : 540 + rng() * 180);
      geysers.push({ x, width: 54 });
    }
    return geysers;
  }

  function generatePortals(lvl, mode, rng = Math.random) {
    if (lvl < 4 && mode !== 'pk' && mode !== 'daily' && !(mode === 'endless' && lvl >= 2)) return [];
    const ax = 150 + rng() * 140;
    const ay = 225 + rng() * 80;
    const bx = 610 + rng() * 140;
    const by = 225 + rng() * 80;
    return [{ ax, ay, bx, by, r: 22 }];
  }

  function overlapsAnyPortal(x, y, radius, portals) {
    for (const p of portals) {
      if (Math.hypot(x - p.ax, y - p.ay) < radius + p.r + 18) return true;
      if (Math.hypot(x - p.bx, y - p.by) < radius + p.r + 18) return true;
    }
    return false;
  }

  function generateLevelItems(lvl, evt, portals = [], rng = Math.random) {
    const items = [];
    const minY = GROUND_Y + 75;
    const maxY = H - 42;

    const placeExact = (type, x, y, customProps = {}) => {
      const def = ITEM_TYPES[type];
      if (overlapsAnyPortal(x, y, def.radius, portals)) return false;
      for (const existing of items) {
        if (Math.hypot(existing.x - x, existing.y - y) < existing.radius + def.radius + 6) return false;
      }
      items.push(createItemObj(type, x, y, customProps, rng));
      return true;
    };

    const addItem = (type, customProps = {}) => {
      const def = ITEM_TYPES[type];
      for (let attempt = 0; attempt < 70; attempt++) {
        const x = 46 + rng() * (W - 92);
        const deepTypes = ['gold_large', 'diamond', 'chest', 'crown', 'boss_crystal'];
        const depthBias = deepTypes.includes(type) ? (type === 'crown' || type === 'boss_crystal' ? 0.5 : 0.28) : 0;
        const y = customProps.y !== undefined
          ? customProps.y
          : minY + (depthBias + rng() * (1 - depthBias)) * (maxY - minY);

        if (overlapsAnyPortal(x, y, def.radius, portals)) continue;

        let overlaps = false;
        for (const existing of items) {
          if (Math.hypot(existing.x - x, existing.y - y) < existing.radius + def.radius + 11) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) {
          items.push(createItemObj(type, x, y, customProps, rng));
          return true;
        }
      }
      return false;
    };

    if (state.mode === 'daily') {
      placeExact('boss_crystal', 450, 450);
      placeExact('crown', 235, 495);
      placeExact('chest', 665, 495);
    } else if (lvl === 2) {
      placeExact('diamond', 450, 420);
      placeExact('rock_small', 390, 385);
      placeExact('rock_small', 450, 360);
      placeExact('rock_small', 510, 385);
    } else if (lvl === 3) {
      placeExact('tnt', 370, 355);
      placeExact('tnt', 440, 355);
      placeExact('hard_rock', 405, 425);
      placeExact('gold_large', 520, 455);
    } else if (lvl === 4) {
      placeExact('boss_crystal', 450, 440);
      placeExact('gold_large', 210, 505);
      placeExact('gold_large', 690, 505);
    } else if (lvl === 6) {
      placeExact('chest', 450, 450);
      placeExact('tnt', 370, 445);
      placeExact('tnt', 530, 445);
      placeExact('ruby', 450, 370);
    } else if (lvl === 8) {
      placeExact('boss_crystal', 450, 455, { shieldCount: 2, shieldSpeed: 1.35 });
      placeExact('tnt', 350, 415);
      placeExact('tnt', 550, 415);
      placeExact('crown', 260, 495);
      placeExact('diamond', 640, 460);
    } else if (lvl === 10) {
      placeExact('diamond', 450, 410);
      placeExact('ruby', 360, 360);
      placeExact('ruby', 540, 360);
      placeExact('ruby', 360, 470);
      placeExact('ruby', 540, 470);
    } else if (lvl === 12) {
      placeExact('boss_crystal', 450, 455, { shieldCount: 3, shieldSpeed: 1.65 });
      placeExact('crown', 245, 505);
      placeExact('crown', 655, 505);
      placeExact('hard_rock', 350, 415);
      placeExact('hard_rock', 550, 415);
      placeExact('minecart', 300, 265);
    } else if (state.mode === 'endless' && lvl % 4 === 0) {
      placeExact('boss_crystal', 450, 445);
    }

    const dualMult = isDualMode() ? 1.35 : 1;
    let crownCount = (state.mode !== 'daily' && lvl >= 3 && lvl !== 8 && lvl !== 12 && rng() < 0.5) ? 1 : 0;
    let chestCount = (state.mode !== 'daily' && lvl >= 2 && lvl !== 6 && lvl !== 12 && lvl % 2 === 0) ? 1 : 0;
    let largeGoldCount = Math.round(Math.min(4, 1 + Math.floor(lvl / 2)) * dualMult);
    let medGoldCount = Math.round((2 + Math.min(3, Math.floor(lvl / 2))) * dualMult);
    let smallGoldCount = Math.round((3 + Math.min(4, lvl)) * dualMult);
    let diamondCount = lvl >= 2 || state.mode === 'daily' ? Math.min(3, 1 + Math.floor(lvl / 3)) : 1;
    let rubyCount = lvl >= 2 || state.mode === 'daily' ? Math.min(2, 1 + Math.floor(lvl / 4)) : 1;
    let clockCount = (state.mode !== 'pk' && (rng() < 0.75 || state.mode === 'endless' || state.mode === 'daily')) ? 1 : 0;
    const hardRockCount = lvl >= 3 || state.mode === 'daily' ? Math.min(3, 1 + Math.floor((lvl - 1) / 3)) : 0;
    const minecartCount = (lvl >= 5 && lvl !== 12) || state.mode === 'daily' ? 1 : 0;
    const rockLargeCount = Math.min(3, 1 + Math.floor(lvl / 3));
    const rockSmallCount = 2 + Math.min(2, Math.floor(lvl / 3));
    const fossilCount = lvl >= 2 ? Math.min(2, 1 + Math.floor(lvl / 4)) : 1;
    const bagCount = 1 + (lvl % 2 === 0 ? 1 : 0);
    let tntCount = lvl >= 2 || state.mode === 'daily' ? Math.min(2, 1 + Math.floor(lvl / 4)) : 0;
    let moleCount = lvl >= 2 || state.mode === 'daily' ? Math.min(2, 1 + Math.floor(lvl / 4)) : 0;
    let piggyCount = lvl >= 3 || state.mode === 'daily' ? Math.min(2, 1 + Math.floor((lvl - 1) / 4)) : 0;
    const batCount = lvl >= 3 || state.mode === 'daily' || state.mode === 'pk' ? 1 : 0;
    const spiderCount = lvl >= 5 || state.mode === 'daily' ? 1 : 0;

    if (evt.id === 'gem_vein') { diamondCount += 2; rubyCount += 2; }
    else if (evt.id === 'tnt_zone') { tntCount += 2; largeGoldCount += 1; }
    else if (evt.id === 'time_rift' && state.mode !== 'pk') { clockCount += 2; }
    else if (evt.id === 'animal_rush') { moleCount += 2; piggyCount += 2; }
    else if (evt.id === 'royal_vault') { crownCount = Math.max(1, crownCount); chestCount = Math.max(1, chestCount); }

    for (let i = 0; i < crownCount; i++) addItem('crown');
    for (let i = 0; i < chestCount; i++) addItem('chest');
    for (let i = 0; i < minecartCount; i++) addItem('minecart', { y: 240 + rng() * 70 });
    for (let i = 0; i < largeGoldCount; i++) addItem('gold_large');
    for (let i = 0; i < diamondCount; i++) addItem('diamond');
    for (let i = 0; i < rubyCount; i++) addItem('ruby');
    for (let i = 0; i < clockCount; i++) addItem('clock');
    for (let i = 0; i < medGoldCount; i++) addItem('gold_medium');
    for (let i = 0; i < smallGoldCount; i++) addItem('gold_small');
    for (let i = 0; i < bagCount; i++) addItem('bag');
    for (let i = 0; i < piggyCount; i++) addItem('piggy');
    for (let i = 0; i < moleCount; i++) addItem('mole');
    for (let i = 0; i < hardRockCount; i++) addItem('hard_rock');
    for (let i = 0; i < tntCount; i++) addItem('tnt');
    for (let i = 0; i < fossilCount; i++) addItem('fossil');
    for (let i = 0; i < rockLargeCount; i++) addItem('rock_large');
    for (let i = 0; i < rockSmallCount; i++) addItem('rock_small');
    for (let i = 0; i < batCount; i++) addItem('bat', { y: 220 + rng() * 140 });
    for (let i = 0; i < spiderCount; i++) addItem('spider', { y: 250 + rng() * 140 });

    return items;
  }

  function setupMinersForMode() {
    const bombBonus = getTechLevel('start_bomb');
    const baseBomb = (state.mode === 'endless' || state.mode === 'daily') ? 2 : 1;
    const startBomb = baseBomb + bombBonus;
    if (isDualMode()) {
      state.miners = [
        createMiner(0, 310, '#1565c0', '1P', 1 + bombBonus),
        createMiner(1, 590, '#c62828', '2P', 1 + bombBonus),
      ];
    } else {
      state.miners = [createMiner(0, W / 2, '#1565c0', '1P', startBomb)];
    }
  }

  function resetMinersHook() {
    state.miners.forEach((m, idx) => {
      m.mood = 'normal';
      m.moodTimer = 0;
      m.winchSfxTimer = 0;
      m.webbedTime = 0;
      m.hook.angle = isDualMode() ? (idx === 0 ? -0.35 : 0.35) : 0;
      m.hook.swingDir = idx === 0 ? 1 : -1;
      m.hook.length = BASE_ROPE_LEN;
      m.hook.status = 'swinging';
      m.hook.grabbedItem = null;
      m.hook.assistTarget = null;
      m.hook.assistedBy = null;
      m.hook.hasWarped = false;
      m.hook.portalWarp = null;
    });
  }

  function startLevel(lvl, keepTime = false) {
    state.level = lvl;
    if (state.mode !== 'pk' && state.mode !== 'daily' && lvl > profile.bestLevel) {
      profile.bestLevel = lvl;
      persistProfile();
    }
    if (state.mode === 'endless' && lvl >= 3) unlockAchievement('endless_3');

    state.target = getTargetForLevel(lvl, state.mode);
    const timeTalentBonus = hasTalent('time_alchemist') ? 5 : 0;
    if (!keepTime) {
      if (state.mode === 'daily') state.timeLeft = 90;
      else if (state.mode === 'pk') state.timeLeft = 60;
      else state.timeLeft = (state.buffs.extraTime ? 75 : 60) + timeTalentBonus;
      state.lastWholeSec = state.timeLeft;
    }

    if (lvl > 1 && hasTalent('bomb_refund')) {
      state.miners.forEach((m) => { m.dynamite += 1; });
    }

    const rng = state.mode === 'daily'
      ? createSeededRng(`daily-${getTodayDateKey()}`)
      : (state.customSeed ? createSeededRng(`seed-${state.customSeed}-lv${lvl}`) : Math.random);

    state.levelElapsed = 0;
    state.levelEarned = 0;
    state.freezeTime = 0;
    state.hitstopTime = 0;
    state.transitionTimer = 0.55;
    state.tutorialTip = (profile.gamesPlayed <= 1 && lvl === 1 && state.mode === 'classic')
      ? `👇 点击屏幕或按 ${formatKeyCode((profile.keyBindings || DEFAULT_KEY_BINDINGS).p1Hook)} / 空格 发射钩爪！`
      : '';
    state.pkFinaleSpawned = false;
    state.wasUrgent = false;
    state.autoSaveTimer = 5;
    state.currentEvent = state.mode === 'daily' ? LEVEL_EVENTS[1] : rollLevelEvent(lvl, rng);
    state.bounty = rollBounty(rng);
    state.geysers = generateGeysers(state.mode === 'daily' ? 5 : lvl, rng);
    state.portals = generatePortals(lvl, state.mode, rng);
    state.items = generateLevelItems(lvl, state.currentEvent, state.portals, rng);
    state.particles = [];
    state.ripples = [];
    state.flyingCoins = [];
    state.popups = [];
    resetMinersHook();

    levelStartSnapshot = captureFlatSnapshot('playing');

    state.phase = 'playing';
    gameWrapper.classList.remove('at-title');
    hideAllOverlays();
    updateBuffsBar();
    updateTouchControls();
    forceUpdateHUD();
    sfx.startBGM(getBgmState);

    const biome = getBiome(state.mode === 'daily' ? 5 : lvl);
    const label = state.mode === 'daily'
      ? `📅 每日挑战 · ${getTodayDateKey()}`
      : (state.mode === 'pk'
        ? `⚔️ 双人抢金大战 · ${biome.name}`
        : (state.mode === 'endless' ? `第 ${lvl} 波 · ${biome.name}` : `第 ${lvl} 关 · ${biome.name}`));
    addPopup(W / 2, H / 2 - 48, label, '#ffe082');
    if (state.currentEvent.id !== 'normal') {
      addPopup(W / 2, H / 2 - 14, `${state.currentEvent.label}：${state.currentEvent.desc}`, '#81c784');
    }
  }

  function restartCurrentLevel() {
    if (!levelStartSnapshot) {
      startLevel(state.level, false);
      return;
    }
    const snap = levelStartSnapshot;
    state.score = snap.score;
    state.displayedScore = snap.score;
    state.timeLeft = snap.timeLeft;
    state.lastWholeSec = Math.ceil(snap.timeLeft);
    state.levelElapsed = 0;
    state.levelEarned = 0;
    state.freezes = snap.freezes;
    state.freezeTime = 0;
    state.buffs = { ...snap.buffs };
    state.bounty = snap.bounty ? { ...snap.bounty, progress: 0, done: false } : null;
    state.currentEvent = LEVEL_EVENTS.find((e) => e.id === snap.eventId) || LEVEL_EVENTS[0];
    state.geysers = (snap.geysers || []).map((g) => ({ ...g }));
    state.portals = (snap.portals || []).map((p) => ({ ...p }));
    state.items = (snap.items || []).map((it) => ({ ...it }));
    state.miners.forEach((m, idx) => {
      if (snap.miners[idx]) {
        m.dynamite = snap.miners[idx].dynamite;
        m.earned = snap.miners[idx].earned;
        m.combo = snap.miners[idx].combo || 0;
        m.maxCombo = snap.miners[idx].maxCombo || 0;
        m.webbedTime = 0;
      }
    });
    state.particles = [];
    state.ripples = [];
    state.flyingCoins = [];
    state.popups = [];
    resetMinersHook();
    state.phase = 'playing';
    hideAllOverlays();
    updateBuffsBar();
    forceUpdateHUD();
    addPopup(W / 2, H / 2 - 30, '🔄 已重开本关!', '#4fc3f7');
  }

  function startNewGame() {
    startFromLevel(1, state.mode);
  }

  function startFromLevel(startLvl = 1, targetMode = state.mode) {
    sfx.init();
    if ((targetMode === 'classic' || targetMode === 'coop') && !isLevelUnlocked(targetMode, startLvl)) {
      return;
    }
    state.mode = ((targetMode === 'endless' || targetMode === 'pk' || targetMode === 'daily') && startLvl > 1)
      ? 'classic'
      : targetMode;
    document.querySelectorAll('.mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === state.mode);
    });
    clearSavedRun(state.mode);
    profile.gamesPlayed += 1;
    persistProfile();
    state.score = (startLvl > 1 && (state.mode === 'classic' || state.mode === 'coop'))
      ? getTargetForLevel(startLvl - 1, state.mode)
      : 0;
    state.displayedScore = state.score;
    state.maxCombo = 0;
    state.freezes = (state.mode === 'classic' || state.mode === 'endless' || state.mode === 'daily') ? 1 : 0;
    state.freezeTime = 0;
    state.wasFever = false;
    state.victoryShown = startLvl > 12;
    state.runTalents = [];
    state.customSeed = (state.mode !== 'daily' && customSeedInput && customSeedInput.value)
      ? customSeedInput.value.trim()
      : '';
    state.startHighScore = profile.highScore || 0;
    state.newRecordShown = false;
    rockTipShown = false;
    setupMinersForMode();
    state.buffs = {
      strength: false,
      clover: false,
      diamondPolish: false,
      rockBook: false,
      aimGuide: false,
      extraTime: false,
      magnet: false,
      turbo: false,
    };
    if (state.mode === 'endless') {
      state.timeLeft = 120;
      state.lastWholeSec = 120;
      startLevel(1, true);
    } else {
      startLevel(startLvl, false);
    }
  }

  function hideAllOverlays() {
    saveSelectOverlay.classList.add('hidden');
    startOverlay.classList.add('hidden');
    levelSelectOverlay.classList.add('hidden');
    skinsOverlay.classList.add('hidden');
    techOverlay.classList.add('hidden');
    keysOverlay.classList.add('hidden');
    guideOverlay.classList.add('hidden');
    achievementsOverlay.classList.add('hidden');
    saveTransferOverlay.classList.add('hidden');
    talentOverlay.classList.add('hidden');
    helpOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    shopOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    volumePopover.classList.add('hidden');
    listeningKeyAction = null;
  }

  function updateTouchControls() {
    if (state.phase === 'playing') {
      touchControls.classList.remove('hidden');
      if (isDualMode()) {
        touchP1Label.textContent = '1P 发射';
        touchP2Hook.classList.remove('hidden');
      } else {
        touchP1Label.textContent = '发射钩爪';
        touchP2Hook.classList.add('hidden');
      }
    } else {
      touchControls.classList.add('hidden');
    }
  }

  function getActiveBuffLabels() {
    const active = [];
    if (state.buffs.strength) active.push('💪 力量药水');
    if (state.buffs.turbo) active.push('⚡ 极速马达');
    if (state.buffs.magnet) active.push('🧲 强力磁铁');
    if (state.buffs.aimGuide) active.push('🎯 激光瞄准');
    if (state.buffs.diamondPolish) active.push('💎 宝石抛光(+50%)');
    if (state.buffs.clover) active.push('🍀 幸运草');
    if (state.buffs.rockBook) active.push('📖 收藏图鉴(石/骨3x)');
    if (state.buffs.extraTime) active.push('⏱️ 充裕时间(75s)');
    if (Array.isArray(state.runTalents)) {
      state.runTalents.forEach((tid) => {
        const t = RUN_TALENTS.find((rt) => rt.id === tid);
        if (t) active.push(`${t.icon} ${t.name}`);
      });
    }
    return active;
  }

  function updateBuffsBar() {
    const active = getActiveBuffLabels();
    if (active.length === 0 || state.phase === 'start') {
      buffsBar.classList.add('hidden');
      buffsBar.innerHTML = '';
    } else {
      buffsBar.classList.remove('hidden');
      buffsBar.innerHTML = active.map((b) => `<span class="buff-pill">${b}</span>`).join('');
    }
  }

  function getDynamiteDisplayText() {
    if (isDualMode() && state.miners.length === 2) {
      return `${state.miners[0].dynamite}/${state.miners[1].dynamite}`;
    }
    return String(state.miners[0].dynamite);
  }

  // Dirty-checked HUD update
  let hudCache = {};
  function forceUpdateHUD() {
    hudCache = {};
    updateHUD();
  }

  function setIfChanged(key, val, fn) {
    if (hudCache[key] !== val) {
      hudCache[key] = val;
      fn(val);
    }
  }

  function updateHUD() {
    const scoreStr = `$${Math.round(state.displayedScore)}`;
    setIfChanged('scoreLabel', state.mode === 'pk' ? '总赏金' : '当前金币', (v) => { scoreLabel.textContent = v; });
    setIfChanged('score', scoreStr, (v) => { scoreDisplay.textContent = v; });
    setIfChanged('level', state.level, (v) => { levelDisplay.textContent = v; });

    const isPK = state.mode === 'pk';
    const isEndless = state.mode === 'endless';
    const isDaily = state.mode === 'daily';
    setIfChanged('modeUI', state.mode, () => {
      if (isEndless || isDaily) {
        targetItem.classList.add('hidden');
        progressWrap.classList.add('hidden');
        pkScoreBar.classList.add('hidden');
        levelLabel.textContent = isDaily ? '每日' : '波次';
        finishEarlyBtn.classList.add('hidden');
      } else if (isPK) {
        targetItem.classList.add('hidden');
        progressWrap.classList.add('hidden');
        pkScoreBar.classList.remove('hidden');
        levelLabel.textContent = '回合';
        finishEarlyBtn.classList.add('hidden');
      } else {
        targetItem.classList.remove('hidden');
        progressWrap.classList.remove('hidden');
        pkScoreBar.classList.add('hidden');
        levelLabel.textContent = '关卡';
      }
    });

    if (!isEndless && !isPK && !isDaily) {
      setIfChanged('target', `$${state.target}`, (v) => { targetDisplay.textContent = v; });
      const pct = Math.min(100, Math.round((state.score / Math.max(1, state.target)) * 100));
      const cleared = state.score >= state.target;
      setIfChanged('pct', pct, (v) => { progressFill.style.width = `${v}%`; });
      setIfChanged('cleared', cleared, (v) => { progressFill.classList.toggle('cleared', v); });
      setIfChanged('pctText', cleared ? '已达标!' : `${pct}%`, (v) => { progressText.textContent = v; });
      const canFinishEarly = state.phase === 'playing' && cleared;
      setIfChanged('finishEarly', canFinishEarly, (v) => { finishEarlyBtn.classList.toggle('hidden', !v); });
    } else if (isPK && state.miners.length === 2) {
      const p1 = state.miners[0].earned;
      const p2 = state.miners[1].earned;
      const total = p1 + p2;
      const p1Pct = total === 0 ? 50 : Math.round((p1 / total) * 100);
      setIfChanged('pk1', p1, (v) => { pkP1Score.textContent = `$${v}`; });
      setIfChanged('pk2', p2, (v) => { pkP2Score.textContent = `$${v}`; });
      setIfChanged('pkPct', p1Pct, (v) => { pkBarP1.style.width = `${v}%`; });
    }

    const showBounty = Boolean(state.bounty) && state.phase === 'playing' && !isPK;
    setIfChanged('showBounty', showBounty, (v) => { bountyBadge.classList.toggle('hidden', !v); });
    if (showBounty && state.bounty) {
      const bText = state.bounty.done
        ? `✅ 悬赏已完成 (+$${state.bounty.rewardGold})`
        : `📜 ${state.bounty.title} (${state.bounty.progress}/${state.bounty.target})`;
      setIfChanged('bountyText', bText, (v) => { bountyText.textContent = v; });
      setIfChanged('bountyDone', state.bounty.done, (v) => { bountyBadge.classList.toggle('completed', v); });
    }

    const showTrait = state.phase === 'playing';
    setIfChanged('showTrait', showTrait, (v) => {
      if (biomeTraitBadge) biomeTraitBadge.classList.toggle('hidden', !v);
    });
    if (showTrait && biomeTraitText) {
      const curBiome = getBiome(state.level);
      setIfChanged('traitText', curBiome.traitBadge || curBiome.name, (v) => { biomeTraitText.textContent = v; });
    }

    const anyCombo = state.phase === 'playing' && state.miners.some((m) => m.combo >= 2);
    setIfChanged('showCombo', anyCombo, (v) => { comboBadge.classList.toggle('hidden', !v); });
    if (anyCombo) {
      const cText = isDualMode()
        ? `1P:x${state.miners[0].combo} 2P:x${state.miners[1].combo}`
        : `x${state.miners[0].combo}`;
      setIfChanged('combo', cText, (v) => { comboDisplay.textContent = v; });
    }

    const fever = isAnyFever();
    if (fever !== state.wasFever) {
      state.wasFever = fever;
      if (sfx.bgmEnabled && state.phase === 'playing') sfx.startBGM(getBgmState);
    }
    setIfChanged('fever', fever, (v) => {
      feverBadge.classList.toggle('hidden', !v);
      canvasContainer.classList.toggle('fever-glow', v);
    });

    const isFrozen = state.freezeTime > 0 && state.phase === 'playing';
    setIfChanged('frozen', isFrozen, (v) => {
      freezeBadge.classList.toggle('hidden', !v);
      canvasContainer.classList.toggle('freeze-glow', v);
    });
    if (isFrozen) {
      setIfChanged('freezeSecs', `${Math.ceil(state.freezeTime)}s`, (v) => { freezeTimerDisplay.textContent = v; });
    }

    const secs = Math.max(0, Math.ceil(state.timeLeft));
    setIfChanged('time', `${secs}s`, (v) => { timeDisplay.textContent = v; });
    const urgent = secs <= 10 && state.phase === 'playing' && !isFrozen;
    setIfChanged('urgent', urgent, (v) => { timeDisplay.classList.toggle('urgent', v); });

    setIfChanged('freezeCount', state.freezes, (v) => { freezeCountEl.textContent = v; });
    const freezeDisabled = !(state.phase === 'playing' && state.freezes > 0 && state.freezeTime <= 0);
    setIfChanged('freezeDis', freezeDisabled, (v) => {
      freezeBtn.disabled = v;
      touchFreezeBtn.disabled = v;
    });

    setIfChanged('bombCount', getDynamiteDisplayText(), (v) => { dynamiteCountEl.textContent = v; });
    const anyBombable = state.miners.some((m) => m.dynamite > 0 && m.hook.status === 'retracting' && m.hook.grabbedItem);
    const bombDisabled = !(state.phase === 'playing' && anyBombable);
    setIfChanged('bombDis', bombDisabled, (v) => {
      dynamiteBtn.disabled = v;
      touchBombBtn.disabled = v;
    });
  }

  // VFX helpers
  function addPopup(x, y, text, color = '#ffd54f') {
    state.popups.push({ x, y, text, color, life: 1.25 });
  }

  function spawnRipple(x, y, color = '#ffd54f') {
    state.ripples.push({ x, y, r: 8, maxR: 38, color, life: 0.35 });
  }

  function spawnFlyingCoins(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      state.flyingCoins.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 12,
        targetX: 48,
        targetY: 16,
        progress: -i * 0.06,
        startX: x + (Math.random() - 0.5) * 20,
        startY: y + (Math.random() - 0.5) * 12,
      });
    }
  }

  function triggerShake(intensity = 6, duration = 0.25) {
    if (profile.settings && profile.settings.screenShake === false) return;
    state.shakeIntensity = intensity;
    state.shakeTime = duration;
  }

  function spawnExplosion(x, y, color = '#ff7043', count = 22) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 5,
        color,
        life: 0.45 + Math.random() * 0.3,
      });
    }
  }

  // Actions
  function launchHook(minerIdx = 0) {
    if (state.phase !== 'playing') return;
    const miner = state.miners[minerIdx];
    if (!miner || miner.hook.status !== 'swinging') return;
    miner.hook.status = 'extending';
    miner.hook.hasWarped = false;
    miner.hook.portalWarp = null;
    if (state.tutorialTip && state.tutorialTip.includes('发射')) state.tutorialTip = '';
    sfx.shoot();
  }

  function useFreeze() {
    if (state.phase !== 'playing' || state.freezes <= 0 || state.freezeTime > 0) return;
    const biome = getBiome(state.level);
    const duration = 8 + (biome.freezeBonus || 0);
    state.freezes -= 1;
    state.freezeTime = duration;
    sfx.freeze();
    addPopup(W / 2, H / 2 - 40, `❄️ 时间冻结 ${duration}秒!${biome.freezeBonus ? ' (冰窟加成)' : ''}`, '#80deea');
    spawnRipple(W / 2, H / 2, '#4dd0e1');
    updateHUD();
  }

  function useDynamite(preferredMinerIdx = null) {
    if (state.phase !== 'playing') return;
    let targetMiner = null;
    if (preferredMinerIdx !== null && state.miners[preferredMinerIdx]) {
      const candidate = state.miners[preferredMinerIdx];
      if (candidate.dynamite > 0 && candidate.hook.status === 'retracting' && candidate.hook.grabbedItem) {
        targetMiner = candidate;
      }
    }
    if (!targetMiner && preferredMinerIdx === null) {
      targetMiner = state.miners.find((m) => m.dynamite > 0 && m.hook.status === 'retracting' && m.hook.grabbedItem);
    }
    if (!targetMiner) return;

    const tip = Renderer.getHookTip(targetMiner);
    const bombedItem = targetMiner.hook.grabbedItem;
    if (hasTalent('blast_salvage') && bombedItem && bombedItem.value > 0) {
      const salvaged = Math.round(bombedItem.value * 0.5);
      state.score += salvaged;
      state.levelEarned += salvaged;
      targetMiner.earned += salvaged;
      profile.totalGold += salvaged;
      addPopup(tip.x, tip.y - 32, `💥 回收 +$${salvaged}`, '#ffd54f');
      checkNewRecord();
    }
    targetMiner.dynamite -= 1;
    targetMiner.hook.grabbedItem = null;
    targetMiner.combo = 0;
    targetMiner.mood = 'normal';
    spawnExplosion(tip.x, tip.y, '#ff5722', 28);
    spawnRipple(tip.x, tip.y, '#ff5722');
    triggerShake(6, 0.22);
    addPopup(tip.x, tip.y - 10, `💥 ${isDualMode() ? targetMiner.label + ' ' : ''}炸毁!`, '#ff8a65');
    sfx.explode();

    profile.bombsUsed += 1;
    if (profile.bombsUsed >= 5) unlockAchievement('bomber_5');
    persistProfile();
    updateHUD();
  }

  function triggerTNT(tntItem, depth = 0) {
    sfx.explode();
    triggerShake(9 + depth * 2, 0.32);
    spawnExplosion(tntItem.x, tntItem.y, '#ff5252', 36);
    spawnRipple(tntItem.x, tntItem.y, '#ff5252');
    addPopup(tntItem.x, tntItem.y - 12, depth > 0 ? '💥 连锁引爆!' : '💥 BOOM!', '#ff5252');

    profile.bombsUsed += 1;
    if (profile.bombsUsed >= 5) unlockAchievement('bomber_5');
    persistProfile();

    const blastRadius = 135;
    const chainTNTs = [];
    let salvagedSum = 0;
    state.items = state.items.filter((other) => {
      if (other.id === tntItem.id) return false;
      const dist = Math.hypot(other.x - tntItem.x, other.y - tntItem.y);
      if (dist <= blastRadius) {
        if (other.type === 'boss_crystal') return true;
        if (other.type === 'tnt') chainTNTs.push(other);
        else {
          if (hasTalent('blast_salvage') && other.value > 0) {
            salvagedSum += Math.round(other.value * 0.5);
          }
          spawnExplosion(other.x, other.y, '#ffb74d', 10);
        }
        return false;
      }
      return true;
    });
    if (salvagedSum > 0) {
      state.score += salvagedSum;
      state.levelEarned += salvagedSum;
      profile.totalGold += salvagedSum;
      addPopup(tntItem.x, tntItem.y - 36, `💥 回收 +$${salvagedSum}`, '#ffd54f');
      checkNewRecord();
    }

    chainTNTs.forEach((nextTNT, idx) => {
      setTimeout(() => {
        if (state.phase === 'playing') {
          triggerTNT(nextTNT, depth + 1);
          checkMineCleared();
        }
      }, 120 * (idx + 1));
    });
  }

  function updateBountyProgress(miner, item) {
    const b = state.bounty;
    if (!b || b.done || state.mode === 'pk') return;

    if (b.id === 'gems_2' && (item.type === 'diamond' || item.type === 'ruby' || item.type === 'boss_crystal')) {
      b.progress += 1;
    } else if (b.id === 'gold_3' && item.type.startsWith('gold_')) {
      b.progress += 1;
    } else if (b.id === 'combo_4') {
      b.progress = Math.max(b.progress, miner.combo);
    } else if (b.id === 'clean_4') {
      if (item.valuable) b.progress += 1;
      else b.progress = 0;
    } else if (b.id === 'fast_400' && state.levelElapsed <= 20) {
      b.progress = Math.min(b.target, state.levelEarned);
    }

    if (b.progress >= b.target) {
      b.done = true;
      state.score += b.rewardGold;
      profile.totalGold += b.rewardGold;
      profile.bountiesCompleted = (profile.bountiesCompleted || 0) + 1;
      if (profile.bountiesCompleted >= 5) unlockAchievement('bounty_5');
      if (b.rewardBomb > 0) state.miners.forEach((m) => { m.dynamite += b.rewardBomb; });
      sfx.bounty();
      addPopup(W / 2, GROUND_Y + 48, `🎯 悬赏完成! +$${b.rewardGold}${b.rewardBomb ? ` +${b.rewardBomb}💣` : ''}`, '#81c784');
      spawnFlyingCoins(W / 2, GROUND_Y + 48, 8);
      persistProfile();
    }
  }

  function resolveGrabbedReward(miner, item) {
    let earned = item.value;
    let msg = `+$${earned}`;
    let color = '#ffd54f';

    if (item._grabbedViaPortal && item.valuable) {
      unlockAchievement('portal_grab');
    }

    if (item.valuable) {
      miner.combo += 1;
      if (miner.combo > miner.maxCombo) miner.maxCombo = miner.combo;
      if (miner.combo > state.maxCombo) state.maxCombo = miner.combo;
      if (miner.combo > profile.bestCombo) profile.bestCombo = miner.combo;
      if (miner.combo >= 5) unlockAchievement('combo_5');
    } else {
      miner.combo = 0;
    }

    if ((item.type === 'diamond' || item.type === 'ruby') && state.buffs.diamondPolish) {
      earned = Math.round(earned * 1.5);
      msg = `+$${earned} ✨`;
      color = item.type === 'diamond' ? '#4dd0e1' : '#ff8a80';
    } else if ((item.type === 'rock_large' || item.type === 'rock_small' || item.type === 'fossil') && state.buffs.rockBook) {
      earned *= 3;
      msg = `+$${earned} 📖`;
      color = '#cfd8dc';
    } else if (item.type === 'crown') {
      msg = `+$${earned} ${item.pkFinale ? '🏆决胜皇冠' : '👑'}`;
      color = '#ffd700';
      spawnExplosion(miner.pivotX, 96, '#ffd700', item.pkFinale ? 30 : 22);
      unlockAchievement('crown_hunter');
    } else if (item.type === 'minecart') {
      msg = `+$${earned} 🚃`;
      color = '#90caf9';
    } else if (item.type === 'piggy') {
      msg = `+$${earned} 🐷`;
      color = '#f48fb1';
      spawnExplosion(miner.pivotX, 96, '#ffd54f', 12);
    } else if (item.type === 'chest') {
      earned = 700 + Math.floor(Math.random() * 260);
      msg = `+$${earned} 🧰`;
      color = '#ffd54f';
      spawnExplosion(miner.pivotX, 96, '#ffd54f', 16);
    } else if (item.type === 'clock') {
      const bonusSec = 10 + (hasTalent('time_alchemist') ? 3 : 0);
      state.timeLeft += bonusSec;
      msg = `+${bonusSec}s ⏱️ +$${earned}`;
      color = '#4fc3f7';
      sfx.clock();
      profile.clocksGrabbed += 1;
      if (profile.clocksGrabbed >= 3) unlockAchievement('clock_3');
    } else if (item.type === 'bag') {
      const roll = Math.random();
      if (roll < 0.25) {
        miner.dynamite += 1;
        msg = '+1 💣炸药!';
        color = '#ff8a65';
        earned = 0;
      } else if (roll < 0.45) {
        state.buffs.strength = true;
        msg = '💪 力量提升!';
        color = '#81c784';
        earned = 0;
        updateBuffsBar();
      } else {
        const bagMult = 1 + getTechLevel('lucky_bag') * 0.15;
        const bonusBase = state.buffs.clover ? 420 : 220;
        earned = Math.round((bonusBase + Math.floor(Math.random() * (state.buffs.clover ? 520 : 360))) * bagMult);
        msg = `+$${earned} 🎁`;
        color = '#ce93d8';
      }
    }

    if (earned > 0 && item.type !== 'bag') {
      const curBiome = getBiome(state.level);
      if (item.type.startsWith('gold_') && curBiome.goldMult > 1) {
        earned = Math.round(earned * curBiome.goldMult);
        msg = `+$${earned} 🔥`;
      } else if (item.type === 'ruby' && curBiome.rubyMult > 1) {
        earned = Math.round(earned * curBiome.rubyMult);
        msg = `+$${earned} 🔥`;
      } else if (item.type === 'diamond' && curBiome.diamondMult > 1) {
        earned = Math.round(earned * curBiome.diamondMult);
        msg = `+$${earned} ❄️`;
      }
    }

    if (hasTalent('gem_resonance') && (item.type === 'diamond' || item.type === 'ruby' || item.type === 'boss_crystal')) {
      earned = Math.round(earned * 1.25);
      msg = `+$${earned} 💠`;
    }

    if (item._assistedBonus && earned > 0) {
      earned = Math.round(earned * 1.2);
      msg = `${msg} 🤝合拉+20%`;
    }

    if (earned > 0 && miner.combo >= 2) {
      const cap = hasTalent('combo_master') ? 0.8 : 0.5;
      const bonusRate = Math.min(cap, (miner.combo - 1) * 0.1);
      earned += Math.round(earned * bonusRate);
      msg = `${msg} (连击x${miner.combo})`;
    }

    state.score += earned;
    state.levelEarned += earned;
    miner.earned += earned;
    profile.totalGold += earned;
    if (state.mode !== 'pk' && state.score > profile.highScore) profile.highScore = state.score;
    checkNewRecord();
    if (state.mode !== 'pk' && state.score >= 1000) unlockAchievement('score_1000');
    if (state.mode !== 'pk' && state.score >= 5000) unlockAchievement('score_5000');

    updateBountyProgress(miner, item);

    if (earned > 0) {
      spawnFlyingCoins(miner.pivotX, 92, Math.min(10, Math.max(4, Math.floor(earned / 80))));
    }

    addPopup(miner.pivotX, 121, msg, color);
    if (item.type !== 'clock') sfx.collect(earned >= 400, miner.combo);
    miner.mood = 'happy';
    miner.moodTimer = 0.7;
    saveCurrentRun('playing');
    updateHUD();
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function checkItemCollision(tipX, tipY, item, hitPad) {
    if (item.type === 'fossil') {
      const halfLen = item.radius * 0.7;
      const cos = Math.cos(item.rot);
      const sin = Math.sin(item.rot);
      return distToSegment(tipX, tipY, item.x - cos * halfLen, item.y - sin * halfLen, item.x + cos * halfLen, item.y + sin * halfLen) <= 7 + hitPad;
    }
    const effectiveR = item.type.startsWith('rock_') || item.type.startsWith('gold_') ? item.radius * 0.92 : item.radius;
    return Math.hypot(tipX - item.x, tipY - item.y) <= effectiveR + hitPad;
  }

  function checkMineCleared() {
    if (state.phase !== 'playing') return;
    const hasValuable = state.items.some((i) => i.valuable);

    if ((state.mode === 'endless' || state.mode === 'pk') && !hasValuable) {
      const nextWave = state.level + 1;
      if (state.mode === 'endless') {
        state.score += 200;
        profile.totalGold += 200;
        state.timeLeft += 12;
        addPopup(W / 2, H / 2, '🎉 清场成功! +$200 +12s', '#81c784');
      } else {
        addPopup(W / 2, H / 2, '⚔️ 新一波宝藏已刷新!', '#ffd54f');
      }
      sfx.levelClear();
      startLevel(nextWave, true);
      return;
    }

    if ((state.mode === 'classic' || state.mode === 'coop') && state.items.length === 0) {
      unlockAchievement('clear_mine');
      const clearBonus = Math.ceil(state.timeLeft) * 10;
      state.score += clearBonus;
      profile.totalGold += clearBonus;
      if (state.score > profile.highScore) profile.highScore = state.score;
      persistProfile();
      addPopup(W / 2, H / 2, `🌟 矿洞挖空! 清场奖 +$${clearBonus}`, '#ffd54f');
      finishLevel();
    }
  }

  function finishLevel(early = false) {
    if (state.mode === 'endless' || state.mode === 'daily') {
      sfx.levelClear();
      showGameOver(true);
      return;
    }
    if (state.mode === 'pk') {
      sfx.levelClear();
      showPKResult();
      return;
    }

    if (state.score >= state.target) {
      let earlyBonus = 0;
      if (early && state.timeLeft > 1) {
        earlyBonus = Math.floor(state.timeLeft) * 5;
        state.score += earlyBonus;
        profile.totalGold += earlyBonus;
        if (state.score > profile.highScore) profile.highScore = state.score;
      }
      const th = getStarThresholds(state.target);
      const ratio = state.score / Math.max(1, state.target);
      const stars = ratio >= 1.5 ? 3 : ratio >= 1.2 ? 2 : 1;
      const nextStarGap = stars === 1 ? Math.max(0, th.s2 - state.score) : (stars === 2 ? Math.max(0, th.s3 - state.score) : 0);
      state.lastClearSummary = {
        stars,
        score: state.score,
        target: state.target,
        levelEarned: state.levelEarned,
        earlyBonus,
        nextStarGap,
      };
      if (!profile.modeStars) profile.modeStars = { classic: {}, coop: {} };
      if (!profile.modeStars[state.mode]) profile.modeStars[state.mode] = {};
      if (stars > (profile.modeStars[state.mode][state.level] || 0)) {
        profile.modeStars[state.mode][state.level] = stars;
      }
      persistProfile();
      sfx.levelClear();

      if (state.level === 12 && !state.victoryShown) {
        state.victoryShown = true;
        showGrandVictory();
      } else if (state.level % 3 === 0) {
        openTalentDraft();
      } else {
        openShop();
      }
    } else {
      sfx.gameOver();
      showGameOver(false);
    }
  }

  function showPKResult() {
    state.phase = 'gameover';
    sfx.stopBGM();
    updateBuffsBar();
    updateTouchControls();
    clearSavedRun('pk');

    const p1 = state.miners[0].earned;
    const p2 = state.miners[1].earned;
    if (!profile.pkStats) profile.pkStats = { p1Wins: 0, p2Wins: 0, draws: 0 };

    if (p1 > p2) {
      profile.pkStats.p1Wins += 1;
      unlockAchievement('pk_winner');
      gameOverTitle.textContent = '🏆 1P（蓝队）获胜！';
      gameOverReason.textContent = `以 $${p1 - p2} 的优势赢得抢金大战！`;
    } else if (p2 > p1) {
      profile.pkStats.p2Wins += 1;
      unlockAchievement('pk_winner');
      gameOverTitle.textContent = '🏆 2P（红队）获胜！';
      gameOverReason.textContent = `以 $${p2 - p1} 的优势赢得抢金大战！`;
    } else {
      profile.pkStats.draws += 1;
      gameOverTitle.textContent = '🤝 势均力敌，平局！';
      gameOverReason.textContent = '两位矿工抢到了完全相同的金币！';
    }

    finalModeEl.textContent = '双人抢金 PK';
    finalLevelEl.textContent = state.level;
    finalScoreEl.textContent = `$${p1 + p2}`;
    coopBreakdownRow.classList.remove('hidden');
    coopBreakdownText.textContent = `1P $${p1} / 2P $${p2}`;
    finalMaxComboEl.textContent = `x${state.maxCombo}`;
    finalHighScoreEl.textContent = `$${profile.highScore}`;
    persistProfile();
    gameOverOverlay.classList.remove('hidden');
    forceUpdateHUD();
  }

  function showGrandVictory() {
    state.phase = 'victory';
    sfx.stopBGM();
    updateTouchControls();
    const modeNames = { classic: '单人闯关', coop: '双人合作' };
    victoryModeEl.textContent = modeNames[state.mode] || '单人闯关';
    victoryScoreEl.textContent = `$${state.score}`;
    victoryComboEl.textContent = `x${state.maxCombo}`;
    victoryOverlay.classList.remove('hidden');
    forceUpdateHUD();
  }

  function showGameOver(isTimeUpWin) {
    state.phase = 'gameover';
    sfx.stopBGM();
    updateBuffsBar();
    updateTouchControls();
    clearSavedRun(state.mode);
    recordLeaderboard(state.mode, state.score, state.level);

    if (state.mode === 'daily') {
      const todayKey = getTodayDateKey();
      const prevBest = (profile.dailyRecords && profile.dailyRecords[todayKey]) || 0;
      if (!profile.dailyRecords) profile.dailyRecords = {};
      if (state.score > prevBest) profile.dailyRecords[todayKey] = state.score;
      gameOverTitle.textContent = '📅 每日挑战结算';
      gameOverReason.textContent = `${todayKey} 今日最佳：$${profile.dailyRecords[todayKey]}`;
    } else if (isTimeUpWin) {
      gameOverTitle.textContent = '⏱️ 淘金时间到！';
      gameOverReason.textContent = `你在 ${state.level} 波矿潮中满载而归！`;
    } else {
      gameOverTitle.textContent = '😢 挑战失败';
      gameOverReason.textContent = '未能在规定时间内达到目标金额';
    }

    const modeNames = { classic: '单人闯关', coop: '双人合作', endless: '淘金狂潮', daily: '每日挑战' };
    finalModeEl.textContent = modeNames[state.mode] || '单人闯关';
    finalLevelEl.textContent = state.level;
    finalScoreEl.textContent = `$${state.score}`;
    if (state.mode === 'coop' && state.miners.length === 2) {
      coopBreakdownRow.classList.remove('hidden');
      coopBreakdownText.textContent = `1P $${state.miners[0].earned} / 2P $${state.miners[1].earned}`;
    } else {
      coopBreakdownRow.classList.add('hidden');
    }
    finalMaxComboEl.textContent = `x${state.maxCombo}`;
    finalHighScoreEl.textContent = `$${profile.highScore}`;
    persistProfile();
    gameOverOverlay.classList.remove('hidden');
    forceUpdateHUD();
  }

  // Shop
  function pickQuote(type) {
    const arr = SHOPKEEPER_QUOTES[type] || SHOPKEEPER_QUOTES.open;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function rollShopStock() {
    const shuffled = [...SHOP_CATALOG].sort(() => Math.random() - 0.5);
    const discountIdx = Math.floor(Math.random() * 4);
    const memberDiscountMult = 1 - getTechLevel('shop_discount') * 0.05;
    currentShopStock = shuffled.slice(0, 4).map((item, idx) => {
      const coopMult = state.mode === 'coop' && item.id === 'dynamite' ? 1.5 : 1;
      const originalPrice = Math.round((item.basePrice + Math.floor(Math.random() * 75) + (state.level - 1) * 30) * coopMult * memberDiscountMult);
      const isDiscount = idx === discountIdx;
      const price = isDiscount ? Math.round(originalPrice * 0.8) : originalPrice;
      return { ...item, originalPrice, price, isDiscount, bought: false };
    });
  }

  function openTalentDraft() {
    const remaining = RUN_TALENTS.filter((t) => !hasTalent(t.id));
    if (remaining.length === 0) {
      openShop();
      return;
    }
    const choices = [...remaining].sort(() => Math.random() - 0.5).slice(0, 3);
    state.phase = 'talent';
    sfx.stopBGM();
    updateTouchControls();
    talentGrid.innerHTML = '';
    choices.forEach((tal) => {
      const btn = document.createElement('button');
      btn.className = 'talent-choice';
      btn.innerHTML = `
        <div class="talent-icon">${tal.icon}</div>
        <div class="talent-name">${tal.name}</div>
        <div class="talent-desc">${tal.desc}</div>
      `;
      btn.addEventListener('click', () => {
        if (!hasTalent(tal.id)) state.runTalents.push(tal.id);
        sfx.achievement();
        talentOverlay.classList.add('hidden');
        updateBuffsBar();
        openShop();
      });
      talentGrid.appendChild(btn);
    });
    talentOverlay.classList.remove('hidden');
  }

  function openShop() {
    state.phase = 'shop';
    sfx.stopBGM();
    updateTouchControls();
    state.buffs = {
      strength: false,
      clover: false,
      diamondPolish: false,
      rockBook: false,
      aimGuide: false,
      extraTime: false,
      magnet: false,
      turbo: false,
    };
    updateBuffsBar();

    clearedLevelNum.textContent = state.level;
    nextLevelNum.textContent = state.level + 1;
    nextTargetPreview.textContent = `$${getTargetForLevel(state.level + 1, state.mode)}`;
    if (shopClearSummary) {
      if (state.lastClearSummary) {
        const cs = state.lastClearSummary;
        const starStr = '⭐'.repeat(cs.stars) + '☆'.repeat(3 - cs.stars);
        const gapStr = cs.nextStarGap > 0 ? `距下一星还差 $${cs.nextStarGap}` : '🎉 已达成三星完美通关！';
        const earlyStr = cs.earlyBonus > 0 ? ` · 提前奖励 <strong>+$${cs.earlyBonus}</strong>` : '';
        shopClearSummary.innerHTML = `<span>评星 <strong>${starStr}</strong> · 本关收益 <strong>+$${cs.levelEarned}</strong>${earlyStr}</span><span>${gapStr}</span>`;
        shopClearSummary.classList.remove('hidden');
      } else {
        shopClearSummary.classList.add('hidden');
      }
    }
    shopkeeperPortrait.innerHTML = SHOPKEEPER_SVG;
    shopkeeperQuote.textContent = pickQuote('open');
    rollShopStock();
    renderShop();
    saveCurrentRun('shop');
    shopOverlay.classList.remove('hidden');
    forceUpdateHUD();
  }

  function renderShopEquippedBar() {
    const active = getActiveBuffLabels();
    if (active.length === 0) {
      shopEquippedBar.classList.add('hidden');
      shopEquippedBar.innerHTML = '';
    } else {
      shopEquippedBar.classList.remove('hidden');
      shopEquippedBar.innerHTML = `<span>🎒 下关已装备：</span>` + active.map((b) => `<span class="buff-pill">${b}</span>`).join('');
    }
  }

  function renderShop() {
    shopMoneyDisplay.textContent = `$${state.score}`;
    shopDynamiteDisplay.textContent = getDynamiteDisplayText();
    shopFreezeDisplay.textContent = state.freezes;
    refreshShopBtn.disabled = state.score < 50;
    renderShopEquippedBar();
    shopItemsContainer.innerHTML = '';

    currentShopStock.forEach((item) => {
      const card = document.createElement('div');
      card.className = `shop-item-pedestal ${item.bought ? 'sold' : ''}`;
      const affordable = state.score >= item.price;
      const available = !item.bought && item.canBuy(state);
      const artSvg = SHOP_ITEM_SVGS[item.id] || '';
      const priceHtml = item.isDiscount
        ? `<span class="old-price">$${item.originalPrice}</span> <span>$${item.price}</span>`
        : `<span>$${item.price}</span>`;

      card.innerHTML = `
        ${item.isDiscount && !item.bought ? '<span class="discount-ribbon">🔥 8折特惠</span>' : ''}
        <div class="shop-art-box">${artSvg}</div>
        <div>
          <div class="shop-item-title">${item.name.replace(/^[^\s]+\s/, '')}</div>
          <div class="shop-item-desc">${item.desc}</div>
        </div>
        ${item.bought ? '<div class="sold-stamp">已购买</div>' : ''}
        <button class="shop-buy-btn" ${(!affordable || !available) ? 'disabled' : ''}>
          ${item.bought ? '已装备 ✓' : `购买 ${priceHtml}`}
        </button>
      `;

      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (state.score >= item.price && !item.bought && item.canBuy(state)) {
          state.score -= item.price;
          state.displayedScore = state.score;
          item.apply(state);
          item.bought = true;
          shopkeeperQuote.textContent = pickQuote('buy');
          shopkeeperPortrait.classList.remove('cheer');
          void shopkeeperPortrait.offsetWidth;
          shopkeeperPortrait.classList.add('cheer');
          sfx.collect(false);
          forceUpdateHUD();
          updateBuffsBar();
          renderShop();
          saveCurrentRun('shop');
        } else if (!affordable) {
          shopkeeperQuote.textContent = pickQuote('broke');
        }
      });

      shopItemsContainer.appendChild(card);
    });
  }

  // Main Update Loop
  function update(dt) {
    state.elapsed += dt;

    if (Math.abs(state.displayedScore - state.score) > 0.5) {
      state.displayedScore += (state.score - state.displayedScore) * Math.min(1, dt * 12);
    } else {
      state.displayedScore = state.score;
    }

    for (const c of state.clouds) {
      c.x += c.speed * dt;
      if (c.x > W + 70) c.x = -70;
    }

    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.transitionTimer > 0) state.transitionTimer = Math.max(0, state.transitionTimer - dt);

    // Native Gamepad API polling (only when a gamepad is connected)
    if (hasGamepad && typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' && state.phase === 'playing') {
      const pads = navigator.getGamepads() || [];
      for (let gi = 0; gi < 2; gi++) {
        const gp = pads[gi];
        if (!gp || !gp.buttons) continue;
        if (gi === 1 && !isDualMode()) continue;
        const prev = gpPrevButtons[gi] || {};
        const aPressed = Boolean(gp.buttons[0] && gp.buttons[0].pressed);
        const bPressed = Boolean(gp.buttons[1] && gp.buttons[1].pressed);
        const xPressed = Boolean(gp.buttons[2] && gp.buttons[2].pressed);
        if (aPressed && !prev.a) launchHook(gi);
        if (bPressed && !prev.b) useDynamite(gi);
        if (xPressed && !prev.x && gi === 0) useFreeze();
        gpPrevButtons[gi] = { a: aPressed, b: bPressed, x: xPressed };
      }
    }

    // Update 3-biome ambient particles even on title screen for lively backdrop
    const curBiomeTrait = getBiome(state.level).traitId || 'sun';
    if (Array.isArray(state.ambientParticles)) {
      for (const ap of state.ambientParticles) {
        if (curBiomeTrait === 'lava') {
          ap.y -= ap.speed * dt;
          ap.x += Math.sin(state.elapsed * 2 + ap.phase) * 14 * dt;
          if (ap.y < GROUND_Y + 6) { ap.y = H - 8; ap.x = Math.random() * W; }
        } else if (curBiomeTrait === 'ice') {
          ap.y += ap.speed * 0.75 * dt;
          ap.x += Math.sin(state.elapsed * 1.4 + ap.phase) * 16 * dt;
          if (ap.y > H - 6) { ap.y = GROUND_Y + 4; ap.x = Math.random() * W; }
        } else {
          ap.y += Math.sin(state.elapsed * 0.9 + ap.phase) * 8 * dt;
          ap.x += 5 * dt;
          if (ap.x > W + 10) ap.x = -10;
        }
      }
    }

    if (state.phase !== 'playing') return;

    // Hitstop freeze frame for meaty impacts while particles continue
    if (state.hitstopTime > 0) {
      state.hitstopTime = Math.max(0, state.hitstopTime - dt);
      return;
    }

    state.autoSaveTimer -= dt;
    if (state.autoSaveTimer <= 0) {
      state.autoSaveTimer = 12;
      saveCurrentRun('playing');
    }

    const frozen = state.freezeTime > 0;
    if (frozen) {
      state.freezeTime = Math.max(0, state.freezeTime - dt);
    } else {
      state.levelElapsed += dt;
      state.timeLeft -= dt;

      // PK Finale $1500 Crown in last 15 seconds
      if (state.mode === 'pk' && state.timeLeft <= 15 && !state.pkFinaleSpawned) {
        state.pkFinaleSpawned = true;
        state.items.push(createItemObj('crown', W / 2, H - 82, { value: 1500, pkFinale: true }));
        sfx.bounty();
        spawnExplosion(W / 2, H - 82, '#ffd700', 22);
        addPopup(W / 2, H / 2 - 20, '👑 决胜皇冠降临！价值 $1,500!', '#ffd700');
      }

      const urgentNow = state.timeLeft <= 10;
      if (urgentNow !== state.wasUrgent) {
        state.wasUrgent = urgentNow;
        if (sfx.bgmEnabled) sfx.startBGM(getBgmState);
      }

      const wholeSec = Math.ceil(state.timeLeft);
      if (wholeSec !== state.lastWholeSec) {
        state.lastWholeSec = wholeSec;
        if (wholeSec > 0 && wholeSec <= 5) sfx.tick();
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateHUD();
        finishLevel();
        return;
      }

      for (const item of state.items) {
        if (item.vx !== 0) {
          item.x += item.vx * dt;
          if (item.x < 48) { item.x = 48; item.vx = Math.abs(item.vx); }
          else if (item.x > W - 48) { item.x = W - 48; item.vx = -Math.abs(item.vx); }
          if (item.type === 'bat') {
            item.y = (item.baseY || item.y) + Math.sin(state.elapsed * 4 + item.sparkleOffset) * 14;
          }
        }
        if (item.vy !== 0) {
          item.y += item.vy * dt;
          const topBound = GROUND_Y + 95;
          const botBound = H - 65;
          if (item.y < topBound) { item.y = topBound; item.vy = Math.abs(item.vy); }
          else if (item.y > botBound) { item.y = botBound; item.vy = -Math.abs(item.vy); }
        }
        if (item.shieldCount > 0) {
          item.shieldAngle = (item.shieldAngle || 0) + (item.shieldSpeed || 1.4) * dt;
        }
      }
    }

    // PK Mid-Air Hook Clash detection
    if (state.mode === 'pk' && state.miners.length === 2) {
      const m0 = state.miners[0];
      const m1 = state.miners[1];
      if (m0.hook.status === 'extending' && m1.hook.status === 'extending') {
        const t0 = Renderer.getHookTip(m0);
        const t1 = Renderer.getHookTip(m1);
        if (Math.hypot(t0.x - t1.x, t0.y - t1.y) <= 22) {
          m0.hook.status = 'retracting';
          m1.hook.status = 'retracting';
          const mx = (t0.x + t1.x) / 2;
          const my = (t0.y + t1.y) / 2;
          spawnExplosion(mx, my, '#ffd54f', 16);
          spawnRipple(mx, my, '#ffffff');
          sfx.crack();
          triggerShake(5, 0.16);
          state.hitstopTime = 0.045;
          addPopup(mx, my - 14, '⚔️ 钩爪对撞!', '#ffd54f');
        }
      }
    }

    const maxAngle = (74 * Math.PI) / 180;
    const winchTechBoost = 1 + getTechLevel('winch_speed') * 0.08;
    const turboBoost = state.buffs.turbo ? 1.4 : 1;

    for (const miner of state.miners) {
      if (miner.webbedTime > 0) miner.webbedTime = Math.max(0, miner.webbedTime - dt);
      if (miner.moodTimer > 0) {
        miner.moodTimer -= dt;
        if (miner.moodTimer <= 0 && miner.hook.status !== 'retracting') miner.mood = 'normal';
      }

      const feverBoost = miner.combo >= 3 ? 1.2 : 1;
      const webPenalty = miner.webbedTime > 0 ? 0.35 : 1;
      const speedMult = winchTechBoost * turboBoost * feverBoost;
      const hook = miner.hook;

      if (hook.status === 'swinging') {
        hook.angle += hook.swingDir * hook.swingSpeed * dt;
        if (hook.angle >= maxAngle) { hook.angle = maxAngle; hook.swingDir = -1; }
        else if (hook.angle <= -maxAngle) { hook.angle = -maxAngle; hook.swingDir = 1; }
      } else if (hook.status === 'extending') {
        const biomeExtendMult = getBiome(state.level).extendMult || 1;
        hook.length += hook.extendSpeed * speedMult * biomeExtendMult * dt;
        hook.winchRot += dt * 12 * speedMult;
        const tip = Renderer.getHookTip(miner);

        if (!hook.hasWarped) {
          for (const p of state.portals) {
            if (Math.hypot(tip.x - p.ax, tip.y - p.ay) <= p.r) {
              hook.hasWarped = true;
              hook.portalWarp = { entryX: p.ax, entryY: p.ay, exitX: p.bx, exitY: p.by, distToEntry: hook.length };
              spawnRipple(p.ax, p.ay, '#4fc3f7');
              spawnRipple(p.bx, p.by, '#ce93d8');
              sfx.portal();
              break;
            } else if (Math.hypot(tip.x - p.bx, tip.y - p.by) <= p.r) {
              hook.hasWarped = true;
              hook.portalWarp = { entryX: p.bx, entryY: p.by, exitX: p.ax, exitY: p.ay, distToEntry: hook.length };
              spawnRipple(p.bx, p.by, '#ce93d8');
              spawnRipple(p.ax, p.ay, '#4fc3f7');
              sfx.portal();
              break;
            }
          }
        }

        const newTip = Renderer.getHookTip(miner);

        // Coop Dual-Hook Assist: latching onto partner's heavy carried item doubles retract speed & +20% bonus
        if (state.mode === 'coop' && state.miners.length === 2 && hook.assistTarget === null) {
          const partner = state.miners[miner.index === 0 ? 1 : 0];
          if (partner && partner.hook.status === 'retracting' && partner.hook.grabbedItem && partner.hook.grabbedItem.weight >= 4 && partner.hook.assistedBy === null) {
            const pTip = Renderer.getHookTip(partner);
            const pItem = partner.hook.grabbedItem;
            const offsetX = Math.sin(partner.hook.angle) * (pItem.radius * 0.65);
            const offsetY = Math.cos(partner.hook.angle) * (pItem.radius * 0.65);
            if (Math.hypot(newTip.x - (pTip.x + offsetX), newTip.y - (pTip.y + offsetY)) <= pItem.radius + 14) {
              hook.assistTarget = partner.index;
              hook.status = 'retracting';
              partner.hook.assistedBy = miner.index;
              pItem._assistedBonus = true;
              spawnRipple(pTip.x, pTip.y, '#ffd700');
              sfx.bounty();
              addPopup(pTip.x, pTip.y - 16, '🤝 双钩合拉! 速度x2 收益+20%', '#ffd700');
              continue;
            }
          }
        }

        if (newTip.x <= 12 || newTip.x >= W - 12 || newTip.y >= H - 12 || hook.length >= MAX_ROPE_LEN) {
          hook.status = 'retracting';
          miner.combo = 0;
        } else {
          const magnetPad = state.buffs.magnet ? 22 : 7;
          for (let i = 0; i < state.items.length; i++) {
            const item = state.items[i];
            const isGoldTarget = item.type.startsWith('gold_') || item.type === 'crown' || item.type === 'chest';
            const goldTalentPad = (hasTalent('gold_magnet') && isGoldTarget) ? 14 : 0;
            const hitPad = ((state.buffs.magnet && item.valuable) ? magnetPad : 7) + goldTalentPad;
            if (checkItemCollision(newTip.x, newTip.y, item, hitPad)) {
              // Boss Crystal Rotating Shield deflection check
              if (item.type === 'boss_crystal' && item.shieldCount > 0) {
                const hitAng = Math.atan2(newTip.y - item.y, newTip.x - item.x);
                let blocked = false;
                for (let s = 0; s < item.shieldCount; s++) {
                  const centerA = (item.shieldAngle || 0) + (s * Math.PI * 2) / item.shieldCount;
                  let diff = Math.abs(((hitAng - centerA + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
                  if (diff <= 0.36) { blocked = true; break; }
                }
                if (blocked) {
                  spawnExplosion(newTip.x, newTip.y, '#80deea', 12);
                  sfx.crack();
                  state.hitstopTime = 0.04;
                  addPopup(newTip.x, newTip.y - 12, '🛡️ 护盾弹开!', '#80deea');
                  hook.status = 'retracting';
                  hook.grabbedItem = null;
                  break;
                }
              }

              spawnRipple(item.x, item.y, item.color || '#ffd54f');
              spawnExplosion(item.x, item.y, item.color || '#ffd54f', 8);

              if (item.type === 'bat') {
                state.items.splice(i, 1);
                const stolen = Math.min(state.score, 80);
                state.score -= stolen;
                miner.earned = Math.max(0, miner.earned - stolen);
                miner.combo = 0;
                sfx.bat();
                triggerShake(5, 0.18);
                addPopup(item.x, item.y - 12, `🦇 蝙蝠偷走 $${stolen}!`, '#ce93d8');
                hook.status = 'retracting';
                hook.grabbedItem = null;
              } else if (item.type === 'spider') {
                state.items.splice(i, 1);
                miner.webbedTime = 2.2;
                miner.combo = 0;
                sfx.web();
                addPopup(item.x, item.y - 12, '🕷️ 被蛛网缠住! 减速', '#eceff1');
                hook.status = 'retracting';
                hook.grabbedItem = null;
              } else if (item.type === 'boss_crystal') {
                item.hp = (item.hp !== undefined ? item.hp : 3) - 1;
                sfx.crack();
                triggerShake(6, 0.2);
                state.hitstopTime = 0.055;
                const curBiome = getBiome(state.level);
                const gemTalMult = hasTalent('gem_resonance') ? 1.25 : 1;
                const shardBonus = Math.round(250 * (curBiome.diamondMult || 1) * gemTalMult);
                state.score += shardBonus;
                state.levelEarned += shardBonus;
                miner.earned += shardBonus;
                profile.totalGold += shardBonus;
                spawnFlyingCoins(item.x, item.y, 5);

                if (item.hp <= 0) {
                  state.items.splice(i, 1);
                  const bossClearReward = Math.round(item.value * (curBiome.diamondMult || 1) * gemTalMult);
                  state.score += bossClearReward;
                  state.levelEarned += bossClearReward;
                  miner.earned += bossClearReward;
                  profile.totalGold += bossClearReward;
                  unlockAchievement('boss_slayer');
                  spawnExplosion(item.x, item.y, '#80deea', 38);
                  addPopup(item.x, item.y - 16, `💥 Boss击碎! +$${shardBonus + bossClearReward}`, '#ffd54f');
                  state.items.push(createItemObj('diamond', Math.max(55, item.x - 42), item.y));
                  state.items.push(createItemObj('ruby', Math.min(W - 55, item.x + 42), item.y));
                  state.items.push(createItemObj('ruby', item.x, Math.max(GROUND_Y + 80, item.y - 44)));
                  sfx.levelClear();
                } else {
                  addPopup(item.x, item.y - 16, `⛏️ 水晶裂开! +$${shardBonus} (${item.hp}/3)`, '#80deea');
                }
                if (state.mode !== 'pk' && state.score > profile.highScore) profile.highScore = state.score;
                updateBountyProgress(miner, item);
                persistProfile();
                hook.status = 'retracting';
                hook.grabbedItem = null;
              } else if (item.type === 'hard_rock') {
                state.items.splice(i, 1);
                const lootPool = ['gold_medium', 'ruby', 'diamond'];
                state.items.push(createItemObj(lootPool[Math.floor(Math.random() * lootPool.length)], item.x, item.y));
                sfx.crack();
                triggerShake(4, 0.16);
                state.hitstopTime = 0.05;
                spawnExplosion(item.x, item.y, '#b0bec5', 18);
                addPopup(item.x, item.y - 12, '💥 破壳! 发现宝物!', '#80deea');
                hook.status = 'retracting';
                hook.grabbedItem = null;
              } else if (item.type === 'tnt') {
                state.items.splice(i, 1);
                triggerTNT(item);
                hook.status = 'retracting';
                hook.grabbedItem = null;
                miner.combo = 0;
                checkMineCleared();
              } else {
                state.items.splice(i, 1);
                item._grabbedViaPortal = Boolean(hook.portalWarp);
                hook.grabbedItem = item;
                hook.status = 'retracting';
                miner.mood = item.weight >= 4 ? 'pulling' : 'normal';
                miner.winchSfxTimer = 0.15;
                if (item.weight >= 6) state.hitstopTime = 0.045;
                if (!rockTipShown && item.type === 'rock_large' && state.mode === 'classic' && miner.dynamite > 0) {
                  rockTipShown = true;
                  state.tutorialTip = `💣 拉到大石头按 ${formatKeyCode((profile.keyBindings || DEFAULT_KEY_BINDINGS).p1Bomb)} 可炸掉！`;
                }
                sfx.grab(item.weight >= 4);
                updateHUD();
              }
              break;
            }
          }
        }
      } else if (hook.status === 'retracting') {
        // Assisting partner in Coop stays locked until partner finishes pulling
        if (hook.assistTarget !== null && hook.assistTarget !== undefined) {
          const partner = state.miners[hook.assistTarget];
          if (!partner || partner.hook.status !== 'retracting' || !partner.hook.grabbedItem) {
            hook.assistTarget = null;
            hook.status = 'swinging';
            hook.length = BASE_ROPE_LEN;
          }
          continue;
        }

        const tip = Renderer.getHookTip(miner);
        // Combo sparkle trail on retracting hook
        if (miner.combo >= 2 && Math.random() < 0.35) {
          state.particles.push({
            x: tip.x + (Math.random() - 0.5) * 8,
            y: tip.y + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 24,
            vy: (Math.random() - 0.5) * 24,
            r: 2 + Math.random() * 2,
            color: miner.combo >= 3 ? '#ffd54f' : '#80deea',
            life: 0.25,
          });
        }

        const inGeyser = state.geysers.some((g) => Math.abs(tip.x - g.x) <= g.width * 0.55);
        const geyserBoost = inGeyser ? 1.45 : 1;
        const emptyTalBoost = (!hook.grabbedItem && hasTalent('quick_return')) ? 1.45 : 1;

        let speed = hook.baseRetractSpeed * speedMult * geyserBoost * webPenalty * emptyTalBoost;
        if (hook.grabbedItem) {
          const strengthBoost = state.buffs.strength ? 1.8 : 1;
          const heavyTalBoost = (hook.grabbedItem.weight >= 4 && hasTalent('heavy_lifter')) ? 1.35 : 1;
          const assistBoost = hook.assistedBy !== null && hook.assistedBy !== undefined ? 2.0 : 1;
          speed = Math.max(42, (hook.baseRetractSpeed * winchTechBoost * strengthBoost * feverBoost * geyserBoost * webPenalty * heavyTalBoost * assistBoost) / hook.grabbedItem.weight);
          if (hook.grabbedItem.weight >= 3.5) {
            miner.winchSfxTimer -= dt;
            if (miner.winchSfxTimer <= 0) {
              sfx.winchClick();
              miner.winchSfxTimer = 0.28;
            }
          }
        }
        hook.length -= speed * dt;
        hook.winchRot -= dt * (speed / 45);

        if (hook.portalWarp && hook.length <= hook.portalWarp.distToEntry) {
          spawnRipple(hook.portalWarp.entryX, hook.portalWarp.entryY, '#4fc3f7');
          hook.portalWarp = null;
        }

        if (hook.length <= BASE_ROPE_LEN) {
          hook.length = BASE_ROPE_LEN;
          hook.portalWarp = null;
          hook.hasWarped = false;
          if (hook.assistedBy !== null && hook.assistedBy !== undefined && state.miners[hook.assistedBy]) {
            state.miners[hook.assistedBy].hook.assistTarget = null;
            state.miners[hook.assistedBy].hook.status = 'swinging';
            state.miners[hook.assistedBy].hook.length = BASE_ROPE_LEN;
            hook.assistedBy = null;
          }
          if (hook.grabbedItem) {
            resolveGrabbedReward(miner, hook.grabbedItem);
            hook.grabbedItem = null;
            if (state.tutorialTip && state.tutorialTip.includes('大石头')) state.tutorialTip = '';
            checkMineCleared();
          }
          hook.status = 'swinging';
          if (miner.mood === 'pulling') miner.mood = 'normal';
          updateHUD();
        }
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += 95 * dt;
      rp.life -= dt;
      if (rp.life <= 0) state.ripples.splice(i, 1);
    }
    for (let i = state.flyingCoins.length - 1; i >= 0; i--) {
      const fc = state.flyingCoins[i];
      fc.progress += dt * 2.1;
      if (fc.progress >= 1) state.flyingCoins.splice(i, 1);
      else if (fc.progress > 0) {
        const t = fc.progress;
        fc.x = fc.startX + (fc.targetX - fc.startX) * t;
        fc.y = fc.startY + (fc.targetY - fc.startY) * t - Math.sin(t * Math.PI) * 38;
      }
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    updateHUD();
  }

  let mascotThrottleTimer = 0;
  let lastRenderedPhase = '';
  function gameLoop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - state.lastTime) / 1000);
    state.lastTime = timestamp;
    update(dt);

    if (state.phase !== lastRenderedPhase) {
      lastRenderedPhase = state.phase;
      needsCanvasRedraw = true;
    }

    if (state.phase === 'playing' || needsCanvasRedraw) {
      Renderer.renderFrame(ctx, state, profile, currentDPR);
      needsCanvasRedraw = false;
    }

    if (!skinsOverlay.classList.contains('hidden')) {
      renderSkinPreviewFrame();
    }
    if (!startOverlay.classList.contains('hidden')) {
      mascotThrottleTimer -= dt;
      if (mascotThrottleTimer <= 0) {
        mascotThrottleTimer = 0.033;
        renderTitleMascotFrame();
      }
    }
    requestAnimationFrame(gameLoop);
  }

  // Event Listeners
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      if (seedBar) seedBar.classList.toggle('dimmed', state.mode === 'daily');
      setupMinersForMode();
      updateContinueButton();
    });
  });

  if (randomSeedBtn) {
    randomSeedBtn.addEventListener('click', () => {
      const code = Math.floor(1000 + Math.random() * 9000);
      if (customSeedInput) customSeedInput.value = `GOLD-${code}`;
      sfx.shoot();
    });
  }

  startBtn.addEventListener('click', startNewGame);
  continueSaveBtn.addEventListener('click', resumeSavedRun);
  document.getElementById('retryBtn').addEventListener('click', startNewGame);

  document.getElementById('levelSelectBtn').addEventListener('click', () => {
    levelSelectTab = state.mode === 'coop' ? 'coop' : 'classic';
    renderLevelSelect();
    levelSelectOverlay.classList.remove('hidden');
  });
  tabClassicBtn.addEventListener('click', () => { levelSelectTab = 'classic'; renderLevelSelect(); });
  tabCoopBtn.addEventListener('click', () => { levelSelectTab = 'coop'; renderLevelSelect(); });
  enterAbyssBtn.addEventListener('click', () => startFromLevel(13, levelSelectTab));

  document.getElementById('techBtn').addEventListener('click', () => {
    renderTechTree();
    techOverlay.classList.remove('hidden');
  });
  document.getElementById('closeTechBtn').addEventListener('click', () => techOverlay.classList.add('hidden'));

  document.getElementById('keysBtn').addEventListener('click', () => {
    listeningKeyAction = null;
    renderKeyBindings();
    keysOverlay.classList.remove('hidden');
  });
  document.getElementById('resetKeysBtn').addEventListener('click', () => {
    listeningKeyAction = null;
    profile.keyBindings = { ...DEFAULT_KEY_BINDINGS };
    persistProfile();
    renderKeyBindings();
  });
  document.getElementById('closeKeysBtn').addEventListener('click', () => {
    listeningKeyAction = null;
    keysOverlay.classList.add('hidden');
  });

  document.getElementById('skinsBtn').addEventListener('click', () => {
    renderSkinsWorkshop();
    skinsOverlay.classList.remove('hidden');
  });
  skinTabP1.addEventListener('click', () => {
    skinEditSlot = 'p1';
    skinPreviewOverride = { hat: null, claw: null };
    renderSkinsWorkshop();
  });
  skinTabP2.addEventListener('click', () => {
    skinEditSlot = 'p2';
    skinPreviewOverride = { hat: null, claw: null };
    renderSkinsWorkshop();
  });
  previewActionBtn.addEventListener('click', () => {
    skinPreviewModeIdx = (skinPreviewModeIdx + 1) % PREVIEW_MODES.length;
    previewActionBtn.textContent = PREVIEW_MODES[skinPreviewModeIdx].label;
    renderSkinPreviewFrame();
  });
  document.getElementById('closeSkinsBtn').addEventListener('click', () => {
    skinPreviewOverride = { hat: null, claw: null };
    skinsOverlay.classList.add('hidden');
  });

  switchSaveSlotBtn.addEventListener('click', openSaveSelectScreen);

  document.getElementById('helpBtn').addEventListener('click', () => helpOverlay.classList.remove('hidden'));
  helpFromPauseBtn.addEventListener('click', () => helpOverlay.classList.remove('hidden'));
  document.getElementById('closeHelpBtn').addEventListener('click', () => helpOverlay.classList.add('hidden'));

  exportSaveBtn.addEventListener('click', () => openSaveTransfer('export', activeSlotId));
  importSaveBtn.addEventListener('click', () => openSaveTransfer('import', activeSlotId));
  closeSaveTransferBtn.addEventListener('click', () => saveTransferOverlay.classList.add('hidden'));
  toggleTransferFormatBtn.addEventListener('click', () => {
    transferFormat = transferFormat === 'code' ? 'json' : 'code';
    refreshExportContent();
  });

  copySaveJsonBtn.addEventListener('click', () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(saveTransferText.value).then(() => {
        saveTransferStatus.textContent = '✓ 已复制备份文本到剪贴板！';
      }).catch(() => {
        saveTransferStatus.textContent = '请手动全选文本框并按 Ctrl+C 复制';
      });
    } else {
      if (saveTransferText.select) saveTransferText.select();
      saveTransferStatus.textContent = '请按 Ctrl+C 复制选中内容';
    }
  });

  downloadSaveJsonBtn.addEventListener('click', () => {
    try {
      const blob = new Blob([saveTransferText.value], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = transferFormat === 'code'
        ? `gold_miner_${transferTargetSlotId}.gmsave`
        : `gold_miner_${transferTargetSlotId}.json`;
      a.click();
      URL.revokeObjectURL(url);
      saveTransferStatus.textContent = '✓ 已触发下载备份文件！';
    } catch {
      saveTransferStatus.textContent = '当前环境不支持直接下载，请复制文本保存';
      saveTransferStatus.classList.add('error');
    }
  });

  pickImportFileBtn.addEventListener('click', () => saveImportFile.click && saveImportFile.click());
  saveImportFile.addEventListener('change', (e) => {
    const file = e.target && e.target.files && e.target.files[0];
    if (!file || typeof FileReader === 'undefined') return;
    const reader = new FileReader();
    reader.onload = () => {
      saveTransferText.value = String(reader.result || '');
      saveTransferStatus.textContent = `已读取文件：${file.name}，点击“确认导入覆盖”生效`;
      saveTransferStatus.classList.remove('error');
    };
    reader.readAsText(file);
  });

  confirmImportSaveBtn.addEventListener('click', () => {
    try {
      const imported = Storage.importSlotJson(transferTargetSlotId, saveTransferText.value);
      if (transferTargetSlotId === activeSlotId) {
        profile = imported;
        applySettingsToUI();
        persistProfile();
        if (!achievementsOverlay.classList.contains('hidden')) renderAchievements();
      }
      if (!saveSelectOverlay.classList.contains('hidden')) renderSaveSlots();
      saveTransferStatus.textContent = '✓ 导入成功！进度已保存至该存档位。';
      saveTransferStatus.classList.remove('error');
    } catch (err) {
      saveTransferStatus.textContent = `⚠️ ${err.message || '导入失败'}`;
      saveTransferStatus.classList.add('error');
    }
  });

  document.getElementById('guideBtn').addEventListener('click', () => {
    renderGuide();
    guideOverlay.classList.remove('hidden');
  });
  document.getElementById('closeGuideBtn').addEventListener('click', () => guideOverlay.classList.add('hidden'));

  document.getElementById('achievementsBtn').addEventListener('click', () => {
    confirmingReset = false;
    resetSaveBtn.textContent = '🗑️ 重置当前存档';
    renderAchievements();
    achievementsOverlay.classList.remove('hidden');
  });
  document.getElementById('closeAchievementsBtn').addEventListener('click', () => achievementsOverlay.classList.add('hidden'));

  resetSaveBtn.addEventListener('click', () => {
    if (!confirmingReset) {
      confirmingReset = true;
      resetSaveBtn.textContent = '⚠️ 再次点击确认清空';
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = setTimeout(() => {
        confirmingReset = false;
        resetSaveBtn.textContent = '🗑️ 重置当前存档';
      }, 3000);
      return;
    }
    clearTimeout(resetConfirmTimer);
    confirmingReset = false;
    Storage.deleteSlot(activeSlotId);
    profile = Storage.loadSlot(activeSlotId);
    applySettingsToUI();
    persistProfile();
    resetSaveBtn.textContent = '✓ 已清空当前存档';
    renderAchievements();
  });

  finishEarlyBtn.addEventListener('click', () => {
    if (state.phase === 'playing' && (state.mode === 'classic' || state.mode === 'coop') && state.score >= state.target) {
      finishLevel(true);
    }
  });

  document.getElementById('nextLevelBtn').addEventListener('click', () => startLevel(state.level + 1, false));
  document.getElementById('continueDeepBtn').addEventListener('click', () => {
    victoryOverlay.classList.add('hidden');
    openTalentDraft();
  });

  refreshShopBtn.addEventListener('click', () => {
    if (state.score >= 50) {
      state.score -= 50;
      state.displayedScore = state.score;
      rollShopStock();
      shopkeeperQuote.textContent = pickQuote('refresh');
      sfx.shoot();
      forceUpdateHUD();
      renderShop();
      saveCurrentRun('shop');
    }
  });

  const openPause = () => {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    if (state.mode === 'classic' || state.mode === 'coop') {
      const th = getStarThresholds(state.target);
      pauseStarGuide.textContent = `⭐ 评星标准：1★ $${th.s1} · 2★ $${th.s2} · 3★ $${th.s3}`;
    } else if (state.mode === 'pk') {
      pauseStarGuide.textContent = `⚔️ 当前比分：1P $${state.miners[0].earned} vs 2P $${state.miners[1].earned}`;
    } else if (state.mode === 'daily') {
      pauseStarGuide.textContent = `📅 每日挑战 (${getTodayDateKey()}) · 当前 $${state.score}`;
    } else {
      pauseStarGuide.textContent = `⏳ 当前第 ${state.level} 波 · 累计金币 $${state.score}`;
    }
    pauseOverlay.classList.remove('hidden');
  };

  document.getElementById('resumeBtn').addEventListener('click', () => {
    if (state.phase === 'paused') {
      state.phase = 'playing';
      pauseOverlay.classList.add('hidden');
      forceUpdateHUD();
    }
  });

  restartLevelBtn.addEventListener('click', restartCurrentLevel);

  const returnToMenu = () => {
    state.phase = 'start';
    sfx.stopBGM();
    state.items = [];
    state.geysers = [];
    state.portals = [];
    setupMinersForMode();
    hideAllOverlays();
    gameWrapper.classList.add('at-title');
    startOverlay.classList.remove('hidden');
    updateBuffsBar();
    updateTouchControls();
    forceUpdateHUD();
    updateContinueButton();
  };

  saveFromPauseBtn.addEventListener('click', () => {
    saveCurrentRun('playing');
    returnToMenu();
  });

  saveFromShopBtn.addEventListener('click', () => {
    saveCurrentRun('shop');
    returnToMenu();
  });

  // Fix 1: Abandoning the run clears the current mode's auto-save
  document.getElementById('restartFromPauseBtn').addEventListener('click', () => {
    clearSavedRun(state.mode);
    returnToMenu();
  });

  document.getElementById('closeLevelSelectBtn').addEventListener('click', () => {
    if (state.phase === 'gameover') returnToMenu();
    else levelSelectOverlay.classList.add('hidden');
  });

  document.getElementById('openLevelsFromOverBtn').addEventListener('click', () => {
    gameOverOverlay.classList.add('hidden');
    levelSelectTab = state.mode === 'coop' ? 'coop' : 'classic';
    renderLevelSelect();
    levelSelectOverlay.classList.remove('hidden');
  });

  document.getElementById('backToMenuBtn').addEventListener('click', returnToMenu);
  document.getElementById('victoryMenuBtn').addEventListener('click', () => {
    if (currentShopStock.length === 0) rollShopStock();
    saveCurrentRun('shop');
    returnToMenu();
  });

  pauseBtn.addEventListener('click', () => {
    if (state.phase === 'playing') openPause();
    else if (state.phase === 'paused') {
      state.phase = 'playing';
      pauseOverlay.classList.add('hidden');
      forceUpdateHUD();
    }
  });

  volumeBtn.addEventListener('click', () => volumePopover.classList.toggle('hidden'));
  sfxVolumeSlider.addEventListener('input', () => {
    const val = Number(sfxVolumeSlider.value);
    sfx.sfxVolume = val / 100;
    profile.settings.sfxVolume = sfx.sfxVolume;
    sfxVolumeText.textContent = `${val}%`;
    Storage.saveProfile(profile);
  });
  bgmVolumeSlider.addEventListener('input', () => {
    const val = Number(bgmVolumeSlider.value);
    sfx.bgmVolume = val / 100;
    profile.settings.bgmVolume = sfx.bgmVolume;
    bgmVolumeText.textContent = `${val}%`;
    Storage.saveProfile(profile);
  });
  shakeToggle.addEventListener('change', () => {
    profile.settings.screenShake = Boolean(shakeToggle.checked);
    Storage.saveProfile(profile);
  });
  aimScaleToggle.addEventListener('change', () => {
    profile.settings.aimScale = Boolean(aimScaleToggle.checked);
    Storage.saveProfile(profile);
  });

  // Fix 4: Click outside closes volume popover & auto-pause when tab becomes hidden
  document.addEventListener('pointerdown', (e) => {
    if (!volumePopover.classList.contains('hidden')) {
      const insidePopover = volumePopover.contains && volumePopover.contains(e.target);
      if (!insidePopover && e.target !== volumeBtn) {
        volumePopover.classList.add('hidden');
      }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase === 'playing') {
      openPause();
    }
  });

  musicBtn.addEventListener('click', () => {
    sfx.bgmEnabled = !sfx.bgmEnabled;
    profile.settings.bgmEnabled = sfx.bgmEnabled;
    musicBtn.classList.toggle('muted', !sfx.bgmEnabled);
    Storage.saveProfile(profile);
    if (sfx.bgmEnabled) sfx.startBGM(getBgmState);
    else sfx.stopBGM();
  });

  soundBtn.addEventListener('click', () => {
    sfx.enabled = !sfx.enabled;
    profile.settings.sfxEnabled = sfx.enabled;
    soundBtn.textContent = sfx.enabled ? '🔊' : '🔇';
    soundBtn.classList.toggle('muted', !sfx.enabled);
    Storage.saveProfile(profile);
  });

  fullscreenBtn.addEventListener('click', () => {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen();
    } else if (gameWrapper.requestFullscreen) {
      gameWrapper.requestFullscreen();
    }
  });

  freezeBtn.addEventListener('click', useFreeze);
  dynamiteBtn.addEventListener('click', () => useDynamite(null));

  touchP1Hook.addEventListener('pointerdown', (e) => { e.preventDefault(); launchHook(0); });
  touchP2Hook.addEventListener('pointerdown', (e) => { e.preventDefault(); launchHook(1); });
  touchFreezeBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); useFreeze(); });
  touchBombBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); useDynamite(null); });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (isDualMode()) {
      const rect = canvas.getBoundingClientRect();
      launchHook((e.clientX - rect.left) < rect.width / 2 ? 0 : 1);
    } else {
      launchHook(0);
    }
  });

  window.addEventListener('keydown', (e) => {
    // Capture key when rebinding custom keys
    if (listeningKeyAction) {
      e.preventDefault();
      profile.keyBindings[listeningKeyAction] = e.code;
      listeningKeyAction = null;
      persistProfile();
      renderKeyBindings();
      return;
    }

    const kb = profile.keyBindings || DEFAULT_KEY_BINDINGS;

    if (state.phase === 'playing') {
      if (e.code === kb.freeze) {
        e.preventDefault();
        useFreeze();
      } else if (e.code === kb.p1Hook || (!isDualMode() && (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter'))) {
        e.preventDefault();
        launchHook(0);
      } else if (e.code === kb.p1Bomb || (!isDualMode() && e.code === 'ArrowUp')) {
        e.preventDefault();
        useDynamite(0);
      } else if (isDualMode() && (e.code === kb.p2Hook || e.code === 'Enter')) {
        e.preventDefault();
        launchHook(1);
      } else if (isDualMode() && e.code === kb.p2Bomb) {
        e.preventDefault();
        useDynamite(1);
      }
    }

    if (e.code === kb.pause || e.code === 'Escape') {
      if (state.phase === 'playing') openPause();
      else if (state.phase === 'paused') {
        state.phase = 'playing';
        pauseOverlay.classList.add('hidden');
        forceUpdateHUD();
      }
    }
  });

  openSaveSelectScreen();
  forceUpdateHUD();
  requestAnimationFrame(gameLoop);
})();
