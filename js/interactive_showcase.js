/**
 * AssetWeave Unified 5+5 Interactive Physical Showcase Engine (60 fps · EN / 中文)
 *
 * Group A — 5 Interactive Physical Assets (Isaac Sim RTX & Live Coupled Dynamics):
 *   1. A06 · Multi-Detent Rotary Knob (live 60° detent twist, inertial snap)
 *   2. L04 · Bimanual Branched Y-Harness (real Dual-OP3 + 3D Newton Cosserat rod spread & free drag)
 *   3. C03 · Sculpted Woven Canvas Tote (real 3D Newton VBD multi-panel cloth shell drape)
 *   4. S2  · Luxury Fountain Pen (real Dual-OP3 + 3D Newton passive prismatic cap open & close)
 *   5. F01 · Liquid Sloshing Vessel (live horizontal rail shake + coupled free-surface wave PDE)
 *
 * Group B — 5 Photoreal Isaac Sim RTX Environments (with Live Synchronized Tactile & Contact Sensing):
 *   6. ENV1 · Bimanual Grape Picking (Unitree G1 · Dual OP3, real nominal_pluck_window grasp & stem snap)
 *   7. ENV2 · Outdoor Meadow VBD Tall-Grass Traversal (Unitree Go2 · 4-Foot Ground & Grass Contact)
 *   8. ENV3 · Morrow Coffee Bar Pick & Place (RM75 · OP3, real Newton 1.2.1 telemetry + ContactView PiP)
 *   9. ENV4 · Crafted Electromechanical Repair Workshop (RM75 · OP3 + ContactView PiP)
 *  10. ENV5 · 3-Post Topological Cable Routing (CableVLA: RM75 · 4B4C 2×96 Tactile + 77-Seg Braided DLO)
 */
