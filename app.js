(function () {
  const DATA = window.VOLLEY_DATA || {};
  const T_MIN = 13.80;
  const T_MAX = 16.20;
  const T_TAKEOFF = 14.48;
  const T_HIT = 14.833;
  const T_EXIT_FRAME = 14.950;
  const T_BOUNCE = 15.191;

  const H_NET = 2.35;
  const X0 = -0.90;
  const Y0 = 0.55;
  const Z0 = 2.72;
  const V0 = 22.0;
  const ELEV_DEG = -16.8;
  const AZIM_DEG = -27.0;
  const G = 9.81;
  const K_DRAG = 0.0392;
  const TOPSPIN_G = 1.4;
  const R_BALL = 0.105;

  const TRACKED_FRAMES = [
    { t: 14.833, u: 622 / 1280, v: 108 / 720, r: 23 / 1280 },
    { t: 14.850, u: 565 / 1280, v: 114 / 720, r: 25 / 1280 },
    { t: 14.866, u: 502 / 1280, v: 121 / 720, r: 27.5 / 1280 },
    { t: 14.883, u: 433 / 1280, v: 134 / 720, r: 30 / 1280 },
    { t: 14.900, u: 352 / 1280, v: 150 / 720, r: 33 / 1280 },
    { t: 14.916, u: 255 / 1280, v: 171 / 720, r: 36.5 / 1280 },
    { t: 14.933, u: 144 / 1280, v: 198 / 720, r: 41.5 / 1280 },
    { t: 14.950, u: 12 / 1280,  v: 232 / 720, r: 46 / 1280 }
  ];

  const traj = [];
  let bouncePoint = { x: 4.9, y: -2.4, z: R_BALL, t: T_BOUNCE, v: 18.0 };

  function buildTrajectory() {
    const elev = (ELEV_DEG * Math.PI) / 180;
    const azim = (AZIM_DEG * Math.PI) / 180;
    const vh0 = V0 * Math.cos(elev);
    let vx = vh0 * Math.cos(azim);
    let vy = vh0 * Math.sin(azim);
    let vz = V0 * Math.sin(elev);
    let x = X0, y = Y0, z = Z0;
    let bounced = false;
    const dt = 0.001;

    for (let t = T_HIT; t <= T_MAX + 0.005; t += dt) {
      const v = Math.hypot(vx, vy, vz);
      traj.push({ t, x, y, z, v, bounced });

      const ax = -K_DRAG * v * vx;
      const ay = -K_DRAG * v * vy;
      const az = -G - K_DRAG * v * vz - (bounced ? 0 : TOPSPIN_G);

      vx += ax * dt;
      vy += ay * dt;
      vz += az * dt;
      x += vx * dt;
      y += vy * dt;
      z += vz * dt;

      if (!bounced && z <= R_BALL) {
        z = R_BALL;
        bounced = true;
        bouncePoint = { x, y, z: R_BALL, t, v };
        vz = Math.abs(vz) * 0.62;
        vx *= 0.78;
        vy *= 0.78;
      } else if (bounced && z <= R_BALL) {
        z = R_BALL;
        vz = Math.abs(vz) * 0.55;
        vx *= 0.82;
        vy *= 0.82;
      }
    }
  }
  buildTrajectory();

  function getBallState(t) {
    if (t < T_HIT) {
      const u = Math.max(0, Math.min(1, (t - 14.05) / (T_HIT - 14.05)));
      const x = -1.25 + (X0 - (-1.25)) * u;
      const y = -1.20 + (Y0 - (-1.20)) * u;
      const zStart = 2.25;
      const zPeak = 3.28;
      const z = zStart + (Z0 - zStart) * u + 4 * (zPeak - (zStart + Z0) / 2) * u * (1 - u);
      return { t, x, y, z, v: 4.4, phase: "set", bounced: false };
    }
    const idx = Math.min(traj.length - 1, Math.max(0, Math.round((t - T_HIT) * 1000)));
    const p = traj[idx];
    let phase = "visible";
    if (p.bounced) phase = "rebound";
    else if (t > T_EXIT_FRAME) phase = "extrapolated";
    return { ...p, phase };
  }

  const IK_KEYS = [
    { t: 13.80, hx: -1.82, hz: 0.90, td:   5, rfx: -1.78, rfz: 0.04, lfx: -1.92, lfz: 0.04, rhx: -1.66, rhz: 1.02, lhx: -1.68, lhz: 1.08 },
    { t: 14.08, hx: -1.52, hz: 0.87, td:  11, rfx: -1.36, rfz: 0.04, lfx: -1.74, lfz: 0.07, rhx: -1.55, rhz: 0.98, lhx: -1.30, lhz: 1.15 },
    { t: 14.32, hx: -1.20, hz: 0.78, td:  16, rfx: -1.04, rfz: 0.04, lfx: -1.22, lfz: 0.04, rhx: -1.26, rhz: 0.92, lhx: -1.02, lhz: 1.10 },
    { t: 14.48, hx: -1.05, hz: 0.66, td:  20, rfx: -0.96, rfz: 0.04, lfx: -1.14, lfz: 0.04, rhx: -0.78, rhz: 1.25, lhx: -0.74, lhz: 1.32 },
    { t: 14.66, hx: -0.96, hz: 1.34, td:  -7, rfx: -1.18, rfz: 0.54, lfx: -1.08, lfz: 0.56, rhx: -1.16, rhz: 2.26, lhx: -0.74, lhz: 2.38 },
    { t: 14.833,hx: -0.94, hz: 1.48, td: -19, rfx: -1.22, rfz: 0.66, lfx: -1.10, lfz: 0.68, rhx: -0.90, rhz: 2.70, lhx: -0.76, lhz: 1.88 },
    { t: 14.98, hx: -0.88, hz: 1.18, td: -21, rfx: -0.72, rfz: 0.34, lfx: -0.92, lfz: 0.32, rhx: -0.58, rhz: 1.34, lhx: -0.78, lhz: 1.38 },
    { t: 15.12, hx: -0.92, hz: 0.72, td: -25, rfx: -0.74, rfz: 0.04, lfx: -0.88, lfz: 0.04, rhx: -0.68, rhz: 1.02, lhx: -0.74, lhz: 1.06 },
    { t: 15.26, hx: -1.08, hz: 0.19, td: -36, rfx: -0.68, rfz: 0.04, lfx: -0.78, lfz: 0.04, rhx: -1.36, rhz: 0.16, lhx: -0.84, lhz: 0.62 },
    { t: 15.54, hx: -1.10, hz: 0.23, td: -26, rfx: -0.70, rfz: 0.04, lfx: -0.80, lfz: 0.04, rhx: -1.30, rhz: 0.22, lhx: -0.82, lhz: 0.64 },
    { t: 15.88, hx: -0.96, hz: 0.70, td:  14, rfx: -0.80, rfz: 0.04, lfx: -0.96, lfz: 0.04, rhx: -0.72, rhz: 0.96, lhx: -0.78, lhz: 1.00 },
    { t: 16.20, hx: -0.92, hz: 0.91, td:   4, rfx: -0.86, rfz: 0.04, lfx: -0.98, lfz: 0.04, rhx: -0.82, rhz: 1.00, lhx: -0.86, lhz: 1.02 }
  ];

  function catmullRom(p0, p1, p2, p3, u) {
    const u2 = u * u;
    const u3 = u2 * u;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3
    );
  }

  function sampleIK(t) {
    if (t <= IK_KEYS[0].t) return IK_KEYS[0];
    const lastIdx = IK_KEYS.length - 1;
    if (t >= IK_KEYS[lastIdx].t) return IK_KEYS[lastIdx];
    for (let i = 0; i < lastIdx; i++) {
      const k1 = IK_KEYS[i];
      const k2 = IK_KEYS[i + 1];
      if (t >= k1.t && t <= k2.t) {
        const u = (t - k1.t) / (k2.t - k1.t);
        const k0 = IK_KEYS[Math.max(0, i - 1)];
        const k3 = IK_KEYS[Math.min(lastIdx, i + 2)];
        const out = {};
        for (const key of Object.keys(k1)) {
          if (key === "t") { out.t = t; continue; }
          let val = catmullRom(k0[key], k1[key], k2[key], k3[key], u);
          if (key === "rfz" || key === "lfz") val = Math.max(0.04, val);
          if (key === "hz") val = Math.max(0.18, val);
          out[key] = val;
        }
        return out;
      }
    }
    return IK_KEYS[lastIdx];
  }

  function solveIK2D(ax, az, bx, bz, L1, L2, bendSign) {
    const dx = bx - ax;
    const dz = bz - az;
    const rawD = Math.hypot(dx, dz);
    const minD = Math.abs(L1 - L2) + 0.015;
    const maxD = L1 + L2 - 0.004;
    const d = Math.max(minD, Math.min(maxD, rawD));
    const base = Math.atan2(dz, dx);
    const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const alpha = Math.acos(cosA);
    const theta = base + bendSign * alpha;
    const mx = ax + Math.cos(theta) * L1;
    const mz = az + Math.sin(theta) * L1;
    const ex = ax + (rawD > 0.0001 ? (dx / rawD) * d : d);
    const ez = az + (rawD > 0.0001 ? (dz / rawD) * d : 0);
    return { mx, mz, ex, ez };
  }

  function drawTaperedLimb(ctx, x1, y1, x2, y2, r1, r2, fill) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.5) return;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
    ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
    ctx.closePath();
    ctx.fill();
  }

  // Master clock state (bulletproof sync across iOS Safari, Android, Desktop)
  let currentTime = 14.66;
  let isPlaying = false;
  let speed = 0.15;
  let soundEnabled = true;
  let overlayEnabled = true;
  let volume = 0.9;

  let playAnchorPerfMs = 0;
  let playAnchorTime = 14.66;

  // Web Audio slow-mo engine
  let audioCtx = null;
  let audioBuffer = null;
  let audioSource = null;
  let gainNode = null;
  let audioDecoding = false;
  let audioUnlocked = false;
  let audioAnchorCtxTime = 0;
  let audioAnchorVideoTime = 14.66;

  function base64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function unlockAudioSync() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      gainNode = audioCtx.createGain();
      gainNode.gain.value = soundEnabled ? volume : 0;
      gainNode.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_) {}
    }
  }

  async function ensureAudioDecoded() {
    unlockAudioSync();
    if (!audioCtx) return false;
    if (audioCtx.state === "suspended") {
      try { await audioCtx.resume(); } catch (_) {}
    }
    audioUnlocked = audioCtx.state === "running";
    if (!audioBuffer && !audioDecoding && DATA.audioB64) {
      audioDecoding = true;
      try {
        audioBuffer = await audioCtx.decodeAudioData(base64ToArrayBuffer(DATA.audioB64));
      } catch (_) {
        audioBuffer = null;
      }
      audioDecoding = false;
    }
    updateSoundHud();
    return !!audioBuffer && audioUnlocked;
  }

  function stopAudioNode() {
    if (audioSource) {
      try { audioSource.onended = null; } catch (_) {}
      try { audioSource.stop(); } catch (_) {}
      try { audioSource.disconnect(); } catch (_) {}
      audioSource = null;
    }
  }

  function startAudioAt(t) {
    stopAudioNode();
    if (!isPlaying || !soundEnabled || !audioCtx || !audioBuffer || audioCtx.state !== "running") return;
    const offset = Math.max(0, Math.min(audioBuffer.duration - 0.02, t - T_MIN));
    const src = audioCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.playbackRate.value = speed;
    src.connect(gainNode);
    gainNode.gain.setValueAtTime(soundEnabled ? volume : 0, audioCtx.currentTime);
    try {
      src.start(0, offset);
      audioSource = src;
      audioAnchorCtxTime = audioCtx.currentTime;
      audioAnchorVideoTime = T_MIN + offset;
    } catch (_) {}
  }

  // DOM refs
  const clipVideo = document.getElementById("clipVideo");
  const videoWrap = document.getElementById("videoWrap");
  const videoOverlay = document.getElementById("videoOverlay");
  const hudSpeed = document.getElementById("hudSpeed");
  const hudSound = document.getElementById("hudSound");
  const sideCanvas = document.getElementById("sideCanvas");
  const topCanvas = document.getElementById("topCanvas");
  const chartCanvas = document.getElementById("chartCanvas");
  const audioCanvas = document.getElementById("audioCanvas");
  const audioStripWrap = document.getElementById("audioStripWrap");

  const playBtn = document.getElementById("playBtn");
  const stepBackBtn = document.getElementById("stepBackBtn");
  const stepFwdBtn = document.getElementById("stepFwdBtn");
  const replayBtn = document.getElementById("replayBtn");
  const soundBtn = document.getElementById("soundBtn");
  const hudToggleBtn = document.getElementById("hudToggleBtn");
  const csvBtn = document.getElementById("csvBtn");
  const volSlider = document.getElementById("volSlider");
  const timeSlider = document.getElementById("timeSlider");
  const timeText = document.getElementById("timeText");
  const speedBtns = document.querySelectorAll(".speed-btn");
  const chips = document.querySelectorAll(".chip");
  const insightCards = document.querySelectorAll(".insight-card");
  const mobTabs = document.querySelectorAll(".mob-tab");
  const mobPanels = document.querySelectorAll(".mobile-tab-panel");

  const mPhase = document.getElementById("mPhase");
  const mHeight = document.getElementById("mHeight");
  const mDist = document.getElementById("mDist");
  const mSpeed = document.getElementById("mSpeed");
  const mLean = document.getElementById("mLean");
  const mZone = document.getElementById("mZone");

  mZone.textContent = `+${bouncePoint.x.toFixed(1)} м · IN`;

  function updateSoundHud() {
    if (!soundEnabled) {
      hudSound.textContent = "звук выкл";
      hudSound.classList.remove("sound-hint");
    } else if (!audioUnlocked) {
      hudSound.textContent = "нажми «старт» для звука";
      hudSound.classList.add("sound-hint");
    } else {
      hudSound.textContent = `звук ${speed}×`;
      hudSound.classList.remove("sound-hint");
    }
  }

  // Deterministic, zero-stutter video sync:
  // - speed >= 0.5: native video playback with gentle drift guard
  // - speed < 0.5 (0.1x, 0.15x, 0.25x): paused + frame-exact seeking on all-keyframe MP4!
  function syncVideoFrame(t, force) {
    if (!clipVideo || clipVideo.readyState < 1) return;
    const dur = isFinite(clipVideo.duration) && clipVideo.duration > 0 ? clipVideo.duration : (T_MAX - T_MIN);
    const target = Math.max(0, Math.min(dur - 0.008, t - T_MIN));

    if (!isPlaying || speed < 0.5) {
      if (!clipVideo.paused) clipVideo.pause();
      if (!clipVideo.seeking && (force || Math.abs(clipVideo.currentTime - target) >= 0.012)) {
        try { clipVideo.currentTime = target; } catch (_) {}
      }
    } else {
      if (clipVideo.playbackRate !== speed) {
        try { clipVideo.playbackRate = speed; } catch (_) {}
      }
      if (clipVideo.paused) {
        clipVideo.play().catch(() => {});
      }
      if (!clipVideo.seeking && (force || Math.abs(clipVideo.currentTime - target) > 0.10)) {
        try { clipVideo.currentTime = target; } catch (_) {}
      }
    }
  }

  async function setPlaying(nextPlaying) {
    isPlaying = nextPlaying;
    playBtn.textContent = isPlaying ? "Пауза" : "Старт";
    playAnchorPerfMs = performance.now();
    playAnchorTime = currentTime;

    if (isPlaying) {
      unlockAudioSync();
      const ready = await ensureAudioDecoded();
      if (!isPlaying) return; // user paused while decoding
      playAnchorPerfMs = performance.now();
      playAnchorTime = currentTime;
      if (ready && soundEnabled) startAudioAt(currentTime);
      syncVideoFrame(currentTime, true);
    } else {
      stopAudioNode();
      syncVideoFrame(currentTime, true);
    }
    updateSoundHud();
  }

  function seekTo(t, keepPlaying) {
    currentTime = Math.max(T_MIN, Math.min(T_MAX, t));
    playAnchorPerfMs = performance.now();
    playAnchorTime = currentTime;
    if (keepPlaying && isPlaying) {
      startAudioAt(currentTime);
      syncVideoFrame(currentTime, true);
    } else if (!keepPlaying) {
      if (isPlaying) setPlaying(false);
      else syncVideoFrame(currentTime, true);
    }
    render();
  }

  function resizeCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  function drawVideoOverlay(t) {
    const r = resizeCanvas(videoOverlay);
    if (!r) return;
    const { ctx, w, h } = r;
    ctx.clearRect(0, 0, w, h);
    if (!overlayEnabled) return;

    if (t >= T_HIT - 0.01 && t <= T_EXIT_FRAME + 0.03) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (const f of TRACKED_FRAMES) {
        if (f.t > t + 0.005) break;
        const px = f.u * w, py = f.v * h;
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      let cur = TRACKED_FRAMES[0];
      for (let i = 0; i < TRACKED_FRAMES.length - 1; i++) {
        const a = TRACKED_FRAMES[i], b = TRACKED_FRAMES[i + 1];
        if (t >= a.t && t <= b.t) {
          const u = (t - a.t) / (b.t - a.t);
          cur = { u: a.u + (b.u - a.u) * u, v: a.v + (b.v - a.v) * u, r: a.r + (b.r - a.r) * u };
          break;
        }
        if (t > b.t) cur = b;
      }

      const bx = cur.u * w, by = cur.v * h, br = cur.r * w;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bx, by, br + 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(8, 11, 16, 0.8)";
      const lx = Math.min(w - 106, Math.max(8, bx + br + 6));
      const ly = Math.max(34, by - 12);
      ctx.fillRect(lx, ly, 98, 20);
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "600 10.5px -apple-system, Inter, sans-serif";
      ctx.fillText("79 км/ч · -17°", lx + 6, ly + 13);
      ctx.restore();
    }
  }

  function drawHitterIK(ctx, toX, toY, t) {
    const p = sampleIK(t);
    const pxPerM = Math.abs(toY(0) - toY(1));
    const s = Math.max(0.65, pxPerM / 46);
    const tRad = (p.td * Math.PI) / 180;

    const airH = Math.max(0, Math.min(p.rfz, p.lfz) - 0.04);
    const shadowScale = Math.max(0.42, 1 - airH * 0.7);
    ctx.save();
    ctx.fillStyle = `rgba(2, 6, 12, ${0.55 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(toX(p.hx), toY(0) + 1.5, 0.36 * pxPerM * shadowScale, 3.4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const torsoLen = 0.50;
    const shX = p.hx + Math.sin(tRad) * torsoLen;
    const shZ = p.hz + Math.cos(tRad) * torsoLen;
    const neckX = shX + Math.sin(tRad) * 0.08;
    const neckZ = shZ + Math.cos(tRad) * 0.08;
    const headX = neckX + Math.sin(tRad * 0.7) * 0.13;
    const headZ = neckZ + Math.cos(tRad * 0.7) * 0.13;

    const rLeg = solveIK2D(p.hx, p.hz, p.rfx, p.rfz, 0.45, 0.44, 1);
    const lLeg = solveIK2D(p.hx - 0.02, p.hz, p.lfx, p.lfz, 0.45, 0.44, 1);
    const rArm = solveIK2D(shX, shZ, p.rhx, p.rhz, 0.31, 0.31, p.rhz > shZ + 0.15 ? 1 : -1);
    const lArm = solveIK2D(shX - 0.02, shZ, p.lhx, p.lhz, 0.30, 0.29, p.lhz > shZ + 0.15 ? 1 : -1);

    const hitGlow = Math.abs(t - T_HIT) < 0.045;
    const hitArmCol = hitGlow ? "#38bdf8" : "#dbeafe";

    if (t >= 14.62 && t <= 15.02 && p.td < -8) {
      ctx.save();
      ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(toX(p.hx), toY(p.hz));
      ctx.lineTo(toX(p.hx), toY(p.hz + 0.65));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "600 9.5px -apple-system, Inter, sans-serif";
      ctx.fillText(`${Math.round(p.td)}°`, toX(p.hx - 0.34), toY(p.hz + 0.48));
      ctx.restore();
    }

    drawTaperedLimb(ctx, toX(shX - 0.02), toY(shZ), toX(lArm.mx), toY(lArm.mz), 3.0 * s, 2.3 * s, "#475569");
    drawTaperedLimb(ctx, toX(lArm.mx), toY(lArm.mz), toX(lArm.ex), toY(lArm.ez), 2.2 * s, 1.6 * s, "#475569");

    drawTaperedLimb(ctx, toX(p.hx - 0.02), toY(p.hz), toX(lLeg.mx), toY(lLeg.mz), 4.7 * s, 3.2 * s, "#3b4a61");
    drawTaperedLimb(ctx, toX(lLeg.mx), toY(lLeg.mz), toX(lLeg.ex), toY(lLeg.ez), 3.0 * s, 2.0 * s, "#3b4a61");
    drawTaperedLimb(ctx, toX(lLeg.ex - 0.02), toY(lLeg.ez), toX(lLeg.ex + 0.14), toY(lLeg.ez), 2.0 * s, 1.6 * s, "#94a3b8");

    drawTaperedLimb(ctx, toX(shX), toY(shZ), toX(p.hx), toY(p.hz), 6.4 * s, 4.8 * s, "#cbd5e1");
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(toX(p.hx), toY(p.hz), 5.0 * s, 0, Math.PI * 2);
    ctx.fill();

    drawTaperedLimb(ctx, toX(shX), toY(shZ), toX(neckX), toY(neckZ), 2.5 * s, 2.2 * s, "#cbd5e1");
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.ellipse(toX(headX), toY(headZ), 4.7 * s, 5.5 * s, tRad * 0.5, 0, Math.PI * 2);
    ctx.fill();

    drawTaperedLimb(ctx, toX(p.hx), toY(p.hz), toX(rLeg.mx), toY(rLeg.mz), 4.9 * s, 3.4 * s, "#94a3b8");
    drawTaperedLimb(ctx, toX(rLeg.mx), toY(rLeg.mz), toX(rLeg.ex), toY(rLeg.ez), 3.2 * s, 2.1 * s, "#94a3b8");
    drawTaperedLimb(ctx, toX(rLeg.ex - 0.02), toY(rLeg.ez), toX(rLeg.ex + 0.15), toY(rLeg.ez), 2.1 * s, 1.7 * s, "#f8fafc");

    if (hitGlow) {
      ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
      ctx.shadowBlur = 12;
    }
    drawTaperedLimb(ctx, toX(shX), toY(shZ), toX(rArm.mx), toY(rArm.mz), 3.4 * s, 2.6 * s, hitArmCol);
    drawTaperedLimb(ctx, toX(rArm.mx), toY(rArm.mz), toX(rArm.ex), toY(rArm.ez), 2.5 * s, 1.9 * s, hitArmCol);
    ctx.fillStyle = hitGlow ? "#7dd3fc" : "#f8fafc";
    ctx.beginPath();
    ctx.arc(toX(rArm.ex), toY(rArm.ez), 2.3 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return p;
  }

  function drawSideView(t, ball) {
    const r = resizeCanvas(sideCanvas);
    if (!r) return sampleIK(t);
    const { ctx, w, h } = r;
    ctx.clearRect(0, 0, w, h);

    const padL = 30, padR = 18, padT = 20, padB = 28;
    const xMin = -3.4, xMax = 9.8;
    const zMin = 0, zMax = 3.85;
    const toX = (x) => padL + ((x - xMin) / (xMax - xMin)) * (w - padL - padR);
    const toY = (z) => h - padB - ((z - zMin) / (zMax - zMin)) * (h - padT - padB);

    ctx.font = "10px -apple-system, Inter, sans-serif";
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "rgba(30, 41, 59, 0.65)";
    ctx.lineWidth = 1;
    for (let z = 1; z <= 3; z++) {
      const py = toY(z);
      ctx.beginPath();
      ctx.moveTo(padL, py);
      ctx.lineTo(w - padR, py);
      ctx.stroke();
      ctx.fillText(`${z}м`, 6, py + 3);
    }

    const floorY = toY(0);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(toX(-3.2), floorY);
    ctx.lineTo(toX(9.4), floorY);
    ctx.stroke();

    ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
    ctx.fillRect(toX(0), floorY, toX(9.0) - toX(0), 5);

    const marks = [
      { x: -3, lbl: "-3м" },
      { x: 0, lbl: "сетка" },
      { x: 3, lbl: "3м" },
      { x: 6, lbl: "6м" },
      { x: 9, lbl: "9м" }
    ];
    ctx.textAlign = "center";
    for (const m of marks) {
      const px = toX(m.x);
      ctx.strokeStyle = m.x === 9 ? "rgba(244, 63, 94, 0.55)" : "#334155";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, floorY - 4);
      ctx.lineTo(px, floorY + 6);
      ctx.stroke();
      ctx.fillStyle = m.x === 9 ? "#fb7185" : "#64748b";
      ctx.fillText(m.lbl, px, floorY + 17);
    }
    ctx.textAlign = "left";

    const netX = toX(0), netTopY = toY(H_NET), netBotY = toY(H_NET - 1.0);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(netX, floorY);
    ctx.lineTo(netX, netTopY);
    ctx.stroke();
    ctx.fillStyle = "rgba(148, 163, 184, 0.12)";
    ctx.fillRect(netX - 2, netTopY, 4, netBotY - netTopY);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(netX - 3, netTopY - 2, 6, 4);

    const bx = bouncePoint.x;
    ctx.fillStyle = "rgba(16, 185, 129, 0.28)";
    ctx.fillRect(toX(bx - 0.65), floorY - 3, toX(bx + 0.65) - toX(bx - 0.65), 6);

    ctx.save();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
    ctx.beginPath();
    let started = false;
    for (const p of traj) {
      if (p.t > T_EXIT_FRAME) break;
      if (!started) { ctx.moveTo(toX(p.x), toY(p.z)); started = true; }
      else ctx.lineTo(toX(p.x), toY(p.z));
    }
    ctx.stroke();

    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.beginPath();
    started = false;
    for (const p of traj) {
      if (p.t < T_EXIT_FRAME || p.bounced) continue;
      if (!started) { ctx.moveTo(toX(p.x), toY(p.z)); started = true; }
      else ctx.lineTo(toX(p.x), toY(p.z));
    }
    ctx.stroke();
    ctx.restore();

    if (t >= T_HIT) {
      ctx.save();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#38bdf8";
      ctx.shadowColor = "rgba(56, 189, 248, 0.65)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      let first = true;
      for (const p of traj) {
        if (p.t > t || p.t > T_EXIT_FRAME) break;
        if (first) { ctx.moveTo(toX(p.x), toY(p.z)); first = false; }
        else ctx.lineTo(toX(p.x), toY(p.z));
      }
      ctx.stroke();

      if (t > T_EXIT_FRAME) {
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        first = true;
        for (const p of traj) {
          if (p.t < T_EXIT_FRAME || p.t > t) continue;
          if (first) { ctx.moveTo(toX(p.x), toY(p.z)); first = false; }
          else ctx.lineTo(toX(p.x), toY(p.z));
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    const hitPx = toX(X0), hitPy = toY(Z0);
    ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
    ctx.beginPath();
    ctx.arc(hitPx, hitPy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(hitPx, hitPy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.font = "10px -apple-system, Inter, sans-serif";
    ctx.fillText("2.72 м · -17°", hitPx - 8, hitPy - 11);

    if (t >= bouncePoint.t) {
      const dtB = Math.min(1, (t - bouncePoint.t) / 0.25);
      const bpx = toX(bouncePoint.x);
      ctx.save();
      ctx.strokeStyle = `rgba(16, 185, 129, ${1 - dtB * 0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bpx, floorY, 6 + dtB * 16, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#34d399";
      ctx.font = "600 11px -apple-system, Inter, sans-serif";
      ctx.fillText(`IN · +${bouncePoint.x.toFixed(1)} м`, bpx - 26, floorY - 14);
    }

    const pose = drawHitterIK(ctx, toX, toY, t);

    const ballPx = toX(ball.x), ballPy = toY(ball.z);
    ctx.save();
    ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(ballPx, ballPy, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    return pose;
  }

  function drawTopView(t, ball) {
    const r = resizeCanvas(topCanvas);
    if (!r) return;
    const { ctx, w, h } = r;
    ctx.clearRect(0, 0, w, h);

    const padX = 20, padY = 20;
    const xMin = -5.5, xMax = 10.2, yMin = -5.6, yMax = 5.6;
    const scale = Math.min((w - padX * 2) / (xMax - xMin), (h - padY * 2) / (yMax - yMin));
    const cx = w / 2, cy = h / 2, midX = (xMin + xMax) / 2;
    const toX = (x) => cx + (x - midX) * scale;
    const toY = (y) => cy + y * scale;

    const cLeft = toX(-5.0), cRight = toX(9.0), cTop = toY(-4.5), cBot = toY(4.5);

    ctx.fillStyle = "#0e1724";
    ctx.fillRect(cLeft, cTop, cRight - cLeft, cBot - cTop);
    ctx.fillStyle = "rgba(16, 185, 129, 0.05)";
    ctx.fillRect(toX(0), cTop, toX(9.0) - toX(0), cBot - cTop);

    ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cLeft, cTop, cRight - cLeft, cBot - cTop);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
    ctx.lineWidth = 1.1;
    for (const ax of [-3, 3]) {
      ctx.beginPath();
      ctx.moveTo(toX(ax), cTop);
      ctx.lineTo(toX(ax), cBot);
      ctx.stroke();
    }

    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(-4.9));
    ctx.lineTo(toX(0), toY(4.9));
    ctx.stroke();

    ctx.font = "10px -apple-system, Inter, sans-serif";
    ctx.fillStyle = "#64748b";
    ctx.fillText("своя сторона", toX(-4.6), cTop - 7);
    ctx.fillText("половина соперника (9×9м)", toX(0.9), cTop - 7);
    ctx.fillText("боковая", toX(6.2), cTop + 12);
    ctx.fillText("лицевая 9м", toX(9.0) - 52, cBot + 13);

    const camX = toX(3.8), camY = toY(3.3);
    ctx.save();
    ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
    ctx.beginPath();
    ctx.moveTo(camX, camY);
    ctx.lineTo(toX(-4.5), toY(-1.8));
    ctx.lineTo(toX(-2.5), toY(4.2));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.arc(camX, camY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText("камера", camX + 6, camY + 3);
    ctx.restore();

    const bx = toX(bouncePoint.x), by = toY(bouncePoint.y);
    ctx.save();
    ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
    ctx.strokeStyle = "rgba(16, 185, 129, 0.7)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(bx, by, 0.85 * scale, 0.65 * scale, (AZIM_DEG * Math.PI) / 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.arc(toX(-1.1), toY(-1.2), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#64748b";
    ctx.fillText("пас", toX(-1.1) - 8, toY(-1.2) - 8);

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(toX(X0), toY(Y0), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("удар", toX(X0) - 10, toY(Y0) + 15);

    ctx.save();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.3)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(toX(X0), toY(Y0));
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.restore();

    if (t >= T_HIT) {
      ctx.save();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#38bdf8";
      ctx.shadowColor = "rgba(56, 189, 248, 0.6)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      let first = true;
      for (const p of traj) {
        if (p.t > t) break;
        if (first) { ctx.moveTo(toX(p.x), toY(p.y)); first = false; }
        else ctx.lineTo(toX(p.x), toY(p.y));
      }
      ctx.stroke();
      ctx.restore();
    }

    if (t >= bouncePoint.t) {
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#34d399";
      ctx.font = "700 11px -apple-system, Inter, sans-serif";
      ctx.fillText("IN", bx + 10, by - 6);
    }

    const bpx = toX(ball.x), bpy = toY(ball.y);
    const rad = 4.2 + (ball.z / 3.2) * 3.8;
    ctx.save();
    ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(bpx, bpy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  function drawTelemetryChart(t) {
    const r = resizeCanvas(chartCanvas);
    if (!r) return;
    const { ctx, w, h } = r;
    ctx.clearRect(0, 0, w, h);

    const padL = 32, padR = 32, padT = 16, padB = 20;
    const toX = (time) => padL + ((time - T_MIN) / (T_MAX - T_MIN)) * (w - padL - padR);
    const toYSpeed = (kmh) => h - padB - (Math.min(90, kmh) / 90) * (h - padT - padB);
    const toYHeight = (zm) => h - padB - (Math.min(3.6, zm) / 3.6) * (h - padT - padB);

    ctx.strokeStyle = "rgba(30, 41, 59, 0.65)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = padT + (i / 3) * (h - padT - padB);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    const steps = 120;
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ts = T_MIN + (i / steps) * (T_MAX - T_MIN);
      const b = getBallState(ts);
      const px = toX(ts), py = toYHeight(b.z);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ts = T_MIN + (i / steps) * (T_MAX - T_MIN);
      const b = getBallState(ts);
      const px = toX(ts), py = toYSpeed(b.v * 3.6);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.font = "9.5px -apple-system, Inter, sans-serif";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("3.6м", 3, padT + 4);
    ctx.fillText("0м", 12, h - padB + 3);
    ctx.fillStyle = "#f59e0b";
    ctx.textAlign = "right";
    ctx.fillText("90", w - 4, padT + 4);
    ctx.fillText("км/ч", w - 4, h - padB + 3);
    ctx.textAlign = "left";

    for (const mk of [{ t: T_HIT, col: "rgba(245,158,11,0.45)" }, { t: bouncePoint.t, col: "rgba(16,185,129,0.45)" }]) {
      ctx.strokeStyle = mk.col;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(toX(mk.t), padT);
      ctx.lineTo(toX(mk.t), h - padB);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const px = toX(t);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, padT - 4);
    ctx.lineTo(px, h - padB + 4);
    ctx.stroke();
  }

  function drawAudioStrip(t) {
    const r = resizeCanvas(audioCanvas);
    if (!r) return;
    const { ctx, w, h } = r;
    ctx.clearRect(0, 0, w, h);

    const wave = DATA.waveform || [];
    const toX = (time) => ((time - T_MIN) / (T_MAX - T_MIN)) * w;
    const midY = h * 0.58;

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    const n = wave.length;
    if (n > 0) {
      const barW = Math.max(1.5, w / n - 1);
      for (let i = 0; i < n; i++) {
        const bt = T_MIN + ((i + 0.5) / n) * (T_MAX - T_MIN);
        const amp = wave[i];
        let col = "#334155";
        if (Math.abs(bt - 14.888) < 0.03) col = "#f59e0b";
        else if (Math.abs(bt - 15.245) < 0.03) col = "#10b981";
        else if (bt > 15.60) col = "#475569";

        const barH = Math.max(2, (amp / 0.85) * (h * 0.74));
        ctx.fillStyle = col;
        ctx.fillRect((i / n) * w, midY - barH / 2, barW, barH);
      }
    }

    const labels = [
      { t: 14.888, col: "#f59e0b", txt: "удар 14.89с" },
      { t: 15.245, col: "#10b981", txt: "отскок 15.25с" },
      { t: 15.642, col: "#94a3b8", txt: "реакция" }
    ];
    ctx.font = "10px -apple-system, Inter, sans-serif";
    for (const lb of labels) {
      const px = toX(lb.t);
      ctx.fillStyle = lb.col;
      const right = px > w - 85;
      ctx.textAlign = right ? "right" : "left";
      ctx.fillText(lb.txt, px + (right ? -4 : 4), 11);
    }
    ctx.textAlign = "left";

    const playX = toX(t);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, h);
    ctx.stroke();
  }

  function updateTelemetry(t, ball, pose) {
    let phaseText = "разбег / подсед";
    if (t >= T_TAKEOFF && t < T_HIT) phaseText = "прыжок к мячу";
    else if (t >= T_HIT && t <= T_EXIT_FRAME) phaseText = "вылет (в кадре)";
    else if (t > T_EXIT_FRAME && t < bouncePoint.t) phaseText = "полёт (за кадром)";
    else if (t >= bouncePoint.t) phaseText = "отскок (IN)";

    mPhase.textContent = phaseText;
    mHeight.textContent = `${ball.z.toFixed(2)} м`;
    mDist.textContent = `${ball.x >= 0 ? "+" : ""}${ball.x.toFixed(2)} м`;
    mSpeed.textContent = `${Math.round(ball.v * 3.6)} км/ч`;
    mLean.textContent = `${pose.td > 0 ? "+" : ""}${Math.round(pose.td)}°`;
    timeText.textContent = `00:${t.toFixed(3)}`;
    hudSpeed.textContent = `${speed}× · 00:${t.toFixed(3)}`;
    timeSlider.value = t.toFixed(3);

    chips.forEach((chip) => {
      const ct = parseFloat(chip.dataset.t);
      chip.classList.toggle("active", Math.abs(t - ct) < 0.04);
    });

    insightCards.forEach((card) => {
      const s = parseFloat(card.dataset.start);
      const e = parseFloat(card.dataset.end);
      card.classList.toggle("active", t >= s && t <= e);
    });
  }

  function render() {
    const ball = getBallState(currentTime);
    const pose = drawSideView(currentTime, ball);
    drawTopView(currentTime, ball);
    drawTelemetryChart(currentTime);
    drawVideoOverlay(currentTime);
    drawAudioStrip(currentTime);
    updateTelemetry(currentTime, ball, pose);
  }

  function tick() {
    if (isPlaying) {
      if (audioSource && audioCtx && audioCtx.state === "running") {
        // Sub-millisecond lock to Web Audio hardware clock
        currentTime = audioAnchorVideoTime + (audioCtx.currentTime - audioAnchorCtxTime) * speed;
      } else {
        currentTime = playAnchorTime + ((performance.now() - playAnchorPerfMs) / 1000) * speed;
      }

      if (currentTime >= T_MAX) {
        currentTime = T_MIN;
        playAnchorPerfMs = performance.now();
        playAnchorTime = T_MIN;
        if (soundEnabled && audioBuffer && audioCtx && audioCtx.state === "running") {
          startAudioAt(T_MIN);
        }
        syncVideoFrame(T_MIN, true);
      } else {
        syncVideoFrame(currentTime, false);
      }
    }
    render();
    requestAnimationFrame(tick);
  }

  // Controls
  playBtn.addEventListener("click", () => setPlaying(!isPlaying));
  videoWrap.addEventListener("click", () => setPlaying(!isPlaying));
  stepBackBtn.addEventListener("click", () => seekTo(currentTime - 1 / 60, false));
  stepFwdBtn.addEventListener("click", () => seekTo(currentTime + 1 / 60, false));

  replayBtn.addEventListener("click", () => {
    currentTime = 14.30;
    playAnchorPerfMs = performance.now();
    playAnchorTime = currentTime;
    setPlaying(true);
  });

  soundBtn.addEventListener("click", async () => {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? "Звук" : "Без зв.";
    soundBtn.classList.toggle("sound-on", soundEnabled);
    if (soundEnabled) {
      unlockAudioSync();
      const ok = await ensureAudioDecoded();
      if (ok && isPlaying) startAudioAt(currentTime);
    } else {
      stopAudioNode();
      playAnchorPerfMs = performance.now();
      playAnchorTime = currentTime;
    }
    updateSoundHud();
  });

  hudToggleBtn.addEventListener("click", () => {
    overlayEnabled = !overlayEnabled;
    hudToggleBtn.textContent = overlayEnabled ? "Трекер: вкл" : "Трекер: выкл";
    hudToggleBtn.classList.toggle("toggle-on", overlayEnabled);
    render();
  });

  csvBtn.addEventListener("click", () => {
    if (!DATA.telemetryCsv) return;
    const blob = new Blob([DATA.telemetryCsv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "volleyball_telemetry_60fps.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  volSlider.addEventListener("input", (e) => {
    volume = parseFloat(e.target.value);
    if (gainNode && audioCtx) {
      gainNode.gain.setValueAtTime(soundEnabled ? volume : 0, audioCtx.currentTime);
    }
  });

  timeSlider.addEventListener("input", (e) => seekTo(parseFloat(e.target.value), false));

  let scrubbingAudio = false;
  function scrubAudioFromClientX(clientX) {
    const rect = audioStripWrap.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekTo(T_MIN + ratio * (T_MAX - T_MIN), false);
  }
  audioStripWrap.addEventListener("pointerdown", (e) => {
    scrubbingAudio = true;
    try { audioStripWrap.setPointerCapture(e.pointerId); } catch (_) {}
    scrubAudioFromClientX(e.clientX);
  });
  audioStripWrap.addEventListener("pointermove", (e) => {
    if (scrubbingAudio) scrubAudioFromClientX(e.clientX);
  });
  audioStripWrap.addEventListener("pointerup", () => { scrubbingAudio = false; });
  audioStripWrap.addEventListener("pointercancel", () => { scrubbingAudio = false; });

  speedBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      speed = parseFloat(btn.dataset.speed);
      speedBtns.forEach((b) => b.classList.toggle("active", b === btn));
      playAnchorPerfMs = performance.now();
      playAnchorTime = currentTime;
      if (isPlaying) {
        if (soundEnabled && audioBuffer && audioCtx && audioCtx.state === "running") {
          startAudioAt(currentTime);
        }
        syncVideoFrame(currentTime, true);
      }
      updateSoundHud();
      render();
    });
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => seekTo(parseFloat(chip.dataset.t), false));
  });

  insightCards.forEach((card) => {
    card.addEventListener("click", () => seekTo(parseFloat(card.dataset.jump), false));
  });

  // Mobile tab switcher
  mobTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tabTarget;
      mobTabs.forEach((t) => t.classList.toggle("active", t === tab));
      mobPanels.forEach((p) => p.classList.toggle("is-active", p.dataset.tab === target));
      render();
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      setPlaying(!isPlaying);
    } else if (e.key === "r" || e.key === "R" || e.key === "к" || e.key === "К") {
      replayBtn.click();
    } else if (e.key === "m" || e.key === "M" || e.key === "ь" || e.key === "Ь") {
      soundBtn.click();
    } else if (e.code === "ArrowRight") {
      e.preventDefault();
      seekTo(currentTime + 1 / 60, false);
    } else if (e.code === "ArrowLeft") {
      e.preventDefault();
      seekTo(currentTime - 1 / 60, false);
    }
  });

  clipVideo.addEventListener("loadedmetadata", () => syncVideoFrame(currentTime, true));
  window.addEventListener("resize", render);

  window.onload = () => {
    if (DATA.videoB64) {
      try {
        const vBlob = new Blob([base64ToArrayBuffer(DATA.videoB64)], { type: "video/mp4" });
        clipVideo.src = URL.createObjectURL(vBlob);
      } catch (_) {
        clipVideo.src = "data:video/mp4;base64," + DATA.videoB64;
      }
    }
    syncVideoFrame(currentTime, true);
    updateSoundHud();
    render();
    requestAnimationFrame(tick);
  };
})();
