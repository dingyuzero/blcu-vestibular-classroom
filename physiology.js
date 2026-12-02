"use strict";
(() => {
  const C = {
    ink: "#172b3a",
    muted: "#526a79",
    grid: "#dce7ed",
    teal: "#0e7490",
    purple: "#6d5ce7",
    orange: "#d97706",
    pale: "#eef7fa",
  };
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const f = (v, digits = 1) =>
    (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : Number(v))
      .toFixed(digits)
      .replace(/\.0$/, "");
  const rad = (d) => (d * Math.PI) / 180;
  const T = (x, y, text, color = C.ink, size = 22, anchor = "start") =>
    `<text x="${f(x, 3)}" y="${f(y, 3)}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${esc(text)}</text>`;
  const line = (x1, y1, x2, y2, color = C.grid, width = 2, dash = "") =>
    `<line x1="${f(x1, 3)}" y1="${f(y1, 3)}" x2="${f(x2, 3)}" y2="${f(y2, 3)}" stroke="${color}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
  const circle = (x, y, r, fill, stroke = "none", width = 2) =>
    `<circle cx="${f(x, 3)}" cy="${f(y, 3)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const rect = (x, y, w, h, fill, stroke = "none") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}"/>`;
  const path = (points, color, width = 3) =>
    `<polyline points="${points.map((p) => p.map((v) => f(v, 3)).join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const arrow = (x1, y1, x2, y2, color = C.teal, width = 4) => {
    const a = Math.atan2(y2 - y1, x2 - x1),
      len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 0.1) return circle(x1, y1, 4, color);
    return (
      line(x1, y1, x2, y2, color, width) +
      `<path d="M ${x2 - 12 * Math.cos(a - 0.5)} ${y2 - 12 * Math.sin(a - 0.5)} L ${x2} ${y2} L ${x2 - 12 * Math.cos(a + 0.5)} ${y2 - 12 * Math.sin(a + 0.5)}" fill="none" stroke="${color}" stroke-width="${width}"/>`
    );
  };
  const arcArrow = (cx, cy, radius, from, to, color, width = 4) => {
    const points = Array.from({ length: 25 }, (_, i) => {
      const a = rad(from + ((to - from) * i) / 24);
      return [cx + radius * Math.sin(a), cy - radius * Math.cos(a)];
    });
    if (Math.abs(to - from) < 0.05) return circle(...points[0], 4, color);
    return (
      path(points, color, width) +
      arrow(...points[23], ...points[24], color, width)
    );
  };
  const svg = (name, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 460" role="img" aria-label="${esc(name)}"><title>${esc(name)}</title><rect width="900" height="460" fill="#fff"/>${body}</svg>`;
  const range = (id, label, value, min, max, step = 1, unit = "") => ({
    id,
    label,
    value,
    min,
    max,
    step,
    type: "range",
    unit,
  });
  const select = (id, label, value, options) => ({
    id,
    label,
    value,
    type: "select",
    options: options.map(([value, label]) => ({ value, label })),
  });
  const src = {
    anatomy: {
      title: "Purves 等：The Vestibular Labyrinth",
      url: "https://www.ncbi.nlm.nih.gov/books/NBK11130/",
    },
    pathways: {
      title: "Purves 等：Central Vestibular Pathways",
      url: "https://www.ncbi.nlm.nih.gov/books/NBK10987/",
    },
    canal: {
      title: "NCBI Bookshelf：Neuroanatomy, Vestibulo-ocular Reflex",
      url: "https://www.ncbi.nlm.nih.gov/books/NBK545297/",
    },
    otolith: {
      title: "Angelaki 等（1999）：Computation of Inertial Motion",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6782388/",
    },
    reweight: {
      title:
        "Peterka（2002）：Sensorimotor integration in human postural control",
      url: "https://pubmed.ncbi.nlm.nih.gov/12205132/",
    },
    nystagmus: {
      title: "Bárány Society（2019）：眼震与眼震样运动分类共识",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9249296/",
    },
  };

  function canalModel(s) {
    const speed = Number(s.speed),
      leftGain = Number(s.left) / 100;
    const left = (60 + (40 * speed) / 90) * leftGain,
      right = 60 - (40 * speed) / 90;
    return { speed, left, right, difference: left - right };
  }
  function otolithModel(s) {
    const angle = Number(s.angle),
      tilt = s.mode === "tilt" ? angle : 0;
    const ax = s.mode === "translation" ? -9.81 * Math.sin(rad(angle)) : 0;
    const gx = 9.81 * Math.sin(rad(tilt)),
      gz = 9.81 * Math.cos(rad(tilt));
    return { angle, tilt, ax, gx, gz, netX: gx - ax, netZ: gz };
  }
  function vorModel(s, phase = Number(s.phase)) {
    const gain = Number(s.gain),
      a = Number(s.amplitude),
      delay = Number(s.delay),
      omega = Math.PI;
    const head = a * Math.sin(rad(phase)),
      eye = -gain * a * Math.sin(rad(phase - delay));
    return {
      head,
      eye,
      gaze: head + eye,
      slip:
        omega *
        a *
        (Math.cos(rad(phase)) - gain * Math.cos(rad(phase - delay))),
      gain,
      delay,
    };
  }
  function sensoryModel(s) {
    const reliability = [
      s.vision === "closed" ? 0 : Number(s.visual),
      Number(s.proprio),
      Number(s.vestibular),
    ];
    const total = reliability.reduce((a, b) => a + b, 0);
    const weights = reliability.map((r) => (total ? r / total : 0));
    const readings = [Number(s.scene), 0, 0];
    return {
      reliability,
      total,
      weights,
      readings,
      estimate: total
        ? weights.reduce((a, w, i) => a + w * readings[i], 0)
        : null,
    };
  }
  function nystagmusModel(s, phase = Number(s.phase) / 100) {
    const direction = s.direction === "right" ? 1 : -1,
      amplitude = Number(s.amplitude),
      speed = Number(s.speed);
    const slowFraction = 0.88,
      p = Math.max(0, Math.min(1, phase));
    const position =
      direction *
      (p <= slowFraction
        ? amplitude - (2 * amplitude * p) / slowFraction
        : -amplitude +
          (2 * amplitude * (p - slowFraction)) / (1 - slowFraction));
    const slowTime = (2 * amplitude) / speed,
      period = slowTime / slowFraction;
    return {
      direction,
      amplitude,
      speed,
      position,
      period,
      phase: p <= slowFraction ? "慢相" : "快相",
      velocity:
        p <= slowFraction
          ? -direction * speed
          : (direction * speed * slowFraction) / (1 - slowFraction),
    };
  }
  function nystagmusTrace(s, seconds = 8) {
    const m = nystagmusModel(s),
      segments = [];
    for (let cycle = 0; cycle * m.period < seconds; cycle++) {
      for (const [phase, p0, p1, a0, a1] of [
        [
          "慢相",
          0,
          0.88,
          m.direction * m.amplitude,
          -m.direction * m.amplitude,
        ],
        [
          "快相",
          0.88,
          1,
          -m.direction * m.amplitude,
          m.direction * m.amplitude,
        ],
      ]) {
        const t0 = (cycle + p0) * m.period,
          fullEnd = (cycle + p1) * m.period;
        if (t0 >= seconds) continue;
        const t1 = Math.min(fullEnd, seconds),
          end = a0 + ((t1 - t0) / (fullEnd - t0)) * (a1 - a0);
        segments.push({ phase, t0, t1, a0, a1: end });
      }
    }
    return segments;
  }

  const lessons = [
    {
      id: "anatomy",
      chapter: "foundations",
      title: "内耳的传感器分工",
      question: "转头、乘电梯和听声音，主要由内耳的哪些结构接收？",
      lead: "先切换运动，再选一个结构。青色标出与当前刺激最相关的结构，紫色外框标出你正在观察的结构。",
      controls: [
        select("motion", "正在发生的刺激", "turn", [
          ["turn", "转头"],
          ["slide", "水平加速"],
          ["lift", "竖直加速"],
          ["sound", "声音振动"],
        ]),
        select("organ", "查看结构", "canals", [
          ["canals", "三个半规管"],
          ["utricle", "椭圆囊"],
          ["saccule", "球囊"],
          ["cochlea", "耳蜗"],
        ]),
      ],
      presets: [
        {
          label: "比较转头与半规管",
          values: { motion: "turn", organ: "canals" },
        },
        {
          label: "乘电梯时看球囊",
          values: { motion: "lift", organ: "saccule" },
        },
        {
          label: "声音进入耳蜗",
          values: { motion: "sound", organ: "cochlea" },
        },
      ],
      render(s) {
        const names = {
          canals: "三个半规管",
          utricle: "椭圆囊",
          saccule: "球囊",
          cochlea: "耳蜗",
        };
        const active = {
            turn: "canals",
            slide: "utricle",
            lift: "saccule",
            sound: "cochlea",
          }[s.motion],
          strength = 0.8;
        const paint = (k) => (active === k ? C.teal : "#c8d7df"),
          outline = (k) => (s.organ === k ? C.purple : "transparent");
        let b =
          T(36, 38, "结构示意", C.ink, 26) + T(520, 38, "当前刺激", C.ink, 26);
        b += `<g fill="none" stroke="${paint("canals")}" stroke-width="${8 + strength * 5}"><ellipse cx="220" cy="160" rx="142" ry="65" transform="rotate(-40 220 160)"/><ellipse cx="220" cy="160" rx="142" ry="65" transform="rotate(40 220 160)"/><ellipse cx="220" cy="160" rx="142" ry="49"/></g>`;
        if (s.organ === "canals")
          b += `<rect x="56" y="53" width="330" height="230" rx="24" fill="none" stroke="${C.purple}" stroke-width="3" stroke-dasharray="7 5"/>`;
        b += `<ellipse cx="239" cy="254" rx="43" ry="27" fill="${paint("utricle")}" stroke="${outline("utricle")}" stroke-width="6"/><ellipse cx="303" cy="292" rx="25" ry="37" fill="${paint("saccule")}" stroke="${outline("saccule")}" stroke-width="6"/>`;
        const spiral = Array.from({ length: 111 }, (_, i) => {
          const t = (i / 110) * 5.5 * Math.PI,
            r = 51 - i * 0.39;
          return [397 + r * Math.cos(t), 326 + r * Math.sin(t)];
        });
        b +=
          path(spiral, paint("cochlea"), 8) +
          circle(397, 326, 62, "none", outline("cochlea"), 4) +
          line(325, 292, 355, 320, "#a1b7c3", 7);
        b +=
          T(55, 322, "半规管：角运动", paint("canals")) +
          T(55, 359, "椭圆囊：以水平分量为主", paint("utricle"), 20) +
          T(55, 395, "球囊：以竖直分量为主", paint("saccule"), 20) +
          T(350, 421, "耳蜗：声振动", paint("cochlea"), 20);
        b +=
          rect(516, 70, 346, 260, C.pale) +
          circle(688, 186, 49, "#fff", C.ink, 3) +
          path(
            [
              [678, 141],
              [688, 123],
              [698, 141],
            ],
            C.ink,
            3,
          );
        if (s.motion === "turn")
          b +=
            `<path d="M 627 166 A 68 68 0 0 1 745 151" fill="none" stroke="${C.teal}" stroke-width="5"/>` +
            arrow(731, 137, 745, 151, C.teal, 5);
        if (s.motion === "slide")
          b += arrow(582, 258, 582 + 180 * strength, 258, C.teal, 5);
        if (s.motion === "lift")
          b += arrow(800, 258, 800, 258 - 150 * strength, C.teal, 5);
        if (s.motion === "sound")
          b += path(
            Array.from({ length: 61 }, (_, i) => [
              550 + i * 4.5,
              268 - 32 * strength * Math.sin((i / 60) * 8 * Math.PI),
            ]),
            C.teal,
            4,
          );
        b += T(
          688,
          302,
          {
            turn: "转动头部",
            slide: "向右水平加速",
            lift: "向上加速",
            sound: "声波随时间振动",
          }[s.motion],
          C.ink,
          23,
          "middle",
        );
        b +=
          T(530, 375, "主要对应：" + names[active], C.teal, 24) +
          T(530, 414, "正在查看：" + names[s.organ], C.purple, 22);
        return {
          svg: svg("内耳传感器与刺激对应", b),
          feedback: `当前${{ turn: "转头", slide: "水平加速", lift: "竖直加速", sound: "声音振动" }[s.motion]}，青色标出${names[active]}。${s.organ === active ? "你选中的结构与本次刺激对应。" : "当前查看的" + names[s.organ] + "具有不同的主要感觉任务。"}`,
          metrics: [{ label: "当前刺激主要关联", value: names[active] }],
          explanation:
            "这是突出功能分工的结构示意。三个半规管分布在不同平面；两个耳石器都接收重力与线性加速度的分量，取向不同。",
        };
      },
      takeaway:
        "先区分角运动、线性加速度和声振动，再联系半规管、耳石器与耳蜗。",
      sources: [src.anatomy],
    },
    {
      id: "canals",
      chapter: "foundations",
      title: "左右半规管的推拉编码",
      question: "头向左转，为什么左、右两侧的信号一个增加、一个减少？",
      lead: "先比较左右转头，再把头速归零并降低左侧功能，看双侧静息信号是否仍平衡。数值表示相对放电的示意模型。",
      controls: [
        range("speed", "头转动速度：正值向左", 45, -90, 90, 5, "°/s"),
        range("left", "左侧功能比例", 100, 0, 100, 5, "%"),
      ],
      presets: [
        { label: "向左转头", values: { speed: 60, left: 100 } },
        { label: "改为向右转头", values: { speed: -60, left: 100 } },
        { label: "静止时左侧减弱", values: { speed: 0, left: 30 } },
      ],
      render(s) {
        const m = canalModel(s),
          dir = m.speed > 0 ? "向左" : m.speed < 0 ? "向右" : "静止";
        let b =
          T(40, 42, "从头顶观察：鼻尖朝上", C.ink, 25) +
          circle(231, 185, 90, "#f4f8fa", C.ink, 3) +
          path(
            [
              [215, 98],
              [231, 76],
              [247, 98],
            ],
            C.ink,
            3,
          );
        b +=
          circle(140, 188, 22, C.purple) +
          circle(322, 188, 22, C.teal) +
          T(140, 240, "左侧", C.purple, 22, "middle") +
          T(322, 240, "右侧", C.teal, 22, "middle");
        if (m.speed) {
          const sweep = -Math.sign(m.speed) * (20 + Math.abs(m.speed) * 1.1);
          b += `<g data-head-turn="${m.speed > 0 ? "left" : "right"}">${arcArrow(231, 185, 118, -sweep / 2, sweep / 2, C.orange, 5)}</g>`;
        }
        b += T(
          231,
          300,
          m.speed ? "弧箭头：绕头部转动" : "头部静止",
          C.muted,
          21,
          "middle",
        );
        b += T(
          231,
          335,
          `头：${dir} ${f(Math.abs(m.speed))}°/s`,
          C.orange,
          25,
          "middle",
        );
        b += T(488, 42, "同一时刻的双侧信号", C.ink, 25);
        b += line(510, 300, 850, 300, C.ink) + line(510, 85, 510, 300, C.ink);
        for (const v of [0, 30, 60, 90, 120])
          b +=
            line(510, 300 - v * 1.6, 850, 300 - v * 1.6, C.grid) +
            T(493, 307 - v * 1.6, v, C.muted, 18, "end");
        b +=
          rect(562, 300 - m.left * 1.6, 78, m.left * 1.6, C.purple) +
          rect(727, 300 - m.right * 1.6, 78, m.right * 1.6, C.teal);
        b +=
          T(601, 330, "左侧", C.purple, 22, "middle") +
          T(766, 330, "右侧", C.teal, 22, "middle") +
          T(601, 286 - m.left * 1.6, f(m.left), C.purple, 24, "middle") +
          T(766, 286 - m.right * 1.6, f(m.right), C.teal, 24, "middle");
        b +=
          line(510, 204, 850, 204, C.orange, 2, "6 5") +
          T(510, 371, "橙虚线：双侧完整、静止时的基线 60", C.muted, 20);
        b +=
          rect(45, 390, 810, 49, C.pale) +
          T(
            450,
            423,
            `左 − 右 = ${f(m.difference)}；${Math.abs(m.difference) < 1e-8 ? "左右平衡" : m.difference > 0 ? "左侧信号占优" : "右侧信号占优"}`,
            C.ink,
            24,
            "middle",
          );
        return {
          svg: svg("左右水平半规管推拉编码", b),
          feedback: `头${dir}，左侧信号 ${f(m.left)}、右侧信号 ${f(m.right)}。${Number(s.left) === 100 ? (m.speed === 0 ? "两侧都有静息放电，差值为零。" : "一侧增加、另一侧减少，双侧差异编码转头方向。") : m.speed === 0 ? "头虽然没有转，双侧静息信号已不平衡；中枢收到的差异与实际运动不一致。" : "左侧功能降低后，双侧差异不再与完整状态相同。"}`,
          metrics: [
            { label: "左侧相对放电", value: f(m.left) },
            { label: "右侧相对放电", value: f(m.right) },
            { label: "双侧差值", value: f(m.difference) },
          ],
          explanation:
            "这里选取水平半规管，突出两侧相反变化和静息活动。比例模型不描述持续恒速旋转时的适应过程。",
        };
      },
      takeaway:
        "判断前庭信号要比较两侧：静止也有活动，单侧减弱会改变双侧差异。",
      sources: [src.canal, src.pathways],
    },
    {
      id: "otolith",
      chapter: "foundations",
      title: "耳石器：倾斜还是平移？",
      question: "同样的横向耳石信号，能唯一告诉我们头是在倾斜还是加速吗？",
      lead: "比较“头倾斜”和“保持直立、水平加速”。本页配对两种运动，让横向合信号相等，同时保留竖直分量供比较。",
      controls: [
        select("mode", "运动方式", "tilt", [
          ["tilt", "头向右倾斜"],
          ["translation", "直立、向左加速"],
        ]),
        range("angle", "配对的倾斜角", 25, 0, 40, 1, "°"),
      ],
      presets: [
        { label: "头向右倾斜 30°", values: { mode: "tilt", angle: 30 } },
        { label: "保持横向分量，改看平移", values: { mode: "translation" } },
        { label: "回到直立静止", values: { mode: "tilt", angle: 0 } },
      ],
      render(s) {
        const m = otolithModel(s),
          scale = 12;
        let b =
          T(32, 40, "实际运动", C.ink, 25) +
          T(480, 40, "头坐标：右、下为正", C.ink, 25);
        b +=
          line(45, 326, 410, 326, C.grid, 4) +
          `<g data-head-tilt="${m.tilt}" transform="rotate(${m.tilt} 225 260)">${line(225, 300, 225, 200, C.ink, 10)}${circle(225, 145, 56, "#edf4f8", C.ink, 3)}${path(
            [
              [210, 93],
              [225, 76],
              [240, 93],
            ],
            C.ink,
            3,
          )}${arrow(225, 145, 308, 145, C.muted, 2)}${T(298, 135, "右", C.muted, 18)}</g>`;
        b += line(225, 82, 225, 300, C.grid, 2, "6 5");
        b +=
          arrow(75, 135, 75, 265, C.orange, 4) +
          T(75, 298, "重力", C.orange, 20, "middle");
        if (s.mode === "translation" && m.ax)
          b += arrow(300, 363, 300 + m.ax * 26, 363, C.purple, 5);
        b += T(
          225,
          410,
          s.mode === "tilt"
            ? `头向右倾斜 ${f(m.tilt)}°`
            : `加速度向左 ${f(-m.ax, 2)} m/s²`,
          C.ink,
          24,
          "middle",
        );
        const ox = 630,
          oy = 190;
        b +=
          arrow(ox, oy, ox + 190, oy, C.grid, 2) +
          arrow(ox, oy, ox, oy + 175, C.grid, 2) +
          T(827, 185, "右", C.muted, 20) +
          T(640, 371, "下", C.muted, 20);
        b += arrow(ox, oy, ox + m.gx * scale, oy + m.gz * scale, C.orange, 5);
        if (m.ax) b += arrow(ox, oy, ox - m.ax * scale, oy, C.purple, 5);
        b += arrow(ox, oy, ox + m.netX * scale, oy + m.netZ * scale, C.teal, 3);
        b +=
          line(
            ox + m.netX * scale,
            oy,
            ox + m.netX * scale,
            oy + m.netZ * scale,
            C.teal,
            2,
            "5 5",
          ) +
          line(
            ox,
            oy + m.netZ * scale,
            ox + m.netX * scale,
            oy + m.netZ * scale,
            C.teal,
            2,
            "5 5",
          );
        b +=
          T(480, 80, "橙：重力；紫：−加速度", C.muted, 21) +
          T(480, 114, "青：耳石器接收的合信号 g − a", C.teal, 21);
        b += T(
          480,
          410,
          `横向 ${f(m.netX, 2)}；竖直 ${f(m.netZ, 2)} m/s²`,
          C.teal,
          24,
        );
        return {
          svg: svg("重力与平移加速度的耳石信号", b),
          feedback:
            m.angle === 0
              ? "配对角为 0°，两种情况都回到直立、无水平加速度：横向信号为 0，竖直分量为 9.81 m/s²。增大角度后再切换运动方式，比较两种运动的信号。"
              : `${s.mode === "tilt" ? `头向右倾斜 ${f(m.tilt)}°，头的“右”轴也随之倾斜；向下的重力沿该轴产生向右分量 ${f(m.netX, 2)} m/s²。` : `头保持直立，向左加速度 ${f(-m.ax, 2)} m/s² 使 −a 指向右，产生横向合信号 ${f(m.netX, 2)} m/s²。`}切换运动方式，横向分量相同，竖直分量随之改变。中枢结合头转动、视觉等信息区分倾斜与平移。`,
          metrics: [
            { label: "横向合信号", value: f(m.netX, 2) + " m/s²" },
            { label: "竖直合信号", value: f(m.netZ, 2) + " m/s²" },
            { label: "实际头倾斜", value: f(m.tilt) + "°" },
          ],
          explanation:
            "耳石器接收重力与运动加速度的合成效应。不同运动组合可产生相似输入，中枢结合其他感觉线索估计运动。",
        };
      },
      takeaway:
        "耳石器编码合成信号；从信号推断运动，需要多种感觉信息共同参与。",
      sources: [src.otolith],
    },
    {
      id: "vor",
      chapter: "foundations",
      title: "前庭眼反射与视线稳定",
      question: "头转动时，眼要怎样运动才能让视线仍指向同一个目标？",
      lead: "播放或拖动运动时相，观察青色弧箭头如何从头朝向转到视线方向。再把增益从 1 降到 0.5，比较视线能否留在目标上。",
      controls: [
        range("gain", "VOR 增益", 1, 0, 1.5, 0.05),
        range("phase", "运动时相", 60, 0, 360, 5, "°"),
        range("amplitude", "头转动幅度", 20, 5, 30, 1, "°"),
        {
          ...range("delay", "眼运动滞后相位", 0, 0, 90, 5, "°"),
          hiddenWhen: { gain: 0 },
        },
      ],
      animation: {
        control: "phase",
        duration: 8000,
        loop: true,
        label: "循环播放",
      },
      presets: [
        {
          label: "完整补偿",
          values: { gain: 1, phase: 60, amplitude: 20, delay: 0 },
        },
        {
          label: "增益 0.5",
          values: { gain: 0.5, phase: 60, amplitude: 20, delay: 0 },
        },
        {
          label: "增益 1，滞后 45°",
          values: { gain: 1, phase: 60, amplitude: 20, delay: 45 },
        },
      ],
      render(s) {
        const m = vorModel(s),
          cx = 225,
          cy = 236,
          tip = (a) => [
            cx + 175 * Math.sin(rad(a)),
            cy - 175 * Math.cos(rad(a)),
          ];
        let b =
          T(35, 40, "固定目标与当前视线", C.ink, 25) +
          circle(cx, 61, 11, C.teal) +
          T(36, 94, "固定目标", C.teal, 22);
        b +=
          circle(cx, cy, 63, "#f2f6fa", C.ink, 3) +
          `<g transform="rotate(${m.head} ${cx} ${cy})">${path(
            [
              [cx - 13, cy - 62],
              [cx, cy - 82],
              [cx + 13, cy - 62],
            ],
            C.purple,
            4,
          )}</g>`;
        b +=
          line(cx, cy, cx, 61, C.teal, 2, "7 5") +
          arrow(cx, cy, ...tip(m.head), C.purple, 4) +
          arrow(cx, cy, ...tip(m.gaze), C.orange, 4);
        b += `<g data-eye-rotation="${m.eye}" data-eye-from="${m.head}" data-eye-to="${m.gaze}">${arcArrow(cx, cy, 108, m.head, m.gaze, C.teal, 4)}</g>`;
        b +=
          T(36, 318, "青弧：眼在头内转动", C.teal, 21) +
          T(36, 350, `头角 ${f(m.head)}° + 眼角 ${f(m.eye)}°`, C.ink, 23) +
          T(36, 387, `= 视线偏移 ${f(m.gaze)}°`, C.orange, 26) +
          T(36, 427, "紫：头朝向；橙：空间中的视线", C.muted, 20);
        const a = Number(s.amplitude),
          g = Number(s.gain),
          d = rad(Number(s.delay));
        const extent = Math.max(
          20,
          Math.ceil(
            Math.max(a, a * g, a * Math.sqrt(1 + g * g - 2 * g * Math.cos(d))) /
              10,
          ) * 10,
        );
        const x0 = 490,
          y0 = 218,
          w = 365,
          ys = 140 / extent;
        for (const y of [-extent, -extent / 2, 0, extent / 2, extent])
          b +=
            line(x0, y0 - y * ys, x0 + w, y0 - y * ys, C.grid) +
            T(x0 - 12, y0 - y * ys + 7, y, C.muted, 18, "end");
        b += T(480, 40, "角度随运动时相的变化", C.ink, 25);
        for (const [key, col] of [
          ["head", C.purple],
          ["eye", C.teal],
          ["gaze", C.orange],
        ])
          b += path(
            Array.from({ length: 181 }, (_, i) => [
              x0 + (w * i) / 180,
              y0 - vorModel(s, i * 2)[key] * ys,
            ]),
            col,
            3,
          );
        const phase = Number(s.phase),
          xp = x0 + (w * phase) / 360;
        b +=
          line(xp, 58, xp, 376, C.ink, 2, "5 5") +
          circle(xp, y0 - m.gaze * ys, 6, C.orange);
        b +=
          T(x0, 407, "0°", C.muted, 18) +
          T(x0 + w / 2, 407, "180°", C.muted, 18, "middle") +
          T(x0 + w, 407, "360°", C.muted, 18, "end") +
          T(x0, 442, "紫头角 · 青眼角 · 橙视线", C.muted, 21);
        return {
          svg: svg("前庭眼反射补偿和视线偏移", b),
          feedback: `当前头角 ${f(m.head)}°，眼在头内转过 ${f(m.eye)}°，相加后视线偏移 ${f(m.gaze)}°。${m.gain === 0 ? "增益为 0，眼动补偿为 0，视线随头一起转动。" : m.gain === 1 && m.delay === 0 ? "整条橙线保持在 0：头转动被反向眼动抵消。" : m.delay ? "即使幅度足够，时相滞后也会使视线移动。" : "补偿不足或过多时，橙线离开 0，目标在视网膜上发生相对移动。"}`,
          metrics: [
            { label: "当前视线偏移", value: f(m.gaze) + "°" },
            { label: "当前视线角速度", value: f(m.slip) + "°/s" },
            { label: "眼速幅值 / 头速幅值", value: f(m.gain, 2) },
          ],
          explanation:
            "示意模型每个周期代表 2 秒（0.5 Hz），播放时放慢观察。目标固定在远处；同频条件下，眼速与头速的幅值比就是这里的增益。",
        };
      },
      takeaway: "稳定视线需要眼动在方向、幅度与时相上配合头运动。",
      sources: [src.pathways],
    },
    {
      id: "sensory",
      chapter: "foundations",
      title: "平衡中的感觉重加权",
      question: "眼前景物在动时，为什么身体对自身倾斜的估计也可能改变？",
      lead: "先让视觉与另外两种感觉发生冲突，再降低视觉可靠性。比较权重条和融合后的倾斜估计；数值为加权平均教学模型。",
      controls: [
        select("vision", "视觉是否可用", "open", [
          ["open", "睁眼"],
          ["closed", "闭眼"],
        ]),
        {
          ...range("scene", "视觉线索报告的倾斜", 8, -12, 12, 1, "°"),
          visibleWhen: { vision: "open" },
        },
        {
          ...range("visual", "视觉线索可靠性", 80, 0, 100, 5),
          visibleWhen: { vision: "open" },
        },
        range("proprio", "本体线索可靠性", 80, 0, 100, 5),
        range("vestibular", "前庭线索可靠性", 80, 0, 100, 5),
      ],
      presets: [
        {
          label: "三种线索一致",
          values: {
            vision: "open",
            scene: 0,
            visual: 80,
            proprio: 80,
            vestibular: 80,
          },
        },
        {
          label: "视觉线索倾斜 9°",
          values: {
            vision: "open",
            scene: 9,
            visual: 80,
            proprio: 80,
            vestibular: 80,
          },
        },
        {
          label: "视觉可靠性 10",
          values: {
            vision: "open",
            scene: 9,
            visual: 10,
            proprio: 80,
            vestibular: 80,
          },
        },
        {
          label: "闭眼，本体可靠性 10",
          values: {
            vision: "closed",
            scene: 9,
            visual: 80,
            proprio: 10,
            vestibular: 80,
          },
        },
      ],
      render(s) {
        const m = sensoryModel(s),
          names = ["视觉", "本体感觉", "前庭"],
          cols = [C.purple, C.orange, C.teal];
        let b = T(34, 40, "输入线索与当前权重", C.ink, 25);
        for (let i = 0; i < 3; i++) {
          const y = 93 + i * 96;
          b +=
            T(35, y, names[i], cols[i], 23) +
            T(
              178,
              y,
              `${i === 0 && s.vision === "closed" ? "不可用" : f(m.readings[i]) + "°"}`,
              C.ink,
              23,
            );
          b +=
            rect(35, y + 15, 350, 24, "#edf2f5") +
            rect(35, y + 15, 350 * m.weights[i], 24, cols[i]) +
            T(402, y + 36, f(m.weights[i] * 100) + "%", cols[i], 21);
        }
        b += T(35, 410, "权重 = 该线索可靠性 / 可用可靠性总和", C.muted, 20);
        b += T(510, 40, "同一站姿的不同估计", C.ink, 25);
        const cx = 683,
          by = 331;
        b +=
          line(515, by, 849, by, C.grid, 5) +
          line(cx, by, cx, 100, C.grid, 2, "7 5");
        b +=
          line(cx, by, cx, 174, "#a5b9c4", 9) +
          circle(cx, 141, 32, "#edf2f5", "#a5b9c4", 3);
        if (m.estimate !== null) {
          const a = rad(m.estimate),
            hx = cx + 184 * Math.sin(a),
            hy = by - 184 * Math.cos(a);
          b +=
            line(
              cx,
              by,
              cx + 135 * Math.sin(a),
              by - 135 * Math.cos(a),
              C.purple,
              10,
            ) + circle(hx, hy, 31, "#e9e5ff", C.purple, 3);
          b += T(
            cx,
            390,
            `融合估计 ${f(m.estimate, 2)}°`,
            C.purple,
            27,
            "middle",
          );
        } else b += T(cx, 390, "当前没有可用线索", C.orange, 25, "middle");
        b += T(
          cx,
          429,
          "灰色：实际直立；紫色：模型估计",
          C.muted,
          19,
          "middle",
        );
        return {
          svg: svg("感觉线索可靠性改变权重和姿态估计", b),
          feedback:
            m.estimate === null
              ? "三种线索的可靠性均为 0，模型无法形成倾斜估计。恢复任一线索，再观察其贡献。"
              : `视觉、本体、前庭权重分别为 ${m.weights.map((w) => f(w * 100)).join("%、")}%。实际身体保持直立，模型估计为 ${f(m.estimate, 2)}°。${s.vision === "closed" ? "闭眼移除了视觉输入，剩余两类线索分担权重。" : Number(s.scene) === 0 ? "三种线索都报告 0°，改变权重仍得到 0°。" : "降低有冲突的视觉线索权重，融合估计会更靠近另外两种线索。"}`,
          metrics: [
            { label: "视觉权重", value: f(m.weights[0] * 100) + "%" },
            { label: "前庭权重", value: f(m.weights[2] * 100) + "%" },
            {
              label: "模型倾斜估计",
              value: m.estimate === null ? "无法估计" : f(m.estimate, 2) + "°",
            },
          ],
          explanation: "将三种可靠性归一化后，对各自的倾斜读数求加权平均。",
        };
      },
      takeaway:
        "平衡依赖多种感觉；信息可用性和可靠性改变时，各线索的贡献也会改变。",
      sources: [src.reweight],
    },
    {
      id: "nystagmus",
      chapter: "foundations",
      title: "眼震的慢相与快相",
      question: "眼球大部分时间向左漂移，为什么仍可能叫“右向眼震”？",
      lead: "慢放一个周期，观察眼球缓慢漂移与快速回跳。保持眼位幅度不变，再提高慢相速度：固定 8 秒的图中，斜率和周期数怎样改变？",
      controls: [
        select("direction", "快相方向（受试者）", "right", [
          ["right", "向右"],
          ["left", "向左"],
        ]),
        range("phase", "一个周期的进度", 35, 0, 100, 1, "%"),
        range("speed", "慢相速度大小", 10, 5, 30, 1, "°/s"),
        range("amplitude", "眼位幅度", 10, 5, 15, 1, "°"),
      ],
      animation: {
        control: "phase",
        duration: 8000,
        loop: true,
        label: "循环播放",
      },
      presets: [
        {
          label: "右向眼震的慢相",
          values: { direction: "right", phase: 45, speed: 10, amplitude: 10 },
        },
        {
          label: "观察快速回跳",
          values: { direction: "right", phase: 95, speed: 10, amplitude: 10 },
        },
        {
          label: "改成左向眼震",
          values: { direction: "left", phase: 45, speed: 10, amplitude: 10 },
        },
      ],
      render(s) {
        const m = nystagmusModel(s),
          fast = s.direction === "right" ? "右" : "左",
          slow = s.direction === "right" ? "左" : "右";
        let b = T(35, 39, "按受试者坐标绘制：右为正", C.ink, 25);
        for (const x of [145, 290])
          b +=
            `<ellipse cx="${x}" cy="115" rx="57" ry="33" fill="#f2f6fa" stroke="${C.ink}" stroke-width="3"/>` +
            circle(
              x + m.position * 2,
              115,
              15,
              m.phase === "慢相" ? C.teal : C.orange,
            );
        b +=
          arrow(
            125,
            172,
            125 + (m.velocity > 0 ? 1 : -1) * 62,
            172,
            m.phase === "慢相" ? C.teal : C.orange,
            4,
          ) +
          T(
            235,
            180,
            `当前${m.phase}：向${m.velocity > 0 ? "右" : "左"}`,
            C.ink,
            24,
          );
        b +=
          T(518, 84, `${fast}向眼震`, C.purple, 30) +
          T(518, 124, `慢相向${slow}，快相向${fast}`, C.ink, 24) +
          T(
            518,
            164,
            `周期 ${f(m.period, 2)} 秒 · 每秒 ${f(1 / m.period, 2)} 次`,
            C.muted,
            21,
          );
        const x0 = 75,
          y0 = 314,
          w = 770,
          ys = 4.5,
          seconds = 8;
        b += rect(x0, 232, (w * m.period) / seconds, 160, "#eef7fa");
        for (const val of [-15, 0, 15])
          b +=
            line(x0, y0 - val * ys, x0 + w, y0 - val * ys, C.grid) +
            T(x0 - 15, y0 - val * ys + 7, val, C.muted, 18, "end");
        for (const segment of nystagmusTrace(s, seconds))
          b += path(
            [
              [x0 + (w * segment.t0) / seconds, y0 - segment.a0 * ys],
              [x0 + (w * segment.t1) / seconds, y0 - segment.a1 * ys],
            ],
            segment.phase === "慢相" ? C.teal : C.orange,
            4,
          );
        const elapsed = (m.period * Number(s.phase)) / 100,
          xp = x0 + (w * elapsed) / seconds;
        b +=
          line(xp, 220, xp, 400, C.ink, 2, "5 5") +
          circle(
            xp,
            y0 - m.position * ys,
            7,
            m.phase === "慢相" ? C.teal : C.orange,
          );
        for (let k = 0; k <= 8; k += 2)
          b += T(
            x0 + (w * k) / seconds,
            427,
            k + " s",
            C.muted,
            18,
            k === 0 ? "start" : k === 8 ? "end" : "middle",
          );
        b += T(
          435,
          220,
          "眼位（°）· 浅底为首个周期 · 青慢相，橙快相",
          C.muted,
          21,
          "middle",
        );
        return {
          svg: svg("眼震眼位与慢相快相波形", b),
          feedback: `这是${fast}向急跳性眼震：慢相向${slow}，快相向${fast}。首个周期已过 ${f(elapsed, 2)} 秒（${s.phase}%），当前为${m.phase}，眼位 ${f(m.position)}°。横轴始终为 8 秒；幅度不变时，慢相速度越大，青线越陡，周期越短。`,
          metrics: [
            { label: "眼震名称", value: fast + "向眼震" },
            { label: "当前阶段", value: m.phase },
            { label: "一个周期时长", value: f(m.period, 2) + " s" },
          ],
          explanation:
            "波形采用匀速慢相与快速回跳的示意模型。图中时间由速度和幅度计算，播放器将首个周期放慢呈现。急跳性眼震按快相命名；摆动性眼震没有这样的分段。",
        };
      },
      takeaway: "先识别慢相和快相，再按快相命名方向；左右均采用受试者坐标。",
      sources: [src.nystagmus],
    },
  ];
  const model = {
    canalModel,
    otolithModel,
    vorModel,
    sensoryModel,
    nystagmusModel,
    nystagmusTrace,
  };
  globalThis.VEST_PHYSIOLOGY = model;
  globalThis.VEST_LESSONS = (globalThis.VEST_LESSONS || []).concat(lessons);
  if (typeof module !== "undefined" && module.exports)
    module.exports = { lessons, model };
})();
