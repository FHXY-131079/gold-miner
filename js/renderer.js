window.GoldMiner = window.GoldMiner || {};

window.GoldMiner.Renderer = (() => {
  const Config = window.GoldMiner.Config;
  const { W, H, GROUND_Y, PIVOT_Y, MAX_ROPE_LEN, HAT_SKINS, CLAW_SKINS, getBiome } = Config;

  function getHookTip(miner) {
    const hook = miner.hook;
    if (hook.portalWarp && hook.length > hook.portalWarp.distToEntry) {
      const rem = hook.length - hook.portalWarp.distToEntry;
      return {
        x: hook.portalWarp.exitX + Math.sin(hook.angle) * rem,
        y: hook.portalWarp.exitY + Math.cos(hook.angle) * rem,
      };
    }
    return {
      x: miner.pivotX + Math.sin(hook.angle) * hook.length,
      y: PIVOT_Y + Math.cos(hook.angle) * hook.length,
    };
  }

  function drawSparkle(ctx, r, offset, elapsed) {
    const pulse = Math.sin(elapsed * 4 + offset);
    if (pulse <= 0.3) return;
    const size = 4 * pulse;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.moveTo(r * 0.45, -r * 0.55 - size);
    ctx.lineTo(r * 0.45 + size * 0.35, -r * 0.55);
    ctx.lineTo(r * 0.45, -r * 0.55 + size);
    ctx.lineTo(r * 0.45 - size * 0.35, -r * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  function drawPortal(ctx, x, y, color, elapsed) {
    ctx.save();
    ctx.translate(x, y);
    const pulse = 1 + Math.sin(elapsed * 5) * 0.08;
    ctx.scale(pulse, pulse);

    // Outer glow
    ctx.fillStyle = color === 'blue' ? 'rgba(41, 182, 246, 0.24)' : 'rgba(171, 71, 188, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    // Swirling ring
    ctx.rotate(elapsed * (color === 'blue' ? 3 : -3));
    ctx.strokeStyle = color === 'blue' ? '#4fc3f7' : '#ce93d8';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Core
    ctx.fillStyle = color === 'blue' ? '#01579b' : '#4a148c';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  let bgCacheCanvas = null;
  let bgCacheCtx = null;
  let bgCacheKey = '';

  function paintStaticTerrain(targetCtx, state, biome) {
    const skyGrad = targetCtx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, biome.skyTop);
    skyGrad.addColorStop(1, biome.skyBottom);
    targetCtx.fillStyle = skyGrad;
    targetCtx.fillRect(0, 0, W, GROUND_Y);

    if (biome.celestial === 'sun') {
      targetCtx.fillStyle = 'rgba(255, 241, 118, 0.9)';
      targetCtx.beginPath();
      targetCtx.arc(110, 38, 20, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (biome.celestial === 'sunset') {
      targetCtx.fillStyle = 'rgba(255, 167, 38, 0.85)';
      targetCtx.beginPath();
      targetCtx.arc(760, 58, 26, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (biome.celestial === 'moon') {
      targetCtx.fillStyle = '#fff9c4';
      targetCtx.beginPath();
      targetCtx.arc(760, 40, 18, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.fillStyle = biome.skyTop;
      targetCtx.beginPath();
      targetCtx.arc(767, 36, 15, 0, Math.PI * 2);
      targetCtx.fill();
    }

    targetCtx.fillStyle = biome.hillColor;
    targetCtx.beginPath();
    targetCtx.moveTo(0, GROUND_Y);
    targetCtx.quadraticCurveTo(160, 52, 340, GROUND_Y);
    targetCtx.quadraticCurveTo(580, 44, 780, GROUND_Y);
    targetCtx.lineTo(W, GROUND_Y);
    targetCtx.closePath();
    targetCtx.fill();

    targetCtx.fillStyle = '#6d4c41';
    targetCtx.fillRect(0, GROUND_Y - 11, W, 3);
    for (let rx = 18; rx < W; rx += 32) {
      targetCtx.fillRect(rx, GROUND_Y - 12, 8, 5);
    }

    targetCtx.fillStyle = biome.grassColor;
    targetCtx.fillRect(0, GROUND_Y - 8, W, 10);

    const soilGrad = targetCtx.createLinearGradient(0, GROUND_Y, 0, H);
    soilGrad.addColorStop(0, biome.soilTop);
    soilGrad.addColorStop(0.5, biome.soilMid);
    soilGrad.addColorStop(1, biome.soilBottom);
    targetCtx.fillStyle = soilGrad;
    targetCtx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

    targetCtx.fillStyle = biome.strataColor;
    for (let sy = GROUND_Y + 95; sy < H; sy += 135) {
      targetCtx.beginPath();
      targetCtx.moveTo(0, sy);
      targetCtx.quadraticCurveTo(W * 0.25, sy - 16, W * 0.5, sy + 8);
      targetCtx.quadraticCurveTo(W * 0.75, sy + 24, W, sy - 6);
      targetCtx.lineTo(W, sy + 22);
      targetCtx.quadraticCurveTo(W * 0.75, sy + 46, W * 0.5, sy + 30);
      targetCtx.quadraticCurveTo(W * 0.25, sy + 6, 0, sy + 22);
      targetCtx.closePath();
      targetCtx.fill();
    }

    for (const s of state.soilSpecks) {
      targetCtx.fillStyle = s.dark ? `rgba(0,0,0,${s.alpha})` : `rgba(255,220,180,${s.alpha * 0.5})`;
      targetCtx.beginPath();
      targetCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      targetCtx.fill();
    }
  }

  function ensureStaticBgCache(state, biome, dpr) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const key = `${biome.name}:${dpr}:${state.soilSpecks.length}`;
    if (!bgCacheCanvas) {
      bgCacheCanvas = document.createElement('canvas');
      bgCacheCtx = bgCacheCanvas.getContext && bgCacheCanvas.getContext('2d');
    }
    if (!bgCacheCtx) return null;
    if (bgCacheKey !== key) {
      bgCacheCanvas.width = Math.round(W * dpr);
      bgCacheCanvas.height = Math.round(H * dpr);
      bgCacheCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCacheCtx.clearRect(0, 0, W, H);
      paintStaticTerrain(bgCacheCtx, state, biome);
      bgCacheKey = key;
    }
    return bgCacheCanvas;
  }

  function drawBackground(ctx, state, dpr = 1) {
    const biome = getBiome(state.level);

    // Draw cached static terrain in a single GPU blit when available
    const cached = typeof ctx.drawImage === 'function' ? ensureStaticBgCache(state, biome, dpr) : null;
    if (cached) {
      ctx.drawImage(cached, 0, 0, W, H);
    } else {
      paintStaticTerrain(ctx, state, biome);
    }

    // Dynamic sky elements (clouds / twinkling stars)
    if (biome.celestial === 'sun') {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (const c of state.clouds) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 14 * c.scale, 0, Math.PI * 2);
        ctx.arc(c.x + 14 * c.scale, c.y - 4 * c.scale, 16 * c.scale, 0, Math.PI * 2);
        ctx.arc(c.x + 28 * c.scale, c.y, 12 * c.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (biome.celestial === 'moon') {
      for (const st of state.stars) {
        const alpha = 0.4 + 0.5 * Math.sin(state.elapsed * 2.5 + st.phase);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Underground updraft geysers (layered translucent rects avoid per-frame gradient allocations)
    for (const g of state.geysers) {
      ctx.fillStyle = 'rgba(129, 212, 250, 0.07)';
      ctx.fillRect(g.x - g.width / 2, GROUND_Y + 8, g.width, H - GROUND_Y - 12);
      ctx.fillStyle = 'rgba(129, 212, 250, 0.09)';
      ctx.fillRect(g.x - g.width * 0.28, GROUND_Y + 8, g.width * 0.56, H - GROUND_Y - 12);

      ctx.strokeStyle = 'rgba(179, 229, 252, 0.36)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) {
        const offsetX = (k - 2) * 9;
        const cycle = (state.elapsed * 120 + k * 95) % (H - GROUND_Y - 40);
        const sy = H - 20 - cycle;
        ctx.beginPath();
        ctx.moveTo(g.x + offsetX, sy);
        ctx.lineTo(g.x + offsetX, sy - 22);
        ctx.stroke();
      }
    }

    // Linked Portals
    for (const p of state.portals) {
      ctx.save();
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = 'rgba(144, 202, 249, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.ax, p.ay);
      ctx.lineTo(p.bx, p.by);
      ctx.stroke();
      ctx.restore();

      drawPortal(ctx, p.ax, p.ay, 'blue', state.elapsed);
      drawPortal(ctx, p.bx, p.by, 'purple', state.elapsed);
    }

    // Underground rails behind moving minecarts
    for (const item of state.items) {
      if (item.type === 'minecart') {
        ctx.fillStyle = 'rgba(189, 189, 189, 0.25)';
        ctx.fillRect(36, item.y + 15, W - 72, 3);
      }
    }

    // 3-Biome Ambient Particles
    if (Array.isArray(state.ambientParticles)) {
      const trait = biome.traitId || 'sun';
      for (const ap of state.ambientParticles) {
        if (trait === 'lava') {
          ctx.fillStyle = ap.phase % 2 > 1 ? 'rgba(255, 112, 67, 0.72)' : 'rgba(255, 213, 79, 0.65)';
          ctx.beginPath();
          ctx.arc(ap.x, ap.y, ap.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (trait === 'ice') {
          ctx.fillStyle = `rgba(224, 247, 250, ${0.32 + 0.3 * Math.abs(Math.sin(state.elapsed + ap.phase))})`;
          ctx.beginPath();
          ctx.arc(ap.x, ap.y, ap.r + 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 241, 118, ${0.14 + 0.14 * Math.abs(Math.sin(state.elapsed * 1.4 + ap.phase))})`;
          ctx.beginPath();
          ctx.arc(ap.x, ap.y, ap.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if ((state.mode === 'coop' || state.mode === 'pk') && state.phase === 'playing') {
      ctx.save();
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = state.mode === 'pk' ? 'rgba(255, 213, 79, 0.18)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2, GROUND_Y + 12);
      ctx.lineTo(W / 2, H - 12);
      ctx.stroke();
      ctx.restore();
    }
  }

  function getPlayerSkins(profile, minerIndex) {
    const slot = minerIndex === 1 ? 'p2' : 'p1';
    const eq = profile.equippedSkins || {};
    const pSkin = eq[slot] || eq.p1 || { hat: eq.hat || 'classic', claw: eq.claw || 'steel' };
    return {
      hat: HAT_SKINS.find((s) => s.id === pSkin.hat) || HAT_SKINS[0],
      claw: CLAW_SKINS.find((s) => s.id === pSkin.claw) || CLAW_SKINS[0],
    };
  }

  function drawMiniStar(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.32, y - r * 0.32);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * 0.32, y + r * 0.32);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.32, y + r * 0.32);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - r * 0.32, y - r * 0.32);
    ctx.closePath();
    ctx.fill();
  }

  function drawMiner(ctx, miner, state, profile) {
    const px = miner.pivotX;
    const { hat: hatSkin, claw: clawSkin } = getPlayerSkins(profile, miner.index);
    const t = state.elapsed || 0;

    // Platform deck + subtle skin-themed trim
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(px - 52, GROUND_Y - 14, 104, 14);
    ctx.fillStyle = hatSkin.id === 'golden'
      ? '#ffd54f'
      : (hatSkin.id === 'lava' ? '#ff7043'
        : (hatSkin.id === 'royal' ? '#80deea'
          : (hatSkin.id === 'abyss_lord' ? '#e040fb'
            : (hatSkin.id === 'mecha_pilot' ? '#00e5ff' : '#3e2723'))));
    ctx.fillRect(px - 48, GROUND_Y - 14, 96, 4);

    ctx.save();
    ctx.translate(px, GROUND_Y - 14);

    let bodyTilt = 0;
    let bodyBounce = 0;
    if (miner.mood === 'pulling') {
      bodyTilt = -0.14;
      bodyBounce = Math.sin(t * 26) * 1.4;
    } else if (miner.hook.status === 'extending') {
      bodyTilt = 0.08;
    } else if (miner.mood === 'happy') {
      bodyBounce = -Math.abs(Math.sin(t * 12)) * 4;
    }

    // Overhead live earnings badge & combo tag in Coop and PK modes
    if (state.mode === 'coop' || state.mode === 'pk') {
      const comboPart = miner.combo >= 2 ? ` 🔥x${miner.combo}` : '';
      const tagText = `${miner.label} · $${miner.earned}${comboPart}`;
      ctx.font = 'bold 11px sans-serif';
      const tw = Math.max(66, ctx.measureText ? ctx.measureText(tagText).width + 14 : 84);
      ctx.fillStyle = miner.index === 0 ? 'rgba(21, 101, 192, 0.92)' : 'rgba(198, 40, 40, 0.92)';
      ctx.fillRect(-tw / 2, -90, tw, 17);
      ctx.strokeStyle = miner.combo >= 3 ? '#ffd54f' : 'rgba(255,255,255,0.6)';
      ctx.lineWidth = miner.combo >= 3 ? 2 : 1;
      ctx.strokeRect(-tw / 2, -90, tw, 17);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, 0, -81.5);
    }

    ctx.save();
    ctx.translate(0, bodyBounce);
    ctx.rotate(bodyTilt);

    // Ambient aura & floating sparkles behind miner
    if (hatSkin.auraColor) {
      const auraPulse = 1 + Math.sin(t * 4) * 0.08;
      ctx.fillStyle = hatSkin.auraColor;
      ctx.beginPath();
      ctx.arc(0, -34, 30 * auraPulse, 0, Math.PI * 2);
      ctx.fill();
    }
    if (hatSkin.id === 'golden') {
      for (let i = 0; i < 3; i++) {
        const ang = t * 2.2 + i * ((Math.PI * 2) / 3);
        const sx = Math.cos(ang) * 28;
        const sy = -36 + Math.sin(ang) * 18;
        drawMiniStar(ctx, sx, sy, 4.2, '#fff59d');
      }
    } else if (hatSkin.id === 'lava') {
      for (let i = 0; i < 3; i++) {
        const cycle = (t * 28 + i * 16) % 44;
        const sx = Math.sin(t * 4 + i * 2.1) * 18 + (i - 1) * 9;
        const sy = -14 - cycle;
        ctx.fillStyle = i % 2 === 0 ? '#ffab40' : '#ff5722';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (hatSkin.id === 'royal') {
      for (let i = 0; i < 3; i++) {
        const ang = t * 1.6 + i * ((Math.PI * 2) / 3);
        const sx = Math.cos(ang) * 29;
        const sy = -38 + Math.sin(ang * 1.2) * 16;
        drawMiniStar(ctx, sx, sy, 4.6, i % 2 === 0 ? '#e0f7fa' : '#80deea');
      }
    } else if (hatSkin.id === 'abyss_lord') {
      for (let i = 0; i < 3; i++) {
        const ang = t * 2.0 + i * ((Math.PI * 2) / 3);
        const sx = Math.cos(ang) * 30;
        const sy = -36 + Math.sin(ang * 1.3) * 16;
        ctx.fillStyle = i % 2 === 0 ? '#e040fb' : '#ff4081';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Royal frost cape or Abyss dark violet cape behind torso
    if (hatSkin.id === 'royal') {
      const wave = Math.sin(t * 4.5) * 4;
      ctx.fillStyle = '#00acc1';
      ctx.strokeStyle = '#006064';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-15, -34);
      ctx.lineTo(-26 + wave * 0.6, -4);
      ctx.quadraticCurveTo(0, -1 + wave * 0.3, 26 + wave * 0.6, -4);
      ctx.lineTo(15, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#b2ebf2';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-24 + wave * 0.55, -6);
      ctx.quadraticCurveTo(0, -3 + wave * 0.3, 24 + wave * 0.55, -6);
      ctx.stroke();
    } else if (hatSkin.id === 'abyss_lord') {
      const wave = Math.sin(t * 5.2) * 5;
      ctx.fillStyle = '#4a148c';
      ctx.strokeStyle = '#ea80fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-16, -35);
      ctx.lineTo(-28 + wave * 0.6, -3);
      ctx.quadraticCurveTo(0, 1 + wave * 0.25, 28 + wave * 0.6, -3);
      ctx.lineTo(16, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Full Outfit / Torso Transformation
    if (hatSkin.id === 'golden') {
      ctx.fillStyle = '#b87600';
      ctx.fillRect(-16, -34, 32, 24);
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2;
      ctx.strokeRect(-16, -34, 32, 24);
      // Diagonal royal sash
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-14, -33);
      ctx.lineTo(14, -12);
      ctx.stroke();
      // Shoulder pauldrons
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(-16, -31, 6, 0, Math.PI * 2);
      ctx.arc(16, -31, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8d5000';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Chest star emblem
      drawMiniStar(ctx, 0, -22, 5.2, '#fff8e1');
    } else if (hatSkin.id === 'lava') {
      ctx.fillStyle = '#3b1e1c';
      ctx.fillRect(-16, -34, 32, 24);
      ctx.strokeStyle = '#ff7043';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-16, -34, 32, 24);
      // Glowing magma V-core & cracks
      ctx.strokeStyle = '#ff6d00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, -33);
      ctx.lineTo(0, -18);
      ctx.lineTo(9, -33);
      ctx.stroke();
      ctx.strokeStyle = '#ffab40';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, -11);
      ctx.moveTo(-13, -17);
      ctx.lineTo(-4, -22);
      ctx.moveTo(13, -17);
      ctx.lineTo(4, -22);
      ctx.stroke();
      // Spiked ember shoulders
      ctx.fillStyle = '#d84315';
      ctx.beginPath();
      ctx.moveTo(-14, -34);
      ctx.lineTo(-23, -38);
      ctx.lineTo(-18, -26);
      ctx.closePath();
      ctx.moveTo(14, -34);
      ctx.lineTo(23, -38);
      ctx.lineTo(18, -26);
      ctx.closePath();
      ctx.fill();
    } else if (hatSkin.id === 'royal') {
      ctx.fillStyle = '#0d47a1';
      ctx.fillRect(-16, -34, 32, 24);
      ctx.strokeStyle = '#80deea';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-16, -34, 32, 24);
      // Fluffy royal fur collar
      ctx.fillStyle = '#e0f7fa';
      ctx.beginPath();
      ctx.ellipse(0, -32, 18, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00838f';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Frost belt & brooch
      ctx.fillStyle = '#80deea';
      ctx.fillRect(-16, -16, 32, 4);
      drawMiniStar(ctx, 0, -25, 4.8, '#80deea');
    } else if (hatSkin.id === 'abyss_lord') {
      ctx.fillStyle = '#260e3a';
      ctx.fillRect(-16, -34, 32, 24);
      ctx.strokeStyle = '#e040fb';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-16, -34, 32, 24);
      // Glowing magenta rune core
      ctx.fillStyle = '#ff4081';
      ctx.beginPath();
      ctx.moveTo(0, -29); ctx.lineTo(5, -22); ctx.lineTo(0, -15); ctx.lineTo(-5, -22);
      ctx.closePath();
      ctx.fill();
      // Spiked obsidian shoulders
      ctx.fillStyle = '#7b1fa2';
      ctx.beginPath();
      ctx.arc(-16, -31, 6.2, 0, Math.PI * 2);
      ctx.arc(16, -31, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ea80fc';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (hatSkin.id === 'mecha_pilot') {
      ctx.fillStyle = '#263238';
      ctx.fillRect(-16, -34, 32, 24);
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-16, -34, 32, 24);
      // Titanium chest plate & arc reactor
      ctx.fillStyle = '#cfd8dc';
      ctx.fillRect(-11, -30, 22, 12);
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.arc(0, -24, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -24, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Exo shoulder blocks
      ctx.fillStyle = '#455a64';
      ctx.fillRect(-20, -35, 6, 10);
      ctx.fillRect(14, -35, 6, 10);
    } else {
      // Classic miner work overalls
      ctx.fillStyle = miner.shirtColor;
      ctx.fillRect(-16, -34, 32, 24);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(-10, -34, 4, 14);
      ctx.fillRect(6, -34, 4, 14);
      ctx.fillStyle = '#ffca28';
      ctx.beginPath();
      ctx.arc(-8, -20, 2, 0, Math.PI * 2);
      ctx.arc(8, -20, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small team badge scarf in Coop/PK so 1P & 2P remain unmistakable with custom outfits
    if (state.mode === 'coop' || state.mode === 'pk') {
      ctx.fillStyle = miner.index === 0 ? '#42a5f5' : '#ef5350';
      ctx.fillRect(-6, -35, 12, 4);
    }

    // Arms
    ctx.strokeStyle = '#ffcc80';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (miner.mood === 'happy') {
      ctx.moveTo(-14, -29);
      ctx.lineTo(-24, -44);
      ctx.moveTo(14, -29);
      ctx.lineTo(24, -44);
    } else if (miner.mood === 'pulling') {
      const pullOff = Math.sin(t * 18) * 3;
      ctx.moveTo(-14, -28);
      ctx.lineTo(-4, -18 + pullOff);
      ctx.moveTo(14, -28);
      ctx.lineTo(4, -18 - pullOff);
    } else {
      ctx.moveTo(-14, -28);
      ctx.lineTo(-8, -16);
      ctx.moveTo(14, -28);
      ctx.lineTo(8, -16);
    }
    ctx.stroke();

    // Head
    ctx.fillStyle = '#ffcc80';
    ctx.beginPath();
    ctx.arc(0, -45, 13, 0, Math.PI * 2);
    ctx.fill();

    // Distinct Headgear Silhouettes
    if (hatSkin.id === 'golden') {
      // Sculpted golden wing crests
      ctx.fillStyle = '#ffe082';
      ctx.strokeStyle = '#9a5b00';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-13, -52);
      ctx.lineTo(-25, -62);
      ctx.lineTo(-20, -48);
      ctx.closePath();
      ctx.moveTo(13, -52);
      ctx.lineTo(25, -62);
      ctx.lineTo(20, -48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gleaming dome
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(0, -48, 14.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9a5b00';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ffab00';
      ctx.fillRect(-18, -50, 36, 4.5);
      ctx.strokeRect(-18, -50, 36, 4.5);
      // Star headlamp with glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -57, 4.4, 0, Math.PI * 2);
      ctx.fill();
      drawMiniStar(ctx, 0, -57, 7, '#fff59d');
    } else if (hatSkin.id === 'lava') {
      // Curved obsidian/flame horns
      ctx.fillStyle = '#ff6d00';
      ctx.strokeStyle = '#4e1511';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-11, -55);
      ctx.quadraticCurveTo(-22, -68, -14, -71);
      ctx.quadraticCurveTo(-13, -62, -6, -59);
      ctx.closePath();
      ctx.moveTo(11, -55);
      ctx.quadraticCurveTo(22, -68, 14, -71);
      ctx.quadraticCurveTo(13, -62, 6, -59);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Dark crimson helmet dome
      ctx.fillStyle = '#b71c1c';
      ctx.beginPath();
      ctx.arc(0, -48, 14.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3e1210';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#4e1511';
      ctx.fillRect(-17, -50, 34, 4.5);
      // Glowing magma visor goggles
      ctx.fillStyle = '#ffab40';
      ctx.strokeStyle = '#ff3d00';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-5.5, -52.5, 5.2, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(5.5, -52.5, 5.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8e1';
      ctx.beginPath();
      ctx.arc(-6.8, -53.2, 1.5, 0, Math.PI * 2);
      ctx.arc(4.2, -53.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatSkin.id === 'royal') {
      // Tall 5-pointed Ice-Crystal Crown
      ctx.fillStyle = '#26c6da';
      ctx.strokeStyle = '#006064';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-15, -49);
      ctx.lineTo(-19, -65);
      ctx.lineTo(-9, -57);
      ctx.lineTo(-6, -69);
      ctx.lineTo(0, -59);
      ctx.lineTo(0, -73);
      ctx.lineTo(6, -69);
      ctx.lineTo(9, -57);
      ctx.lineTo(19, -65);
      ctx.lineTo(15, -49);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Inner icy highlight band
      ctx.fillStyle = '#b2ebf2';
      ctx.fillRect(-14.5, -52.5, 29, 3.5);
      // Center white diamond & side jewels
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -61);
      ctx.lineTo(3.8, -56);
      ctx.lineTo(0, -51);
      ctx.lineTo(-3.8, -56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e040fb';
      ctx.beginPath();
      ctx.arc(-9, -54, 2.2, 0, Math.PI * 2);
      ctx.arc(9, -54, 2.2, 0, Math.PI * 2);
      ctx.fill();
      drawMiniStar(ctx, 0, -72, 4.2, '#ffffff');
    } else if (hatSkin.id === 'abyss_lord') {
      // Dark violet curved horns
      ctx.fillStyle = '#e040fb';
      ctx.strokeStyle = '#311b92';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, -54); ctx.quadraticCurveTo(-24, -67, -17, -71); ctx.quadraticCurveTo(-13, -61, -5, -58);
      ctx.closePath();
      ctx.moveTo(10, -54); ctx.quadraticCurveTo(24, -67, 17, -71); ctx.quadraticCurveTo(13, -61, 5, -58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crown dome
      ctx.fillStyle = '#4a148c';
      ctx.beginPath();
      ctx.arc(0, -48, 14.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ea80fc';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ff4081';
      ctx.beginPath();
      ctx.arc(0, -57, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatSkin.id === 'mecha_pilot') {
      // Twin cyber antennae
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -56); ctx.lineTo(-14, -68);
      ctx.moveTo(11, -56); ctx.lineTo(14, -68);
      ctx.stroke();
      // Sleek white-silver cyber helmet
      ctx.fillStyle = '#eceff1';
      ctx.strokeStyle = '#455a64';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -48, 15, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing cyan HUD visor bar
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(-13, -51, 26, 5.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, -49.5, 10, 1.8);
    } else {
      // Classic yellow domed miner helmet
      ctx.fillStyle = hatSkin.hatColor;
      ctx.beginPath();
      ctx.arc(0, -48, 14, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hatSkin.trimColor || '#b26a00';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillRect(-17, -49, 34, 4);
      ctx.fillStyle = hatSkin.lampColor;
      ctx.beginPath();
      ctx.arc(0, -56, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Face
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(-4, -44, 1.7, 0, Math.PI * 2);
    ctx.arc(4, -44, 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    if (miner.mood === 'happy') {
      ctx.arc(0, -40, 5, 0, Math.PI);
    } else if (miner.mood === 'pulling') {
      ctx.moveTo(-4, -38);
      ctx.lineTo(4, -38);
    } else {
      ctx.arc(0, -40, 3.5, 0.1 * Math.PI, 0.9 * Math.PI);
    }
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (miner.mood === 'pulling') {
      const dropY = -50 + ((t * 22) % 10);
      ctx.fillStyle = '#4fc3f7';
      ctx.beginPath();
      ctx.arc(16, dropY, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Skin-matched Winch Wheel
    ctx.save();
    ctx.translate(0, -14);
    ctx.rotate(miner.hook.winchRot);
    if (clawSkin.id === 'gold_claw') {
      ctx.fillStyle = '#8d5000';
      ctx.strokeStyle = '#ffd54f';
    } else if (clawSkin.id === 'neon_claw') {
      ctx.fillStyle = '#102027';
      ctx.strokeStyle = '#00e5ff';
    } else if (clawSkin.id === 'prism_claw') {
      ctx.fillStyle = '#311b92';
      ctx.strokeStyle = '#80deea';
    } else {
      ctx.fillStyle = '#424242';
      ctx.strokeStyle = '#bdbdbd';
    }
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.stroke();
    if (clawSkin.id === 'neon_claw') ctx.strokeStyle = '#e040fb';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 8);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawItem(ctx, item, x, y, elapsed = 0) {
    ctx.save();
    ctx.translate(x, y);

    if (item.type === 'boss_crystal') {
      const r = item.radius;
      const hp = item.hp !== undefined ? item.hp : 3;
      const maxHp = item.maxHp || 3;

      // Aura
      const glow = 0.25 + 0.15 * Math.sin(elapsed * 4);
      ctx.fillStyle = `rgba(128, 222, 234, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
      ctx.fill();

      // Main hexagon crystal
      ctx.fillStyle = '#00acc1';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.86, -r * 0.45);
      ctx.lineTo(r * 0.78, r * 0.55);
      ctx.lineTo(0, r * 0.95);
      ctx.lineTo(-r * 0.78, r * 0.55);
      ctx.lineTo(-r * 0.86, -r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e0f7fa';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner facet
      ctx.fillStyle = '#80deea';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.65);
      ctx.lineTo(r * 0.48, -r * 0.2);
      ctx.lineTo(0, r * 0.45);
      ctx.lineTo(-r * 0.48, -r * 0.2);
      ctx.closePath();
      ctx.fill();

      // Cracks as damaged
      if (hp < maxHp) {
        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-6, -14);
        ctx.lineTo(4, 0);
        ctx.lineTo(-8, 12);
        if (hp <= 1) {
          ctx.moveTo(4, 0);
          ctx.lineTo(18, -8);
          ctx.moveTo(4, 0);
          ctx.lineTo(14, 16);
        }
        ctx.stroke();
      }

      // HP pips bar
      const pipSpacing = 12;
      const startX = -((maxHp - 1) * pipSpacing) / 2;
      for (let p = 0; p < maxHp; p++) {
        ctx.fillStyle = p < hp ? '#ffd54f' : 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.arc(startX + p * pipSpacing, -r - 8, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Rotating Crystal Shield Plates (Lv8 / Lv12 Boss upgrade)
      if (item.shieldCount > 0) {
        const sAngle = item.shieldAngle || 0;
        const arcSpan = 0.66;
        for (let s = 0; s < item.shieldCount; s++) {
          const centerA = sAngle + (s * Math.PI * 2) / item.shieldCount;
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.42)';
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.arc(0, 0, r + 12, centerA - arcSpan / 2, centerA + arcSpan / 2);
          ctx.stroke();

          ctx.strokeStyle = '#e0f7fa';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, r + 12, centerA - arcSpan / 2, centerA + arcSpan / 2);
          ctx.stroke();
        }
      }

      drawSparkle(ctx, r, item.sparkleOffset || 0, elapsed);
    } else if (item.type === 'crown') {
      const r = item.radius;
      if (item.pkFinale) {
        const pulse = 1 + Math.sin(elapsed * 7) * 0.14;
        ctx.fillStyle = 'rgba(255, 215, 0, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.55 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 245, 157, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.25 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, r * 0.55);
      ctx.lineTo(-r * 0.9, -r * 0.45);
      ctx.lineTo(-r * 0.35, 0);
      ctx.lineTo(0, -r * 0.75);
      ctx.lineTo(r * 0.35, 0);
      ctx.lineTo(r * 0.9, -r * 0.45);
      ctx.lineTo(r * 0.8, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b28900';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.arc(0, r * 0.2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#29b6f6';
      ctx.beginPath();
      ctx.arc(-r * 0.45, r * 0.25, 2.6, 0, Math.PI * 2);
      ctx.arc(r * 0.45, r * 0.25, 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (item.pkFinale) {
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 3;
        ctx.strokeText(`决胜!$${item.value}`, 0, -r - 8);
        ctx.fillStyle = '#fff59d';
        ctx.fillText(`决胜!$${item.value}`, 0, -r - 8);
      }
      drawSparkle(ctx, r, item.sparkleOffset || 0, elapsed);
    } else if (item.type === 'minecart') {
      const r = item.radius;
      ctx.fillStyle = '#4dd0e1';
      ctx.beginPath();
      ctx.arc(-6, -10, 6, 0, Math.PI * 2);
      ctx.arc(6, -10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(0, -14, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#546e7a';
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -8);
      ctx.lineTo(r * 0.9, -8);
      ctx.lineTo(r * 0.65, 10);
      ctx.lineTo(-r * 0.65, 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#cfd8dc';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.arc(-10, 13, 4.5, 0, Math.PI * 2);
      ctx.arc(10, 13, 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawSparkle(ctx, r, item.sparkleOffset || 0, elapsed);
    } else if (item.type === 'hard_rock') {
      ctx.rotate(item.rot || 0);
      const r = item.radius;
      ctx.fillStyle = '#455a64';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.35);
      ctx.lineTo(-r * 0.15, -r * 0.95);
      ctx.lineTo(r * 0.78, -r * 0.52);
      ctx.lineTo(r * 0.9, r * 0.4);
      ctx.lineTo(r * 0.15, r * 0.88);
      ctx.lineTo(-r * 0.72, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#263238';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#80deea';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -10);
      ctx.lineTo(2, 0);
      ctx.lineTo(-4, 10);
      ctx.moveTo(2, 0);
      ctx.lineTo(10, -4);
      ctx.stroke();
    } else if (item.type.startsWith('gold_')) {
      ctx.save();
      ctx.rotate(item.rot || 0);
      const r = item.radius;
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#fff59d');
      grad.addColorStop(0.45, item.color || '#ffc107');
      grad.addColorStop(1, '#c67c00');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.35);
      ctx.lineTo(-r * 0.3, -r * 0.9);
      ctx.lineTo(r * 0.65, -r * 0.75);
      ctx.lineTo(r * 0.95, 0);
      ctx.lineTo(r * 0.55, r * 0.85);
      ctx.lineTo(-r * 0.5, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8d5500';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      if (item.type === 'gold_large') drawSparkle(ctx, r, item.sparkleOffset || 0, elapsed);
    } else if (item.type === 'diamond') {
      const r = item.radius;
      ctx.fillStyle = '#26c6da';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.95, -r * 0.2);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.95, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b2ebf2';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.45, -r * 0.2);
      ctx.lineTo(0, r * 0.25);
      ctx.lineTo(-r * 0.45, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      drawSparkle(ctx, r, item.sparkleOffset || 0, elapsed);
    } else if (item.type === 'ruby') {
      const r = item.radius;
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, -r * 0.35);
      ctx.lineTo(r * 0.65, r * 0.8);
      ctx.lineTo(-r * 0.65, r * 0.8);
      ctx.lineTo(-r * 0.85, -r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff8a80';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.lineTo(r * 0.45, -r * 0.2);
      ctx.lineTo(0, r * 0.45);
      ctx.lineTo(-r * 0.45, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      drawSparkle(ctx, r, item.sparkleOffset || 0, elapsed);
    } else if (item.type === 'chest') {
      const r = item.radius;
      ctx.fillStyle = '#8d4e16';
      ctx.fillRect(-r * 0.85, -r * 0.55, r * 1.7, r * 1.2);
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 3;
      ctx.strokeRect(-r * 0.85, -r * 0.55, r * 1.7, r * 1.2);
      ctx.fillStyle = '#ffb300';
      ctx.fillRect(-r * 0.85, -3, r * 1.7, 6);
      ctx.fillStyle = '#fff59d';
      ctx.fillRect(-5, -6, 10, 12);
      drawSparkle(ctx, r, item.sparkleOffset || 0, elapsed);
    } else if (item.type === 'clock') {
      const r = item.radius;
      ctx.fillStyle = '#29b6f6';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1565c0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.5);
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.4, 0);
      ctx.stroke();
    } else if (item.type === 'fossil') {
      ctx.rotate(item.rot || 0);
      const r = item.radius;
      ctx.fillStyle = '#efebe9';
      ctx.fillRect(-r * 0.65, -4, r * 1.3, 8);
      ctx.beginPath();
      ctx.arc(-r * 0.65, -4, 5, 0, Math.PI * 2);
      ctx.arc(-r * 0.65, 4, 5, 0, Math.PI * 2);
      ctx.arc(r * 0.65, -4, 5, 0, Math.PI * 2);
      ctx.arc(r * 0.65, 4, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type.startsWith('rock_')) {
      ctx.rotate(item.rot || 0);
      const r = item.radius;
      ctx.fillStyle = item.color || '#78909c';
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.4);
      ctx.lineTo(-r * 0.1, -r * 0.95);
      ctx.lineTo(r * 0.75, -r * 0.55);
      ctx.lineTo(r * 0.9, r * 0.35);
      ctx.lineTo(r * 0.2, r * 0.85);
      ctx.lineTo(-r * 0.7, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#455a64';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (item.type === 'bag') {
      const r = item.radius;
      ctx.fillStyle = '#8e24aa';
      ctx.beginPath();
      ctx.arc(0, 3, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ce93d8';
      ctx.fillRect(-7, -r * 0.75, 14, 6);
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 4);
    } else if (item.type === 'tnt') {
      const r = item.radius;
      const glow = 0.25 + 0.2 * Math.sin(elapsed * 6);
      ctx.fillStyle = `rgba(255, 82, 82, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d32f2f';
      ctx.fillRect(-r * 0.75, -r * 0.85, r * 1.5, r * 1.7);
      ctx.strokeStyle = '#424242';
      ctx.lineWidth = 3;
      ctx.strokeRect(-r * 0.75, -r * 0.85, r * 1.5, r * 1.7);
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(-r * 0.75, -7, r * 1.5, 14);
      ctx.fillStyle = '#b71c1c';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 0);
    } else if (item.type === 'piggy') {
      const dir = (item.vx || 1) >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      ctx.fillStyle = '#f48fb1';
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c2185b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#880e4f';
      ctx.fillRect(-5, -10, 10, 3);
      ctx.fillStyle = '#f06292';
      ctx.beginPath();
      ctx.arc(17, 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(7, -11, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#212121';
      ctx.beginPath();
      ctx.arc(10, -2, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'mole') {
      const dir = (item.vx || 1) >= 0 ? 1 : -1;
      ctx.scale(dir, 1);
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffab91';
      ctx.beginPath();
      ctx.arc(17, 1, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(10, -3, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4dd0e1';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(6, -8);
      ctx.lineTo(0, -2);
      ctx.lineTo(-6, -8);
      ctx.closePath();
      ctx.fill();
    } else if (item.type === 'bat') {
      const flap = Math.sin(elapsed * 16) * 8;
      // Left & right flapping wings
      ctx.fillStyle = '#4527a0';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(-16, -12 + flap, -24, -2 + flap);
      ctx.lineTo(-14, 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.quadraticCurveTo(16, -12 + flap, 24, -2 + flap);
      ctx.lineTo(14, 8);
      ctx.closePath();
      ctx.fill();
      // Body & ears
      ctx.fillStyle = '#311b92';
      ctx.beginPath();
      ctx.ellipse(0, 2, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6, -6); ctx.lineTo(-4, -14); ctx.lineTo(0, -7);
      ctx.moveTo(6, -6); ctx.lineTo(4, -14); ctx.lineTo(0, -7);
      ctx.fill();
      // Glowing red eyes
      ctx.fillStyle = '#ff5252';
      ctx.beginPath();
      ctx.arc(-3.2, -1, 2, 0, Math.PI * 2);
      ctx.arc(3.2, -1, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'spider') {
      // Silk thread above
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -48);
      ctx.stroke();
      // 8 animated legs
      const wiggle = Math.sin(elapsed * 10) * 3;
      ctx.strokeStyle = '#263238';
      ctx.lineWidth = 2.4;
      for (let leg = -1; leg <= 1; leg += 2) {
        for (let k = 0; k < 4; k++) {
          const ly = -6 + k * 4.5;
          ctx.beginPath();
          ctx.moveTo(leg * 7, ly);
          ctx.lineTo(leg * 16, ly - 4 + (k % 2 === 0 ? wiggle : -wiggle));
          ctx.lineTo(leg * 21, ly + 5);
          ctx.stroke();
        }
      }
      // Body
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.arc(0, 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#90a4ae';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Yellow eyes
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath();
      ctx.arc(-4, 0, 2.2, 0, Math.PI * 2);
      ctx.arc(4, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawItemIconToCanvas(canvasEl, typeKey, def) {
    if (!canvasEl || !canvasEl.getContext) return;
    const iconCtx = canvasEl.getContext('2d');
    if (!iconCtx) return;
    const size = 44;
    iconCtx.clearRect(0, 0, size, size);
    const scale = Math.min(1, 15 / Math.max(12, def.radius));
    iconCtx.save();
    iconCtx.translate(size / 2, size / 2 + (typeKey === 'boss_crystal' ? 3 : 0));
    iconCtx.scale(scale, scale);
    drawItem(iconCtx, { type: typeKey, radius: def.radius, color: def.color, rot: 0, vx: 1, hp: 3, maxHp: 3 }, 0, 0, 0.8);
    iconCtx.restore();
  }

  function drawStyledRope(ctx, x1, y1, x2, y2, clawSkin, elapsed, warpedTint = false, pullStrain = false) {
    ctx.save();
    ctx.lineCap = 'round';
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;
    const jitter = pullStrain ? Math.sin(elapsed * 55) * 2.2 : 0;
    const cpx = mx + nx * jitter;
    const cpy = my + ny * jitter;

    const traceRope = () => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      if (pullStrain) ctx.quadraticCurveTo(cpx, cpy, x2, y2);
      else ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    if (clawSkin.id === 'gold_claw') {
      ctx.strokeStyle = warpedTint ? '#6a1b9a' : '#8d5000';
      ctx.lineWidth = 5;
      traceRope();

      ctx.strokeStyle = warpedTint ? '#ce93d8' : clawSkin.ropeColor;
      ctx.lineWidth = 3;
      traceRope();

      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = '#fff8e1';
      ctx.lineWidth = 1.6;
      traceRope();
      ctx.setLineDash([]);
    } else if (clawSkin.id === 'neon_claw') {
      ctx.strokeStyle = warpedTint ? 'rgba(224, 64, 251, 0.38)' : 'rgba(0, 229, 255, 0.35)';
      ctx.lineWidth = 8;
      traceRope();

      ctx.strokeStyle = warpedTint ? '#e040fb' : clawSkin.ropeColor;
      ctx.lineWidth = 3.2;
      traceRope();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      traceRope();

      // Traveling energy pulse dots along rope
      for (let k = 0; k < 2; k++) {
        const frac = (elapsed * 1.6 + k * 0.5) % 1;
        const px = x1 + (x2 - x1) * frac;
        const py = y1 + (y2 - y1) * frac;
        ctx.fillStyle = k === 0 ? '#e040fb' : '#00e5ff';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (clawSkin.id === 'prism_claw') {
      const prismColors = ['#00e5ff', '#e040fb', '#ffd54f'];
      const activeIdx = Math.floor(elapsed * 4) % 3;
      ctx.strokeStyle = 'rgba(224, 64, 251, 0.32)';
      ctx.lineWidth = 8.5;
      traceRope();

      ctx.strokeStyle = prismColors[activeIdx];
      ctx.lineWidth = 3.6;
      traceRope();

      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = prismColors[(activeIdx + 1) % 3];
      ctx.lineWidth = 2;
      traceRope();
      ctx.setLineDash([]);

      for (let k = 0; k < 2; k++) {
        const frac = (elapsed * 1.8 + k * 0.5) % 1;
        const px = x1 + (x2 - x1) * frac;
        const py = y1 + (y2 - y1) * frac;
        drawMiniStar(ctx, px, py, 4.2, '#ffffff');
      }
    } else {
      ctx.strokeStyle = warpedTint ? '#6a1b9a' : '#5d4037';
      ctx.lineWidth = 3.4;
      traceRope();

      ctx.strokeStyle = warpedTint ? '#ce93d8' : clawSkin.ropeColor;
      ctx.lineWidth = 2;
      traceRope();
    }
    ctx.restore();
  }

  function drawHook(ctx, miner, state, profile) {
    const tip = getHookTip(miner);
    const hook = miner.hook;
    const clawSkin = getPlayerSkins(profile, miner.index).claw;
    const t = state.elapsed || 0;
    const pullStrain = Boolean(hook.grabbedItem && hook.grabbedItem.weight >= 4 && hook.status === 'retracting');

    // Subtle Aim Protractor Scale around pivot when swinging
    if (hook.status === 'swinging' && state.phase === 'playing' && (!profile.settings || profile.settings.aimScale !== false)) {
      const arcR = 48;
      const startA = Math.PI / 2 - (74 * Math.PI) / 180;
      const endA = Math.PI / 2 + (74 * Math.PI) / 180;
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(255, 248, 225, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(miner.pivotX, PIVOT_Y, arcR, startA, endA);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let deg = -60; deg <= 60; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const inner = deg % 30 === 0 ? arcR - 5 : arcR - 3;
        ctx.beginPath();
        ctx.moveTo(miner.pivotX + Math.sin(rad) * inner, PIVOT_Y + Math.cos(rad) * inner);
        ctx.lineTo(miner.pivotX + Math.sin(rad) * (arcR + 2), PIVOT_Y + Math.cos(rad) * (arcR + 2));
        ctx.stroke();
      }
      // Active angle marker dot
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(miner.pivotX + Math.sin(hook.angle) * arcR, PIVOT_Y + Math.cos(hook.angle) * arcR, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (state.buffs.aimGuide && hook.status === 'swinging' && state.phase === 'playing') {
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(255, 82, 82, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(
        miner.pivotX + Math.sin(hook.angle) * MAX_ROPE_LEN,
        PIVOT_Y + Math.cos(hook.angle) * MAX_ROPE_LEN
      );
      ctx.stroke();
      ctx.restore();
    }

    if (state.buffs.magnet && state.phase === 'playing') {
      const pulse = 18 + Math.sin(t * 6) * 4;
      ctx.strokeStyle = 'rgba(79, 195, 247, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Coop Dual-Hook Assist synergy link
    if (hook.assistTarget !== null && hook.assistTarget !== undefined && state.miners && state.miners[hook.assistTarget]) {
      const partner = state.miners[hook.assistTarget];
      const pTip = getHookTip(partner);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 215, 79, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(miner.pivotX, PIVOT_Y);
      ctx.lineTo(pTip.x, pTip.y);
      ctx.stroke();
      ctx.setLineDash([]);
      drawMiniStar(ctx, pTip.x, pTip.y, 7 + Math.sin(t * 10) * 2, '#fff59d');
      ctx.restore();
      return;
    }

    // Both 1P and 2P use their own equipped clawSkin rope!
    if (hook.portalWarp && hook.length > hook.portalWarp.distToEntry) {
      drawStyledRope(ctx, miner.pivotX, PIVOT_Y, hook.portalWarp.entryX, hook.portalWarp.entryY, clawSkin, t, false, pullStrain);
      drawStyledRope(ctx, hook.portalWarp.exitX, hook.portalWarp.exitY, tip.x, tip.y, clawSkin, t, true, pullStrain);
    } else {
      drawStyledRope(ctx, miner.pivotX, PIVOT_Y, tip.x, tip.y, clawSkin, t, false, pullStrain);
    }

    if (hook.grabbedItem) {
      const item = hook.grabbedItem;
      const offsetX = Math.sin(hook.angle) * (item.radius * 0.65);
      const offsetY = Math.cos(hook.angle) * (item.radius * 0.65);
      drawItem(ctx, item, tip.x + offsetX, tip.y + offsetY, t);
    }

    const closed = Boolean(hook.grabbedItem);
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(-hook.angle);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawProngs = (strokeStyle, lineWidth) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      if (clawSkin.id === 'gold_claw') {
        if (closed) {
          ctx.moveTo(0, 0); ctx.lineTo(-9, 9); ctx.lineTo(-3, 18);
          ctx.moveTo(0, 0); ctx.lineTo(9, 9); ctx.lineTo(3, 18);
        } else {
          ctx.moveTo(0, 0); ctx.lineTo(-14, 10); ctx.lineTo(-7, 20);
          ctx.moveTo(0, 0); ctx.lineTo(14, 10); ctx.lineTo(7, 20);
        }
      } else if (clawSkin.id === 'neon_claw') {
        if (closed) {
          ctx.moveTo(0, 0); ctx.lineTo(-9, 8); ctx.lineTo(-2, 17);
          ctx.moveTo(0, 0); ctx.lineTo(9, 8); ctx.lineTo(2, 17);
        } else {
          ctx.moveTo(0, 0); ctx.lineTo(-13, 9); ctx.lineTo(-6, 19);
          ctx.moveTo(0, 0); ctx.lineTo(13, 9); ctx.lineTo(6, 19);
        }
      } else {
        if (closed) {
          ctx.moveTo(0, 0); ctx.lineTo(-7, 8); ctx.lineTo(-2, 15);
          ctx.moveTo(0, 0); ctx.lineTo(7, 8); ctx.lineTo(2, 15);
        } else {
          ctx.moveTo(0, 0); ctx.lineTo(-11, 9); ctx.lineTo(-6, 16);
          ctx.moveTo(0, 0); ctx.lineTo(11, 9); ctx.lineTo(6, 16);
        }
      }
      ctx.stroke();
    };

    if (clawSkin.id === 'gold_claw') {
      drawProngs('#8d5000', 6.5);
      drawProngs('#ffd54f', 4.2);
      drawProngs('#fff59d', 1.6);
      // Jeweled golden hub
      ctx.fillStyle = '#ffd700';
      ctx.strokeStyle = '#8d5000';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff5252';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Sparkle glints
      const s = 3.2 + Math.sin(t * 7) * 1.4;
      drawMiniStar(ctx, closed ? -4 : -9, closed ? 16 : 18, s, '#fff8e1');
      drawMiniStar(ctx, closed ? 4 : 9, closed ? 14 : 15, s * 0.85, '#fff8e1');
    } else if (clawSkin.id === 'neon_claw') {
      drawProngs('rgba(0, 229, 255, 0.42)', 8.5);
      drawProngs('#00e5ff', 4);
      drawProngs('#ffffff', 1.6);
      // Electric arc between open pincers
      if (!closed) {
        const zig = Math.sin(t * 28) * 3;
        ctx.strokeStyle = 'rgba(224, 64, 251, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-6, 18);
        ctx.lineTo(0, 17 + zig);
        ctx.lineTo(6, 18);
        ctx.stroke();
      }
      // Glowing energy core hub
      ctx.fillStyle = '#e040fb';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (clawSkin.id === 'prism_claw') {
      drawProngs('rgba(124, 77, 255, 0.48)', 8.5);
      drawProngs('#80deea', 4.4);
      drawProngs('#ffffff', 1.8);
      ctx.fillStyle = '#ffd54f';
      ctx.strokeStyle = '#e040fb';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(6, 0); ctx.lineTo(0, 6); ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const s = 3.8 + Math.sin(t * 9) * 1.4;
      drawMiniStar(ctx, closed ? -4 : -9, closed ? 16 : 18, s, '#e040fb');
      drawMiniStar(ctx, closed ? 4 : 9, closed ? 15 : 17, s, '#00e5ff');
    } else {
      drawProngs('#37474f', 5.2);
      drawProngs(clawSkin.clawColor, 3.2);
      ctx.fillStyle = clawSkin.hubColor || '#90a4ae';
      ctx.beginPath();
      ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = miner.index === 1 ? '#ef5350' : '#42a5f5';
      ctx.beginPath();
      ctx.arc(0, 0, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spiderweb overlay when webbed
    if (miner.webbedTime > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 6, 13, 0, Math.PI * 2);
      ctx.moveTo(-12, 0); ctx.lineTo(12, 12);
      ctx.moveTo(12, 0); ctx.lineTo(-12, 12);
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderSkinPreview(previewCtx, width, height, slot, profile, elapsed, previewMode = 'swing', dpr = 1, previewOverride = null) {
    if (!previewCtx) return;
    previewCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const previewGroundY = 92;
    const previewScale = 0.88;
    const isP2 = slot === 'p2';

    const eqAll = (profile && profile.equippedSkins) || {};
    const slotCur = eqAll[slot] || { hat: 'classic', claw: 'steel' };
    const effectiveProfile = previewOverride
      ? {
        ...profile,
        equippedSkins: {
          ...eqAll,
          [slot]: {
            hat: previewOverride.hat || slotCur.hat,
            claw: previewOverride.claw || slotCur.claw,
          },
        },
      }
      : profile;

    previewCtx.clearRect(0, 0, width, height);

    // High-contrast twilight sky so gold, cyan crown, lava, and neon all pop cleanly
    const skyGrad = previewCtx.createLinearGradient(0, 0, 0, previewGroundY);
    skyGrad.addColorStop(0, '#1e2d44');
    skyGrad.addColorStop(1, '#3a4f6b');
    previewCtx.fillStyle = skyGrad;
    previewCtx.fillRect(0, 0, width, previewGroundY);

    // Subtle stars in twilight sky
    previewCtx.fillStyle = 'rgba(255, 245, 200, 0.55)';
    [[24, 24], [58, 16], [198, 22], [218, 42], [178, 14]].forEach(([sx, sy]) => {
      previewCtx.beginPath();
      previewCtx.arc(sx, sy, 1.4, 0, Math.PI * 2);
      previewCtx.fill();
    });

    // Grass strip & rich soil below
    previewCtx.fillStyle = '#4caf50';
    previewCtx.fillRect(0, previewGroundY - 4, width, 6);
    const soilGrad = previewCtx.createLinearGradient(0, previewGroundY, 0, height);
    soilGrad.addColorStop(0, '#5a3a22');
    soilGrad.addColorStop(1, '#2b1a0e');
    previewCtx.fillStyle = soilGrad;
    previewCtx.fillRect(0, previewGroundY, width, height - previewGroundY);

    // Decorative soil speckles & faint buried gems
    previewCtx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    [[30, 128], [62, 162], [194, 134], [214, 170], [42, 175]].forEach(([px, py]) => {
      previewCtx.beginPath();
      previewCtx.arc(px, py, 2.2, 0, Math.PI * 2);
      previewCtx.fill();
    });
    drawItem(previewCtx, { type: 'gold_small', radius: 10, color: '#ffca28', rot: 0.3 }, 34, 152, elapsed);
    drawItem(previewCtx, { type: 'ruby', radius: 9, color: '#e91e63', rot: -0.2 }, width - 34, 148, elapsed);

    let angle = Math.sin(elapsed * 2.0) * 0.58;
    let length = 54;
    let status = 'swinging';
    let mood = 'normal';
    let winchRot = Math.sin(elapsed * 1.5) * 0.4;
    let grabbedItem = null;

    if (previewMode === 'extend') {
      angle = Math.sin(elapsed * 1.1) * 0.28;
      length = 72 + Math.sin(elapsed * 2.5) * 15;
      status = 'extending';
      winchRot = elapsed * 5;
    } else if (previewMode === 'grab') {
      angle = Math.sin(elapsed * 1.4) * 0.22;
      length = 62 + Math.sin(elapsed * 2.2) * 9;
      status = 'retracting';
      mood = 'happy';
      winchRot = -elapsed * 3.5;
      grabbedItem = { type: 'diamond', radius: 12, color: '#26c6da', rot: 0, sparkleOffset: 0 };
    }

    const previewMiner = {
      index: isP2 ? 1 : 0,
      pivotX: width / 2,
      shirtColor: isP2 ? '#c62828' : '#1565c0',
      label: isP2 ? '2P' : '1P',
      mood,
      webbedTime: 0,
      earned: 0,
      combo: 0,
      hook: {
        angle,
        length,
        status,
        winchRot,
        grabbedItem,
        portalWarp: null,
      },
    };

    const previewState = {
      mode: 'classic',
      phase: 'preview',
      elapsed,
      buffs: {},
      freezeTime: 0,
    };

    previewCtx.save();
    previewCtx.translate(width / 2, previewGroundY);
    previewCtx.scale(previewScale, previewScale);
    previewCtx.translate(-width / 2, -GROUND_Y);
    drawMiner(previewCtx, previewMiner, previewState, effectiveProfile);
    drawHook(previewCtx, previewMiner, previewState, effectiveProfile);
    previewCtx.restore();
  }

  function renderMiniMinerPortrait(portraitCtx, width, height, profile, elapsed = 0, dpr = 1, animateMood = false) {
    if (!portraitCtx) return;
    portraitCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    portraitCtx.clearRect(0, 0, width, height);

    const groundLineY = Math.round(height * 0.88);
    const bgGrad = portraitCtx.createRadialGradient(width / 2, groundLineY * 0.48, 5, width / 2, height * 0.5, width * 0.65);
    bgGrad.addColorStop(0, '#3a5473');
    bgGrad.addColorStop(1, '#182233');
    portraitCtx.fillStyle = bgGrad;
    portraitCtx.fillRect(0, 0, width, groundLineY);

    portraitCtx.fillStyle = '#4caf50';
    portraitCtx.fillRect(0, groundLineY - 3, width, 3);
    portraitCtx.fillStyle = '#5a3a22';
    portraitCtx.fillRect(0, groundLineY, width, height - groundLineY);

    // Ensure full headgear height (Ice Crown + top star ~91.2px above GROUND_Y) fits with clean headroom
    const scale = Math.min((width - 8) / 76, (groundLineY - 6) / 94);
    const mockMiner = {
      index: 0,
      pivotX: width / 2,
      shirtColor: '#1565c0',
      label: '1P',
      mood: animateMood && Math.sin(elapsed * 1.4) > 0.65 ? 'happy' : 'normal',
      webbedTime: 0,
      earned: 0,
      combo: 0,
      hook: { angle: 0, length: 42, status: 'swinging', winchRot: elapsed * 0.6, grabbedItem: null, portalWarp: null },
    };
    const mockState = { mode: 'classic', phase: 'preview', elapsed, buffs: {}, freezeTime: 0 };

    portraitCtx.save();
    portraitCtx.translate(width / 2, groundLineY);
    portraitCtx.scale(scale, scale);
    portraitCtx.translate(-width / 2, -GROUND_Y);
    drawMiner(portraitCtx, mockMiner, mockState, profile || {});
    portraitCtx.restore();
  }

  function drawEffects(ctx, state) {
    for (const rp of state.ripples) {
      ctx.globalAlpha = Math.max(0, rp.life * 2.5);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 1.5);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const fc of state.flyingCoins) {
      if (fc.progress <= 0) continue;
      ctx.fillStyle = '#ffd54f';
      ctx.strokeStyle = '#ff8f00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(fc.x, fc.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const pop of state.popups) {
      ctx.globalAlpha = Math.min(1, pop.life * 1.4);
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.78)';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    // Subtle frosted border glow while Time Freeze is active
    if (state.freezeTime > 0 && state.phase === 'playing') {
      ctx.strokeStyle = `rgba(128, 222, 234, ${0.4 + 0.15 * Math.sin(state.elapsed * 5)})`;
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, W - 12, H - 12);
    }
  }

  function renderFrame(ctx, state, profile, dpr) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    if (state.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      const dy = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      ctx.translate(dx, dy);
    }

    ctx.clearRect(-20, -20, W + 40, H + 40);
    drawBackground(ctx, state, dpr);

    for (const item of state.items) {
      drawItem(ctx, item, item.x, item.y, state.elapsed);
    }

    for (const miner of state.miners) {
      drawMiner(ctx, miner, state, profile);
      drawHook(ctx, miner, state, profile);
    }

    drawEffects(ctx, state);

    // First-time Level-1 dynamic tutorial bubble near hook
    if (state.tutorialTip && state.phase === 'playing') {
      const bob = Math.sin(state.elapsed * 4) * 4;
      const bx = W / 2;
      const by = GROUND_Y + 62 + bob;
      ctx.save();
      ctx.font = 'bold 14px sans-serif';
      const tw = Math.max(180, ctx.measureText ? ctx.measureText(state.tutorialTip).width + 26 : 220);
      ctx.fillStyle = 'rgba(30, 20, 12, 0.88)';
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2;
      ctx.fillRect(bx - tw / 2, by - 17, tw, 34);
      ctx.strokeRect(bx - tw / 2, by - 17, tw, 34);
      ctx.fillStyle = '#fff8e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.tutorialTip, bx, by);
      ctx.restore();
    }

    // Smooth mine-shaft descent curtain between levels
    if (state.transitionTimer > 0) {
      const alpha = Math.min(1, state.transitionTimer / 0.55);
      const biome = getBiome(state.level);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = '#18100a';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillStyle = '#ffd54f';
      ctx.fillText(`⛏️ 正在下潜至 第 ${state.level} 关 · ${biome.name}`, W / 2, H / 2 - 14);
      if (state.customSeed) {
        ctx.font = 'bold 15px sans-serif';
        ctx.fillStyle = '#80deea';
        ctx.fillText(`种子口令：${state.customSeed}`, W / 2, H / 2 + 24);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  return {
    getHookTip,
    drawItem,
    drawItemIconToCanvas,
    renderFrame,
    renderSkinPreview,
    renderMiniMinerPortrait,
  };
})();
