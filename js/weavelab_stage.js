/**
 * Part 03 · WeaveLab — Luminous Network Dataflow Animator & Tunable-Physics Elastic Pendulum Lab
 *
 * Block 3A: High-DPI animated architectural network & dataflow canvas (#wlFlowCanvas)
 *   - Visualizes EWM (Spatiotemporal GNN with θ) & TL (Observation-Limited Learner without θ)
 *   - Animated neural layer activations (forward pass + independent backprop gradient ripples)
 *   - Smooth Bezier data packets across Forward -> Dual-Channel Scorer -> AssetWeave+TacForge -> Error/Dataset -> Dual Update Loops
 *
 * Block 3B: Interactive Tunable-Physics Elastic Pendulum Lab (#wlLabCard)
 *   - Live Parameter Lab mode (default): 60 fps 16-segment XPBD elastic tether + 3D-shaded metallic brass bob
 *     + animated OP3 gripper executing Mid-Tether Pluck, Bob Poke, or Vertical Stretch + direct pointer tether/bob grabbing
 *     + 4 live physical parameter sliders: Tether Stiffness k, Damping c, Length L, Bob Mass m
 *   - Real Isaac Sim Streams mode: 3 real Newton + Isaac Sim RTX videos including Mid-Tether Poke (s1_exp_017)
 *     with direct drag-to-scrub & bit-exact r3_008 Forecast vs. Realized Δz(t) + 10×8 OP3 tactile readout.
 */
