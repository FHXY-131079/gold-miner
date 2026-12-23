window.GoldMiner = window.GoldMiner || {};

window.GoldMiner.Storage = (() => {
  const Config = window.GoldMiner.Config;
  const SLOT_IDS = ['slot_1', 'slot_2', 'slot_3'];
  const ACTIVE_SLOT_KEY = 'gold_miner_active_slot_v3';
  const LEGACY_V2_KEY = 'gold_miner_profile_v2';
  const LEGACY_STORAGE_KEYS = [
    'gold_miner_profile_v1',
    'gold_miner_high_score_v2',
    'gold_miner_high_score_v1',
  ];

  function getSlotKey(slotId) {
    return `gold_miner_save_${slotId}`;
  }

  function defaultSlotName(slotId) {
    const idx = SLOT_IDS.indexOf(slotId);
    return `存档 ${idx >= 0 ? idx + 1 : 1}`;
  }

  function isValidSlotId(slotId) {
    return SLOT_IDS.includes(slotId);
  }

  function getActiveSlotId() {
    try {
      const saved = localStorage.getItem(ACTIVE_SLOT_KEY);
      if (isValidSlotId(saved)) return saved;
    } catch {
      // Ignore storage errors
    }
    return SLOT_IDS[0];
  }

  function setActiveSlotId(slotId) {
    if (!isValidSlotId(slotId)) return;
    try {
      localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
    } catch {
      // Ignore storage errors
    }
  }

  function createDefaultProfile(slotId = 'slot_1', slotName = null) {
    const safeId = isValidSlotId(slotId) ? slotId : 'slot_1';
    return {
      slotId: safeId,
      slotName: slotName || defaultSlotName(safeId),
      updatedAt: Date.now(),
      highScore: 0,
      totalGold: 0,
      spentGold: 0,
      gamesPlayed: 0,
      bestLevel: 1,
      bestCombo: 0,
      bombsUsed: 0,
      clocksGrabbed: 0,
      bountiesCompleted: 0,
      unlocked: [],
      leaderboard: [],
      modeStars: { classic: {}, coop: {} },
      techLevels: {
        winch_speed: 0,
        shop_discount: 0,
        start_bomb: 0,
        lucky_bag: 0,
      },
      dailyRecords: {},
      equippedSkins: {
        p1: { hat: 'classic', claw: 'steel' },
        p2: { hat: 'classic', claw: 'steel' },
      },
      keyBindings: { ...Config.DEFAULT_KEY_BINDINGS },
      pkStats: { p1Wins: 0, p2Wins: 0, draws: 0 },
      settings: {
        sfxVolume: 0.8,
        bgmVolume: 0.6,
        sfxEnabled: true,
        bgmEnabled: false,
        screenShake: true,
        aimScale: true,
      },
      savedRuns: {
        classic: null,
        coop: null,
        pk: null,
        endless: null,
        daily: null,
      },
    };
  }

  function normalizeProfile(rawObj, slotId = 'slot_1') {
    const safeId = isValidSlotId(slotId) ? slotId : 'slot_1';
    const def = createDefaultProfile(safeId);
    if (!rawObj || typeof rawObj !== 'object') return def;

    const parsed = { ...def, ...rawObj };
    parsed.slotId = safeId;
    if (typeof parsed.slotName !== 'string' || !parsed.slotName.trim()) {
      parsed.slotName = defaultSlotName(safeId);
    } else {
      parsed.slotName = parsed.slotName.trim().slice(0, 14);
    }
    parsed.updatedAt = typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now();
    if (!Array.isArray(parsed.unlocked)) parsed.unlocked = [];
    if (!Array.isArray(parsed.leaderboard)) parsed.leaderboard = [];

    if (!parsed.modeStars) parsed.modeStars = { classic: parsed.levelStars || {}, coop: {} };
    if (!parsed.modeStars.classic) parsed.modeStars.classic = {};
    if (!parsed.modeStars.coop) parsed.modeStars.coop = {};
    if (!parsed.pkStats) parsed.pkStats = { p1Wins: 0, p2Wins: 0, draws: 0 };
    if (!parsed.dailyRecords) parsed.dailyRecords = {};
    parsed.techLevels = { ...def.techLevels, ...(parsed.techLevels || {}) };
    parsed.keyBindings = { ...def.keyBindings, ...(parsed.keyBindings || {}) };
    parsed.settings = { ...def.settings, ...(parsed.settings || {}) };
    parsed.savedRuns = { ...def.savedRuns, ...(parsed.savedRuns || {}) };

    // Migrate legacy flat equippedSkins { hat, claw } into per-player { p1, p2 }
    if (!parsed.equippedSkins || !parsed.equippedSkins.p1) {
      const legacy = parsed.equippedSkins || {};
      parsed.equippedSkins = {
        p1: { hat: legacy.hat || 'classic', claw: legacy.claw || 'steel' },
        p2: { hat: 'classic', claw: 'steel' },
      };
    }
    if (!parsed.equippedSkins.p2) {
      parsed.equippedSkins.p2 = { hat: 'classic', claw: 'steel' };
    }

    // Migrate legacy single savedRun slot into per-mode savedRuns
    if (parsed.savedRun && parsed.savedRun.mode) {
      const mode = parsed.savedRun.mode;
      if (!parsed.savedRuns[mode]) {
        parsed.savedRuns[mode] = parsed.savedRun;
      }
      delete parsed.savedRun;
    }

    return parsed;
  }

  function clearLegacySaves() {
    try {
      LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      // Ignore storage errors
    }
  }

  function migrateLegacySaves() {
    clearLegacySaves();
    try {
      const legacyRaw = localStorage.getItem(LEGACY_V2_KEY);
      if (!legacyRaw) return;
      const slot1Key = getSlotKey('slot_1');
      if (!localStorage.getItem(slot1Key)) {
        const parsed = normalizeProfile(JSON.parse(legacyRaw), 'slot_1');
        localStorage.setItem(slot1Key, JSON.stringify(parsed));
        setActiveSlotId('slot_1');
      }
      localStorage.removeItem(LEGACY_V2_KEY);
    } catch {
      // Ignore migration parse/storage errors
    }
  }

  function listSlots() {
    migrateLegacySaves();
    return SLOT_IDS.map((slotId) => {
      try {
        const raw = localStorage.getItem(getSlotKey(slotId));
        if (!raw) {
          return {
            slotId,
            exists: false,
            slotName: defaultSlotName(slotId),
            totalGold: 0,
            highScore: 0,
            bestLevel: 1,
            achCount: 0,
            clearedClassic: 0,
            clearedCoop: 0,
            activeRunsCount: 0,
            updatedAt: 0,
            profile: null,
          };
        }
        const prof = normalizeProfile(JSON.parse(raw), slotId);
        const clearedClassic = Object.values((prof.modeStars && prof.modeStars.classic) || {}).filter((s) => s > 0).length;
        const clearedCoop = Object.values((prof.modeStars && prof.modeStars.coop) || {}).filter((s) => s > 0).length;
        const activeRunsCount = Object.values(prof.savedRuns || {}).filter(Boolean).length;
        const modePriority = ['classic', 'coop', 'daily', 'endless', 'pk'];
        let latestRun = null;
        for (const m of modePriority) {
          if (prof.savedRuns && prof.savedRuns[m]) {
            const r = prof.savedRuns[m];
            latestRun = { mode: m, level: r.level || 1, score: r.score || 0, savedAt: r.savedAt || 'playing' };
            break;
          }
        }
        return {
          slotId,
          exists: true,
          slotName: prof.slotName,
          totalGold: prof.totalGold || 0,
          highScore: prof.highScore || 0,
          bestLevel: prof.bestLevel || 1,
          achCount: (prof.unlocked || []).length,
          clearedClassic,
          clearedCoop,
          activeRunsCount,
          latestRun,
          updatedAt: prof.updatedAt || 0,
          profile: prof,
        };
      } catch {
        return {
          slotId,
          exists: false,
          slotName: defaultSlotName(slotId),
          totalGold: 0,
          highScore: 0,
          bestLevel: 1,
          achCount: 0,
          clearedClassic: 0,
          clearedCoop: 0,
          activeRunsCount: 0,
          updatedAt: 0,
          profile: null,
        };
      }
    });
  }

  function saveSlot(slotId, profile) {
    const safeId = isValidSlotId(slotId) ? slotId : getActiveSlotId();
    const nextProfile = normalizeProfile(profile, safeId);
    nextProfile.slotId = safeId;
    nextProfile.updatedAt = Date.now();
    try {
      localStorage.setItem(getSlotKey(safeId), JSON.stringify(nextProfile));
    } catch {
      // Ignore storage quota issues
    }
    return nextProfile;
  }

  function loadSlot(slotId) {
    migrateLegacySaves();
    const safeId = isValidSlotId(slotId) ? slotId : getActiveSlotId();
    setActiveSlotId(safeId);
    try {
      const raw = localStorage.getItem(getSlotKey(safeId));
      if (raw) {
        return normalizeProfile(JSON.parse(raw), safeId);
      }
    } catch {
      // Fall through to default creation
    }
    const created = createDefaultProfile(safeId);
    saveSlot(safeId, created);
    return created;
  }

  function deleteSlot(slotId) {
    if (!isValidSlotId(slotId)) return;
    try {
      localStorage.removeItem(getSlotKey(slotId));
    } catch {
      // Ignore storage errors
    }
  }

  function renameSlot(slotId, newName) {
    if (!isValidSlotId(slotId)) return null;
    const trimmed = String(newName || '').trim().slice(0, 14) || defaultSlotName(slotId);
    try {
      const raw = localStorage.getItem(getSlotKey(slotId));
      const prof = raw ? normalizeProfile(JSON.parse(raw), slotId) : createDefaultProfile(slotId);
      prof.slotName = trimmed;
      return saveSlot(slotId, prof);
    } catch {
      return null;
    }
  }

  function encodeBase64Utf8(str) {
    try {
      if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
        const bytes = new TextEncoder().encode(str);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin);
      }
    } catch {
      // Fallback below
    }
    if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64');
    return btoa(unescape(encodeURIComponent(str)));
  }

  function decodeBase64Utf8(b64) {
    try {
      if (typeof TextDecoder !== 'undefined' && typeof atob === 'function') {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
      }
    } catch {
      // Fallback below
    }
    if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
    return decodeURIComponent(escape(atob(b64)));
  }

  function exportSlotJson(profile) {
    return JSON.stringify({
      format: 'gold_miner_slot_v3',
      exportedAt: new Date().toISOString(),
      profile: normalizeProfile(profile, profile && profile.slotId ? profile.slotId : getActiveSlotId()),
    }, null, 2);
  }

  function exportSlotCode(profile) {
    const compact = JSON.stringify({
      format: 'gold_miner_slot_v3',
      exportedAt: new Date().toISOString(),
      profile: normalizeProfile(profile, profile && profile.slotId ? profile.slotId : getActiveSlotId()),
    });
    return `GM3:${encodeBase64Utf8(compact)}`;
  }

  function importSlotJson(slotId, rawInput) {
    const safeId = isValidSlotId(slotId) ? slotId : getActiveSlotId();
    const cleaned = String(rawInput || '').trim();
    let jsonText = cleaned;
    if (cleaned.startsWith('GM3:')) {
      try {
        jsonText = decodeBase64Utf8(cleaned.slice(4).replace(/\s+/g, ''));
      } catch {
        throw new Error('继承码解析失败，请确认复制完整（以 GM3: 开头）');
      }
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('备份格式不正确，支持 GM3: 继承码或 JSON 内容');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('备份文件内容无效');
    }
    const sourceProfile = (parsed.format === 'gold_miner_slot_v3' && parsed.profile && typeof parsed.profile === 'object')
      ? parsed.profile
      : parsed;
    const normalized = normalizeProfile(sourceProfile, safeId);
    const saved = saveSlot(safeId, normalized);
    return saved;
  }

  function loadProfile() {
    return loadSlot(getActiveSlotId());
  }

  function saveProfile(profile) {
    const targetId = (profile && isValidSlotId(profile.slotId)) ? profile.slotId : getActiveSlotId();
    return saveSlot(targetId, profile);
  }

  function resetAllSaves() {
    const targetId = getActiveSlotId();
    deleteSlot(targetId);
    return loadSlot(targetId);
  }

  return {
    SLOT_IDS,
    ACTIVE_SLOT_KEY,
    STORAGE_KEY: getSlotKey('slot_1'),
    LEGACY_STORAGE_KEYS,
    getSlotKey,
    defaultSlotName,
    getActiveSlotId,
    setActiveSlotId,
    clearLegacySaves,
    migrateLegacySaves,
    createDefaultProfile,
    normalizeProfile,
    listSlots,
    loadSlot,
    saveSlot,
    deleteSlot,
    renameSlot,
    exportSlotJson,
    exportSlotCode,
    importSlotJson,
    loadProfile,
    saveProfile,
    resetAllSaves,
  };
})();