(() => {
  "use strict";

  const FW = 560, FH = 350, COLS = 6, N_FRAMES = 36;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /** Unpack 100% real per-taxel (8×10 or 8×12) tactile array from window.ASSETWEAVE_REAL_TACTILE */
  function getRealTactile(key, frameIdx) {
    const db = window.ASSETWEAVE_REAL_TACTILE && window.ASSETWEAVE_REAL_TACTILE[key];
    if (!db || !db.frames || !db.frames.length) return null;
    const fi = clamp(frameIdx, 0, db.frames.length - 1);
    const fr = db.frames[fi];
    const rows = db.rows || 8;
    const cols = db.cols || 10;
    const nTax = rows * cols;
    const pads = fr.p.map((sp) => {
      const grid = new Float32Array(nTax);
      for (let i = 0; i < sp.length; i += 2) {
        grid[sp[i]] = sp[i + 1];
      }
      return grid;
    });
    return {
      mode: db.mode,
      rows,
      cols,
      pads,
      sums: fr.s,
      refCh: db.refCh || 1.0,
      peakCh: db.peakCh || 1.0,
    };
  }

  function getRealTelRow(key, frameIdx) {
    const db = window.ASSETWEAVE_REAL_TACTILE && window.ASSETWEAVE_REAL_TACTILE[key];
    if (!db || !db.tel || !db.tel.length) return null;
    return db.tel[clamp(frameIdx, 0, db.tel.length - 1)];
  }

  const HEAT_STOPS = [
    [0.00, 22, 34, 54],
    [0.20, 22, 82, 144],
    [0.48, 56, 189, 248],
    [0.76, 245, 158, 11],
    [1.00, 254, 243, 199],
  ];

  function heatColor(t, alpha = 1) {
    const v = Math.pow(clamp(t, 0, 1), 0.62);
    for (let i = 0; i < HEAT_STOPS.length - 1; i++) {
      const a = HEAT_STOPS[i], b = HEAT_STOPS[i + 1];
      if (v <= b[0]) {
        const u = (v - a[0]) / (b[0] - a[0]);
        const r = Math.round(a[1] + (b[1] - a[1]) * u);
        const g = Math.round(a[2] + (b[2] - a[2]) * u);
        const bl = Math.round(a[3] + (b[3] - a[3]) * u);
        return alpha < 1 ? `rgba(${r},${g},${bl},${alpha})` : `rgb(${r},${g},${bl})`;
      }
    }
    return "rgb(254,243,199)";
  }

  /** Shared Isaac Sim RTX dark-studio perspective floor & subtle XYZ viewport triad */
  function drawIsaacStudioBackdrop(ctx, W, H, horizonY = 0.28) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#19212e");
    bg.addColorStop(horizonY, "#222c3c");
    bg.addColorStop(horizonY + 0.04, "#1b2331");
    bg.addColorStop(1, "#0f1520");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle overhead studio key-light bloom
    const key = ctx.createRadialGradient(W * 0.48, H * 0.14, 20, W * 0.48, H * 0.38, 460);
    key.addColorStop(0, "rgba(186, 212, 244, 0.11)");
    key.addColorStop(1, "rgba(15, 21, 32, 0)");
    ctx.fillStyle = key;
    ctx.fillRect(0, 0, W, H);

    // Subtle Isaac Sim perspective floor grid
    const hy = H * horizonY;
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.11)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 8; i++) {
      const t = Math.pow(i / 8, 1.55);
      const y = hy + t * (H - hy);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let k = -7; k <= 7; k++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + k * 52, hy);
      ctx.lineTo(W * 0.5 + k * 210, H);
      ctx.stroke();
    }

    // Minimal Isaac Sim corner XYZ coordinate triad (bottom-left)
    const ox = 36, oy = H - 30;
    const axes = [
      [22, 0, "#ef4444", "X"],
      [-10, 10, "#22c55e", "Y"],
      [0, -22, "#38bdf8", "Z"],
    ];
    ctx.lineWidth = 1.8;
    ctx.font = "700 9px 'JetBrains Mono', monospace";
    for (const [dx, dy, col, lbl] of axes) {
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + dx, oy + dy);
      ctx.stroke();
      ctx.fillText(lbl, ox + dx * 1.28 - 3, oy + dy * 1.28 + 3);
    }
    ctx.restore();
  }

  // =========================================================================
  // ASSET 1: A06 Multi-Detent Rotary Knob (Isaac Sim Studio PBR + Direct Twist)
  // =========================================================================
  class KnobAsset {
    constructor() {
      this.group = "asset";
      this.id = "knob";
      this.code = "01";
      this.hasTactile = false;
      this.toggles = [{ id: "stiff", en: "Heavy Detent (2×)", zh: "双倍档位阻力 (2×)", active: false }];
      this.meta = {
        en: {
          tab: "Rotary Knob",
          family: "Asset · Articulated Detent",
          name: "6-Detent Industrial Rotary Selector",
          tagline: "Grab the knurled dial directly and twist it across detent ridges—release mid-turn to feel it snap into the nearest 60° well.",
          hint: "Grab & twist the dial clockwise or counter-clockwise",
          curveTitle: "Live Detent Torque τ(θ) [mN·m]",
          specs: [
            { k: "Detents", v: "6 Wells (60° Pitch)" },
            { k: "Peak Torque", v: "±20.0 mN·m Hold" },
            { k: "Mode", v: "Live 60 Hz Browser ODE" },
          ],
        },
        zh: {
          tab: "棘轮旋钮",
          family: "资产 · 定位棘轮铰接",
          name: "六档工业棘轮旋钮",
          tagline: "直接按住滚花旋钮顺/逆时针旋转，感受越过 60° 档位力峰的阻尼阻力；中途松手自动弹回最近档槽。",
          hint: "按住旋钮顺时针或逆时针旋转",
          curveTitle: "实时定位保持力矩 τ(θ) [mN·m]",
          specs: [
            { k: "定位档位", v: "6 档 (60° 间距)" },
            { k: "峰值力矩", v: "±20.0 mN·m" },
            { k: "交互模式", v: "浏览器 60 Hz 实时 ODE" },
          ],
        },
      };
      this.reset();
    }
    reset() {
      this.angle = Math.PI / 6;
      this.omega = 0;
      this.dragging = false;
      this.targetAngle = this.angle;
      this.torque = 0;
      this.history = new Array(90).fill(0);
    }
    detentTorque(rad) {
      const gain = this.toggles[0].active ? 0.040 : 0.020;
      return -gain * Math.sin(6 * (rad - Math.PI / 6));
    }
    onDown(x, y, W, H) {
      const cx = W * 0.5, cy = H * 0.53;
      if (Math.hypot(x - cx, y - cy) < 175) {
        this.dragging = true;
        this.lastPointerAng = Math.atan2(y - cy, x - cx);
        this.targetAngle = this.angle;
        return true;
      }
      return false;
    }
    onMove(x, y, W, H) {
      if (!this.dragging) return;
      const cx = W * 0.5, cy = H * 0.53;
      const ang = Math.atan2(y - cy, x - cx);
      let d = ang - this.lastPointerAng;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      this.targetAngle += d;
      this.lastPointerAng = ang;
    }
    onUp() { this.dragging = false; }
    step(dt) {
      const sub = 6, h = dt / sub, I = 0.00018, damp = 0.0032;
      for (let s = 0; s < sub; s++) {
        const tauDet = this.detentTorque(this.angle);
        const handTau = this.dragging ? clamp((this.targetAngle - this.angle) * 0.42 - this.omega * 0.008, -0.09, 0.09) : 0;
        this.omega += ((tauDet + handTau - damp * this.omega) / I) * h;
        this.angle += this.omega * h;
      }
      this.torque = -this.detentTorque(this.angle) + (this.dragging ? 0.002 * this.omega : 0);
      this.history.push(this.torque);
      if (this.history.length > 90) this.history.shift();
    }
    getMeta(lang) { return this.meta[lang === "zh" ? "zh" : "en"]; }
    getTelemetry(lang) {
      const zh = lang === "zh";
      const deg = ((this.angle * 180 / Math.PI) % 360 + 360) % 360;
      const detent = (Math.floor(deg / 60) % 6) + 1;
      const peak = this.toggles[0].active ? 0.045 : 0.025;
      const shearN = Math.abs(this.torque) / 0.022;
      return {
        phase: this.dragging
          ? (zh ? `旋转中 · 档位 ${detent}` : `TWISTING · DETENT ${detent}`)
          : (zh ? `已锁定 · 档位 ${detent}` : `LOCKED · DETENT ${detent}`),
        metrics: [
          { label: zh ? "旋钮角度" : "Knob Angle", val: `${deg.toFixed(1)}°`, pct: (deg / 360) * 100, color: "#2563EB" },
          { label: zh ? "当前档位" : "Detent Well", val: `#${detent} / 6`, pct: (detent / 6) * 100, color: "#D97706" },
          { label: zh ? "保持力矩" : "Hold Torque", val: `${(this.torque * 1000).toFixed(1)} mN·m`, pct: (Math.abs(this.torque) / peak) * 100, color: "#0284C7" },
          { label: zh ? "轮缘切向力" : "Rim Shear", val: `${shearN.toFixed(2)} N`, pct: (shearN / 2.2) * 100, color: "#334155" },
        ],
        curveTitle: this.getMeta(lang).curveTitle,
        curveValues: this.history.map((v) => v * 1000),
        curveMin: -peak * 1000,
        curveMax: peak * 1000,
      };
    }
    render(ctx, W, H) {
      drawIsaacStudioBackdrop(ctx, W, H, 0.24);
      const cx = W * 0.5, cy = H * 0.53;
      ctx.save();
      // Cast floor shadow under machined anodized aluminum block
      ctx.shadowColor = "rgba(0,0,0,0.68)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 18;
      const plateGrad = ctx.createLinearGradient(cx - 180, cy - 170, cx + 180, cy + 170);
      plateGrad.addColorStop(0, "#3a4556");
      plateGrad.addColorStop(0.5, "#252e3d");
      plateGrad.addColorStop(1, "#161d28");
      ctx.fillStyle = plateGrad;
      ctx.strokeStyle = "#4b5c74";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 184, cy - 170, 368, 340, 20);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

      // M5 socket bolts with metallic bevel
      for (const [bx, by] of [[-152, -140], [152, -140], [-152, 140], [152, 140]]) {
        const bg = ctx.createRadialGradient(cx + bx - 2, cy + by - 2, 1, cx + bx, cy + by, 9);
        bg.addColorStop(0, "#94a3b8");
        bg.addColorStop(1, "#1e293b");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cx + bx, cy + by, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(cx + bx, cy + by, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6 laser-etched bezel detent marks
      const degNorm = ((this.angle * 180 / Math.PI) % 360 + 360) % 360;
      const curDet = Math.floor(degNorm / 60) % 6;
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 + 30) * Math.PI / 180 - Math.PI / 2;
        const active = i === curDet;
        ctx.strokeStyle = active ? "#38BDF8" : "#64748b";
        ctx.lineWidth = active ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
        ctx.lineTo(cx + Math.cos(a) * 136, cy + Math.sin(a) * 136);
        ctx.stroke();
        ctx.fillStyle = active ? "#7dd3fc" : "#94a3b8";
        ctx.font = active ? "700 14px 'JetBrains Mono', monospace" : "600 13px 'JetBrains Mono', monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), cx + Math.cos(a) * 151, cy + Math.sin(a) * 151);
      }

      // Knurled machined titanium/brass cylinder with PBR specular ramp
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 14;
      const nTeeth = 52;
      ctx.beginPath();
      for (let i = 0; i < nTeeth * 2; i++) {
        const a = this.angle + (i * Math.PI) / nTeeth;
        const r = i % 2 === 0 ? 104 : 99.5;
        const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const rimGrad = ctx.createLinearGradient(cx - 104, cy - 104, cx + 104, cy + 104);
      rimGrad.addColorStop(0, "#e5c896");
      rimGrad.addColorStop(0.42, "#b58b4e");
      rimGrad.addColorStop(1, "#4e3718");
      ctx.fillStyle = rimGrad;
      ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

      // Brushed top chamfer
      ctx.beginPath();
      ctx.arc(cx, cy, 88, 0, Math.PI * 2);
      const faceGrad = ctx.createRadialGradient(cx - 28, cy - 30, 8, cx, cy, 94);
      faceGrad.addColorStop(0, "#f9edd4");
      faceGrad.addColorStop(0.55, "#cba363");
      faceGrad.addColorStop(1, "#6f5023");
      ctx.fillStyle = faceGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Engraved pointer notch
      const pAng = this.angle - Math.PI / 2;
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(pAng) * 26, cy + Math.sin(pAng) * 26);
      ctx.lineTo(cx + Math.cos(pAng) * 76, cy + Math.sin(pAng) * 76);
      ctx.stroke();
      ctx.strokeStyle = "#38BDF8"; ctx.lineWidth = 3; ctx.stroke();

      if (Math.abs(this.torque) > 0.001) {
        const arcSpan = clamp(this.torque / 0.025, -1, 1) * 1.1;
        ctx.strokeStyle = this.torque > 0 ? "#FB923C" : "#38BDF8";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, 113, pAng, pAng + arcSpan, arcSpan < 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Real 36-frame Newton 1.2.1 telemetry sampled from v3_bimanual_013/pen/episodes/bimanual_cap_open_close
  const PEN_REAL_TEL = [
    [0.0, 0.0, 0.0, 8.6], [0.0, 0.0, 0.0, 8.6], [0.0, 0.0, 0.0, 8.6], [0.0, 0.44, 0.0, 8.6],
    [8.88, 9.26, 0.0, 8.6], [11.88, 12.24, 0.3, 10.6], [11.78, 12.16, 0.3, 17.8], [11.7, 12.08, 0.2, 25.0],
    [11.58, 11.98, 0.2, 32.2], [11.46, 11.88, 0.2, 39.8], [11.32, 11.76, 0.2, 47.0], [11.16, 11.64, 0.2, 52.8],
    [10.94, 11.44, 1.1, 53.3], [10.86, 11.4, 4.5, 53.1], [10.58, 11.18, 8.8, 52.8], [10.32, 11.0, 14.1, 52.5],
    [9.98, 10.78, 20.1, 52.2], [9.6, 10.54, 25.4, 51.8], [9.04, 10.26, 29.7, 51.3], [5.17, 9.9, 32.7, 50.6],
    [3.67, 9.46, 34.0, 50.3], [2.85, 8.88, 34.2, 50.1], [2.26, 5.43, 34.2, 50.0], [1.83, 3.99, 34.2, 49.8],
    [1.5, 3.18, 34.2, 49.7], [1.23, 2.56, 33.9, 49.6], [1.06, 2.11, 32.0, 49.5], [0.9, 1.76, 28.1, 49.4],
    [0.76, 1.48, 23.2, 49.3], [0.64, 1.22, 17.7, 49.3], [0.56, 1.06, 11.8, 49.2], [0.5, 0.92, 6.9, 49.1],
    [0.46, 0.78, 3.5, 49.1], [0.4, 0.66, 0.9, 49.0], [0.36, 0.58, 0.3, 45.6], [0.3, 0.52, 0.3, 38.0],
  ];

  // Real 36-frame Newton 1.2.1 telemetry sampled from grape_picking/bench_01/nominal_pluck_window
  const GRAPE_REAL_TEL = [
    [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"],
    [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"],
    [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"],
    [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [0.0, 0.0, 0.12, 0.0, 0, "grasp"],
    [0.0, 0.0, 0.12, 0.0, 0, "grasp"], [2.64, 2.6, 0.14, 0.1, 0, "grasp"], [5.44, 5.44, 0.12, 0.0, 0, "pluck"],
    [5.42, 5.5, 0.18, 0.6, 0, "pluck"], [5.41, 5.51, 0.89, 1.8, 0, "pluck"], [5.43, 5.49, 2.05, 4.5, 0, "pluck"],
    [5.41, 5.5, 2.27, 5.1, 0, "pluck"], [5.37, 5.54, 2.54, 5.7, 0, "pluck"], [5.46, 5.45, 0.0, 9.2, 1, "pluck"],
    [5.46, 5.46, 0.0, 16.3, 1, "pluck"], [5.46, 5.46, 0.0, 21.1, 1, "pluck"], [5.46, 5.46, 0.0, 22.6, 1, "pluck"],
    [5.46, 5.46, 0.0, 23.3, 1, "pluck"], [5.46, 5.46, 0.0, 25.3, 1, "pluck"], [5.46, 5.46, 0.0, 28.5, 1, "pluck"],
    [5.46, 5.46, 0.0, 31.8, 1, "pluck"], [5.46, 5.46, 0.0, 34.4, 1, "pluck"], [5.46, 5.46, 0.0, 36.6, 1, "pluck"],
    [5.46, 5.46, 0.0, 38.7, 1, "pluck"], [5.46, 5.46, 0.0, 41.3, 1, "pluck"], [5.46, 5.46, 0.0, 44.0, 1, "pluck"],
    [5.46, 5.46, 0.0, 46.5, 1, "pluck"], [5.46, 5.46, 0.0, 49.8, 1, "pluck"], [5.46, 5.44, 0.0, 53.7, 1, "pluck"],
  ];

  // Real 36-frame Newton 1.2.1 telemetry sampled from v3_bimanual_013/harness/episodes/bimanual_free_spread_drag
  const L04_REAL_TEL = [
    [0.0, 0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0, 0.4], [0.0, 0.0, 0.0, 0.0, 0.7],
    [0.0, 0.0, 0.1, 0.1, 0.1], [2.04, 2.0, 0.1, 0.0, 0.3], [8.34, 8.32, 0.1, 0.0, 0.5],
    [11.34, 11.3, 0.2, 0.2, 0.3], [11.28, 11.2, 0.3, 0.1, 0.7], [11.21, 11.14, 0.5, 0.0, 0.9],
    [11.14, 11.06, 0.9, 0.0, 3.8], [11.08, 10.95, 1.4, 0.0, 9.7], [11.0, 10.86, 2.1, 0.0, 15.1],
    [10.94, 10.77, 2.9, 0.0, 20.4], [10.83, 10.64, 5.2, 3.3, 24.1], [10.71, 10.51, 10.8, 11.1, 24.3],
    [10.62, 10.43, 18.2, 19.3, 24.3], [10.47, 10.27, 25.5, 27.3, 24.8], [10.35, 10.14, 33.1, 35.3, 24.9],
    [10.13, 9.95, 41.4, 44.2, 24.8], [9.92, 9.75, 49.3, 52.4, 24.6], [9.7, 9.56, 57.7, 60.6, 24.2],
    [9.46, 9.32, 66.3, 68.9, 23.8], [9.15, 9.03, 75.2, 77.4, 23.2], [7.63, 8.3, 84.3, 86.3, 22.3],
    [6.02, 4.79, 93.5, 94.3, 21.2], [4.85, 3.72, 103.8, 101.2, 20.7], [3.92, 3.0, 115.0, 108.8, 20.3],
    [0.63, 2.56, 126.8, 117.2, 20.7], [0.0, 2.3, 132.4, 134.3, 22.6], [0.0, 1.9, 133.6, 140.8, 9.5],
    [0.0, 1.64, 134.8, 140.3, 9.8], [0.0, 1.36, 136.8, 140.7, 10.2], [0.0, 1.16, 139.3, 140.8, 10.5],
    [0.0, 1.0, 142.0, 140.6, 10.8], [0.0, 0.89, 145.6, 140.7, 11.2], [0.0, 0.78, 149.9, 141.3, 11.6],
  ];

  // =========================================================================
  // ASSETS 2–4: REAL 3D NEWTON + ISAAC SIM RTX INTERACTIVE ASSETS (L04, C03, S1)
  // =========================================================================
  const RTX_ASSET_CONFIGS = [
    {
      group: "asset",
      id: "harness",
      code: "02",
      hasTactile: true,
      sheet: "assets/sim10/asset_l04_rtx.webp",
      dynamics: "coulomb_slide",
      restU: 0.0,
      handleStart: [0.46, 0.56],
      handleEnd: [0.76, 0.50],
      dragAxis: [1, 0],
      dragScale: 215,
      curveRange: [0, 24.0],
      en: {
        tab: "Y-Harness",
        family: "Asset · 1D Branched Cosserat Rod",
        name: "Dual-OP3 Y-Harness Spread & Free Drag",
        tagline: "Drag right to drive two OP3 grippers on an ESD electronics bench—clamping both cable branches, lifting 25 mm off the mat, spreading them +141 mm wide, and dragging the free Y-junction and trunk +150 mm with coupled S-curve flexing.",
        hint: "Drag right / left to clamp, lift, spread & drag the 3D Y-harness",
        curveTitle: "Real Newton Dual-OP3 Grip Load Fn (N)",
        tactileTitle: "Dual-OP3 Real Tactile (4 × 80 ch)",
        tactileBadge: "2×OP3",
        specs: [
          { k: "Topology", v: "3-Way Cosserat Y-Rod + Boot" },
          { k: "Solver", v: "Real Newton 1.2.1 · Dual OP3" },
          { k: "Motion", v: "141 mm Spread · 150 mm Drag" },
        ],
      },
      zh: {
        tab: "双臂分支线束",
        family: "资产 · 一维分支柔性杆",
        name: "双臂 OP3 协同展开与拖拽 Y 型线束",
        tagline: "向右拖动驱动两只 OP3 夹爪在 ESD 防静电工作台上协同夹持红黄分支，抬升 25 mm、大幅展开 141 mm 并牵引自由主干与 Y 型护套滑移 150 mm，完整呈现真实 Newton 耦合 S 形弯曲与回弹。",
        hint: "左右拖动控制双臂 OP3 夹持、抬升、展开与拖拽分支线束",
        curveTitle: "真实 Newton 双臂 OP3 协同夹持力 Fn (N)",
        tactileTitle: "双臂 OP3 真实触觉阵列 (4 × 80 通道)",
        tactileBadge: "2×OP3",
        specs: [
          { k: "拓扑结构", v: "三分支 Cosserat 杆 + Y 型护套" },
          { k: "物理求解", v: "真实 Newton 1.2.1 · 双 OP3" },
          { k: "大变形行程", v: "141 mm 展开 · 150 mm 拖拽" },
        ],
      },
      evalPhysics(u) {
        const idx = clamp(Math.round(u * (L04_REAL_TEL.length - 1)), 0, L04_REAL_TEL.length - 1);
        const [fL, fR, slideMm, spreadMm, liftMm] = L04_REAL_TEL[idx];
        const fTot = fL + fR;
        const phaseEn =
          idx < 5 ? "BIMANUAL APPROACH" :
          idx < 13 ? "CLAMP & 25mm BRANCH LIFT" :
          idx < 27 ? "WIDE Y-SPREAD & FREE DRAG" :
          "ELASTIC S-CURVE RELEASE";
        const phaseZh =
          idx < 5 ? "双臂 OP3 逼近分支" :
          idx < 13 ? "协同夹持并抬升 25 mm" :
          idx < 27 ? "大幅展开并牵引主干滑移" :
          "松爪弹性 S 形回弹";
        return {
          forceDisplay: fTot,
          arrowMag: clamp(fTot / 23.0, 0, 1),
          phaseEn,
          phaseZh,
          tactile: getRealTactile("l04", idx),
          metrics: [
            { lEn: "Branch Spread", lZh: "分支展开跨度", val: `${spreadMm.toFixed(1)} mm`, pct: (spreadMm / 145) * 100, color: "#2563EB" },
            { lEn: "Junction Slide", lZh: "Y 型汇合滑移", val: `${slideMm.toFixed(1)} mm`, pct: (slideMm / 155) * 100, color: "#334155" },
            { lEn: "Dual OP3 Load", lZh: "双臂总夹持力", val: `${fTot.toFixed(1)} N`, pct: (fTot / 23.5) * 100, color: "#0284C7" },
            { lEn: "Tip Lift Height", lZh: "分支抬升高度", val: `${liftMm.toFixed(1)} mm`, pct: (liftMm / 26) * 100, color: "#D97706" },
          ],
        };
      },
    },
    {
      group: "asset",
      id: "cloth",
      code: "03",
      hasTactile: false,
      sheet: "assets/sim10/asset_c03_rtx.webp",
      dynamics: "cloth_pendulum",
      restU: 0.20,
      handleStart: [0.50, 0.30],
      handleEnd: [0.50, 0.62],
      dragAxis: [0, 1],
      dragScale: 215,
      curveRange: [0.0294, 0.0315],
      en: {
        tab: "Canvas Tote",
        family: "Asset · 2D VBD Cloth Shell",
        name: "Sculpted Woven Canvas Tote Bag",
        tagline: "Drag up & down to scrub the real 2.0 s (4,000-step, dt=0.5 ms) Newton woven cloth rollout under a 35 g payload and 0.8 m/s crosswind—verifying zero-inversion triangle area and sub-15 nm mesh binding.",
        hint: "Drag down / up to scrub the 4,000-step real Newton cloth rollout",
        curveTitle: "Recorded Min Cloth Triangle Area (mm²)",
        specs: [
          { k: "Stiffness", v: "Warp 50 / Weft 25 kN/m" },
          { k: "Solver", v: "Real Newton · 4,000 Steps" },
          { k: "Peak Motion", v: "128.9 mm Disp · 1.00 m/s" },
        ],
      },
      zh: {
        tab: "柔性帆布袋",
        family: "资产 · 三维 VBD 织物壳体",
        name: "精细缝线帆布手提袋 Newton 织物动力学",
        tagline: "上下拖动回放真实 2.0 s（4,000 步、dt=0.5 ms）Newton 机织帆布袋在 35 g 内部载荷与 0.8 m/s 侧风下的三维褶皱与摆动，实时呈现零翻转最小三角面元面积与纳米级网格绑定精度。",
        hint: "上下拖动回放真实 4,000 步 Newton 织物形变记录",
        curveTitle: "实测织物最小三角面元面积 (mm²)",
        specs: [
          { k: "经纬刚度", v: "经向 50 / 纬向 25 kN/m" },
          { k: "物理求解", v: "真实 Newton · 4,000 步实测" },
          { k: "实测极值", v: "最大位移 128.9 mm · 1.00 m/s" },
        ],
      },
      evalPhysics(u) {
        const idx = clamp(Math.round(u * (N_FRAMES - 1)), 0, N_FRAMES - 1);
        const row = getRealTelRow("c03", idx) || [0.04, 80, 31191.54, 14.9];
        const [timeS, steps, minTriUm2, bindNm] = row;
        const minTriMm2 = minTriUm2 / 1e6;
        return {
          forceDisplay: minTriMm2,
          arrowMag: clamp((0.03125 - minTriMm2) / 0.0015, 0, 1),
          phaseEn: idx < 8 ? "INITIAL PAYLOAD DROP" : (idx < 24 ? "CROSSWIND CREASE & SWING" : "NONLINEAR WOVEN DRAPE"),
          phaseZh: idx < 8 ? "初始载荷垂坠展开" : (idx < 24 ? "侧风褶皱与惯性摆动" : "非线性机织垂坠平衡"),
          metrics: [
            { lEn: "Sim Time", lZh: "仿真时刻", val: `${timeS.toFixed(2)} s`, pct: (timeS / 2.0) * 100, color: "#2563EB" },
            { lEn: "Newton Steps", lZh: "真实求解步", val: `${steps}`, pct: (steps / 4000) * 100, color: "#0284C7" },
            { lEn: "Min Tri Area", lZh: "最小面元", val: `${minTriMm2.toFixed(4)} mm²`, pct: ((minTriMm2 - 0.0294) / 0.0021) * 100, color: "#334155" },
            { lEn: "Binding Drift", lZh: "绑定误差", val: `${bindNm.toFixed(1)} nm`, pct: (bindNm / 20.0) * 100, color: "#D97706" },
          ],
        };
      },
    },
    {
      group: "asset",
      id: "pen",
      code: "04",
      hasTactile: true,
      sheet: "assets/sim10/asset_s2_pen_rtx.webp",
      dynamics: "coulomb_slide",
      restU: 0.0,
      handleStart: [0.46, 0.56],
      handleEnd: [0.74, 0.56],
      dragAxis: [1, 0],
      dragScale: 205,
      curveRange: [0, 25.5],
      en: {
        tab: "Luxury Pen",
        family: "Asset · Articulated Sleeve Joint",
        name: "Dual-OP3 Luxury Fountain Pen Uncap",
        tagline: "Drag right to drive two OP3 grippers lifting the cobalt-lacquer & 18k-gold fountain pen 53 mm off the leather blotter, sliding the titanium cap 34.2 mm along its passive prismatic sleeve to expose the nib, and re-capping cleanly.",
        hint: "Drag right / left to lift, uncap & re-cap the luxury fountain pen",
        curveTitle: "Real Newton Dual-OP3 Clamp Load Fn (N)",
        tactileTitle: "Dual-OP3 Real Tactile (4 × 80 ch)",
        tactileBadge: "2×OP3",
        specs: [
          { k: "Mechanism", v: "Passive Prismatic Cap Sleeve" },
          { k: "Solver", v: "Real Newton 1.2.1 · Dual OP3" },
          { k: "Cap Travel", v: "34.2 mm Guided Uncap & Close" },
        ],
      },
      zh: {
        tab: "双臂拔盖钢笔",
        family: "资产 · 精密滑套拔插机构",
        name: "双臂 OP3 精奢钢笔提举与拔帽开合",
        tagline: "向右拖动控制两只 OP3 夹爪从真皮桌垫稳夹提举钴蓝漆面 18K 金尖钢笔 53 mm，沿精密滑动套筒平稳拉开钛合金笔帽 34.2 mm 露出金尖，再顺滑合帽归位。",
        hint: "左右拖动控制双臂提举并拔开/合上笔帽",
        curveTitle: "真实 Newton 双臂 OP3 协同夹持力 Fn (N)",
        tactileTitle: "双臂 OP3 真实触觉阵列 (4 × 80 通道)",
        tactileBadge: "2×OP3",
        specs: [
          { k: "机械结构", v: "被动滑套笔帽 + 18K 金尖" },
          { k: "物理求解", v: "真实 Newton 1.2.1 · 双 OP3" },
          { k: "拔帽行程", v: "34.2 mm 精密拔盖与合盖" },
        ],
      },
      evalPhysics(u) {
        const idx = clamp(Math.round(u * (PEN_REAL_TEL.length - 1)), 0, PEN_REAL_TEL.length - 1);
        const [fL, fR, slideMm, zMm] = PEN_REAL_TEL[idx];
        const fTot = fL + fR;
        const phaseEn =
          idx < 5 ? "BIMANUAL CLAMP ON BLOTTER" :
          idx < 12 ? "COORDINATED 53mm LIFT" :
          idx < 25 ? "GUIDED CAP PULL · 18K NIB OPEN" :
          "SMOOTH RE-CAP & LOWER";
        const phaseZh =
          idx < 5 ? "双臂 OP3 桌垫稳夹笔身" :
          idx < 12 ? "双臂协同提举 53 mm" :
          idx < 25 ? "平稳拔帽 · 露出 18K 金尖" :
          "精准对准顺滑合盖";
        return {
          forceDisplay: fTot,
          arrowMag: clamp(fTot / 24.5, 0, 1),
          phaseEn,
          phaseZh,
          tactile: getRealTactile("s2", idx),
          metrics: [
            { lEn: "Cap Travel", lZh: "笔帽行程", val: `${slideMm.toFixed(1)} mm`, pct: (slideMm / 35) * 100, color: "#2563EB" },
            { lEn: "Dual OP3 Load", lZh: "协同夹力", val: `${fTot.toFixed(1)} N`, pct: (fTot / 24.5) * 100, color: "#0284C7" },
            { lEn: "Pen Lift Z", lZh: "提举高度", val: `${zMm.toFixed(1)} mm`, pct: (zMm / 55) * 100, color: "#334155" },
            { lEn: "Cap State", lZh: "开合状态", val: slideMm > 26 ? "NIB EXPOSED" : (slideMm > 2 ? "SLIDING" : "SEALED"), valZh: slideMm > 26 ? "金尖全露" : (slideMm > 2 ? "拔插滑动" : "紧密合盖"), pct: (slideMm / 35) * 100, color: "#D97706" },
          ],
        };
      },
    },
  ];

  // =========================================================================
  // ASSET 5 (NEW!): F01 Horizontal Liquid Sloshing Vessel (Coupled Wave Solver!)
  // =========================================================================
  class LiquidSloshAsset {
    constructor() {
      this.group = "asset";
      this.id = "slosh";
      this.code = "05";
      this.hasTactile = false;
      this.toggles = [
        { id: "viscous", en: "Glycerol (High Viscosity)", zh: "甘油模式 (高粘度阻尼)", active: false },
      ];
      this.meta = {
        en: {
          tab: "Liquid Slosh",
          family: "Asset · Free-Surface Fluid",
          name: "Horizontal Liquid Sloshing Vessel",
          tagline: "Grab and shake the borosilicate glass beaker left & right along the linear stage—feel coupled wave-wall sloshing force and toggle Water vs. Glycerol viscosity.",
          hint: "Grab the glass beaker & shake left / right to slosh the liquid",
          curveTitle: "Lateral Fluid Sloshing Force Fx (N)",
          specs: [
            { k: "Fluid Solver", v: "Live 60 Hz Browser Wave PDE" },
            { k: "Viscosity", v: "Water vs. 60× Glycerol" },
            { k: "Coupling", v: "Wall Impact Fx & Pitch My" },
          ],
        },
        zh: {
          tab: "液体晃动",
          family: "资产 · 自由液面流体",
          name: "水平滑台玻璃杯液体晃动",
          tagline: "抓住高硼硅玻璃烧杯沿导轨左右快速晃动，实时观察自由液面波峰撞壁、切向晃动力与俯仰力矩；可切换清水与高粘甘油。",
          hint: "按住玻璃烧杯沿导轨左右快速晃动",
          curveTitle: "液体横向撞壁晃动力 Fx (N)",
          specs: [
            { k: "液面求解", v: "浏览器 60 Hz 实时浅水 PDE" },
            { k: "粘度对照", v: "清水 vs. 60× 高粘甘油" },
            { k: "力矩耦合", v: "横向冲击 Fx 与俯仰 My" },
          ],
        },
      };
      this.W = 840; this.H = 525;
      this.N = 44; // Free-surface grid columns across beaker width
      this.reset();
    }
    reset() {
      this.bx = this.W * 0.5;
      this.bvx = 0;
      this.bax = 0;
      this.targetBx = this.bx;
      this.dragging = false;
      this.h = new Float32Array(this.N);
      this.hv = new Float32Array(this.N);
      this.drops = [];
      this.fx = 0;
      this.my = 0;
      this.crestMm = 0;
      this.history = new Array(90).fill(0);
    }
    onDown(x, y, W, H) {
      if (Math.abs(x - this.bx) < 155 && Math.abs(y - H * 0.52) < 165) {
        this.dragging = true;
        this.dragOffX = x - this.bx;
        this.targetBx = this.bx;
        return true;
      }
      return false;
    }
    onMove(x) {
      if (!this.dragging) return;
      this.targetBx = clamp(x - this.dragOffX, 185, this.W - 185);
    }
    onUp() { this.dragging = false; }
    step(dt) {
      const viscous = this.toggles[0].active;
      const sub = 6, hdt = dt / sub;
      const prevVx = this.bvx;

      // Update beaker horizontal carriage kinematics
      if (this.dragging) {
        const err = this.targetBx - this.bx;
        const acc = clamp(err * 190 - this.bvx * 18, -4800, 4800);
        this.bvx += acc * dt;
        this.bx = clamp(this.bx + this.bvx * dt, 180, this.W - 180);
      } else {
        // Gentle linear stage damping back toward center
        const acc = (this.W * 0.5 - this.bx) * 9.5 - this.bvx * 6.5;
        this.bvx += acc * dt;
        this.bx = clamp(this.bx + this.bvx * dt, 180, this.W - 180);
      }
      this.bax = clamp((this.bvx - prevVx) / Math.max(dt, 0.008), -4500, 4500);

      // 1D coupled shallow-water wave PDE in beaker frame (forced by horizontal carriage acceleration -bax!)
      const c2 = viscous ? 320 : 880;
      const damp = viscous ? 4.4 : 0.65;
      const N = this.N;
      const forceGain = viscous ? 0.46 : 1.48;
      for (let s = 0; s < sub; s++) {
        const nextHv = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          const hL = i > 0 ? this.h[i - 1] : this.h[i];
          const hR = i < N - 1 ? this.h[i + 1] : this.h[i];
          const lap = hL + hR - 2 * this.h[i];
          // Lateral inertia drives opposite wall climb (-bax * relX) + higher-harmonic slosh mode
          const relX = (i / (N - 1)) - 0.5;
          const sloshDrive = -this.bax * forceGain * (relX + 0.25 * Math.sin(relX * Math.PI * 3));
          const acc = c2 * lap - damp * this.hv[i] + sloshDrive - 4.2 * this.h[i];
          nextHv[i] = this.hv[i] + acc * hdt;
        }
        let meanH = 0;
        for (let i = 0; i < N; i++) {
          this.hv[i] = nextHv[i];
          this.h[i] = clamp(this.h[i] + this.hv[i] * hdt, -76, 86);
          meanH += this.h[i];
        }
        meanH /= N;
        for (let i = 0; i < N; i++) this.h[i] -= meanH; // Exact volume conservation!
      }

      // Spawn crisp specular fluid splash droplets when wave climbs beaker walls hard (water mode!)
      const wallPeak = Math.max(Math.abs(this.h[0]), Math.abs(this.h[N - 1]));
      if (!viscous && wallPeak > 20 && this.drops.length < 32 && Math.random() < 0.72) {
        const leftWall = this.h[0] > this.h[N - 1];
        this.drops.push({
          rx: leftWall ? -92 : 92,
          ry: -this.h[leftWall ? 0 : N - 1] - 4,
          vx: (leftWall ? 1 : -1) * (35 + Math.random() * 65),
          vy: -(90 + Math.random() * 115),
          r: 2.2 + Math.random() * 2.5,
          life: 1.0,
        });
      }
      for (const d of this.drops) {
        d.vy += 520 * dt;
        d.rx += d.vx * dt;
        d.ry += d.vy * dt;
        d.life -= dt * 1.45;
      }
      this.drops = this.drops.filter((d) => d.life > 0 && d.ry < 30 && Math.abs(d.rx) < 98);

      // Compute exact fluid center-of-mass shift -> wall slosh force Fx & pitching torque My
      let moment = 0, peak = 0;
      for (let i = 0; i < N; i++) {
        const rel = (i / (N - 1)) - 0.5;
        moment += this.h[i] * rel;
        if (Math.abs(this.h[i]) > peak) peak = Math.abs(this.h[i]);
      }
      const rawFx = clamp(moment * 0.016 - this.bax * 0.00045, -7.8, 7.8);
      this.fx = this.fx * 0.62 + rawFx * 0.38;
      this.my = this.fx * 0.068;
      this.crestMm = peak * 0.72;
      this.history.push(this.fx);
      if (this.history.length > 90) this.history.shift();
    }
    getMeta(lang) { return this.meta[lang === "zh" ? "zh" : "en"]; }
    getTelemetry(lang) {
      const zh = lang === "zh";
      const sloshing = this.crestMm > 6.5;
      return {
        phase: sloshing
          ? (zh ? "自由液面剧烈晃动" : "ACTIVE WALL SLOSH")
          : (zh ? "静水平衡状态" : "QUIESCENT MENISCUS"),
        metrics: [
          { label: zh ? "横向晃动力 Fx" : "Slosh Force Fx", val: `${this.fx >= 0 ? "+" : ""}${this.fx.toFixed(2)} N`, pct: (Math.abs(this.fx) / 7.5) * 100, color: "#2563EB" },
          { label: zh ? "波峰浪高" : "Wave Crest", val: `${this.crestMm.toFixed(1)} mm`, pct: Math.min(100, (this.crestMm / 48) * 100), color: "#0284C7" },
          { label: zh ? "俯仰力矩 My" : "Pitch Torque My", val: `${this.my >= 0 ? "+" : ""}${this.my.toFixed(2)} N·m`, pct: (Math.abs(this.my) / 0.55) * 100, color: "#334155" },
          { label: zh ? "流体介质" : "Fluid Medium", val: this.toggles[0].active ? (zh ? "高粘甘油" : "Glycerol") : (zh ? "低粘清水" : "Water"), pct: this.toggles[0].active ? 86 : 24, color: "#D97706" },
        ],
        curveTitle: this.getMeta(lang).curveTitle,
        curveValues: this.history, curveMin: -7.5, curveMax: 7.5,
      };
    }
    render(ctx, W, H) {
      drawIsaacStudioBackdrop(ctx, W, H, 0.30);
      const bx = this.bx, baseY = H * 0.78;
      const bw = 208, bh = 248, topY = baseY - bh;
      const fillBaseY = baseY - 118;
      const viscous = this.toggles[0].active;

      ctx.save();
      // Machined stainless steel linear rail track across studio floor
      const railGrad = ctx.createLinearGradient(0, baseY + 12, 0, baseY + 34);
      railGrad.addColorStop(0, "#64748b");
      railGrad.addColorStop(0.5, "#334155");
      railGrad.addColorStop(1, "#1e293b");
      ctx.fillStyle = railGrad;
      ctx.beginPath(); ctx.roundRect(110, baseY + 12, W - 220, 20, 6); ctx.fill();
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1; ctx.stroke();

      // Sliding carriage clamp base under beaker
      ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
      const carGrad = ctx.createLinearGradient(bx - 120, baseY - 4, bx + 120, baseY + 28);
      carGrad.addColorStop(0, "#475569"); carGrad.addColorStop(1, "#1e293b");
      ctx.fillStyle = carGrad;
      ctx.beginPath(); ctx.roundRect(bx - 116, baseY - 4, 232, 26, 8); ctx.fill();
      ctx.strokeStyle = this.dragging ? "#38bdf8" : "#64748b"; ctx.lineWidth = 2; ctx.stroke();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

      // Clip interior of borosilicate glass beaker
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2 + 5, topY + 6, bw - 10, bh - 10, [4, 4, 14, 14]);
      ctx.clip();

      // Back translucent glass interior tint
      ctx.fillStyle = "rgba(186, 220, 255, 0.05)";
      ctx.fillRect(bx - bw / 2, topY, bw, bh);

      // Liquid body polygon from coupled PDE height field
      ctx.beginPath();
      const xStart = bx - bw / 2 + 4;
      const dx = (bw - 8) / (this.N - 1);
      ctx.moveTo(xStart, baseY);
      for (let i = 0; i < this.N; i++) {
        ctx.lineTo(xStart + i * dx, fillBaseY - this.h[i]);
      }
      ctx.lineTo(bx + bw / 2 - 4, baseY);
      ctx.closePath();

      const liqGrad = ctx.createLinearGradient(bx, fillBaseY - 50, bx, baseY);
      if (viscous) {
        liqGrad.addColorStop(0, "rgba(251, 191, 36, 0.80)");
        liqGrad.addColorStop(0.55, "rgba(217, 119, 6, 0.72)");
        liqGrad.addColorStop(1, "rgba(146, 64, 14, 0.85)");
      } else {
        liqGrad.addColorStop(0, "rgba(125, 211, 252, 0.78)");
        liqGrad.addColorStop(0.5, "rgba(14, 165, 233, 0.62)");
        liqGrad.addColorStop(1, "rgba(3, 105, 161, 0.80)");
      }
      ctx.fillStyle = liqGrad;
      ctx.fill();

      // Bright refractive free-surface meniscus rim
      ctx.strokeStyle = viscous ? "rgba(254, 243, 199, 0.88)" : "rgba(224, 242, 254, 0.94)";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i < this.N; i++) {
        const px = xStart + i * dx, py = fillBaseY - this.h[i];
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Airborne splash droplets
      for (const d of this.drops) {
        ctx.fillStyle = `rgba(186, 230, 253, ${clamp(d.life, 0, 1) * 0.9})`;
        ctx.beginPath();
        ctx.arc(bx + d.rx, fillBaseY + d.ry, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Outer borosilicate glass walls, volume gradations & fresnel highlights
      ctx.strokeStyle = "rgba(226, 232, 240, 0.55)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, topY, bw, bh, [4, 4, 16, 16]);
      ctx.stroke();

      // Vertical glossy specular reflections on left & right glass edges
      const reflL = ctx.createLinearGradient(bx - bw / 2 + 10, 0, bx - bw / 2 + 28, 0);
      reflL.addColorStop(0, "rgba(255,255,255,0.28)");
      reflL.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = reflL;
      ctx.fillRect(bx - bw / 2 + 10, topY + 14, 18, bh - 34);

      // Laboratory mL graduation ticks
      ctx.strokeStyle = "rgba(226, 232, 240, 0.36)";
      ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
      ctx.font = "600 10px 'JetBrains Mono', monospace";
      ctx.lineWidth = 1.2;
      for (let ml = 100; ml <= 400; ml += 100) {
        const ty = baseY - 38 - (ml / 400) * 165;
        ctx.beginPath(); ctx.moveTo(bx + bw / 2 - 22, ty); ctx.lineTo(bx + bw / 2 - 8, ty); ctx.stroke();
        ctx.fillText(`${ml}`, bx + bw / 2 - 46, ty + 3);
      }

      // Live lateral slosh force arrow on carriage
      if (Math.abs(this.fx) > 0.25) {
        const len = clamp(this.fx * 18, -110, 110);
        const ay = fillBaseY + 24;
        const col = Math.abs(this.fx) > 4.2 ? "#f59e0b" : "#38bdf8";
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(bx, ay); ctx.lineTo(bx + len, ay); ctx.stroke();
        const dir = len > 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(bx + len, ay);
        ctx.lineTo(bx + len - dir * 11, ay - 6);
        ctx.lineTo(bx + len - dir * 11, ay + 6);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }

  // Real 36-frame Newton 1.2.1 telemetry sampled from rua_coffee_bar_rm75_op3_20261210/g4_physics/pick_place_run
  const COFFEEBAR_REAL_TEL = [
    [0.00, 0.00, 5.07, 808.0, "approach_align"], [0.00, 0.00, 3.24, 808.0, "approach_descend"],
    [0.00, 0.00, 3.99, 808.0, "approach_descend"], [0.00, 0.00, 4.58, 808.0, "approach_descend"],
    [0.00, 0.00, 4.15, 808.0, "close"], [0.00, 0.00, 4.03, 808.0, "close"],
    [0.00, 0.00, 3.94, 808.0, "close"], [0.32, 0.37, 3.85, 808.0, "close"],
    [0.92, 0.96, 3.47, 808.0, "close"], [1.59, 1.60, 3.13, 808.0, "close"],
    [2.31, 2.28, 2.80, 808.0, "close"], [2.73, 2.69, 2.65, 808.0, "close"],
    [3.15, 3.08, 2.65, 808.0, "lift"], [3.46, 3.34, 6.20, 815.8, "lift"],
    [3.51, 3.45, 5.91, 839.6, "lift"], [3.56, 3.53, 5.68, 867.9, "lift"],
    [3.56, 3.55, 5.41, 891.8, "lift"], [3.52, 3.56, 5.05, 902.2, "transport"],
    [3.60, 3.60, 6.00, 901.9, "transport"], [3.61, 3.59, 5.79, 903.8, "transport"],
    [3.60, 3.60, 5.67, 906.1, "transport"], [3.63, 3.56, 5.70, 908.7, "transport"],
    [3.62, 3.58, 5.93, 911.3, "transport"], [3.64, 3.57, 5.64, 913.3, "transport"],
    [3.63, 3.57, 5.72, 914.3, "transport"], [3.65, 3.52, 5.19, 913.9, "lower"],
    [3.65, 3.55, 5.50, 898.8, "lower"], [3.63, 3.57, 5.68, 872.7, "lower"],
    [3.63, 3.58, 5.99, 844.8, "lower"], [3.63, 3.58, 6.18, 824.4, "lower"],
    [2.30, 2.17, 5.78, 819.8, "release"], [0.00, 0.58, 4.31, 818.2, "release"],
    [0.00, 0.08, 4.02, 818.0, "release"], [0.00, 0.00, 3.97, 818.0, "release"],
    [0.00, 0.00, 5.20, 818.0, "retreat_lift"], [0.00, 0.34, 4.10, 818.3, "retreat_lift"],
  ];

  // Real 36-frame Newton 1.2.1 telemetry sampled from supermarket_go2_rm75_readme_20261202_003/task_009/measurements.jsonl
  const SUPERMARKET_REAL_TEL = [
    [0.00, 0.00, 0.0, 0.0, "approach"], [0.00, 0.00, 0.0, 0.0, "approach"],
    [0.00, 0.00, 0.0, 0.0, "approach"], [0.00, 0.00, 0.0, 0.0, "approach"],
    [0.00, 0.00, 0.0, 0.0, "close"], [0.00, 0.00, 0.0, 0.0, "close"],
    [0.00, 0.00, 0.0, 0.0, "close"], [0.00, 0.00, 0.0, 0.0, "close"],
    [0.00, 0.00, 0.0, 0.0, "close"], [0.00, 0.00, 0.0, 0.0, "close"],
    [0.00, 0.00, 0.0, 0.0, "close"], [0.00, 0.00, 0.0, 0.0, "close"],
    [0.00, 0.27, 0.0, 0.0, "close"], [0.00, 0.65, 0.0, 0.0, "close"],
    [1.89, 2.44, 0.0, 0.1, "close"], [2.20, 2.31, 0.0, 0.0, "close"],
    [3.07, 3.13, 0.0, 0.0, "close"], [3.88, 3.92, 0.0, 0.1, "close"],
    [4.46, 4.48, 0.0, 0.1, "close"], [4.93, 4.94, 0.0, 0.1, "close"],
    [5.27, 5.27, 0.0, 0.1, "close"], [5.47, 5.47, 0.0, 0.1, "close"],
    [5.63, 5.64, 0.0, 0.1, "close"], [5.71, 5.69, 0.0, 0.2, "lift"],
    [5.86, 5.84, 0.0, 8.5, "lift"], [5.91, 5.89, 0.0, 26.2, "lift"],
    [5.95, 5.94, 0.0, 43.2, "lift"], [5.98, 5.97, 0.0, 59.6, "lift"],
    [5.99, 6.00, 0.0, 66.5, "lift"], [5.93, 5.93, 0.0, 63.8, "withdraw"],
    [5.91, 5.92, 9.8, 56.5, "withdraw"], [5.91, 5.92, 27.0, 50.2, "withdraw"],
    [6.49, 6.59, 56.4, 48.3, "withdraw"], [7.80, 7.95, 91.4, 30.5, "withdraw"],
    [6.26, 6.16, 125.9, 25.6, "withdraw"], [6.43, 6.42, 150.3, 25.5, "withdraw"],
  ];

  // =========================================================================
  // GROUP B: 5 Showcase-Grade Photoreal Isaac Sim RTX Environments + Live Tactile!
  // =========================================================================
  const ENV_CONFIGS = [
    {
      id: "env_grape",
      code: "01",
      sheet: "assets/sim10/env_grape.webp",
      dynamics: "coulomb_slide",
      handleStart: [0.44, 0.56],
      handleEnd: [0.58, 0.66],
      dragAxis: [0.82, 0.57],
      dragScale: 215,
      curveRange: [0, 12.0],
      en: {
        tab: "Grape Picking",
        family: "Environment · Fragile Fruit Harvest",
        name: "Bimanual Tactile Grape Plucking",
        tagline: "Driven by recorded bimanual Newton physics: Unitree G1's left OP3 stabilizes the bunch while the right OP3 closes flush onto the target berry (5.46 N/pad, symmetric 12-taxel Hertzian dome), snaps the pedicel cleanly at 2.81 N, and carries the intact grape over the harvest bowl.",
        hint: "Drag right / left to clamp, snap the stem & carry the intact grape",
        curveTitle: "Real Newton OP3 Bilateral Grip Load Fn (N)",
        tactileTitle: "OP3 Bilateral Tactile (2 × 80 ch)",
        tactileBadge: "OP3",
        specs: [
          { k: "Robot", v: "Unitree G1 · Dual OP3" },
          { k: "Real Pluck", v: "5.46 N/pad · 2.81 N Stem Snap" },
          { k: "Integrity", v: "100% Intact (0% Crush)" },
        ],
      },
      zh: {
        tab: "双臂摘葡萄",
        family: "环境 · 易损水果精细采摘",
        name: "人形双臂精确力控摘葡萄",
        tagline: "基于真实双臂 Newton 采摘物理记录：Unitree G1 左手 OP3 稳住果梗，右手 OP3 双指紧密贴合稳夹饱满果粒（双指各 5.46 N、对称 12 通道圆形赫兹接触斑），拉至 2.81 N 干脆脱梗并稳持移至瓷碗上方，全程无滑脱、无压损。",
        hint: "左右拖动体验真实力控稳夹、果梗拉断脱梗与完好移至瓷碗",
        curveTitle: "真实 Newton OP3 双指法向夹持总力 Fn (N)",
        tactileTitle: "OP3 双指触觉阵列 (2 × 80 通道)",
        tactileBadge: "OP3",
        specs: [
          { k: "机器人", v: "Unitree G1 · 双臂 OP3" },
          { k: "真实脱梗", v: "5.46 N/指稳夹 · 2.81 N 脱梗" },
          { k: "果粒状态", v: "完好无损（全程无滑脱压破）" },
        ],
      },
      evalPhysics(u) {
        const idx = clamp(Math.round(u * (GRAPE_REAL_TEL.length - 1)), 0, GRAPE_REAL_TEL.length - 1);
        const [f0, f1, stemN, dispMm, detached] = GRAPE_REAL_TEL[idx];
        const fTot = f0 + f1;
        const phaseEn =
          fTot < 0.5 ? "PRE-GRASP ALIGNMENT" :
          !detached && stemN < 0.4 ? "FIRM NON-CRUSH CLAMP (5.5N/PAD)" :
          !detached ? "STEM TENSIONING (2.8N SNAP)" :
          "CLEANLY PLUCKED · HELD INTACT";
        const phaseZh =
          fTot < 0.5 ? "双指张开对准果粒" :
          !detached && stemN < 0.4 ? "双指紧密稳夹 (5.5N/指)" :
          !detached ? "果梗张力拉升 · 临界脱梗" :
          "干脆脱梗 · 稳夹移向果碗";
        return {
          forceDisplay: fTot,
          arrowMag: clamp(fTot / 11.5, 0, 1),
          phaseEn,
          phaseZh,
          tactile: getRealTactile("env_grape", idx),
          metrics: [
            { lEn: "OP3 Grip Load", lZh: "OP3 双指夹力", val: `${fTot.toFixed(2)} N`, pct: (fTot / 11.5) * 100, color: "#2563EB" },
            { lEn: "Stem Tension", lZh: "果梗拉力", val: detached ? "0.00 N (SNAP)" : `${stemN.toFixed(2)} N`, valZh: detached ? "0.00 N (已脱梗)" : `${stemN.toFixed(2)} N`, pct: (stemN / 2.85) * 100, color: "#D97706" },
            { lEn: "Pluck Travel", lZh: "稳夹位移", val: `${dispMm.toFixed(1)} mm`, pct: (dispMm / 55) * 100, color: "#0284C7" },
            { lEn: "Fruit Integrity", lZh: "果粒完整", val: "100% INTACT", valZh: "完好无损", pct: 100, color: "#334155" },
          ],
        };
      },
    },
    {
      id: "env_meadow",
      code: "02",
      hasTactile: false,
      sheet: "assets/sim10/env_meadow.webp",
      dynamics: "coulomb_slide",
      handleStart: [0.50, 0.72],
      handleEnd: [0.50, 0.34],
      dragAxis: [0, -1],
      dragScale: 225,
      curveRange: [0, 62],
      en: {
        tab: "Outdoor Meadow",
        family: "Environment · Deformable Terrain",
        name: "Outdoor Meadow Tall-Grass VBD Traversal",
        tagline: "Drag upward to scrub the real 6.5 s Newton SolverVBD rollout: Unitree Go2 trots 3.55 m through 2,608 deformable VBD grass bodies, bending blades up to 58.3 cm and carving a persistent flattened trail.",
        hint: "Drag up / down to stride Go2 through the VBD tall-grass meadow",
        curveTitle: "Real Newton VBD Peak Grass Tip Deflection (cm)",
        specs: [
          { k: "Robot", v: "Unitree Go2 · 12-DOF Trot" },
          { k: "Vegetation", v: "2,608 Real VBD Grass Bodies" },
          { k: "Verified Run", v: "3.55 m · 27 Flattened Tufts" },
        ],
      },
      zh: {
        tab: "户外草地穿越",
        family: "环境 · 户外可变形植被",
        name: "户外花海长草 VBD 四足穿越",
        tagline: "向上拖动回放真实 6.5 s Newton SolverVBD 仿真轨迹：Unitree Go2 在 2,608 个 VBD 可变形草叶刚体中行进 3.55 m，实测最大草尖挠度 58.3 cm 并留下持久倒伏路径。",
        hint: "上下拖动控制 Go2 穿行可变形长草野花草甸",
        curveTitle: "实测 Newton VBD 最大草尖挠度 (cm)",
        specs: [
          { k: "机器人", v: "Unitree Go2 · 12-DOF 对角小跑" },
          { k: "植被物理", v: "2,608 个真实 VBD 长草刚体" },
          { k: "实测记录", v: "穿越 3.55 m · 27 簇持久倒伏" },
        ],
      },
      evalPhysics(u) {
        const idx = clamp(Math.round(u * (N_FRAMES - 1)), 0, N_FRAMES - 1);
        const row = getRealTelRow("env_meadow", idx) || [0, 0, 0, 0, 0, 0];
        const [distM, maxGrassCm, bentSegs, pitchDeg, rollDeg] = row;
        return {
          forceDisplay: maxGrassCm,
          arrowMag: clamp(maxGrassCm / 60.0, 0, 1),
          phaseEn: idx < 5 ? "MEADOW ENTRY" : (idx < 28 ? "VBD TALL-GRASS PLOWING" : "PERSISTENT TRAIL CARVED"),
          phaseZh: idx < 5 ? "进入野花草甸" : (idx < 28 ? "VBD 长草压伏穿行" : "形成持久倒伏路径"),
          metrics: [
            { lEn: "Traverse Dist.", lZh: "实测穿越距离", val: `${distM.toFixed(2)} m`, pct: (distM / 3.6) * 100, color: "#2563EB" },
            { lEn: "Max Grass Bend", lZh: "最大草尖挠度", val: `${maxGrassCm.toFixed(1)} cm`, pct: (maxGrassCm / 62) * 100, color: "#D97706" },
            { lEn: "Flattened Segs", lZh: "压伏草叶段数", val: `${bentSegs} / 2608`, pct: (bentSegs / 80) * 100, color: "#0284C7" },
            { lEn: "Body Pitch/Roll", lZh: "机身俯仰/横滚", val: `${pitchDeg.toFixed(1)}° / ${rollDeg.toFixed(1)}°`, pct: (Math.abs(pitchDeg) / 22) * 100, color: "#334155" },
          ],
        };
      },
    },
    {
      id: "env_coffeebar",
      code: "03",
      sheet: "assets/sim10/env_coffeebar.webp",
      dynamics: "coulomb_slide",
      handleStart: [0.43, 0.63],
      handleEnd: [0.63, 0.59],
      dragAxis: [1, -0.15],
      dragScale: 225,
      curveRange: [0, 8.5],
      en: {
        tab: "Coffee Bar",
        family: "Environment · Café Counter",
        name: "Morrow Coffee Bar Pick & Place",
        tagline: "Drag rightward across the sunlit Scandinavian coffee bar to replay the recorded Newton 1.2.1 grasp, lift, transport, and placement—paired with ContactView PiP and live bilateral OP3 forces.",
        hint: "Drag right / left to grasp, lift & place the oat biscuit box",
        curveTitle: "Recorded OP3 Bilateral Grasp Load Fn (N)",
        tactileTitle: "OP3 Bilateral Tactile (2 × 80 ch)",
        tactileBadge: "OP3",
        specs: [
          { k: "Robot", v: "RM75 · OP3 (2×80 ch)" },
          { k: "Telemetry", v: "Real Newton 1.2.1 Rollout" },
          { k: "Renderer", v: "Isaac Sim RTX · Contact PiP" },
        ],
      },
      zh: {
        tab: "精品咖啡吧台",
        family: "环境 · 精品咖啡吧台",
        name: "Morrow 咖啡吧台抓放操作",
        tagline: "在日光胡桃木咖啡吧台画面中向右拖动，驱动 RM75 + OP3 完成燕麦饼干盒的夹取、抬升、横移与精准摆放（数据直接取自 Newton 1.2.1 真实仿真记录）。",
        hint: "左右拖动控制夹取、抬升并摆放燕麦饼干盒",
        curveTitle: "实测 OP3 双指总夹持力 Fn (N)",
        tactileTitle: "OP3 双指触觉阵列 (2 × 80 通道)",
        tactileBadge: "OP3",
        specs: [
          { k: "机器人", v: "RM75 · OP3 (2×80 通道)" },
          { k: "力触数据", v: "Newton 1.2.1 真实轨迹采点" },
          { k: "仿真视图", v: "Isaac Sim RTX · 接触画中画" },
        ],
      },
      evalPhysics(u) {
        const fi = clamp(Math.round(u * (COFFEEBAR_REAL_TEL.length - 1)), 0, COFFEEBAR_REAL_TEL.length - 1);
        const [fL, fR, wFz, zMm, ph] = COFFEEBAR_REAL_TEL[fi];
        const fTot = fL + fR;
        const liftMm = Math.max(0, zMm - 808.0);
        const phMap = {
          approach_align: ["APPROACH COUNTER", "对准吧台目标盒"],
          approach_descend: ["DESCEND TO GRASP", "下行贴近盒体"],
          close: ["OP3 BILATERAL CLAMP", "OP3 双指夹紧"],
          lift: ["VERTICAL LIFT", "垂直平稳抬升"],
          transport: ["COUNTER TRANSPORT", "吧台上方平稳横移"],
          lower: ["PRECISION LOWERING", "精准下降落位"],
          release: ["SOFT RELEASE", "柔和松爪释放"],
          retreat_lift: ["RETREAT COMPLETE", "撤离归位完成"],
        };
        const [phaseEn, phaseZh] = phMap[ph] || ["PICK & PLACE", "抓放任务"];
        return {
          forceDisplay: fTot,
          arrowMag: clamp(fTot / 7.5, 0, 1),
          phaseEn,
          phaseZh,
          tactile: getRealTactile("env_coffeebar", fi),
          metrics: [
            { lEn: "Left OP3 Fn", lZh: "左指 OP3 法向力", val: `${fL.toFixed(2)} N`, pct: (fL / 4.0) * 100, color: "#2563EB" },
            { lEn: "Right OP3 Fn", lZh: "右指 OP3 法向力", val: `${fR.toFixed(2)} N`, pct: (fR / 4.0) * 100, color: "#0284C7" },
            { lEn: "Object Lift", lZh: "盒体抬升高度", val: `${liftMm.toFixed(1)} mm`, pct: (liftMm / 110) * 100, color: "#334155" },
            { lEn: "Wrist Fz", lZh: "腕部轴向力 Fz", val: `${wFz.toFixed(2)} N`, pct: (wFz / 6.8) * 100, color: "#D97706" },
          ],
        };
      },
    },
    {
      id: "env_workshop",
      code: "04",
      sheet: "assets/sim10/env_workshop_hq.webp",
      dynamics: "coulomb_slide",
      handleStart: [0.44, 0.56],
      handleEnd: [0.58, 0.65],
      dragAxis: [0.8, 0.6],
      dragScale: 215,
      curveRange: [0, 8],
      en: {
        tab: "Crafted Workshop",
        family: "Environment · Repair Bench",
        name: "Crafted Workshop Precision Linear Slide",
        tagline: "Drag across the timber-window repair workshop to clamp the precision steel carriage with closed-loop parallel OP3 jaws (40/80 symmetric bilateral contact, 0.57° jaw parallelism) and slide it 56.8 mm smoothly along the rail.",
        hint: "Drag diagonally to clamp & slide the precision rail carriage",
        curveTitle: "OP3 Clamping & Slide Load (N)",
        tactileTitle: "OP3 Bilateral Tactile (2 × 80 ch)",
        tactileBadge: "OP3",
        specs: [
          { k: "Robot", v: "RM75 · Parallel OP3 (2×80 ch)" },
          { k: "Contact", v: "56.8 mm Rail · 40/80 Sym. Band" },
          { k: "Renderer", v: "Isaac Sim RTX · Contact PiP" },
        ],
      },
      zh: {
        tab: "精修机电工坊",
        family: "环境 · 机电维修工坊",
        name: "精修机电工坊滑轨精密推送",
        tagline: "在木窗自然光精修工坊中沿导轨方向拖动，驱动 RM75 + 闭环平行 OP3 夹爪以对称 40/80 接触带稳夹精密金属滑块并平稳推送 56.8 mm，右上角同步近景接触画中画。",
        hint: "沿右下/左上拖动推送精密直线滑块",
        curveTitle: "OP3 双指夹持与滑轨载荷 (N)",
        tactileTitle: "OP3 双指触觉阵列 (2 × 80 通道)",
        tactileBadge: "OP3",
        specs: [
          { k: "机器人", v: "RM75 · OP3 (2×80 通道)" },
          { k: "接触任务", v: "精密直线导轨推送" },
          { k: "仿真视图", v: "Isaac Sim RTX · 接触画中画" },
        ],
      },
      evalPhysics(u) {
        const fi = clamp(Math.round(u * (N_FRAMES - 1)), 0, N_FRAMES - 1);
        const row = getRealTelRow("env_workshop", fi) || [0, 0, 0, 0, "approach"];
        const [fL, fR, slideMm, mz, ph] = row;
        const fTot = fL + fR;
        const phMap = {
          settle: ["BENCH SETTLE", "台面初始静置"],
          approach: ["APPROACH CARRIAGE", "逼近金属滑块"],
          close: ["OP3 RAIL CLAMP", "OP3 双指夹紧滑块"],
          slide: ["PRECISION RAIL SLIDE", "精密导轨平稳推送"],
          hold: ["END-STOP HOLD", "终点定位稳持"],
        };
        const [phaseEn, phaseZh] = phMap[ph] || ["PRECISION SLIDING", "精密导轨推送"];
        return {
          forceDisplay: fTot,
          arrowMag: clamp(fTot / 7.0, 0, 1),
          phaseEn,
          phaseZh,
          tactile: getRealTactile("env_workshop", fi),
          metrics: [
            { lEn: "Left OP3 Fn", lZh: "左指 OP3 法向力", val: `${fL.toFixed(2)} N`, pct: (fL / 3.8) * 100, color: "#2563EB" },
            { lEn: "Right OP3 Fn", lZh: "右指 OP3 法向力", val: `${fR.toFixed(2)} N`, pct: (fR / 3.8) * 100, color: "#0284C7" },
            { lEn: "Rail Travel", lZh: "实测滑块位移", val: `${slideMm.toFixed(1)} mm`, pct: (slideMm / 58) * 100, color: "#334155" },
            { lEn: "Wrist Mz", lZh: "腕部实测 Mz", val: `${mz.toFixed(3)} N·m`, pct: (Math.abs(mz) / 0.06) * 100, color: "#D97706" },
          ],
        };
      },
    },
    {
      id: "env_cablevla",
      code: "05",
      sheet: "assets/sim10/env_cablevla.webp",
      dynamics: "coulomb_slide",
      handleStart: [0.36, 0.72],
      handleEnd: [0.64, 0.72],
      dragAxis: [1, 0],
      dragScale: 220,
      curveRange: [0, 108.0],
      en: {
        tab: "Cable Routing",
        family: "Environment · Deformable Cable Routing",
        name: "3-Post Topological Cable Routing (CableVLA)",
        tagline: "",
        hint: "Drag right / left to route the braided cable around posts P1 → P2 → P3",
        curveTitle: "Bilateral Gripper Clamp Load Fn (N)",
        tactileTitle: "Bilateral Tactile Array (2 × 96 ch)",
        tactileBadge: "2×96",
        specs: [
          { k: "Robot", v: "RM75 · Tactile Gripper (2×96 ch)" },
          { k: "Cable", v: "77-Seg Braided DLO (0.89 m)" },
          { k: "Topology", v: "3-Post S-Curve (P1 → P2 → P3)" },
        ],
      },
      zh: {
        tab: "拓扑线束绕柱",
        family: "环境 · 柔性线束拓扑绕柱",
        name: "三柱拓扑柔性线束绕柱操作 (CableVLA)",
        tagline: "",
        hint: "左右拖动控制机械臂夹持编织线束依次完成 P1 → P2 → P3 三柱绕线",
        curveTitle: "双指实测总夹持法向力 Fn (N)",
        tactileTitle: "双指触觉阵列 (2 × 96 通道)",
        tactileBadge: "2×96",
        specs: [
          { k: "机器人", v: "RM75 · 双指触觉夹爪 (2×96)" },
          { k: "柔性缆线", v: "77 节显式编织线束 (0.89 m)" },
          { k: "绕线拓扑", v: "三柱 S 形穿绕 (P1 → P2 → P3)" },
        ],
      },
      evalPhysics(u) {
        const fi = clamp(Math.round(u * (N_FRAMES - 1)), 0, N_FRAMES - 1);
        const row = getRealTelRow("env_cablevla", fi) || [0, 0, 0, 0, 0, "left", "settle"];
        const [fL, fR, fShear, _fWrist, nRouted, pillar, ph] = row;
        const fTot = fL + fR;
        const pilEn = { left: "P1", mid: "P2", right: "P3", none: "S-CURVE" }[pillar] || "P1";
        const phMap = {
          settle: ["INITIAL HARNESS SETTLE", "线束初始松弛就绪"],
          approach: [`${pilEn} · GRASP & APPROACH`, `${pilEn} · 夹持逼近绕柱`],
          crown_flip: [`${pilEn} · CROWN FLIP WRAP`, `${pilEn} · 越顶翻绕成环`],
          final_settle: ["3-POST S-CURVE · PASS", "三柱 S 形拓扑绕线完成"],
        };
        const [phaseEn, phaseZh] = phMap[ph] || [`${pilEn} · CABLE ROUTING`, `${pilEn} · 柔性线束绕柱`];
        return {
          forceDisplay: fTot,
          arrowMag: clamp(fTot / 102.0, 0, 1),
          phaseEn,
          phaseZh,
          tactile: getRealTactile("env_cablevla", fi),
          metrics: [
            { lEn: "Left Finger Fn", lZh: "左指法向夹持力", val: `${fL.toFixed(1)} N`, pct: (fL / 52) * 100, color: "#2563EB" },
            { lEn: "Right Finger Fn", lZh: "右指法向夹持力", val: `${fR.toFixed(1)} N`, pct: (fR / 52) * 100, color: "#0284C7" },
            { lEn: "Cable Shear |Ft|", lZh: "线束切向摩擦力", val: `${fShear.toFixed(2)} N`, pct: (fShear / 1.1) * 100, color: "#D97706" },
            { lEn: "Posts Routed", lZh: "完成绕柱进度", val: `${nRouted} / 3`, pct: (nRouted / 3) * 100, color: "#059669" },
          ],
        };
      },
    },
  ];

  class PhotorealEnvExhibit {
    constructor(cfg) {
      this.group = cfg.group || "env";
      this.cfg = cfg;
      this.id = cfg.id;
      this.code = cfg.code;
      this.hasTactile = cfg.hasTactile !== false;
      this.img = new Image();
      this.loaded = false;
      this.img.onload = () => { this.loaded = true; };
      this.img.src = cfg.sheet;
      this.toggles = [
        { id: "vectors", en: "Force Vector", zh: "力矢量显示", active: true },
        { id: "auto", en: "Auto Cycle", zh: "自动演示", active: false },
      ];
      this.reset();
    }
    reset() {
      this.u = this.cfg.restU || 0.0; this.v = 0.0; this.dragging = false;
      this.targetU = this.u; this.autoTime = 0.0;
      this.history = new Array(90).fill(0);
    }
    onToggle(id) { if (id === "auto" && this.toggles[1].active) this.dragging = false; }
    onDown(x, y) {
      this.dragging = true;
      this.toggles[1].active = false;
      this.dragStartX = x; this.dragStartY = y;
      this.dragStartU = this.u; this.targetU = this.u;
      return true;
    }
    onMove(x, y) {
      if (!this.dragging) return;
      const [ax, ay] = this.cfg.dragAxis;
      const proj = ((x - this.dragStartX) * ax + (y - this.dragStartY) * ay) / this.cfg.dragScale;
      this.targetU = clamp(this.dragStartU + proj, 0, 1);
    }
    onUp() { this.dragging = false; }
    step(dt) {
      if (this.toggles[1].active) {
        this.autoTime += dt * 0.68;
        const desired = 0.5 - 0.5 * Math.cos(this.autoTime * Math.PI);
        this.v = (desired - this.u) / Math.max(dt, 0.01);
        this.u = desired;
      } else {
        const sub = 6, h = dt / sub, dyn = this.cfg.dynamics;
        for (let s = 0; s < sub; s++) {
          let acc = 0;
          if (this.dragging) {
            acc = (this.targetU - this.u) * 140 - this.v * 18;
          } else if (dyn === "elastic_rebound") {
            const rest = this.cfg.restU ?? 0.0;
            acc = (rest - this.u) * 34 - this.v * 4.2;
          } else if (dyn === "cloth_pendulum") {
            const rest = this.cfg.restU ?? 0.2;
            acc = (rest - this.u) * 14 - this.v * 3.2;
          } else if (dyn === "magnetic_seal" && this.u < 0.16) {
            acc = (0 - this.u) * 58 - this.v * 10;
          } else {
            acc = -this.v * 10.5;
          }
          this.v += acc * h;
          this.u += this.v * h;
          if (this.u < 0) { this.u = 0; this.v = 0; }
          if (this.u > 1) { this.u = 1; this.v = 0; }
        }
      }
      this.lastPh = this.cfg.evalPhysics(this.u, this.v);
      this.history.push(this.lastPh.forceDisplay);
      if (this.history.length > 90) this.history.shift();
    }
    getMeta(lang) { return this.cfg[lang === "zh" ? "zh" : "en"]; }
    getTelemetry(lang) {
      const zh = lang === "zh";
      const ph = this.lastPh || this.cfg.evalPhysics(this.u, this.v);
      return {
        phase: zh ? ph.phaseZh : ph.phaseEn,
        tactile: ph.tactile,
        metrics: ph.metrics.map((m) => ({
          label: zh ? m.lZh : m.lEn,
          val: zh && m.valZh ? m.valZh : m.val,
          pct: clamp(m.pct, 0, 100),
          color: m.color,
        })),
        curveTitle: this.getMeta(lang).curveTitle,
        curveValues: this.history,
        curveMin: this.cfg.curveRange[0],
        curveMax: this.cfg.curveRange[1],
      };
    }
    render(ctx, W, H) {
      ctx.fillStyle = "#0b111c"; ctx.fillRect(0, 0, W, H);
      if (this.loaded) {
        const fi = clamp(Math.round(this.u * (N_FRAMES - 1)), 0, N_FRAMES - 1);
        ctx.drawImage(this.img, (fi % COLS) * FW, Math.floor(fi / COLS) * FH, FW, FH, 0, 0, W, H);
      }
      const vig = ctx.createLinearGradient(0, H - 72, 0, H);
      vig.addColorStop(0, "rgba(11,17,28,0)"); vig.addColorStop(1, "rgba(11,17,28,0.58)");
      ctx.fillStyle = vig; ctx.fillRect(0, H - 72, W, 72);

      const [x0, y0] = this.cfg.handleStart, [x1, y1] = this.cfg.handleEnd;
      const hx = (x0 + (x1 - x0) * this.u) * W, hy = (y0 + (y1 - y0) * this.u) * H;
      ctx.save();
      ctx.strokeStyle = this.dragging ? "rgba(56,189,248,0.58)" : "rgba(248,250,252,0.34)";
      ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(x0 * W, y0 * H); ctx.lineTo(x1 * W, y1 * H); ctx.stroke();
      ctx.setLineDash([]);

      const ph = this.lastPh || this.cfg.evalPhysics(this.u, this.v);
      if (this.toggles[0].active && Math.abs(ph.arrowMag) > 0.08) {
        const [ax, ay] = this.cfg.dragAxis, len = clamp(ph.arrowMag * 76, -80, 80);
        const ex = hx + ax * len, ey = hy + ay * len;
        const col = Math.abs(ph.arrowMag) > 0.62 ? "#f59e0b" : "#38bdf8";
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
        const ang = Math.atan2(ey - hy, ex - hx);
        ctx.beginPath(); ctx.moveTo(ex, ey);
        ctx.lineTo(ex - Math.cos(ang - 0.45) * 12, ey - Math.sin(ang - 0.45) * 12);
        ctx.lineTo(ex - Math.cos(ang + 0.45) * 12, ey - Math.sin(ang + 0.45) * 12);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(hx, hy, this.dragging ? 15 : 12.5, 0, Math.PI * 2);
      ctx.fillStyle = this.dragging ? "rgba(56,189,248,0.28)" : "rgba(15,23,42,0.52)"; ctx.fill();
      ctx.lineWidth = this.dragging ? 3 : 2.2; ctx.strokeStyle = this.dragging ? "#38bdf8" : "#f8fafc"; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, hy, 3.8, 0, Math.PI * 2); ctx.fillStyle = "#38bdf8"; ctx.fill();
      ctx.restore();
    }
  }

  /** Render 100% REAL Newton 1.2.1 per-taxel (8×10 = 80 ch) OP3 / Dual-OP3 Tactile Arrays */
  window.renderOP3MiniTactile = (ctx, W, _H, tac, lang) => {
    if (!tac || !Array.isArray(tac.pads)) return;
    const isDual = tac.mode === "dual_op3" && tac.pads.length >= 4;
    const cols = tac.cols || 10;
    const rows = tac.rows || 8;
    const nTax = rows * cols;
    const isTac96 = tac.mode === "tacsense96";
    const isPortraitPad = rows > cols;
    const H = isDual ? 156 : (isPortraitPad ? 124 : 94);
    if (ctx.canvas && ctx.canvas.height !== H) {
      ctx.canvas.height = H;
    }
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, W, H);

    const zh = lang === "zh";
    const refCh = Math.max(tac.refCh || 1.0, 0.05);
    const padW = (W - 28) / 2;
    const gridH = isDual ? 46 : (isPortraitPad ? 84 : 54);
    const legendH = 18;

    const labels2 = isTac96
      ? (zh ? ["左指触觉", "右指触觉"] : ["Left Pad", "Right Pad"])
      : (zh ? ["左指 OP3", "右指 OP3"] : ["Left OP3", "Right OP3"]);
    const labels4 = zh
      ? ["左爪 · 指A", "左爪 · 指B", "右爪 · 指A", "右爪 · 指B"]
      : ["L-OP3 · Pad A", "L-OP3 · Pad B", "R-OP3 · Pad A", "R-OP3 · Pad B"];
    const padCount = isDual ? 4 : 2;

    let frameMaxCh = 0;
    for (let pi = 0; pi < padCount; pi++) {
      const grid = tac.pads[pi];
      const fSum = tac.sums ? tac.sums[pi] : 0;
      let nnz = 0;
      for (let i = 0; i < nTax; i++) {
        if (grid[i] > 1e-4) {
          nnz++;
          if (grid[i] > frameMaxCh) frameMaxCh = grid[i];
        }
      }
      const colSlot = pi % 2;
      const rowSlot = Math.floor(pi / 2);
      const x0 = colSlot === 0 ? 8 : 20 + padW;
      const yTop = 5 + rowSlot * (gridH + 22);

      // Header: Pad label + real active taxel count (nnz/nTax) on left, real total Fn on right
      const title = isDual ? labels4[pi] : labels2[pi];
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 9.5px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(`${title}`, x0, yTop + 8);

      ctx.fillStyle = nnz > 0 ? "#64748b" : "#475569";
      const tw = ctx.measureText(title).width;
      ctx.fillText(` · ${nnz}/${nTax}`, x0 + tw, yTop + 8);

      ctx.fillStyle = fSum > 0.05 ? (frameMaxCh > refCh * 0.6 ? "#fbbf24" : "#38bdf8") : "#64748b";
      ctx.textAlign = "right";
      ctx.fillText(`${fSum.toFixed(2)} N`, x0 + padW, yTop + 8);
      ctx.textAlign = "left";

      // Draw exact rows x cols real taxel matrix (8×10 OP3 landscape, or 12×8 portrait fingertip pad!)
      const gy0 = yTop + 13;
      const drawW = isPortraitPad ? Math.min(padW, Math.round(gridH * (cols / rows) * 1.15)) : padW;
      const gx0 = isPortraitPad ? Math.round(x0 + (padW - drawW) * 0.5) : x0;
      const cw = drawW / cols, ch = gridH / rows;
      const gxPad = 0.85, gyPad = isPortraitPad ? 0.65 : 0.8;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const valN = grid[r * cols + c];
          if (valN > 1e-4) {
            const norm = clamp(valN / refCh, 0.06, 1.0);
            ctx.fillStyle = heatColor(norm);
          } else {
            ctx.fillStyle = "#162235";
          }
          ctx.fillRect(gx0 + c * cw + gxPad, gy0 + r * ch + gyPad, cw - gxPad * 2, ch - gyPad * 2);
        }
      }
      // Subtle frame around each real sensor pad
      ctx.strokeStyle = "rgba(148, 163, 184, 0.20)";
      ctx.lineWidth = 1;
      ctx.strokeRect(gx0 + 0.5, gy0 + 0.5, drawW - 1, gridH - 1);

      // Subtle anatomical Base (Top) / Tip (Bottom) cue for portrait 12x8 fingertip pads
      if (isPortraitPad) {
        ctx.fillStyle = "#64748b";
        ctx.font = "600 8px 'JetBrains Mono', monospace";
        ctx.textAlign = "right";
        ctx.fillText(zh ? "指根 ↑" : "BASE ↑", gx0 - 6, gy0 + 10);
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(zh ? "指尖 ↓" : "TIP ↓", gx0 - 6, gy0 + gridH - 3);
        ctx.textAlign = "left";
      }
    }

    // Bottom real per-taxel pressure scale legend (makes 0.20 N/ch vs 3.2 N/ch difference unmistakable!)
    const ly = H - legendH + 4;
    const barX = 48, barW = 92, barH = 6;
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0.0, heatColor(0.05));
    grad.addColorStop(0.45, heatColor(0.45));
    grad.addColorStop(0.78, heatColor(0.78));
    grad.addColorStop(1.0, heatColor(1.0));
    ctx.fillStyle = "#64748b";
    ctx.font = "600 8.5px 'JetBrains Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText("0 N/ch", 8, ly + 6);
    ctx.fillStyle = grad;
    ctx.fillRect(barX, ly, barW, barH);
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`${refCh.toFixed(2)} N/ch`, barX + barW + 6, ly + 6);

    ctx.textAlign = "right";
    ctx.fillStyle = frameMaxCh > 0 ? "#e2e8f0" : "#64748b";
    const pkLbl = zh ? `单通道峰值 ${frameMaxCh.toFixed(2)} N` : `Peak ${frameMaxCh.toFixed(2)} N/ch`;
    ctx.fillText(pkLbl, W - 8, ly + 6);
    ctx.textAlign = "left";
  };

  window.createAssetWeaveUnifiedExhibits = () => [
    // Row 1: 5 Interactive Assets (A06 Live Detent + 3 Real 3D Newton RTX + F01 Live Liquid Slosh)
    new KnobAsset(),
    ...RTX_ASSET_CONFIGS.map((c) => new PhotorealEnvExhibit(c)),
    new LiquidSloshAsset(),
    // Row 2: 5 Interactive Environments (with live OP3 / Go2 Contact Sensing)
    ...ENV_CONFIGS.map((c) => new PhotorealEnvExhibit(c)),
  ];
})();