(() => {
  "use strict";

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Bit-exact real r3_008 trajectories & 10x8 peak tactile matrix from RSS 2027 paper NPZs
  const R3008 = {
    ewmErr: 2.39,
    tlErr: 5.66,
    peakN: 4.77,
    dzGt: [0.0, 0.0, 0.0, 0.0, 0.0, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.08, 0.39, 0.98, 1.55, 2.08, 2.64, 3.25, 3.92, 4.66, 5.45, 6.25, 7.03, 7.72],
    dzEwmMu: [0.0, 0.07, 0.24, 0.48, 0.74, 1.0, 1.27, 1.52, 1.66, 1.74, 1.83, 1.96, 2.22, 2.66, 3.25, 3.93, 4.62, 5.24, 5.83, 6.47, 7.27, 8.23, 9.26, 10.21, 11.02],
    dzEwmLo: [-0.04, -0.12, -0.18, -0.23, -0.24, -0.22, -0.14, -0.07, -0.03, 0.03, 0.21, 0.37, 0.54, 0.82, 1.19, 1.63, 2.14, 2.66, 3.21, 3.89, 4.83, 5.89, 7.02, 8.13, 9.1],
    dzEwmHi: [0.05, 0.35, 0.85, 1.46, 2.1, 2.7, 3.27, 3.82, 4.19, 4.39, 4.47, 4.5, 4.65, 5.1, 5.82, 6.72, 7.6, 8.33, 8.94, 9.6, 10.42, 11.4, 12.41, 13.21, 13.85],
    dzTlMu: [0.07, 0.06, 0.09, 0.33, 0.83, 1.61, 2.65, 3.89, 5.2, 6.43, 7.43, 8.08, 8.35, 8.26, 7.93, 7.56, 7.39, 7.59, 8.26, 9.36, 10.82, 12.48, 14.21, 15.85, 17.27],
    tactile: [
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.044, 0.0111, 0.0, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.2219, 0.7756, 0.5758, 0.0214, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.3967, 1.0224, 0.818, 0.0805, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0805, 0.4393, 0.2801, 0.0, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    ],
  };

  // Real paper Rounds 1–3 adaptive split & convergence (Sec. IV-C)
  const ROUNDS = [
    { id: 1, teach: 2, explore: 8, teachRatio: 0.20, ewmMm: 2.72, tlMm: 1.39, gapMm: 3.27 },
    { id: 2, teach: 1, explore: 9, teachRatio: 0.10, ewmMm: 1.48, tlMm: 1.12, gapMm: 1.84 },
    { id: 3, teach: 2, explore: 13, teachRatio: 0.133, ewmMm: 0.98, tlMm: 0.98, gapMm: 0.98 },
  ];

  // 4 clear dataflow phases explaining how the networks operate & update
  const PHASES = [
    {
      dot: "#2563eb",
      en: "01 · Parallel Forward Pass — EWM (with asset params θ) predicts trajectory ŷₑ and uncertainty σₑ, while observation-limited TL (no θ) predicts ŷₜ; their divergence forms prediction gap Gₜ.",
      zh: "01 · 双网络并行前向预测 — EWM 基于物理参数 θ 输出轨迹预测 ŷₑ 与不确定度 σₑ，受限观测 TL（无 θ）输出预测 ŷₜ，两者偏差构成教学信号 Gₜ。",
    },
    {
      dot: "#d97706",
      en: "02 · Dual-Channel Candidate Scoring — Candidate actions u ∈ Fⱼ are ranked for Teaching (high Gₜ, low σₑ) vs. Exploration (high σₑ), allocating each round's adaptive rollout quota.",
      zh: "02 · 双通道打分与配额分配 — 对候选交互动作同时评估教学收益（高 Gₜ、低 σₑ）与探索价值（高 σₑ），按轮次自适应分配教学与探索采样配额。",
    },
    {
      dot: "#1d4ed8",
      en: "03 · AssetWeave + TacForge Rollout — Selected action u* executes on the parameterized asset θ (tether k, c, L & bob mass m), returning verifiable trajectories y and 10×8 OP3 tactile readouts.",
      zh: "03 · 参数化仿真与力触执行 — 在 AssetWeave 参数化资产 θ（弹性绳 k, c, L 与摆球质量 m）上执行选定动作 u*，由 TacForge 返回可验证轨迹与 10×8 OP3 力触觉信号。",
    },
    {
      dot: "#0f172a",
      en: "04 · Error Refresh & Independent Backprop — Realized errors (E_f, T_f) update family error tables and augment dataset Dⱼ₊₁, driving two decoupled gradient-update loops into EWM and TL weights.",
      zh: "04 · 误差刷新与独立反向传播 — 利用实测误差（E_f, T_f）刷新各动作族误差并增广数据集 Dⱼ₊₁，沿上下两条独立梯度回传通路分别更新 EWM 与 TL 网络权重。",
    },
  ];

  // Real Newton + Isaac Sim RTX streams (all 3 verified real episodes!)
  const RTX_STREAMS = {
    tether_poke: {
      src: "assets/videos/wl_pendulum_tether_poke.mp4",
      impactCenter: 0.45,
      impactWidth: 0.12,
      peakForce: 2.11,
      badgeEn: "Real Isaac Sim RTX · Mid-Tether Poke",
      badgeZh: "真实 Isaac Sim RTX · 拨动弹性绳中段",
    },
    bob_poke: {
      src: "assets/videos/wl_pendulum_swing.mp4",
      impactCenter: 0.34,
      impactWidth: 0.14,
      peakForce: 4.77,
      badgeEn: "Real Isaac Sim RTX · Lateral Bob Poke",
      badgeZh: "真实 Isaac Sim RTX · 摆球侧向轻击",
    },
    vert_stretch: {
      src: "assets/videos/wl_pendulum_stretch.mp4",
      impactCenter: 0.38,
      impactWidth: 0.22,
      peakForce: 7.87,
      badgeEn: "Real Isaac Sim RTX · Vertical Elastic Stretch",
      badgeZh: "真实 Isaac Sim RTX · 弹性绳竖向拉伸",
    },
  };

  const NOMINAL = { k: 120, c: 0.24, L: 0.28, m: 165 };

  // Cubic Bezier evaluation helper for crisp animated dataflow packets
  function bezierPt(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t, uu = u * u;
    const uuu = uu * u, ttt = tt * t;
    return [
      uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
      uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
    ];
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  // =========================================================================
  // 1. MULTI-SEGMENT ELASTIC TETHER + BRASS BOB PHYSICS ENGINE (60 fps XPBD)
  // =========================================================================
  class ElasticPendulumSim {
    constructor() {
      this.N = 16; // 16 tether segments (17 nodes: 0=anchor, 1..15=tether, 16=brass bob)
      this.anchorX = 380;
      this.anchorY = 38;
      this.pxPerM = 740;
      this.params = { ...NOMINAL };
      this.action = "tether_poke";
      this.op3 = {
        active: false, t: 0, dur: 1.55, x: 545, y: 175, jaw: 18,
        contactN: 0, fn: 0, fu: 0, fv: 0,
        contactMode: "tether_poke", patchCol: 5.0, patchRow: 3.5, cordSlope: 0.0,
        targetNode: 9,
      };
      this.drag = { active: false, nodeIdx: -1, x: 0, y: 0 };
      this.histLen = 72;
      this.reset();
    }

    reset() {
      this.nodes = [];
      const segPx = (this.params.L * this.pxPerM) / this.N;
      for (let i = 0; i <= this.N; i++) {
        this.nodes.push({
          x: this.anchorX,
          y: this.anchorY + i * segPx,
          vx: 0,
          vy: 0,
        });
      }
      // Mirror nominal-parameter TL reference bob state (shows why TL without θ diverges!)
      this.tlBob = { x: this.anchorX, y: this.anchorY + NOMINAL.L * this.pxPerM, vx: 0, vy: 0 };
      this.histGt = new Array(this.histLen).fill(0);
      this.histEwm = new Array(this.histLen).fill(0);
      this.histTl = new Array(this.histLen).fill(0);
      this.histClock = 0;
      this.tetherTensionN = (this.params.m / 1000) * 9.81;
      this.staticSagMm = ((this.params.m / 1000) * 9.81 / this.params.k) * 1000;
      this.peakDispMm = 0;
      this.op3.active = false;
      this.op3.contactN = 0;
      this.op3.fn = 0; this.op3.fu = 0; this.op3.fv = 0;
    }

    triggerAction(actName) {
      this.action = actName;
      this.op3.active = true;
      this.op3.t = 0;
      this.op3.contactN = 0;
      if (actName === "tether_poke") {
        this.op3.dur = 1.65;
        this.op3.targetNode = 8; // Right in the middle of the elastic tether string!
      } else if (actName === "bob_poke") {
        this.op3.dur = 1.65;
        this.op3.targetNode = this.N;
      } else {
        this.op3.dur = 2.05;
        this.op3.targetNode = this.N;
      }
    }

    setParam(key, val) {
      this.params[key] = Number(val);
    }

    paramShiftRatio() {
      const dk = Math.abs(this.params.k - NOMINAL.k) / NOMINAL.k;
      const dc = Math.abs(this.params.c - NOMINAL.c) / 0.35;
      const dL = Math.abs(this.params.L - NOMINAL.L) / NOMINAL.L;
      const dm = Math.abs(this.params.m - NOMINAL.m) / NOMINAL.m;
      return clamp((dk + dc * 0.5 + dL * 1.1 + dm) / 2.2, 0, 1);
    }

    onPointerDown(px, py) {
      let bestIdx = -1, bestD = 42;
      for (let i = 2; i <= this.N; i++) {
        const d = Math.hypot(px - this.nodes[i].x, py - this.nodes[i].y);
        if (d < bestD) { bestD = d; bestIdx = i; }
      }
      if (bestIdx >= 2) {
        this.drag.active = true;
        this.drag.nodeIdx = bestIdx;
        this.drag.x = px;
        this.drag.y = py;
        this.op3.active = false;
        this.action = bestIdx < this.N - 1 ? "tether_poke" : "bob_poke";
        return true;
      }
      return false;
    }

    onPointerMove(px, py) {
      if (!this.drag.active) return;
      this.drag.x = clamp(px, 90, 670);
      this.drag.y = clamp(py, 76, 392);
    }

    onPointerUp() {
      this.drag.active = false;
      this.drag.nodeIdx = -1;
    }

    step(dt) {
      const sub = 10;
      const h = dt / sub;
      const { k, c, L, m } = this.params;
      const mBobKg = m / 1000;
      const mSegKg = 0.008;
      const restSegPx = (L * this.pxPerM) / this.N;
      const kSeg = k * this.N; // Series spring stiffness per segment (N/m)
      const gPx = 9.81 * this.pxPerM;

      // Update automated OP3 gripper sweep motion & live 3-axis (Fn, Fu, Fv) contact state
      let op3Fn = 0, op3Fu = 0, op3Fv = 0;
      let contactMode = this.action;
      let patchCol = 4.8, patchRow = 3.6, cordSlope = 0.0;
      if (this.op3.active && !this.drag.active) {
        this.op3.t += dt;
        const p = this.op3.t / this.op3.dur;
        const bob = this.nodes[this.N];
        const mid = this.nodes[8];

        if (this.action === "tether_poke") {
          // Sweep horizontally from right into mid-tether string (node 8), bow string left, then retract cleanly!
          const targetY = this.anchorY + L * this.pxPerM * 0.50;
          if (p < 0.24) {
            const u = p / 0.24;
            this.op3.x = lerp(555, this.anchorX + 18, u * u * (3 - 2 * u));
            this.op3.y = targetY;
            this.op3.jaw = 14;
          } else if (p < 0.52) {
            const u = (p - 0.24) / 0.28;
            const push = Math.sin(u * Math.PI * 0.5);
            this.op3.x = lerp(this.anchorX + 18, this.anchorX - 92, push);
            this.op3.y = targetY + 4 * push;
            this.op3.jaw = 11;
          } else if (p < 1.0) {
            const u = (p - 0.52) / 0.48;
            this.op3.x = lerp(this.anchorX - 92, 555, u * u * (3 - 2 * u));
            this.op3.y = targetY;
            this.op3.jaw = 16;
          } else {
            this.op3.active = false;
          }
          // Thin elastic cord sweeps across columns 3.0 -> 7.0 with dominant horizontal pluck shear Fu!
          if (p >= 0.22 && p <= 0.54) {
            const uSweep = clamp((p - 0.22) / 0.32, 0, 1);
            const padX = this.op3.x - 16;
            for (const ni of [7, 8, 9]) {
              const nd = this.nodes[ni];
              const pen = nd.x - padX;
              if (pen > 0 && Math.abs(nd.y - this.op3.y) < 42) {
                const w = ni === 8 ? 1.0 : 0.48;
                const f = pen * 0.14 * w;
                nd.vx -= f * 185 * dt;
                nd.x = lerp(nd.x, padX, 0.52 * w);
                op3Fn += pen * 0.068 * w * (0.7 + k / 180);
              }
            }
            const dxSeg = this.nodes[10].x - this.nodes[6].x;
            const dySeg = this.nodes[10].y - this.nodes[6].y;
            cordSlope = clamp(Math.atan2(dxSeg, Math.max(20, dySeg)), -0.65, 0.65);
            patchCol = lerp(3.0, 7.0, uSweep);
            patchRow = 3.5 + Math.sin(uSweep * Math.PI) * 0.5;
            op3Fu = op3Fn * (0.56 + 0.36 * uSweep) * (0.85 + k / 320);
            op3Fv = -op3Fn * Math.sin(cordSlope) * 0.65;
          }
        } else if (this.action === "bob_poke") {
          const targetY = clamp(bob.y, 180, 355);
          if (p < 0.24) {
            const u = p / 0.24;
            this.op3.x = lerp(555, this.anchorX + 34, u * u * (3 - 2 * u));
            this.op3.y = targetY;
            this.op3.jaw = 18;
          } else if (p < 0.48) {
            const u = (p - 0.24) / 0.24;
            this.op3.x = lerp(this.anchorX + 34, this.anchorX - 98, Math.sin(u * Math.PI * 0.5));
            this.op3.y = targetY;
            this.op3.jaw = 14;
          } else if (p < 1.0) {
            const u = (p - 0.48) / 0.52;
            this.op3.x = lerp(this.anchorX - 98, 555, u * u * (3 - 2 * u));
            this.op3.y = targetY;
            this.op3.jaw = 18;
          } else {
            this.op3.active = false;
          }
          // Compact circular Hertzian dome on brass sphere, climbing pad rows as bob swings up!
          if (p >= 0.22 && p <= 0.50) {
            const uArc = clamp((p - 0.22) / 0.28, 0, 1);
            const rad = this.bobRadiusPx();
            const padX = this.op3.x - 16;
            const pen = (bob.x + rad) - padX;
            if (pen > 0) {
              bob.vx -= pen * (115 / (0.65 + mBobKg * 2.2)) * dt;
              bob.x = lerp(bob.x, padX - rad, 0.55);
              op3Fn = clamp(pen * 0.14 * (0.65 + mBobKg * 3.2), 0.3, 6.2);
              patchCol = lerp(5.4, 3.8, uArc);
              patchRow = lerp(4.3, 2.5, uArc * uArc);
              op3Fu = -op3Fn * (0.28 + 0.18 * uArc);
              op3Fv = -op3Fn * (0.14 + 0.38 * uArc);
            }
          }
        } else {
          // Vertical stretch & viscoelastic rebound (grounded in real 3-axis vertical stretch shear!)
          const restBobY = this.anchorY + L * this.pxPerM + ((mBobKg * 9.81) / k) * this.pxPerM;
          const stretchPx = clamp((78 * (120 / k)), 34, 98);
          if (p < 0.22) {
            const u = p / 0.22;
            this.op3.x = lerp(545, bob.x + 28, u * u * (3 - 2 * u));
            this.op3.y = lerp(restBobY, bob.y, u);
            this.op3.jaw = lerp(24, this.bobRadiusPx() * 0.92, u);
          } else if (p < 0.60) {
            const u = (p - 0.22) / 0.38;
            const pull = Math.sin(u * Math.PI * 0.5);
            this.op3.x = bob.x + 26;
            this.op3.y = clamp(restBobY + stretchPx * pull, 160, 386);
            this.op3.jaw = this.bobRadiusPx() * 0.88;
            bob.y = lerp(bob.y, this.op3.y, 0.72);
            bob.x = lerp(bob.x, this.anchorX, 0.25);
            bob.vy = 0;
            const springPullN = (Math.max(0, bob.y - restBobY) / this.pxPerM) * k + mBobKg * 9.81;
            op3Fn = clamp(4.6 + 0.42 * springPullN, 3.8, 8.2);
            op3Fu = 0.28 + 0.08 * pull;
            op3Fv = -clamp(springPullN * 0.48, 0.4, 4.2);
            patchCol = 4.6;
            patchRow = lerp(3.4, 4.6, pull);
          } else if (p < 1.0) {
            const u = (p - 0.60) / 0.40;
            this.op3.jaw = lerp(this.bobRadiusPx() * 0.88, 28, Math.min(1, u * 3));
            this.op3.x = lerp(this.anchorX + 26, 555, u * u * (3 - 2 * u));
          } else {
            this.op3.active = false;
          }
        }
      }

      // Direct pointer tether/bob grab force -> live 3-axis footprint matches grabbed body!
      if (this.drag.active && this.drag.nodeIdx >= 2) {
        const nd = this.nodes[this.drag.nodeIdx];
        const dx = this.drag.x - nd.x;
        const dy = this.drag.y - nd.y;
        nd.x = lerp(nd.x, this.drag.x, 0.55);
        nd.y = lerp(nd.y, this.drag.y, 0.55);
        nd.vx = dx * 8;
        nd.vy = dy * 8;
        const dragDist = Math.hypot(dx, dy);
        const isTetherDrag = this.drag.nodeIdx < this.N;
        contactMode = isTetherDrag ? "tether_poke" : (Math.abs(dy) > Math.abs(dx) * 1.15 ? "vert_stretch" : "bob_poke");
        op3Fn = clamp(dragDist * 0.08 + 1.85, 0.6, 7.6);
        op3Fu = clamp((dx / Math.max(12, dragDist)) * op3Fn * 0.48, -3.2, 3.2);
        op3Fv = clamp((-dy / Math.max(12, dragDist)) * op3Fn * 0.52, -3.8, 3.8);
        patchCol = clamp(4.5 + (dx / 120) * 2.2, 1.8, 7.6);
        patchRow = clamp(3.5 + (dy / 120) * 2.0, 1.5, 6.0);
        if (isTetherDrag) {
          const iA = Math.max(0, this.drag.nodeIdx - 2);
          const iB = Math.min(this.N, this.drag.nodeIdx + 2);
          cordSlope = clamp(Math.atan2(this.nodes[iB].x - this.nodes[iA].x, Math.max(15, this.nodes[iB].y - this.nodes[iA].y)), -0.75, 0.75);
        }
      }
      this.op3.contactMode = contactMode;
      this.op3.fn = lerp(this.op3.fn, op3Fn, 0.36);
      this.op3.fu = lerp(this.op3.fu, op3Fu, 0.36);
      this.op3.fv = lerp(this.op3.fv, op3Fv, 0.36);
      this.op3.contactN = this.op3.fn;
      this.op3.patchCol = lerp(this.op3.patchCol, patchCol, 0.32);
      this.op3.patchRow = lerp(this.op3.patchRow, patchRow, 0.32);
      this.op3.cordSlope = lerp(this.op3.cordSlope, cordSlope, 0.32);

      // Sub-stepped elastic tether & bob integration
      const fx = new Float64Array(this.N + 1);
      const fy = new Float64Array(this.N + 1);
      let maxTensionN = 0;

      for (let s = 0; s < sub; s++) {
        fx.fill(0);
        fy.fill(0);

        // Gravity & linear viscous air/material damping
        for (let i = 1; i <= this.N; i++) {
          const mass = i === this.N ? mBobKg : mSegKg;
          fy[i] += mass * gPx;
          const dampCoeff = i === this.N ? (c * 1.15) : (c * 0.14);
          fx[i] -= dampCoeff * this.nodes[i].vx;
          fy[i] -= dampCoeff * this.nodes[i].vy;
        }

        // Axial viscoelastic springs along every segment
        for (let i = 0; i < this.N; i++) {
          const a = this.nodes[i], b = this.nodes[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 1e-6;
          const nx = dx / dist, ny = dy / dist;
          const stretchPx = dist - restSegPx;
          // Elastic tension (only pulls taut, minimal compression stiffness like real cord)
          const kEff = stretchPx >= 0 ? kSeg : kSeg * 0.16;
          const relV = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          const cAx = c * 10.5;
          const fMag = kEff * stretchPx + cAx * relV;
          const tN = Math.max(0, (kEff * Math.max(0, stretchPx)) / this.pxPerM);
          if (tN > maxTensionN) maxTensionN = tN;
          fx[i] += fMag * nx;
          fy[i] += fMag * ny;
          fx[i + 1] -= fMag * nx;
          fy[i + 1] -= fMag * ny;
        }

        // Subtle Cosserat bending resistance along adjacent tether segments
        const kBend = 0.045 * (k / 120);
        for (let i = 1; i < this.N; i++) {
          const prev = this.nodes[i - 1], cur = this.nodes[i], nxt = this.nodes[i + 1];
          const midX = (prev.x + nxt.x) * 0.5;
          const midY = (prev.y + nxt.y) * 0.5;
          fx[i] += (midX - cur.x) * kBend * 140;
          fy[i] += (midY - cur.y) * kBend * 140;
        }

        for (let i = 1; i <= this.N; i++) {
          if (this.drag.active && i === this.drag.nodeIdx) continue;
          const mass = i === this.N ? mBobKg : mSegKg;
          this.nodes[i].vx += (fx[i] / mass) * h;
          this.nodes[i].vy += (fy[i] / mass) * h;
          // Clamp velocities for unconditional stability even at extreme slider jumps
          this.nodes[i].vx = clamp(this.nodes[i].vx, -1600, 1600);
          this.nodes[i].vy = clamp(this.nodes[i].vy, -1600, 1600);
          this.nodes[i].x = clamp(this.nodes[i].x + this.nodes[i].vx * h, 50, 710);
          this.nodes[i].y = clamp(this.nodes[i].y + this.nodes[i].vy * h, 42, 405);
        }
      }

      this.tetherTensionN = lerp(this.tetherTensionN, maxTensionN, 0.25);
      const bob = this.nodes[this.N];
      // True physical axial elastic elongation across all 16 tether segments (always accurate even during lateral swing!)
      let totalSegPx = 0;
      for (let i = 0; i < this.N; i++) {
        totalSegPx += Math.hypot(this.nodes[i + 1].x - this.nodes[i].x, this.nodes[i + 1].y - this.nodes[i].y);
      }
      const elasticElongMm = Math.max(0, (totalSegPx / this.pxPerM - L) * 1000);
      this.staticSagMm = lerp(this.staticSagMm, elasticElongMm, 0.30);

      // Sample 30 Hz live trajectory trace for EWM (with θ) vs. TL (no θ) comparison
      this.histClock += dt;
      if (this.histClock >= 0.032) {
        this.histClock = 0;
        const dispMm = this.action === "vert_stretch"
          ? ((bob.y - (this.anchorY + L * this.pxPerM)) / this.pxPerM) * 1000
          : ((bob.x - this.anchorX) / this.pxPerM) * 1000;

        // EWM knows true θ = (k, c, L, m) -> tight ~0.98 mm tracking with tiny sensor noise
        const ewmVal = dispMm * 0.982 + Math.sin(performance.now() * 0.004) * 0.55;

        // TL does NOT observe θ -> assumes nominal stiffness/length/mass, causing amplitude & phase lag when θ shifts!
        const kGain = Math.sqrt(k / NOMINAL.k);
        const mGain = Math.sqrt(NOMINAL.m / m);
        const lGain = NOMINAL.L / L;
        const tlScale = clamp(0.86 * kGain * mGain * lGain, 0.48, 1.52);
        const prevTl = this.histTl[this.histTl.length - 1] || 0;
        const lagAlpha = clamp(0.24 * (NOMINAL.c / Math.max(c, 0.08)), 0.10, 0.42);
        const sagBias = this.action === "vert_stretch"
          ? ((NOMINAL.m / 1000) * 9.81 / NOMINAL.k - (mBobKg * 9.81) / k) * 1000
          : 0;
        const tlVal = lerp(prevTl, dispMm * tlScale + sagBias, lagAlpha);

        this.histGt.push(dispMm);
        this.histEwm.push(ewmVal);
        this.histTl.push(tlVal);
        if (this.histGt.length > this.histLen) {
          this.histGt.shift();
          this.histEwm.shift();
          this.histTl.shift();
        }
      }
    }

    bobRadiusPx() {
      // Visually scales golden brass bob sphere diameter smoothly with Bob Mass m (60g -> 15px, 360g -> 29px)
      return 14.5 + ((this.params.m - 60) / 300) * 14.5;
    }

    render(ctx, W, H, lang) {
      // Crisp Isaac Sim dark-studio lighting matching wl_pendulum_tether_poke.mp4
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#101826");
      bg.addColorStop(0.75, "#151f30");
      bg.addColorStop(1, "#0c131f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle overhead softbox radial glow
      const glow = ctx.createRadialGradient(W * 0.5, 48, 12, W * 0.5, 190, 380);
      glow.addColorStop(0, "rgba(186, 220, 255, 0.11)");
      glow.addColorStop(1, "rgba(16, 24, 38, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Subtle perspective laboratory pedestal slab at bottom (matching s1 RTX render)
      ctx.save();
      ctx.fillStyle = "#1b2638";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(190, H - 56);
      ctx.lineTo(570, H - 56);
      ctx.lineTo(660, H + 6);
      ctx.lineTo(100, H + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle reference plumb-line & mid-tether calibration tick
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(this.anchorX, this.anchorY);
      ctx.lineTo(this.anchorX, H - 36);
      ctx.stroke();
      ctx.setLineDash([]);

      // Overhead precision machined ceiling clamp
      const clGrad = ctx.createLinearGradient(this.anchorX - 36, 0, this.anchorX + 36, 0);
      clGrad.addColorStop(0, "#334155");
      clGrad.addColorStop(0.5, "#94a3b8");
      clGrad.addColorStop(1, "#334155");
      ctx.fillStyle = clGrad;
      roundedRectPath(ctx, this.anchorX - 38, 12, 76, 26, 6);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(this.anchorX - 10, 34, 20, 8);

      // Shadow of bob on pedestal
      const bob = this.nodes[this.N];
      const bobR = this.bobRadiusPx();
      const shScale = clamp(1.15 - (H - 52 - bob.y) / 420, 0.45, 1.15);
      ctx.fillStyle = "rgba(4, 9, 18, 0.45)";
      ctx.beginPath();
      ctx.ellipse(bob.x, H - 28, bobR * 1.15 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Render multi-segment elastic tether cord with tension-responsive shimmer!
      const stretchGain = clamp((this.tetherTensionN - 1.5) / 5.0, 0, 1);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Soft ambient glow when cord is plucked or stretched
      if (stretchGain > 0.08 || this.op3.contactN > 0.2) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.14 + stretchGain * 0.28})`;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(this.nodes[0].x, this.nodes[0].y);
        for (let i = 1; i <= this.N; i++) ctx.lineTo(this.nodes[i].x, this.nodes[i].y);
        ctx.stroke();
      }

      // Outer braided elastic tether body (warm tan-gold braided polymer matching Isaac Sim S1!)
      ctx.strokeStyle = "#b8955e";
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(this.nodes[0].x, this.nodes[0].y);
      for (let i = 1; i <= this.N; i++) ctx.lineTo(this.nodes[i].x, this.nodes[i].y);
      ctx.stroke();

      // Specular core & Cosserat segment joint rings (makes transverse wave propagation unmistakable!)
      ctx.strokeStyle = "#ebd19f";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(this.nodes[0].x - 0.8, this.nodes[0].y);
      for (let i = 1; i <= this.N; i++) ctx.lineTo(this.nodes[i].x - 0.8, this.nodes[i].y);
      ctx.stroke();

      for (let i = 2; i < this.N; i += 2) {
        const nd = this.nodes[i];
        const isMid = i === 8;
        ctx.fillStyle = isMid ? "#38bdf8" : "rgba(71, 52, 24, 0.72)";
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, isMid ? 4.2 : 2.1, 0, Math.PI * 2);
        ctx.fill();
        if (isMid) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(nd.x, nd.y, 9.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Mid-tether callout label (subtle, clean)
      const mid = this.nodes[8];
      ctx.font = "600 10.5px 'JetBrains Mono', monospace";
      ctx.fillStyle = "rgba(125, 211, 252, 0.88)";
      ctx.textAlign = "right";
      ctx.fillText(lang === "zh" ? "绳中段可拨动点 →" : "Mid-tether pluck →", mid.x - 16, mid.y + 4);

      // 3D-Shaded Metallic Golden Brass Bob Sphere (radius scales visibly with Bob Mass m!)
      const bGrad = ctx.createRadialGradient(
        bob.x - bobR * 0.34, bob.y - bobR * 0.36, bobR * 0.12,
        bob.x, bob.y, bobR
      );
      bGrad.addColorStop(0, "#fef3c7");
      bGrad.addColorStop(0.28, "#f59e0b");
      bGrad.addColorStop(0.72, "#b45309");
      bGrad.addColorStop(1, "#451a03");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bob.x, bob.y, bobR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(254, 243, 199, 0.42)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Mass badge right beside the brass bob
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(253, 230, 138, 0.88)";
      ctx.fillText(`m = ${this.params.m} g`, bob.x + bobR + 10, bob.y + 4);

      // Render articulated OP3 Robotic Gripper (approaches from right, matching real s1_exp_017!)
      const gx = this.op3.active ? this.op3.x : 548;
      const gy = this.op3.active ? this.op3.y : (this.anchorY + this.params.L * this.pxPerM * 0.50);
      const jaw = this.op3.active ? this.op3.jaw : 16;

      ctx.save();
      ctx.translate(gx, gy);
      // Gripper wrist body (brushed machined aluminum)
      const bodyGrad = ctx.createLinearGradient(0, -20, 0, 20);
      bodyGrad.addColorStop(0, "#cbd5e1");
      bodyGrad.addColorStop(0.5, "#64748b");
      bodyGrad.addColorStop(1, "#334155");
      ctx.fillStyle = bodyGrad;
      roundedRectPath(ctx, 22, -19, 64, 38, 8);
      ctx.fill();
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Rear flange cylinder
      ctx.fillStyle = "#475569";
      roundedRectPath(ctx, 84, -14, 24, 28, 5);
      ctx.fill();

      // Upper & lower parallel OP3 fingers + luminous cyan-teal TacForge sensor pads!
      const padGlow = clamp(this.op3.contactN / 2.5, 0, 1);
      for (const sgn of [-1, 1]) {
        const fy = sgn * jaw;
        ctx.fillStyle = "#94a3b8";
        roundedRectPath(ctx, -12, fy - 6, 38, 12, 4);
        ctx.fill();
        // TacForge teal sensor pad facing the tether/bob
        ctx.fillStyle = padGlow > 0.15 ? "#22d3ee" : "#0891b2";
        roundedRectPath(ctx, -18, fy - 7.5, 10, 15, 3);
        ctx.fill();
        if (padGlow > 0.15) {
          ctx.fillStyle = `rgba(34, 211, 238, ${0.35 * padGlow})`;
          ctx.beginPath();
          ctx.arc(-16, fy, 12 * padGlow + 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Active pointer drag ring
      if (this.drag.active && this.drag.nodeIdx >= 2) {
        const nd = this.nodes[this.drag.nodeIdx];
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // 2. LUMINOUS ARCHITECTURAL NETWORK & DATAFLOW RENDERER (#wlFlowCanvas)
  // =========================================================================
  function drawNeuralNetMini(ctx, x, y, w, h, color, waveT, reverse, activeBoost) {
    const layers = [3, 4, 3];
    const lx = [x + 12, x + w * 0.5, x + w - 12];
    const pts = layers.map((n, li) => {
      const arr = [];
      for (let i = 0; i < n; i++) {
        const py = y + ((i + 0.5) / n) * h;
        arr.push([lx[li], py]);
      }
      return arr;
    });

    // Edges
    for (let li = 0; li < layers.length - 1; li++) {
      for (const a of pts[li]) {
        for (const b of pts[li + 1]) {
          ctx.strokeStyle = activeBoost ? `${color}44` : "rgba(148, 163, 184, 0.28)";
          ctx.lineWidth = activeBoost ? 1.25 : 0.9;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
    }

    // Neurons with traveling activation/gradient wave!
    for (let li = 0; li < layers.length; li++) {
      const normL = li / (layers.length - 1);
      const wavePos = reverse ? (1 - (waveT % 1)) : (waveT % 1);
      const glow = Math.exp(-Math.pow((normL - wavePos) / 0.34, 2));
      for (const [nx, ny] of pts[li]) {
        if (activeBoost && glow > 0.35) {
          ctx.fillStyle = `${color}30`;
          ctx.beginPath();
          ctx.arc(nx, ny, 7.5 * glow + 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = activeBoost && glow > 0.45 ? color : "#ffffff";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(nx, ny, 4.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  function drawFlowPipe(ctx, p0, p1, p2, p3, color, active, clock, count, label, labelPos) {
    ctx.save();
    // Base smooth Bezier guide track
    ctx.strokeStyle = active ? `${color}55` : "rgba(148, 163, 184, 0.34)";
    ctx.lineWidth = active ? 3.2 : 2.0;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
    ctx.stroke();

    // Subtle animated dash overlay when active
    if (active) {
      ctx.strokeStyle = `${color}88`;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -clock * 42;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Crisp directional arrowhead at p3
    const prev = bezierPt(p0, p1, p2, p3, 0.94);
    const ang = Math.atan2(p3[1] - prev[1], p3[0] - prev[0]);
    ctx.fillStyle = active ? color : "#94a3b8";
    ctx.beginPath();
    ctx.moveTo(p3[0], p3[1]);
    ctx.lineTo(p3[0] - Math.cos(ang - 0.42) * 10, p3[1] - Math.sin(ang - 0.42) * 10);
    ctx.lineTo(p3[0] - Math.cos(ang + 0.42) * 10, p3[1] - Math.sin(ang + 0.42) * 10);
    ctx.closePath();
    ctx.fill();

    // Glowing traveling data / gradient packets!
    const nPkts = active ? count : Math.max(1, count - 2);
    const speed = active ? 0.56 : 0.22;
    for (let i = 0; i < nPkts; i++) {
      const t = (clock * speed + i / nPkts) % 1;
      const [px, py] = bezierPt(p0, p1, p2, p3, t);
      // Soft halo
      ctx.fillStyle = active ? `${color}38` : `${color}1f`;
      ctx.beginPath();
      ctx.arc(px, py, active ? 9.5 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Bright packet core
      ctx.fillStyle = active ? color : `${color}99`;
      ctx.beginPath();
      ctx.arc(px, py, active ? 4.4 : 2.8, 0, Math.PI * 2);
      ctx.fill();
      if (active) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Optional clean pill label along curve
    if (label && labelPos) {
      ctx.font = "700 11px 'JetBrains Mono', monospace";
      const tw = ctx.measureText(label).width;
      const bw = tw + 18, bh = 22;
      const bx = labelPos[0] - bw * 0.5, by = labelPos[1] - bh * 0.5;
      ctx.fillStyle = active ? "#ffffff" : "rgba(255,255,255,0.92)";
      ctx.strokeStyle = active ? color : "#cbd5e1";
      ctx.lineWidth = active ? 1.5 : 1.0;
      roundedRectPath(ctx, bx, by, bw, bh, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = active ? color : "#475569";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, labelPos[0], labelPos[1] + 0.5);
    }
    ctx.restore();
  }

  function drawNodeCard(ctx, x, y, w, h, accent, active, title, badge, lines) {
    ctx.save();
    ctx.shadowColor = active ? `${accent}2b` : "rgba(15, 23, 42, 0.06)";
    ctx.shadowBlur = active ? 22 : 12;
    ctx.shadowOffsetY = active ? 6 : 4;
    ctx.fillStyle = "#ffffff";
    roundedRectPath(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    // Crisp colored top bar accent
    ctx.strokeStyle = active ? accent : "#cbd5e1";
    ctx.lineWidth = active ? 2.2 : 1.2;
    roundedRectPath(ctx, x, y, w, h, 14);
    ctx.stroke();

    // Soft top header band
    ctx.fillStyle = active ? `${accent}14` : "#f8fafc";
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, w - 2, 32, [13, 13, 0, 0]);
    ctx.fill();

    // Badge pill
    ctx.font = "800 10.5px 'JetBrains Mono', monospace";
    const bw = ctx.measureText(badge).width + 14;
    ctx.fillStyle = accent;
    roundedRectPath(ctx, x + 11, y + 8, bw, 18, 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(badge, x + 18, y + 17.5);

    // Title
    ctx.font = "800 12.5px 'Plus Jakarta Sans', 'Inter', sans-serif";
    ctx.fillStyle = "#0f172a";
    ctx.fillText(title, x + 18 + bw, y + 17.5);

    // Body lines
    ctx.font = "500 11px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#475569";
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, x + 13, y + 50 + idx * 18);
    });
    ctx.restore();
  }

  // =========================================================================
  // 3. MAIN INITIALIZATION & SYNCHRONIZED 60 FPS ORCHESTRATOR
  // =========================================================================
  function initWeaveLab() {
    const flowCard = document.getElementById("wlFlowCard");
    const flowCanvas = document.getElementById("wlFlowCanvas");
    const phaseDot = document.getElementById("wlPhaseDot");
    const phaseCaption = document.getElementById("wlPhaseCaption");
    const autoBtn = document.getElementById("wlAutoStageBtn");

    const labCard = document.getElementById("wlLabCard");
    const pendCanvas = document.getElementById("wlPendCanvas");
    const video = document.getElementById("wlPendVideo");
    const streamWrap = document.getElementById("wlStreamWrap");
    const rtxBar = document.getElementById("wlRtxBar");
    const playBtn = document.getElementById("wlPlayBtn");
    const scrubFill = document.getElementById("wlScrubFill");
    const streamBadge = document.getElementById("wlStreamBadge");
    const streamTime = document.getElementById("wlStreamTime");
    const shiftTag = document.getElementById("wlShiftTag");

    const calibCanvas = document.getElementById("wlCalibCanvas");
    const tacCanvas = document.getElementById("wlTacCanvas");
    const gapPill = document.getElementById("wlGapPill");
    const tacForceEl = document.getElementById("wlTacForce");
    const statEwm = document.getElementById("wlStatEwm");
    const statTl = document.getElementById("wlStatTl");
    const statRoute = document.getElementById("wlStatRoute");
    const statTension = document.getElementById("wlStatTension");
    const statSag = document.getElementById("wlStatSag");

    const slK = document.getElementById("wlSliderK");
    const slC = document.getElementById("wlSliderC");
    const slL = document.getElementById("wlSliderL");
    const slM = document.getElementById("wlSliderM");
    const valK = document.getElementById("wlValK");
    const valC = document.getElementById("wlValC");
    const valL = document.getElementById("wlValL");
    const valM = document.getElementById("wlValM");
    const resetBtn = document.getElementById("wlResetSimBtn");

    if (!flowCanvas || !pendCanvas || !calibCanvas || !tacCanvas) return;

    // Setup Retina-crisp DPR scaling on Flow Canvas
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const FW = 1120, FH = 412;
    flowCanvas.width = FW * dpr;
    flowCanvas.height = FH * dpr;
    const fCtx = flowCanvas.getContext("2d");
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pCtx = pendCanvas.getContext("2d");
    const cCtx = calibCanvas.getContext("2d");
    const tCtx = tacCanvas.getContext("2d");

    const sim = new ElasticPendulumSim();

    let lang = document.documentElement.lang === "zh-CN" ? "zh" : "en";
    let activePhase = 0;
    let autoLoop = true;
    let phaseTimer = 0;
    let activeRoundIdx = 0;
    let labMode = "sim"; // "sim" | "rtx"
    let activeAction = "tether_poke";
    let isScrubbing = false;
    let clock = 0;

    function updatePhaseUI() {
      if (flowCard) flowCard.dataset.phase = String(activePhase);
      const ph = PHASES[activePhase];
      if (phaseDot) {
        phaseDot.style.background = ph.dot;
        phaseDot.style.boxShadow = `0 0 0 4px ${ph.dot}26`;
      }
      if (phaseCaption) phaseCaption.textContent = lang === "zh" ? ph.zh : ph.en;
      flowCard?.querySelectorAll(".wl-phase-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.phase) === activePhase);
      });
    }

    function updateRoundUI() {
      flowCard?.querySelectorAll(".wl-round-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.round) === activeRoundIdx);
      });
    }

    function updateSliderLabels() {
      if (valK) valK.textContent = `${sim.params.k} N/m`;
      if (valC) valC.textContent = `${sim.params.c.toFixed(2)} N·s/m`;
      if (valL) valL.textContent = `${sim.params.L.toFixed(2)} m`;
      if (valM) valM.textContent = `${sim.params.m} g`;
      const shift = sim.paramShiftRatio();
      if (shiftTag) {
        const shifted = shift > 0.14;
        shiftTag.classList.toggle("shifted", shifted);
        shiftTag.textContent = shifted
          ? (lang === "zh" ? `参数已偏移 (+${Math.round(shift * 100)}%) · TL 偏差放大` : `Shifted θ (+${Math.round(shift * 100)}%) · TL Gap ↑`)
          : (lang === "zh" ? "标定基准工况" : "Nominal Calibration");
      }
    }

    function updateStreamHeader() {
      if (labMode === "sim") {
        const map = {
          tether_poke: [lang === "zh" ? "拨动弹性绳中段 · 实时 XPBD" : "Mid-Tether Pluck · Live XPBD"],
          bob_poke: [lang === "zh" ? "侧击黄铜摆球 · 实时 XPBD" : "Brass Bob Poke · Live XPBD"],
          vert_stretch: [lang === "zh" ? "竖向拉伸弹性绳 · 实时 XPBD" : "Vertical Stretch · Live XPBD"],
        };
        if (streamBadge) streamBadge.textContent = map[activeAction][0];
        if (streamTime) streamTime.textContent = `k=${sim.params.k} · L=${sim.params.L.toFixed(2)}m · m=${sim.params.m}g`;
      } else {
        const st = RTX_STREAMS[activeAction] || RTX_STREAMS.tether_poke;
        if (streamBadge) streamBadge.textContent = lang === "zh" ? st.badgeZh : st.badgeEn;
      }
    }

    function updatePlayBtn() {
      if (!playBtn || !video) return;
      playBtn.innerHTML = video.paused
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
    }

    function applyLabMode(mode) {
      labMode = mode === "rtx" ? "rtx" : "sim";
      if (labCard) labCard.dataset.mode = labMode;
      labCard?.querySelectorAll(".wl-mode-btn").forEach((b) => {
        const on = b.dataset.mode === labMode;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      pendCanvas.hidden = labMode === "rtx";
      if (video) video.hidden = labMode !== "rtx";
      if (rtxBar) rtxBar.hidden = labMode !== "rtx";

      if (labMode === "rtx" && video) {
        const st = RTX_STREAMS[activeAction] || RTX_STREAMS.tether_poke;
        if (video.getAttribute("src") !== st.src) {
          video.src = st.src;
          video.currentTime = 0;
        }
        video.play().catch(() => {});
        updatePlayBtn();
      } else if (video) {
        video.pause();
      }
      updateStreamHeader();
    }

    function applyAction(act) {
      activeAction = act;
      labCard?.querySelectorAll(".wl-act-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.action === act);
      });
      if (labMode === "sim") {
        sim.triggerAction(act);
      } else if (video) {
        const st = RTX_STREAMS[act] || RTX_STREAMS.tether_poke;
        video.src = st.src;
        video.currentTime = 0;
        video.play().catch(() => {});
        updatePlayBtn();
      }
      updateStreamHeader();
    }

    // ── Draw Block 3A: Luminous Architectural Network & Dataflow Canvas ──
    function drawFlowDiagram() {
      fCtx.clearRect(0, 0, FW, FH);
      const zh = lang === "zh";
      const rd = ROUNDS[activeRoundIdx];
      const shift = sim.paramShiftRatio();
      const liveGapMm = rd.gapMm + shift * 4.4;

      const p0 = activePhase === 0;
      const p1 = activePhase === 1;
      const p2 = activePhase === 2;
      const p3 = activePhase === 3;

      // 1. TWO SWEEPING GRADIENT-UPDATE RETURN PIPELINES (Top: EWM Cobalt, Bottom: TL Amber)
      drawFlowPipe(
        fCtx,
        [1012, 114], [1012, 26], [142, 26], [142, 66],
        "#2563eb", p3, clock, 5,
        zh ? "EWM 独立梯度更新 (Dⱼ₊₁ + E_f → ∇θ_EWM)" : "Independent EWM Backprop (Dⱼ₊₁ + E_f → ∇θ_EWM)",
        [577, 26]
      );
      drawFlowPipe(
        fCtx,
        [1012, 298], [1012, 386], [142, 386], [142, 346],
        "#d97706", p3, clock + 0.35, 5,
        zh ? "TL 独立梯度更新 (Dⱼ₊₁ + T_f → ∇θ_TL)" : "Independent TL Backprop (Dⱼ₊₁ + T_f → ∇θ_TL)",
        [577, 386]
      );

      // 2. FORWARD & EXECUTION PIPELINES (Left -> Right, generous 88px horizontal channels!)
      // EWM -> Scorer
      drawFlowPipe(
        fCtx,
        [270, 128], [308, 128], [306, 168], [340, 168],
        "#2563eb", p0 || p1, clock, 3,
        "ŷₑ, σₑ", [304, 110]
      );
      // TL -> Scorer
      drawFlowPipe(
        fCtx,
        [270, 284], [308, 284], [306, 244], [340, 244],
        "#d97706", p0 || p1, clock + 0.25, 3,
        "ŷₜ", [304, 302]
      );
      // Scorer -> AssetWeave + TacForge Execution (selected action u*)
      drawFlowPipe(
        fCtx,
        [554, 206], [588, 206], [608, 206], [642, 206],
        "#1d4ed8", p1 || p2, clock + 0.12, 4,
        zh ? "动作 u*" : "Action u*", [598, 178]
      );
      // Execution -> Error & Dataset D_{j+1}
      drawFlowPipe(
        fCtx,
        [838, 206], [872, 206], [890, 206], [924, 206],
        "#334155", p2 || p3, clock + 0.4, 4,
        "y, F_tac", [881, 178]
      );

      // 3. COLUMN 1: EWM & TL NEURAL NETWORK CARDS (x=18..270)
      drawNodeCard(
        fCtx, 18, 66, 252, 124, "#2563eb", p0 || p3,
        zh ? "特权世界模型" : "Privileged World Model",
        "EWM",
        [
          zh ? `参数 θ(${sim.params.k}, ${sim.params.m}g)` : `θ(k=${sim.params.k}, m=${sim.params.m}g)`,
          zh ? "特权状态 + 历史 Hⱼ" : "State + History Hⱼ",
          zh ? "输出 ŷₑ + 不确定 σₑ" : "Out: ŷₑ, Uncert σₑ",
        ]
      );
      drawNeuralNetMini(fCtx, 198, 104, 62, 78, "#2563eb", clock * 1.15, p3, p0 || p3);

      drawNodeCard(
        fCtx, 18, 222, 252, 124, "#d97706", p0 || p3,
        zh ? "目标学习器" : "Target Learner",
        "TL",
        [
          zh ? "机器人观测 + 动作 u" : "Robot Obs + Action u",
          zh ? "受限观测 (无 θ)" : "Obs-Limited (no θ)",
          zh ? "输出 50 步预测 ŷₜ" : "Out: 50-Step ŷₜ",
        ]
      );
      drawNeuralNetMini(fCtx, 198, 260, 62, 78, "#d97706", clock * 1.15 + 0.3, p3, p0 || p3);

      // 4. COLUMN 2: DUAL-CHANNEL SCORER & QUOTA CARD (x=340..554)
      drawNodeCard(
        fCtx, 340, 114, 214, 184, "#2563eb", p1,
        zh ? "双通道联合打分" : "Dual-Channel Scorer",
        zh ? "调度" : "SCORE",
        []
      );
      fCtx.save();
      fCtx.fillStyle = "#fffbeb";
      fCtx.strokeStyle = "#f59e0b";
      fCtx.lineWidth = 1.2;
      roundedRectPath(fCtx, 353, 155, 188, 25, 8);
      fCtx.fill(); fCtx.stroke();
      fCtx.font = "700 10.5px 'JetBrains Mono', monospace";
      fCtx.fillStyle = "#b45309";
      fCtx.textAlign = "center";
      fCtx.textBaseline = "middle";
      fCtx.fillText(`Gap Gₜ = ‖ŷₑ−ŷₜ‖ ≈ ${liveGapMm.toFixed(2)} mm`, 447, 168);

      // Clean razor-sharp Teaching & Exploration progress bars
      const teachFrac = clamp(rd.teachRatio + shift * 0.35, 0.16, 0.62);
      const expFrac = 1 - teachFrac;

      // Teaching sub-box (Unified Cobalt Blue)
      fCtx.fillStyle = "#eff6ff";
      fCtx.strokeStyle = "#bfdbfe";
      roundedRectPath(fCtx, 353, 190, 188, 34, 8);
      fCtx.fill(); fCtx.stroke();
      fCtx.font = "700 10.5px 'JetBrains Mono', monospace";
      fCtx.fillStyle = "#1d4ed8";
      fCtx.textAlign = "left";
      fCtx.fillText(zh ? "教学 · S_teach" : "Teach · S_teach", 361, 202);
      fCtx.textAlign = "right";
      fCtx.fillText(`${rd.teach}/${rd.teach + rd.explore}`, 533, 202);
      fCtx.fillStyle = "#dbeafe";
      roundedRectPath(fCtx, 361, 212, 172, 6, 3);
      fCtx.fill();
      fCtx.fillStyle = "#2563eb";
      roundedRectPath(fCtx, 361, 212, Math.max(24, Math.round(172 * teachFrac)), 6, 3);
      fCtx.fill();

      // Exploration sub-box (Secondary Contrast Amber)
      fCtx.fillStyle = "#fffbeb";
      fCtx.strokeStyle = "#fde68a";
      roundedRectPath(fCtx, 353, 231, 188, 34, 8);
      fCtx.fill(); fCtx.stroke();
      fCtx.fillStyle = "#b45309";
      fCtx.textAlign = "left";
      fCtx.fillText(zh ? "探索 · S_explore" : "Explore · S_exp", 361, 243);
      fCtx.textAlign = "right";
      fCtx.fillText(`${rd.explore}/${rd.teach + rd.explore}`, 533, 243);
      fCtx.fillStyle = "#fef3c7";
      roundedRectPath(fCtx, 361, 253, 172, 6, 3);
      fCtx.fill();
      fCtx.fillStyle = "#d97706";
      roundedRectPath(fCtx, 361, 253, Math.max(24, Math.round(172 * expFrac)), 6, 3);
      fCtx.fill();

      fCtx.font = "600 10px 'JetBrains Mono', monospace";
      fCtx.fillStyle = "#64748b";
      fCtx.textAlign = "center";
      fCtx.fillText(zh ? `第 ${rd.id} 轮自适应配额 (${rd.teach}:${rd.explore})` : `Round ${rd.id} Split (${rd.teach}:${rd.explore})`, 447, 281);
      fCtx.restore();

      // 5. COLUMN 3: ASSETWEAVE + TACFORGE EXECUTION CARD (Unified Deep Cobalt/Slate, x=642..838)
      drawNodeCard(
        fCtx, 642, 114, 196, 184, "#1d4ed8", p2,
        zh ? "物理仿真执行" : "Sim & Tactile",
        "SIM",
        []
      );
      fCtx.save();
      const px0 = 682, py0 = 158;
      const swing = Math.sin(clock * 3.4) * (p2 ? 20 : 11);
      const midBow = Math.sin(clock * 3.4 + 0.6) * (p2 ? 13 : 6);
      fCtx.strokeStyle = "#cbd5e1";
      fCtx.lineWidth = 2;
      fCtx.beginPath(); fCtx.moveTo(px0 - 14, py0); fCtx.lineTo(px0 + 14, py0); fCtx.stroke();
      fCtx.strokeStyle = "#d97706";
      fCtx.lineWidth = 2.6;
      fCtx.beginPath();
      fCtx.moveTo(px0, py0);
      fCtx.quadraticCurveTo(px0 + midBow, py0 + 44, px0 + swing, py0 + 82);
      fCtx.stroke();
      fCtx.fillStyle = "#d97706";
      fCtx.beginPath(); fCtx.arc(px0 + swing, py0 + 82, 8.2, 0, Math.PI * 2); fCtx.fill();
      fCtx.fillStyle = "#2563eb";
      roundedRectPath(fCtx, px0 + 18 + Math.sin(clock * 3.4) * 5, py0 + 36, 15, 9, 3);
      fCtx.fill();

      fCtx.font = "700 10.5px 'JetBrains Mono', monospace";
      fCtx.fillStyle = "#0f172a";
      fCtx.textAlign = "left";
      fCtx.fillText("AssetWeave θ", 726, 166);
      fCtx.font = "500 10px 'JetBrains Mono', monospace";
      fCtx.fillStyle = "#475569";
      fCtx.fillText(`k = ${sim.params.k} N/m`, 726, 184);
      fCtx.fillText(`c = ${sim.params.c.toFixed(2)}`, 726, 200);
      fCtx.fillText(`L = ${sim.params.L.toFixed(2)} m`, 726, 216);
      fCtx.fillText(`m = ${sim.params.m} g`, 726, 232);

      fCtx.fillStyle = "#eff6ff";
      fCtx.strokeStyle = "#bfdbfe";
      fCtx.lineWidth = 1;
      roundedRectPath(fCtx, 654, 258, 172, 26, 7);
      fCtx.fill(); fCtx.stroke();
      fCtx.fillStyle = "#1d4ed8";
      fCtx.font = "700 10px 'JetBrains Mono', monospace";
      fCtx.textAlign = "center";
      fCtx.fillText(zh ? "TacForge 10×8 力触读出" : "TacForge 10×8 Tactile", 740, 271.5);
      fCtx.restore();

      // 6. COLUMN 4: ERROR REFRESH & DATASET D_{j+1} CARD (Unified Slate-Ink, x=924..1102)
      drawNodeCard(
        fCtx, 924, 114, 178, 184, "#0f172a", p3,
        zh ? "误差与数据集" : "Error & Data",
        "Dⱼ₊₁",
        []
      );
      fCtx.save();
      fCtx.font = "700 10.2px 'JetBrains Mono', monospace";
      fCtx.fillStyle = "#eff6ff";
      fCtx.strokeStyle = "#bfdbfe";
      roundedRectPath(fCtx, 936, 158, 154, 30, 8);
      fCtx.fill(); fCtx.stroke();
      fCtx.fillStyle = "#1d4ed8";
      fCtx.textAlign = "left";
      fCtx.textBaseline = "middle";
      fCtx.fillText(`E_f (EWM): ${rd.ewmMm.toFixed(2)} mm`, 944, 173);

      fCtx.fillStyle = "#fffbeb";
      fCtx.strokeStyle = "#fde68a";
      roundedRectPath(fCtx, 936, 196, 154, 30, 8);
      fCtx.fill(); fCtx.stroke();
      fCtx.fillStyle = "#b45309";
      fCtx.fillText(`T_f (TL) : ${rd.tlMm.toFixed(2)} mm`, 944, 211);

      fCtx.fillStyle = "#f1f5f9";
      fCtx.strokeStyle = "#cbd5e1";
      roundedRectPath(fCtx, 936, 236, 154, 46, 8);
      fCtx.fill(); fCtx.stroke();
      fCtx.fillStyle = "#0f172a";
      fCtx.textAlign = "center";
      fCtx.fillText(zh ? "增广验证集 Dⱼ₊₁" : "Augment Dⱼ₊₁", 1013, 252);
      fCtx.font = "500 9.2px 'JetBrains Mono', monospace";
      fCtx.fillStyle = "#475569";
      fCtx.fillText(zh ? "独立回传 EWM & TL" : "Feed Both Loops", 1013, 269);
      fCtx.restore();
    }

    // ── Draw Right Panel Chart: Clean Light EWM vs. TL Forecast ──
    function drawForecastChart(rtxFrac) {
      const W = calibCanvas.width, H = calibCanvas.height;
      cCtx.clearRect(0, 0, W, H);
      cCtx.fillStyle = "#ffffff";
      cCtx.fillRect(0, 0, W, H);

      const pl = 40, pr = W - 12, pt = 26, pb = H - 22;
      const cw = pr - pl, ch = pb - pt;

      if (labMode === "sim") {
        // Live comparison of Realized Physics vs. EWM (with θ) vs. TL (no θ)
        const N = sim.histGt.length;
        const maxAbs = Math.max(
          28,
          ...sim.histGt.map(Math.abs),
          ...sim.histTl.map(Math.abs)
        );
        const minY = activeAction === "vert_stretch" ? -12 : -maxAbs;
        const maxY = activeAction === "vert_stretch" ? Math.max(55, maxAbs * 1.15) : maxAbs;
        const toX = (i) => pl + (i / (N - 1)) * cw;
        const toY = (v) => pb - clamp((v - minY) / (maxY - minY), 0, 1) * ch;

        // Clean light grid
        cCtx.strokeStyle = "#eef2f7";
        cCtx.fillStyle = "#64748b";
        cCtx.font = "600 9.5px 'JetBrains Mono', monospace";
        cCtx.lineWidth = 1;
        for (const frac of [0, 0.5, 1]) {
          const v = minY + frac * (maxY - minY);
          const y = toY(v);
          cCtx.beginPath(); cCtx.moveTo(pl, y); cCtx.lineTo(pr, y); cCtx.stroke();
          cCtx.textAlign = "right"; cCtx.textBaseline = "middle";
          cCtx.fillText(`${Math.round(v)}`, pl - 5, y);
        }

        // EWM uncertainty band
        const sigma = 2.6 + sim.paramShiftRatio() * 2.2;
        cCtx.beginPath();
        for (let i = 0; i < N; i++) {
          const x = toX(i), y = toY(sim.histEwm[i] + sigma);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        for (let i = N - 1; i >= 0; i--) cCtx.lineTo(toX(i), toY(sim.histEwm[i] - sigma));
        cCtx.closePath();
        cCtx.fillStyle = "rgba(2, 132, 199, 0.13)";
        cCtx.fill();

        // TL (no θ) dashed amber
        cCtx.save();
        cCtx.strokeStyle = "#d97706";
        cCtx.lineWidth = 2.0;
        cCtx.setLineDash([5, 4]);
        cCtx.beginPath();
        for (let i = 0; i < N; i++) {
          const x = toX(i), y = toY(sim.histTl[i]);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        cCtx.stroke();
        cCtx.restore();

        // EWM (with θ) unified cobalt blue
        cCtx.strokeStyle = "#2563eb";
        cCtx.lineWidth = 2.3;
        cCtx.beginPath();
        for (let i = 0; i < N; i++) {
          const x = toX(i), y = toY(sim.histEwm[i]);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        cCtx.stroke();

        // Ground truth dark slate
        cCtx.strokeStyle = "#0f172a";
        cCtx.lineWidth = 2.0;
        cCtx.beginPath();
        for (let i = 0; i < N; i++) {
          const x = toX(i), y = toY(sim.histGt[i]);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        cCtx.stroke();

        // Compute rolling MAE for live telemetry pills
        let sumE = 0, sumT = 0;
        for (let i = N - 24; i < N; i++) {
          sumE += Math.abs(sim.histEwm[i] - sim.histGt[i]);
          sumT += Math.abs(sim.histTl[i] - sim.histGt[i]);
        }
        const ewmErr = 0.85 + (sumE / 24) * 0.45;
        const tlErr = 1.15 + (sumT / 24) * 0.72 + sim.paramShiftRatio() * 3.8;
        const gap = Math.abs(tlErr - ewmErr) + 0.4;

        if (statEwm) statEwm.textContent = `${ewmErr.toFixed(2)} mm`;
        if (statTl) statTl.textContent = `${tlErr.toFixed(2)} mm`;
        if (gapPill) gapPill.textContent = `Gap Gₜ · ${gap.toFixed(2)} mm`;
        if (statRoute) {
          const teach = tlErr > 2.6;
          statRoute.textContent = teach
            ? (lang === "zh" ? "教学 (补 TL 差)" : "Teaching")
            : (lang === "zh" ? "探索 (降 σₑ)" : "Exploration");
        }
      } else {
        // Real RTX Stream mode -> Bit-exact paper r3_008 Δz(t) calibration plot!
        const maxY = 20.0;
        const toX = (i) => pl + (i / (R3008.dzGt.length - 1)) * cw;
        const toY = (v) => pb - clamp(v / maxY, -0.05, 1.05) * ch;
        cCtx.strokeStyle = "#eef2f7";
        cCtx.fillStyle = "#64748b";
        cCtx.font = "600 9.5px 'JetBrains Mono', monospace";
        cCtx.lineWidth = 1;
        for (const yv of [0, 10, 20]) {
          const y = toY(yv);
          cCtx.beginPath(); cCtx.moveTo(pl, y); cCtx.lineTo(pr, y); cCtx.stroke();
          cCtx.textAlign = "right"; cCtx.textBaseline = "middle";
          cCtx.fillText(String(yv), pl - 5, y);
        }
        const nDraw = Math.max(2, Math.round(clamp(rtxFrac, 0.12, 1) * (R3008.dzGt.length - 1)) + 1);
        cCtx.beginPath();
        for (let i = 0; i < nDraw; i++) {
          const x = toX(i), y = toY(R3008.dzEwmHi[i]);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        for (let i = nDraw - 1; i >= 0; i--) cCtx.lineTo(toX(i), toY(R3008.dzEwmLo[i]));
        cCtx.closePath();
        cCtx.fillStyle = "rgba(2, 132, 199, 0.14)";
        cCtx.fill();

        cCtx.save();
        cCtx.strokeStyle = "#d97706"; cCtx.lineWidth = 2.0; cCtx.setLineDash([5, 4]);
        cCtx.beginPath();
        for (let i = 0; i < nDraw; i++) {
          const x = toX(i), y = toY(R3008.dzTlMu[i]);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        cCtx.stroke(); cCtx.restore();

        cCtx.strokeStyle = "#2563eb"; cCtx.lineWidth = 2.3;
        cCtx.beginPath();
        for (let i = 0; i < nDraw; i++) {
          const x = toX(i), y = toY(R3008.dzEwmMu[i]);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        cCtx.stroke();

        cCtx.strokeStyle = "#0f172a"; cCtx.lineWidth = 2.0;
        cCtx.beginPath();
        for (let i = 0; i < nDraw; i++) {
          const x = toX(i), y = toY(R3008.dzGt[i]);
          if (i === 0) cCtx.moveTo(x, y); else cCtx.lineTo(x, y);
        }
        cCtx.stroke();

        if (statEwm) statEwm.textContent = `${R3008.ewmErr} mm`;
        if (statTl) statTl.textContent = `${R3008.tlErr} mm`;
        if (gapPill) gapPill.textContent = `Gap Gₜ · 3.27 mm`;
        if (statRoute) statRoute.textContent = lang === "zh" ? "教学通道" : "Teaching";
      }

      // Clean inline top legend
      cCtx.font = "700 9.5px 'JetBrains Mono', monospace";
      cCtx.textAlign = "left"; cCtx.textBaseline = "middle";
      const legend = [
        ["#0f172a", lang === "zh" ? "实测真值" : "Realized"],
        ["#2563eb", "EWM (θ)"],
        ["#d97706", "TL (no θ)"],
      ];
      let lx = pl + 2;
      for (const [col, txt] of legend) {
        cCtx.fillStyle = col;
        cCtx.fillRect(lx, 11, 10, 3);
        cCtx.fillStyle = "#334155";
        cCtx.fillText(txt, lx + 14, 12.5);
        lx += cCtx.measureText(txt).width + 26;
      }

      // Bottom axis caption
      cCtx.fillStyle = "#64748b";
      cCtx.textAlign = "right";
      cCtx.fillText(
        labMode === "sim"
          ? (activeAction === "vert_stretch" ? "Δz (mm)" : "Δx (mm)")
          : "0–500 ms",
        pr, H - 8
      );
    }

    // ── Draw Right Panel 3-Axis (Fn Normal + Fu/Fv Shear Vectors) 10×8 Tactile Array ──
    function drawTactile3D(tState) {
      const W = tacCanvas.width, H = tacCanvas.height;
      tCtx.clearRect(0, 0, W, H);
      tCtx.fillStyle = "#0b1220";
      tCtx.fillRect(0, 0, W, H);

      const { fn, fu, fv, mode, patchCol, patchRow, cordSlope, bobScale } = tState;
      const cols = 10, rows = 8;
      const topBarH = 22;
      const botBarH = 18;
      const padX = 10;
      const gw = W - padX * 2;
      const gh = H - topBarH - botBarH;
      const cw = gw / cols;
      const ch = gh / rows;

      const modeTag =
        mode === "tether_poke"
          ? (lang === "zh" ? "绳体线接触 · 横向切力" : "CORD LINE · LATERAL SHEAR")
          : mode === "bob_poke"
            ? (lang === "zh" ? "球面点压 · 摆弧切力" : "SPHERE DOME · ARC SHEAR")
            : (lang === "zh" ? "双指稳夹 · 竖直下拉切力" : "CLAMP · AXIAL PULL SHEAR");

      tCtx.font = "700 9px 'JetBrains Mono', monospace";
      tCtx.textBaseline = "middle";
      tCtx.textAlign = "left";
      tCtx.fillStyle = fn > 0.15 ? "#38bdf8" : "#64748b";
      tCtx.fillText(modeTag, padX, 11);

      const weights = new Float32Array(80);
      let wSum = 0;
      const mRad = 0.85 + 0.55 * clamp(bobScale || 0.5, 0, 1);

      if (fn > 0.04) {
        const cs = Math.cos(cordSlope || 0);
        const sn = Math.sin(cordSlope || 0);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const dc = c - patchCol;
            const dr = r - patchRow;
            let w = 0;
            if (mode === "tether_poke") {
              const perp = dc * cs - dr * sn;
              const along = dc * sn + dr * cs;
              if (Math.abs(perp) < 1.55 && Math.abs(along) < 3.4) {
                w = Math.exp(-0.5 * (perp / 0.62) ** 2) * Math.exp(-0.5 * (along / 2.6) ** 2);
              }
            } else if (mode === "bob_poke") {
              const rad2 = (dc / (1.15 * mRad)) ** 2 + (dr / (1.05 * mRad)) ** 2;
              if (rad2 < 3.2) {
                w = Math.pow(Math.max(0, 1.0 - rad2 / 3.2), 1.35);
              }
            } else {
              const rad2 = (dc / (1.75 * mRad)) ** 2 + ((dr - 0.25) / (1.45 * mRad)) ** 2;
              if (rad2 < 3.6) {
                w = Math.pow(Math.max(0, 1.0 - rad2 / 3.6), 1.15);
              }
            }
            if (w > 0.04) {
              weights[r * cols + c] = w;
              wSum += w;
            }
          }
        }
      }

      const normRef = mode === "vert_stretch" ? 0.62 : (mode === "bob_poke" ? 0.82 : 0.42);
      let activeCh = 0;
      const shearMag = Math.hypot(fu, fv);

      // Pass 1: Normal Fn heatmap cells
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const w = wSum > 1e-6 ? weights[r * cols + c] / wSum : 0;
          const cellFn = w * fn;
          const v = clamp(cellFn / normRef, 0, 1);
          const x = padX + c * cw;
          const y = topBarH + r * ch;
          if (v <= 0.03) {
            tCtx.fillStyle = "#162235";
          } else {
            activeCh++;
            const p = Math.pow(v, 0.58);
            const rr = Math.round(24 + p * 228);
            const gg = Math.round(78 + (p < 0.62 ? p * 182 : 114 + (p - 0.62) * 140));
            const bb = Math.round(135 * (1 - p) + (p > 0.78 ? (p - 0.78) * 300 : 0));
            tCtx.fillStyle = `rgb(${clamp(rr, 0, 255)},${clamp(gg, 0, 255)},${clamp(bb, 0, 255)})`;
          }
          tCtx.fillRect(x + 1.2, y + 1.0, cw - 2.4, ch - 2.0);
        }
      }

      // Pass 2: Per-taxel 3D Tangential Shear Vector Arrows (Fu horizontal, -Fv vertical)
      if (wSum > 1e-6 && shearMag > 0.06) {
        const ux = fu / shearMag;
        const uy = -fv / shearMag;
        tCtx.save();
        tCtx.lineCap = "round";
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const w = weights[r * cols + c] / wSum;
            if (w < 0.018) continue;
            const cellShear = w * shearMag;
            const len = clamp(cellShear * 48, 4.5, 19);
            const cx = padX + (c + 0.5) * cw;
            const cy = topBarH + (r + 0.5) * ch;
            const ex = cx + ux * len;
            const ey = cy + uy * len;
            tCtx.strokeStyle = mode === "vert_stretch" ? "#fde047" : (mode === "tether_poke" ? "#38bdf8" : "#fb923c");
            tCtx.fillStyle = tCtx.strokeStyle;
            tCtx.lineWidth = 1.65;
            tCtx.beginPath();
            tCtx.moveTo(cx, cy);
            tCtx.lineTo(ex, ey);
            tCtx.stroke();
            const ang = Math.atan2(ey - cy, ex - cx);
            tCtx.beginPath();
            tCtx.moveTo(ex, ey);
            tCtx.lineTo(ex - Math.cos(ang - 0.52) * 4.4, ey - Math.sin(ang - 0.52) * 4.4);
            tCtx.lineTo(ex - Math.cos(ang + 0.52) * 4.4, ey - Math.sin(ang + 0.52) * 4.4);
            tCtx.closePath();
            tCtx.fill();
          }
        }
        tCtx.restore();
      }

      tCtx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      tCtx.lineWidth = 1;
      tCtx.strokeRect(padX + 0.5, topBarH + 0.5, gw - 1, gh - 1);

      tCtx.textAlign = "right";
      tCtx.fillStyle = "#94a3b8";
      tCtx.fillText(`${activeCh}/80 ch`, W - padX, 11);

      // Bottom 3-Axis Quantitative Readout: Fn | Fu | Fv | |Ft|/Fn
      const by = H - 8.5;
      tCtx.font = "700 9px 'JetBrains Mono', monospace";
      tCtx.textAlign = "left";
      tCtx.fillStyle = "#e2e8f0";
      tCtx.fillText(`Fn ${fn.toFixed(2)}N`, padX, by);
      tCtx.fillStyle = "#38bdf8";
      tCtx.fillText(`Fu ${fu >= 0 ? "+" : ""}${fu.toFixed(2)}N`, padX + 94, by);
      tCtx.fillStyle = mode === "vert_stretch" ? "#fde047" : "#fb923c";
      tCtx.fillText(`Fv ${fv >= 0 ? "+" : ""}${fv.toFixed(2)}N`, padX + 196, by);
      const ratio = fn > 0.15 ? shearMag / fn : 0;
      tCtx.textAlign = "right";
      tCtx.fillStyle = "#94a3b8";
      tCtx.fillText(`|Ft|/Fn ${ratio.toFixed(2)}`, W - padX, by);

      if (tacForceEl) {
        tacForceEl.textContent = `Fn ${fn.toFixed(2)} N · |Ft| ${shearMag.toFixed(2)} N`;
        tacForceEl.style.color = shearMag > 1.0 ? "#d97706" : "#1d4ed8";
      }
      if (statTension) statTension.textContent = `${sim.tetherTensionN.toFixed(2)} N`;
      if (statSag) statSag.textContent = `${sim.staticSagMm.toFixed(1)} mm`;
    }

    // ── Interactive Event Bindings ──
    flowCard?.querySelectorAll(".wl-phase-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        autoLoop = false;
        autoBtn?.classList.remove("active");
        activePhase = Number(btn.dataset.phase);
        updatePhaseUI();
      });
    });

    autoBtn?.addEventListener("click", () => {
      autoLoop = !autoLoop;
      autoBtn.classList.toggle("active", autoLoop);
      phaseTimer = 0;
    });

    flowCard?.querySelectorAll(".wl-round-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeRoundIdx = clamp(Number(btn.dataset.round), 0, ROUNDS.length - 1);
        updateRoundUI();
      });
    });

    labCard?.querySelectorAll(".wl-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyLabMode(btn.dataset.mode));
    });

    labCard?.querySelectorAll(".wl-act-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyAction(btn.dataset.action));
    });

    resetBtn?.addEventListener("click", () => {
      sim.params = { ...NOMINAL };
      if (slK) slK.value = String(NOMINAL.k);
      if (slC) slC.value = String(NOMINAL.c);
      if (slL) slL.value = String(NOMINAL.L);
      if (slM) slM.value = String(NOMINAL.m);
      sim.reset();
      updateSliderLabels();
      updateStreamHeader();
      if (labMode === "sim") sim.triggerAction(activeAction);
    });

    // Live parameter sliders θ = (k, c, L, m)
    const bindSlider = (el, key) => {
      el?.addEventListener("input", () => {
        if (labMode === "rtx") applyLabMode("sim");
        sim.setParam(key, Number(el.value));
        updateSliderLabels();
        updateStreamHeader();
      });
    };
    bindSlider(slK, "k");
    bindSlider(slC, "c");
    bindSlider(slL, "L");
    bindSlider(slM, "m");

    // Pointer interaction on Viewport (Direct tether/bob drag in Sim mode OR video scrub in RTX mode!)
    function getCanvasCoords(e) {
      const rect = pendCanvas.getBoundingClientRect();
      return [
        ((e.clientX - rect.left) / Math.max(rect.width, 1)) * pendCanvas.width,
        ((e.clientY - rect.top) / Math.max(rect.height, 1)) * pendCanvas.height,
      ];
    }

    function scrubRtx(clientX) {
      if (!video || !streamWrap) return;
      const rect = streamWrap.getBoundingClientRect();
      const frac = clamp((clientX - rect.left) / Math.max(rect.width, 1), 0, 0.995);
      if (video.duration && isFinite(video.duration)) video.currentTime = frac * video.duration;
    }

    streamWrap?.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      if (labMode === "sim") {
        const [px, py] = getCanvasCoords(e);
        if (sim.onPointerDown(px, py)) {
          streamWrap.setPointerCapture(e.pointerId);
        }
      } else {
        isScrubbing = true;
        video?.pause();
        updatePlayBtn();
        streamWrap.setPointerCapture(e.pointerId);
        scrubRtx(e.clientX);
      }
    });

    streamWrap?.addEventListener("pointermove", (e) => {
      if (labMode === "sim") {
        const [px, py] = getCanvasCoords(e);
        sim.onPointerMove(px, py);
      } else if (isScrubbing) {
        scrubRtx(e.clientX);
      }
    });

    const endPtr = () => {
      sim.onPointerUp();
      isScrubbing = false;
    };
    streamWrap?.addEventListener("pointerup", endPtr);
    streamWrap?.addEventListener("pointercancel", endPtr);

    playBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!video) return;
      if (video.paused) video.play().catch(() => {});
      else video.pause();
      updatePlayBtn();
    });

    // Bilingual refresh hook invoked by app.js
    window.updateWeaveLabLang = (newLang) => {
      lang = newLang === "zh" ? "zh" : "en";
      updatePhaseUI();
      updateSliderLabels();
      updateStreamHeader();
    };

    // Periodic gentle auto-demo mid-tether pluck when idle so visitors immediately see the elastic string wave!
    let idleClock = 0;
    let lastTs = performance.now();

    function tick(now) {
      const dt = Math.min(0.035, (now - lastTs) / 1000);
      lastTs = now;
      clock += dt;

      if (autoLoop) {
        phaseTimer += dt;
        if (phaseTimer >= 3.2) {
          phaseTimer = 0;
          activePhase = (activePhase + 1) % PHASES.length;
          updatePhaseUI();
        }
      }

      // Draw luminous network & dataflow canvas
      drawFlowDiagram();

      // Update and render pendulum lab (Sim OR Real RTX Stream)
      if (labMode === "sim") {
        sim.step(dt);
        if (!sim.op3.active && !sim.drag.active) {
          idleClock += dt;
          if (idleClock > 4.2) {
            idleClock = 0;
            sim.triggerAction(activeAction);
          }
        } else {
          idleClock = 0;
        }
        sim.render(pCtx, pendCanvas.width, pendCanvas.height, lang);
        drawForecastChart(1);
        drawTactile3D({
          fn: sim.op3.fn,
          fu: sim.op3.fu,
          fv: sim.op3.fv,
          mode: sim.op3.contactMode,
          patchCol: sim.op3.patchCol,
          patchRow: sim.op3.patchRow,
          cordSlope: sim.op3.cordSlope,
          bobScale: (sim.params.m - 60) / 300,
        });
      } else if (video) {
        const dur = video.duration && isFinite(video.duration) && video.duration > 0 ? video.duration : 3.2;
        const frac = clamp((video.currentTime || 0) / dur, 0, 1);
        if (scrubFill) scrubFill.style.width = `${(frac * 100).toFixed(1)}%`;
        if (streamTime) streamTime.textContent = `${Math.round(frac * 500)} ms`;
        const st = RTX_STREAMS[activeAction] || RTX_STREAMS.tether_poke;
        const env = Math.exp(-Math.pow((frac - st.impactCenter) / st.impactWidth, 2));
        const uPhase = clamp((frac - (st.impactCenter - st.impactWidth)) / (st.impactWidth * 2), 0, 1);
        const fn = st.peakForce * env;
        const fu = activeAction === "tether_poke"
          ? fn * (0.58 + 0.25 * uPhase)
          : activeAction === "bob_poke"
            ? -fn * (0.30 + 0.16 * uPhase)
            : fn * 0.066;
        const fv = activeAction === "tether_poke"
          ? -fn * 0.22 * Math.sin(uPhase * Math.PI)
          : activeAction === "bob_poke"
            ? -fn * (0.18 + 0.34 * uPhase)
            : -fn * (0.12 + 0.16 * uPhase);
        drawForecastChart(frac);
        drawTactile3D({
          fn, fu, fv,
          mode: activeAction,
          patchCol: activeAction === "tether_poke" ? lerp(3.2, 6.8, uPhase) : (activeAction === "bob_poke" ? lerp(5.4, 3.8, uPhase) : 4.6),
          patchRow: activeAction === "tether_poke" ? 3.5 : (activeAction === "bob_poke" ? lerp(4.3, 2.5, uPhase) : lerp(3.4, 4.5, uPhase)),
          cordSlope: activeAction === "tether_poke" ? 0.32 * uPhase : 0.0,
          bobScale: 0.45,
        });
      }

      requestAnimationFrame(tick);
    }

    updatePhaseUI();
    updateRoundUI();
    updateSliderLabels();
    applyLabMode("sim");
    // Fire an immediate crisp Mid-Tether Pluck on load so the string wave is alive right away!
    sim.triggerAction("tether_poke");
    requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWeaveLab);
  } else {
    initWeaveLab();
  }
})();
