/* Original teaching diagrams, MIT. Clinical sources are attached to each lesson. */
(() => {
  "use strict";
  const C = {
    ink: "#172b3a",
    teal: "#0e7490",
    purple: "#6d5ce7",
    orange: "#d97706",
    red: "#b34040",
    muted: "#607485",
    line: "#d5e2e9",
    pale: "#f1f7fa",
  };
  const esc = (s) =>
    String(s).replace(
      /[&<>\"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  const f = (n) => Number(n.toFixed(2));
  const text = (x, y, s, color = C.ink, size = 21, anchor = "start") =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${esc(s)}</text>`;
  const line = (x1, y1, x2, y2, color = C.line, width = 2, dash = "") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
  const rect = (x, y, w, h, fill = C.pale, stroke = "none") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}"/>`;
  const circle = (x, y, r, fill, stroke = "none") =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
  const path = (pts, color = C.teal, width = 4) =>
    `<path d="${pts.map((p, i) => (i ? "L" : "M") + f(p[0]) + "," + f(p[1])).join(" ")}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const arrow = (x1, y1, x2, y2, color = C.teal) => {
    const a = Math.atan2(y2 - y1, x2 - x1),
      r = 12;
    return (
      line(x1, y1, x2, y2, color, 4) +
      path(
        [
          [x2 - r * Math.cos(a - 0.5), y2 - r * Math.sin(a - 0.5)],
          [x2, y2],
          [x2 - r * Math.cos(a + 0.5), y2 - r * Math.sin(a + 0.5)],
        ],
        color,
        4,
      )
    );
  };
  const svg = (title, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 460" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="900" height="460" fill="white"/>${body}</svg>`;
  const sel = (id, label, value, options) => ({
    id,
    label,
    type: "select",
    value,
    options: options.map(([value, label]) => ({ value, label })),
  });
  const range = (id, label, value, min, max, step = 1, unit = "") => ({
    id,
    label,
    type: "range",
    value,
    min,
    max,
    step,
    unit,
  });
  const S = {
    bppv: {
      title: "AAO-HNS：BPPV 临床实践指南（2017 更新）",
      url: "https://aao-hnsfjournals.onlinelibrary.wiley.com/doi/10.1177/0194599816689667",
    },
    vm: {
      title: "Bárány Society / IHS：前庭性偏头痛标准（2021 更新）",
      url: "https://journals.sagepub.com/doi/10.3233/VES-201644",
    },
    md: {
      title: "Bárány Society 等：梅尼埃病诊断标准（2015）",
      url: "https://pubmed.ncbi.nlm.nih.gov/25882471/",
    },
    acute: {
      title: "SAEM GRACE-3：急性头晕与眩晕指南（2023）",
      url: "https://www.saem.org/publications/grace/grace-3",
    },
    pppd: {
      title: "Bárány Society：PPPD 诊断标准共识（2017）",
      url: "https://journals.sagepub.com/doi/10.3233/VES-170622",
    },
  };

  // Overdamped particle settling on a schematic circular canal. Units are illustrative.
  function particle(tilt, time, present = true) {
    let a = -Math.PI * 0.7;
    const rot = (tilt * Math.PI) / 180,
      dt = 0.02;
    if (!present)
      return { angle: a, worldAngle: a + rot, speed: 0, deflection: 0 };
    for (let t = 0; t < time; t += dt)
      a += 0.8 * Math.cos(a + rot) * Math.min(dt, time - t);
    const speed = 0.8 * Math.cos(a + rot);
    return { angle: a, worldAngle: a + rot, speed, deflection: speed / 0.8 };
  }
  function canalFrame(tilt) {
    const angle = (Number(tilt) * Math.PI) / 180;
    const rotate = (x, y) => [
      240 + x * Math.cos(angle) - y * Math.sin(angle),
      240 + x * Math.sin(angle) + y * Math.cos(angle),
    ];
    return { utricle: rotate(-90, 95), reference: rotate(0, -135) };
  }
  function settlingState(m, present = true) {
    if (!present) return "absent";
    if (Math.abs(m.speed) >= 0.01) return "moving";
    return Math.sin(m.worldAngle) > 0 ? "bottom" : "top";
  }
  function envelope(kind, t, repeat = 1) {
    if (kind === "posterior") {
      const z = Math.max(0, t - 3);
      return t < 3
        ? 0
        : 28 * (z / 6) * Math.exp(1 - z / 6) * 0.65 ** (repeat - 1);
    }
    if (kind === "persistent") return 16 * (1 - Math.exp(-t / 2));
    return 12 * (1 - Math.exp(-t / 1.4));
  }
  function eyeMotion(kind, t, repeat = 1) {
    const strength = envelope(kind, t, repeat),
      amplitude = Math.min(1, strength / 28),
      phase = (Number(t) * 0.65) % 1,
      sweep =
        phase < 0.8 ? -1 + (2 * phase) / 0.8 : 1 - (2 * (phase - 0.8)) / 0.2,
      direction = kind === "posterior" ? -1 : kind === "atypical" ? 1 : 0;
    return {
      strength,
      amplitude,
      direction,
      offset: -direction * amplitude * sweep * 19,
      torsion: kind === "posterior" ? -amplitude * sweep * 16 : 0,
    };
  }
  const durationRows = [
    { label: "常见管石性 BPPV", min: 0.1, max: 1 },
    { label: "前庭性偏头痛", min: 5, max: 4320 },
    { label: "确诊梅尼埃病", min: 20, max: 720 },
    { label: "急性持续前庭综合征", min: 1440, max: Infinity, openMin: true },
  ];
  const durationMatches = (minutes) =>
    durationRows.filter(
      (r) =>
        (r.openMin ? minutes > r.min : minutes >= r.min) && minutes <= r.max,
    );
  function onsetProfile(trigger) {
    return trigger === "ongoing"
      ? {
          before: 0.45,
          after: 0.45,
          points: [
            [0, 0.45],
            [0.36, 0.45],
            [0.43, 0.95],
            [0.58, 0.6],
            [0.7, 0.45],
            [1, 0.45],
          ],
          labels: ["此前已晕", "动头加重", "仍持续"],
        }
      : {
          before: 0,
          after: 0,
          points: [
            [0, 0],
            [0.36, 0],
            [0.43, 0.95],
            [0.58, 0.6],
            [0.76, 0],
            [1, 0],
          ],
          labels: [
            "此前无症状",
            trigger === "position" ? "换位触发" : "自发开始",
            "本次结束",
          ],
        };
  }
  function aggravatingContexts(s) {
    const contexts = [
      ["upright", "直立"],
      ["motion", "运动"],
      ["visual", "复杂或移动视觉"],
    ];
    return {
      present: contexts
        .filter(([key]) => s[key] === "yes")
        .map(([, label]) => label),
      absent: contexts
        .filter(([key]) => s[key] !== "yes")
        .map(([, label]) => label),
    };
  }
  function comparison(s) {
    const minutes = Number(s.minutes),
      n = Number(s.episodes),
      review = s.review === "done";
    return {
      vm: [
        n >= 5,
        minutes >= 5 && minutes <= 4320,
        s.history === "yes",
        s.features === "yes",
        review,
      ],
      md: [
        n >= 2,
        minutes >= 20 && minutes <= 720,
        s.ear === "both",
        s.ear !== "none",
        review,
      ],
    };
  }
  function acuteDecision(s) {
    const applicable = s.course === "continuous" && s.nystagmus !== "absent";
    const urgent =
      s.neuro === "yes" ||
      s.gait === "unable" ||
      s.nystagmus === "changing" ||
      s.skew === "yes" ||
      (applicable && s.hit === "normal");
    const trained = s.training === "yes";
    return {
      applicable,
      trained,
      urgent,
      branch: urgent
        ? "urgent"
        : !applicable
          ? "history"
          : !trained
            ? "trained"
            : "peripheral-pattern",
    };
  }
  function pppdEvidence(s) {
    return {
      duration: Number(s.months) >= 3,
      pattern: s.days === "most",
      impact: s.impact === "yes",
      aggravation:
        s.upright === "yes" && s.motion === "yes" && s.visual === "yes",
    };
  }

  const lessons = [
    {
      id: "bppv",
      chapter: "conditions",
      title: "BPPV：颗粒为何让位置变得重要",
      question: "头已经停下，为什么半规管还可能发出运动信号？",
      lead: "改变管道相对重力的方向，再拖动经过时间；比较有无游离颗粒时的颗粒位移和壶腹反应。",
      controls: [
        sel("location", "颗粒所在位置", "canal", [
          ["utricle", "椭圆囊内"],
          ["canal", "进入半规管"],
        ]),
        range("tilt", "管道相对重力的方向", 0, -90, 90, 5, "°"),
        range("time", "改变方向后经过的时间", 0, 0, 12, 0.1, "秒"),
      ],
      animation: {
        control: "time",
        duration: 12000,
        loop: false,
        label: "播放耳石沉降",
        resetOn: ["tilt", "location"],
      },
      presets: [
        {
          label: "颗粒在椭圆囊",
          values: { location: "utricle", tilt: 0, time: 4 },
        },
        {
          label: "游离颗粒开始下沉",
          values: { location: "canal", tilt: 0, time: 1 },
        },
        {
          label: "管内颗粒：0°方向、12秒后",
          values: { location: "canal", tilt: 0, time: 12 },
        },
      ],
      render(s) {
        const m = particle(
            Number(s.tilt),
            Number(s.time),
            s.location === "canal",
          ),
          cx = 240,
          cy = 240,
          r = 135;
        const frame = canalFrame(s.tilt),
          [ux, uy] = frame.utricle,
          [rx, ry] = frame.reference,
          start = particle(Number(s.tilt), 0),
          px = cx + r * Math.cos(m.worldAngle),
          py = cy + r * Math.sin(m.worldAngle),
          status = settlingState(m, s.location === "canal");
        let b = text(40, 40, "重力改变颗粒位置，流动牵动壶腹帽", C.ink, 24);
        b +=
          circle(cx, cy, r, "none", "#cce7ed") +
          `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.teal}" stroke-width="36" opacity=".15"/>`;
        b +=
          `<g data-canal-frame="${Number(s.tilt)}">` +
          line(cx, cy, rx, ry, C.purple, 3, "7 5") +
          circle(rx, ry, 8, C.purple) +
          `<g data-utricle="${f(ux)},${f(uy)}">` +
          circle(ux, uy, 40, "#e5dcfc", C.purple) +
          text(f(ux), f(uy + 7), "椭圆囊", C.purple, 18, "middle") +
          `</g></g>` +
          text(cx, cy + 18, `转角 ${Number(s.tilt)}°`, C.purple, 20, "middle");
        if (s.location === "canal") {
          b += circle(
            cx + r * Math.cos(start.worldAngle),
            cy + r * Math.sin(start.worldAngle),
            11,
            "white",
            C.orange,
          );
          for (let k = -1; k <= 1; k++)
            b += circle(px + k * 9, py + k * 5, 7, C.orange);
        } else
          for (let k = -1; k <= 1; k++)
            b += circle(ux + k * 12, uy + 23 + k * 3, 7, C.orange);
        b +=
          circle(50, 425, 10, "white", C.orange) +
          text(70, 432, "空心：起点", C.muted, 19) +
          circle(245, 425, 7, C.orange) +
          text(265, 432, "实心：当前", C.muted, 19);
        b +=
          arrow(425, 130, 425, 255, C.ink) +
          text(425, 295, "重力", C.ink, 20, "middle");
        b +=
          rect(495, 85, 355, 125) +
          text(520, 118, "壶腹帽偏转（相对量）", C.teal);
        b +=
          line(525, 165, 825, 165, C.line, 3) +
          line(675, 143, 675, 185, C.muted, 2) +
          `<g data-response="${Math.abs(m.deflection) < 0.001 ? "zero" : "flow"}">` +
          (Math.abs(m.deflection) < 0.001
            ? circle(675, 165, 5, C.muted) +
              text(675, 200, "0", C.muted, 18, "middle")
            : arrow(675, 165, 675 + 120 * m.deflection, 165, C.orange)) +
          `</g>`;
        b +=
          text(520, 240, "当前颗粒速度", C.muted) +
          text(
            520,
            280,
            status === "absent"
              ? "半规管内无游离颗粒"
              : status === "top"
                ? "位于上方，尚未滑动"
                : status === "bottom"
                  ? "趋于静止"
                  : m.speed < 0
                    ? "沿管道反向移动"
                    : "沿管道正向移动",
            C.orange,
            25,
          );
        b +=
          text(
            520,
            330,
            s.location === "utricle"
              ? "颗粒留在椭圆囊内"
              : "有颗粒移动，才有这段流动",
            C.ink,
            20,
          ) +
          text(
            520,
            365,
            s.location === "utricle"
              ? "半规管没有游离颗粒，额外反应为零"
              : "等待后反应减弱；再换方向可再出现",
            C.muted,
            18,
          ) +
          text(520, 405, "紫线随管道转动，重力始终向下", C.purple, 18) +
          text(520, 435, "圆环为沉降机制的局部简化示意", C.muted, 18);
        return {
          svg: svg("BPPV 颗粒与重力机制", b),
          feedback:
            s.location === "utricle"
              ? "颗粒留在椭圆囊内：本图的半规管没有游离颗粒下沉，因此这项额外的壶腹反应为零。"
              : `经过 ${f(Number(s.time))} 秒，颗粒${status === "bottom" ? "已接近最低处，速度和壶腹反应减小" : status === "top" ? "仍在圆环上方，沿管道的重力分量接近零；微调方向即可看到它开始滑动" : "正在沿重力方向趋向管道低处，流动带来短暂壶腹反应"}。改变管道方向后，再比较颗粒与重力的相对位置。`,
          metrics: [
            {
              label: "当前运动状态",
              value: {
                absent: "管内无游离颗粒",
                moving: "正在沉降",
                bottom: "接近底部",
                top: "上方尚未滑动",
              }[status],
            },
            { label: "流动引起的相对反应", value: f(Math.abs(m.deflection)) },
          ],
          explanation:
            "圆环展示沉降机制，壶腹反应和时间常数为示意值。临床按受累半规管选择相应位置试验与复位方法。",
        };
      },
      takeaway:
        "BPPV 的关键是耳石进入了不该出现的位置，头位改变使颗粒运动并引发异常前庭信号。",
      sources: [S.bppv],
    },
    {
      id: "patterns",
      chapter: "conditions",
      title: "位置性眼震：读出时间和方向",
      question: "相同的“换位置就晕”，眼震还告诉了我们什么？",
      lead: "沿时间线观察反应开始、增强和消退；切换记录，再比较方向以及重复检查时的变化。",
      controls: [
        sel("pattern", "模拟记录", "posterior", [
          ["posterior", "典型后半规管管石模式"],
          ["persistent", "较持久的位置性反应"],
          ["atypical", "纯下跳的非典型反应"],
        ]),
        range("seconds", "从到达观察位置起", 10, 0, 90, 0.1, "秒"),
        range("repeat", "第几次重复观察", 1, 1, 3, 1, "次"),
      ],
      animation: {
        control: "seconds",
        duration: 12000,
        loop: false,
        label: "播放眼震变化",
        resetOn: ["pattern", "repeat"],
      },
      presets: [
        {
          label: "先看潜伏期",
          values: { pattern: "posterior", seconds: 1, repeat: 1 },
        },
        {
          label: "看增强后消退",
          values: { pattern: "posterior", seconds: 30, repeat: 1 },
        },
        {
          label: "比较持续的纯下跳",
          values: { pattern: "atypical", seconds: 60, repeat: 1 },
        },
      ],
      render(s) {
        const kind = s.pattern,
          t = Number(s.seconds),
          repeat = Number(s.repeat),
          value = envelope(kind, t, repeat);
        const x = (v) => 75 + (v / 90) * 475,
          y = (v) => 340 - (v / 30) * 210,
          eye = eyeMotion(kind, t, repeat);
        let b = text(35, 42, "一起看：反应强弱、持续时间和眼动方向", C.ink, 24);
        b += text(75, 92, "相对眼震强度", C.muted, 19);
        [0, 30, 60, 90].forEach((v) => {
          b +=
            line(x(v), 130, x(v), 340) +
            text(x(v), 376, String(v), C.muted, 19, "middle");
        });
        [0, 10, 20, 30].forEach((v) => {
          b +=
            line(75, y(v), 550, y(v)) +
            text(60, y(v) + 6, String(v), C.muted, 18, "end");
        });
        b +=
          line(75, 130, 75, 340, C.ink) +
          line(75, 340, 550, 340, C.ink) +
          text(550, 410, "经过时间 / 秒", C.muted, 19, "end");
        if (kind === "posterior")
          b += rect(x(0), 130, x(3) - x(0), 210, "#eee7fa");
        b += path(
          Array.from({ length: 181 }, (_, i) => [
            x(i / 2),
            y(envelope(kind, i / 2, repeat)),
          ]),
          C.teal,
        );
        if (kind === "posterior" && repeat > 1)
          b += path(
            Array.from({ length: 181 }, (_, i) => [
              x(i / 2),
              y(envelope(kind, i / 2, 1)),
            ]),
            "#acb8c1",
            2,
          );
        b +=
          line(x(t), 125, x(t), 340, C.orange, 2, "5 5") +
          circle(x(t), y(value), 7, C.orange);
        const dir =
          kind === "posterior"
            ? "上跳 + 扭转"
            : kind === "persistent"
              ? "本记录需补方向信息"
              : "纯下跳";
        b +=
          text(
            75,
            435,
            `第 ${repeat} 次 · 当前强度 ${f(value)}${kind === "posterior" && repeat > 1 ? " · 灰线为首次" : ""}`,
            C.orange,
            18,
          ) +
          rect(600, 75, 265, 350) +
          text(732, 110, "眼动方向（正面示意）", C.ink, 20, "middle");
        if (kind === "persistent") {
          b +=
            text(732, 196, "持续时间已知", C.teal, 23, "middle") +
            text(732, 238, "方向尚未记录", C.purple, 23, "middle") +
            text(732, 305, "补充眼震方向后", C.muted, 19, "middle") +
            text(732, 335, "再结合管平面判断", C.muted, 19, "middle");
        } else {
          const ey = 220 + eye.offset,
            color = kind === "atypical" ? C.red : C.purple;
          b +=
            `<g data-eye-direction="${eye.direction}" data-eye-strength="${f(value)}">` +
            `<ellipse cx="727" cy="220" rx="71" ry="48" fill="white" stroke="${C.line}" stroke-width="3"/>` +
            `<g transform="rotate(${f(eye.torsion)} 727 ${f(ey)})">` +
            circle(727, ey, 29, "#dcebf0", color) +
            circle(727, ey, 10, C.ink) +
            line(727, ey - 29, 727, ey - 15, color, 4) +
            `</g>`;
          if (eye.amplitude > 0.005) {
            const length = 22 + eye.amplitude * 25;
            b += arrow(
              820,
              220 - (eye.direction * length) / 2,
              820,
              220 + (eye.direction * length) / 2,
              color,
            );
            if (kind === "posterior")
              b +=
                `<path d="M 697 177 A 49 49 0 0 1 758 181" fill="none" stroke="${color}" stroke-width="3"/>` +
                path(
                  [
                    [747, 171],
                    [758, 181],
                    [744, 183],
                  ],
                  color,
                  3,
                );
          }
          b +=
            `</g>` +
            text(732, 308, dir, color, 24, "middle") +
            text(
              732,
              345,
              eye.amplitude <= 0.005 ? "此刻反应接近零" : "箭头表示快相方向",
              C.muted,
              18,
              "middle",
            ) +
            text(732, 384, "强弱随左侧曲线变化", C.muted, 18, "middle");
        }
        const stage =
          kind === "posterior"
            ? t < 3
              ? "潜伏期"
              : t < 9
                ? "正在增强"
                : t < 45
                  ? "正在消退"
                  : "反应很弱"
            : t === 0
              ? "尚未开始"
              : "持续反应";
        const phase = {
          潜伏期: "尚在潜伏期",
          正在增强: "反应正在增强",
          正在消退: "反应逐渐消退",
          反应很弱: "本次反应已很弱",
          尚未开始: "刚到达观察位置，本图反应尚未开始",
          持续反应: "在观察期内仍有持续反应",
        }[stage];
        return {
          svg: svg("位置性眼震时间曲线", b),
          feedback: `${phase}。${kind === "posterior" ? `此模拟把典型后半规管模式画成有潜伏、短暂增强再消退的上跳扭转眼震；第 ${repeat} 次曲线${repeat > 1 ? "比首次更低，显示可见的疲劳现象" : "作为首次比较基线"}。` : kind === "persistent" ? "持续较久可见于多种位置性机制，例如部分壶腹帽相关反应；应把方向、持续时间与神经检查一起解释。" : "纯下跳位置性眼震需要进一步评估中枢及其他原因，不能仅凭“体位诱发”归为常见后半规管 BPPV。"}`,
          metrics: [
            { label: "快相方向", value: dir },
            { label: "当前反应阶段", value: stage },
          ],
          explanation:
            "眼球与曲线同步展示反应强弱，眼动频率和幅度为教学示意。重复记录用于理解疲劳现象，临床不必为验证疲劳而反复诱发症状；潜伏、疲劳及持续性仍需结合其他表现解释。",
        };
      },
      takeaway:
        "读眼震要同时记录方向、潜伏、持续及重复反应；一个特征不能取代完整判断。",
      sources: [S.bppv, S.acute],
    },
    {
      id: "duration",
      chapter: "conditions",
      title: "发作时长：让相似疾病同时出现",
      question: "一次发作持续一小时，为什么还不能确定是哪种病？",
      lead: "移动发作时长，观察哪些时间带重叠；再加入触发因素和伴随表现，决定下一步应补哪类证据。",
      controls: [
        sel("minutes", "单次发作持续时间", 60, [
          [0.5, "30 秒"],
          [10, "10 分钟"],
          [60, "1 小时"],
          [360, "6 小时"],
          [1440, "24 小时"],
          [4320, "3 天"],
        ]),
        sel("trigger", "发作开始方式", "spontaneous", [
          ["position", "改变头位后才开始"],
          ["spontaneous", "自发开始"],
          ["ongoing", "持续发作，动头只是加重"],
        ]),
        sel("clue", "新增的伴随线索", "none", [
          ["none", "尚未补充"],
          ["ear", "同侧波动听力或耳鸣"],
          ["migraine", "畏光畏声或偏头痛特征"],
          ["neuro", "新发复视或构音异常"],
        ]),
      ],
      presets: [
        {
          label: "一小时：时间带重叠",
          values: { minutes: 60, trigger: "spontaneous", clue: "none" },
        },
        {
          label: "一小时自发发作＋同侧听觉线索",
          values: { minutes: 60, trigger: "spontaneous", clue: "ear" },
        },
        {
          label: "持续眩晕伴新神经症状",
          values: { minutes: 4320, trigger: "ongoing", clue: "neuro" },
        },
      ],
      render(s) {
        const m = Number(s.minutes),
          lo = 0.1,
          hi = 4320,
          x = (v) =>
            290 + (Math.log(Math.min(v, hi) / lo) / Math.log(hi / lo)) * 510,
          matched = durationMatches(m),
          profile = onsetProfile(s.trigger);
        let b = text(35, 38, "先看时间重叠，再补开始方式和伴随线索", C.ink, 24);
        b += text(860, 72, "亮色：当前时长落在范围内", C.muted, 18, "end");
        [0.5, 5, 60, 720, 4320].forEach((v, i) => {
          b +=
            line(x(v), 90, x(v), 248) +
            text(
              x(v),
              277,
              ["30秒", "5分", "1时", "12时", "3天"][i],
              C.muted,
              18,
              "middle",
            );
        });
        durationRows.forEach((row, i) => {
          const yy = 94 + i * 43,
            hit = matched.includes(row);
          b +=
            text(30, yy + 18, row.label, C.ink, 19) +
            circle(267, yy + 12, 6, hit ? C.teal : "#c6d2d9") +
            rect(
              x(row.min),
              yy,
              x(row.max) - x(row.min),
              24,
              hit ? "#a9dce5" : "#e8eef2",
            );
          if (row.max === Infinity) {
            b +=
              `<g data-duration-open-end="true">` +
              arrow(x(hi) - 10, yy + 12, 857, yy + 12, hit ? C.teal : C.muted) +
              `</g>` +
              text(865, yy - 5, "可更久", C.muted, 18, "end");
          }
        });
        b += line(x(m), 85, x(m), 250, C.orange, 3);
        const clue = {
          none: "继续补充伴随表现",
          ear: "补听力图与同侧耳症状",
          migraine: "补偏头痛史与发作特征",
          neuro: "新神经症状：及时急诊评估",
        }[s.clue];
        const clueLines = {
          none: [
            "尚未补充伴随线索",
            "同一时长可有多种解释",
            "下一步补问听觉与神经表现",
          ],
          ear: [
            "同侧波动听力或耳鸣",
            "补听力图与耳症状记录",
            "不能由耳鸣一项确定病因",
          ],
          migraine: [
            "偏头痛特征",
            "补偏头痛史、发作次数",
            "再核对特征出现的比例",
          ],
          neuro: [
            "新发复视或构音异常",
            "优先急诊神经评估",
            "时间带重叠不改变这一优先级",
          ],
        }[s.clue];
        b +=
          rect(35, 298, 510, 148) +
          rect(560, 298, 310, 148, s.clue === "neuro" ? "#fff0eb" : "#f0edf9") +
          text(
            55,
            326,
            s.trigger === "ongoing"
              ? "持续症状：动头只使它加重"
              : s.trigger === "position"
                ? "头位触发：换位后本次才开始"
                : "自发发作：没有明确触发动作",
            C.teal,
            19,
          ) +
          line(65, 402, 515, 402, C.line, 2) +
          `<g data-onset-profile="${esc(s.trigger)}">` +
          path(
            profile.points.map(([xx, level]) => [
              75 + xx * 430,
              402 - level * 55,
            ]),
            C.teal,
            4,
          ) +
          `</g>` +
          line(75 + 0.36 * 430, 341, 75 + 0.36 * 430, 409, C.orange, 2, "4 4");
        [90, 230, 475].forEach((xx, i) => {
          b += text(
            xx,
            433,
            profile.labels[i],
            i === 1 ? C.orange : C.muted,
            18,
            "middle",
          );
        });
        clueLines.forEach((label, i) => {
          b += text(
            579,
            329 + i * 40,
            label,
            i === 0 ? (s.clue === "neuro" ? C.red : C.purple) : C.ink,
            i === 0 ? 20 : 18,
          );
        });
        const overlap = matched.map((r) => r.label);
        return {
          svg: svg("眩晕疾病的时间带重叠", b),
          feedback: `${m < 1 ? m * 60 + " 秒" : m + " 分钟"}落在${overlap.length ? overlap.join("、") + "的图示时间范围" : "这些示例时间范围之外"}。${s.trigger === "ongoing" ? "动头加重持续眩晕，和原本无症状、换头位才触发一次短发作不同。" : s.trigger === "position" ? "还应核对发作是否短暂、位置试验的眼震是否符合受累管。" : "自发发作需要继续看听觉、偏头痛与神经系统线索。"}${s.clue === "neuro" ? "新增复视或构音异常时，优先进入急诊神经评估。" : s.clue === "ear" ? "听觉线索使听力图和同侧症状成为下一项重要信息。" : s.clue === "migraine" ? "偏头痛特征仍需结合发作次数、既往史及其他病因。" : overlap.length > 1 ? "当前时间带有重叠，应继续增加不同类型的证据。" : "继续结合伴随表现判断，时间带只提供一条线索。"}`,
          metrics: [{ label: "下一类证据", value: clue }],
          explanation:
            "上方用对数时间轴比较常见单次发作时长；急性持续前庭综合征一行从超过 24 小时向右延续，3 天不是上限。下方曲线只示意症状出现的先后，不与上方共用时间刻度。",
        };
      },
      takeaway:
        "先分清发作时间和真正的触发因素，再用伴随表现缩小问题；同一时长可属于不同疾病。",
      sources: [S.bppv, S.vm, S.md, S.acute],
    },
    {
      id: "migraine",
      chapter: "conditions",
      title: "偏头痛与梅尼埃：把证据拼完整",
      question: "听觉症状和偏头痛特征各自补上了哪一块证据？",
      lead: "这份虚构病例记录的是自发性中重度眩晕。逐项补充病史与检查，灰色项表示还缺什么。",
      controls: [
        sel("minutes", "单次持续时间", 60, [
          [2, "2 分钟"],
          [10, "10 分钟"],
          [60, "1 小时"],
          [900, "15 小时"],
          [4320, "72 小时"],
        ]),
        range("episodes", "已记录的中重度发作次数", 5, 1, 8),
        sel("history", "目前或既往偏头痛史", "yes", [
          ["yes", "有"],
          ["no", "无或未知"],
        ]),
        sel("features", "至少一半发作有偏头痛特征", "yes", [
          ["yes", "有符合特征"],
          ["no", "未达到或未知"],
        ]),
        sel("ear", "同侧听觉证据", "none", [
          ["none", "尚无"],
          ["aural", "波动耳鸣或耳闷"],
          ["both", "波动耳症状 + 低中频感音听损记录"],
        ]),
        sel("review", "其他病因的临床评估", "pending", [
          ["pending", "尚未完成"],
          ["done", "已完成，未发现更好解释"],
        ]),
      ],
      presets: [
        {
          label: "偏头痛证据链",
          values: {
            minutes: 60,
            episodes: 5,
            history: "yes",
            features: "yes",
            ear: "none",
            review: "done",
          },
        },
        {
          label: "梅尼埃证据链",
          values: {
            minutes: 60,
            episodes: 3,
            history: "no",
            features: "no",
            ear: "both",
            review: "done",
          },
        },
        {
          label: "两种线索同时存在",
          values: {
            minutes: 60,
            episodes: 6,
            history: "yes",
            features: "yes",
            ear: "both",
            review: "pending",
          },
        },
      ],
      render(s) {
        const r = comparison(s),
          labels = [
            [
              "至少 5 次中重度前庭发作",
              "每次 5 分钟～72 小时",
              "目前或既往偏头痛史",
              "至少半数发作有偏头痛特征",
              "已评估其他解释",
            ],
            [
              "至少 2 次自发眩晕",
              "每次 20 分钟～12 小时",
              "有低中频感音听损记录",
              "同侧波动性耳症状",
              "已评估其他解释",
            ],
          ];
        let b = text(35, 39, "模拟病例：独立检查两条证据链", C.ink, 24);
        [r.vm, r.md].forEach((checks, k) => {
          const xx = 35 + k * 440;
          b +=
            rect(xx, 70, 410, 345) +
            text(
              xx + 20,
              110,
              k ? "确诊梅尼埃病标准" : "前庭性偏头痛标准",
              k ? C.purple : C.teal,
              23,
            );
          checks.forEach((ok, i) => {
            const yy = 158 + i * 49;
            b +=
              circle(
                xx + 28,
                yy - 7,
                12,
                ok ? (k ? C.purple : C.teal) : "#c8d4db",
              ) + text(xx + 52, yy, labels[k][i], ok ? C.ink : C.muted, 19);
          });
        });
        const vm = r.vm.every(Boolean),
          md = r.md.every(Boolean);
        return {
          svg: svg("前庭性偏头痛与梅尼埃病证据清单", b),
          feedback: `${vm && md ? "两列线索都完整：还要区分是否存在不同类型的发作，并结合听力结果进行临床鉴别。" : vm ? "前庭性偏头痛栏的必要证据已齐，听觉栏仍按独立标准核对。" : md ? "梅尼埃病栏的必要证据已齐，其中听力学记录是区别于只有耳鸣的重要一项。" : "灰色项就是下一步要补问或检查的内容。"}${s.review === "pending" ? "其他解释尚未评估，当前继续停留在证据整理阶段。" : ""}`,
          metrics: [],
          explanation:
            "“偏头痛特征”包括符合特征的头痛，或畏光且畏声，或视觉先兆。",
        };
      },
      takeaway:
        "时间范围只是证据链中的一项。偏头痛关联、同侧听觉证据和其他解释分别承担不同作用。",
      sources: [S.vm, S.md],
    },
    {
      id: "acute",
      chapter: "conditions",
      title: "急性持续眩晕：先判断检查适用情境",
      question: "什么情境能用 HINTS，哪条新线索会改变处置方向？",
      lead: "先设置病程与检查条件，再逐项加入眼动、步态和神经体征，观察分支如何改变。",
      controls: [
        sel("course", "病程", "continuous", [
          ["continuous", "急性起病后持续眩晕"],
          ["brief", "短暂发作，间歇无症状"],
        ]),
        sel("nystagmus", "眼震", "unidirectional", [
          ["unidirectional", "自发眼震，方向固定"],
          ["changing", "随注视方向改变"],
          ["absent", "无自发眼震"],
        ]),
        sel("training", "检查者是否受过 HINTS 培训", "yes", [
          ["yes", "是"],
          ["no", "否"],
        ]),
        sel("hit", "头脉冲结果", "abnormal", [
          ["abnormal", "单侧出现补偿扫视"],
          ["normal", "未见补偿扫视"],
        ]),
        sel("skew", "眼位偏斜检查", "no", [
          ["no", "未见偏斜"],
          ["yes", "有垂直偏斜"],
        ]),
        sel("gait", "步态", "supported", [
          ["supported", "能站立行走"],
          ["unable", "明显无法独立站立行走"],
        ]),
        sel("neuro", "新发局灶神经症状", "no", [
          ["no", "未发现"],
          ["yes", "有复视、构音异常等"],
        ]),
      ],
      presets: [
        {
          label: "受训评估下的周围型组合",
          values: {
            course: "continuous",
            nystagmus: "unidirectional",
            training: "yes",
            hit: "abnormal",
            skew: "no",
            gait: "supported",
            neuro: "no",
          },
        },
        {
          label: "持续眩晕：方向改变型眼震",
          values: {
            course: "continuous",
            nystagmus: "changing",
            training: "yes",
            hit: "abnormal",
            skew: "no",
            gait: "supported",
            neuro: "no",
          },
        },
        {
          label: "短发作：换评估路径",
          values: {
            course: "brief",
            nystagmus: "absent",
            training: "yes",
            hit: "normal",
            skew: "no",
            gait: "supported",
            neuro: "no",
          },
        },
      ],
      render(s) {
        const r = acuteDecision(s),
          green = r.applicable && r.trained;
        let b = text(35, 40, "病例线索决定下一步，而非套用一项结果", C.ink, 23);
        b +=
          rect(35, 75, 240, 110, green ? "#dff1f4" : "#f0edf9") +
          text(55, 110, "适用情境", C.teal, 22) +
          text(
            55,
            145,
            r.applicable ? "持续眩晕 + 自发眼震" : "不进入 HINTS 路径",
            C.ink,
            18,
          ) +
          text(
            55,
            172,
            r.trained ? "检查者已受训" : "需要受训临床人员",
            C.muted,
            18,
          );
        b += arrow(280, 130, 330, 130, C.muted);
        const cues = [
          [
            "头脉冲",
            s.hit === "normal" ? "未见补偿扫视" : "单侧补偿扫视",
            r.applicable && s.hit === "normal",
          ],
          [
            "眼震",
            s.nystagmus === "changing"
              ? "方向随注视改变"
              : s.nystagmus === "absent"
                ? "无自发眼震"
                : "方向固定",
            s.nystagmus === "changing",
          ],
          [
            "眼位偏斜",
            s.skew === "yes" ? "有垂直偏斜" : "未见",
            s.skew === "yes",
          ],
        ];
        cues.forEach(([title, value, flag], i) => {
          const xx = 345 + i * 175;
          b +=
            rect(xx, 75, 160, 110, flag ? "#fff0eb" : C.pale) +
            text(xx + 12, 108, title, C.ink, 20) +
            text(xx + 12, 145, value, flag ? C.red : C.muted, 18);
        });
        const label =
          r.branch === "urgent"
            ? "及时急诊神经评估"
            : r.branch === "history"
              ? "返回时间、触发因素与步态评估"
              : r.branch === "trained"
                ? "由受训人员完成综合评估"
                : "组合偏向周围机制，继续综合评估";
        b +=
          arrow(450, 200, 450, 255, r.urgent ? C.red : C.teal) +
          rect(110, 270, 680, 80, r.urgent ? "#fff0eb" : "#dff1f4") +
          text(450, 318, label, r.urgent ? C.red : C.teal, 25, "middle");
        b += text(
          55,
          393,
          s.neuro === "yes"
            ? "新发局灶神经症状已加入"
            : s.gait === "unable"
              ? "明显站立行走困难已加入"
              : "同时核对听力、步态和完整神经检查",
          s.neuro === "yes" || s.gait === "unable" ? C.red : C.muted,
          21,
        );
        return {
          svg: svg("急性前庭综合征的评估情境", b),
          feedback: r.urgent
            ? "当前新增线索提示中枢原因需要及时排查。即便头脉冲出现补偿扫视，也不能抵消其他中枢警示；进入急诊评估，按临床判断安排 MRI/MRA 等后续检查。"
            : !r.applicable
              ? "这份病例不满足本页 HINTS 使用情境。短暂诱发发作应按时间与触发因素评估；无眼震的急性持续眩晕尤其重视步态严重程度。"
              : !r.trained
                ? "有眼震的急性持续眩晕可以进入这一评估思路，HINTS 需由受训临床人员完成和解释；当前先整理病史、步态和听力线索。"
                : "单侧头脉冲异常、方向固定眼震、无眼位偏斜构成偏向周围的组合。仍应结合听力与神经检查，处理与该组合不一致的线索。",
          metrics: [
            {
              label: "HINTS 使用条件",
              value: r.applicable
                ? r.trained
                  ? "情境适用，检查者已受训"
                  : "情境适用，仍需受训检查者"
                : "病程或眼震条件不适用",
            },
            { label: "下一步", value: label },
          ],
          explanation:
            "HINTS 指头脉冲、眼震及眼位偏斜三项合读；本页展示线索逻辑。新发听力下降、严重步态异常和神经症状也需纳入判断。",
        };
      },
      takeaway:
        "HINTS 的价值依赖合适人群和受训检查者。单个“正常”或“异常”结果无法独立排除卒中。",
      sources: [S.acute],
    },
    {
      id: "pppd",
      chapter: "conditions",
      title: "PPPD：持续病程与情境加重",
      question: "症状长期存在，为什么在站立、移动和复杂视觉中更明显？",
      lead: "把病程放到月历上，再逐个加入加重情境；观察“持续的底色”和“情境中的波动”。",
      controls: [
        range("months", "症状已持续", 4, 1, 6, 1, "个月"),
        sel("days", "出现频率", "most", [
          ["most", "多数日都有"],
          ["occasional", "仅偶尔发作"],
        ]),
        sel("upright", "直立时更明显", "yes", [
          ["yes", "是"],
          ["no", "否"],
        ]),
        sel("motion", "主动或被动运动加重", "yes", [
          ["yes", "是"],
          ["no", "否"],
        ]),
        sel("visual", "复杂或移动视觉加重", "yes", [
          ["yes", "是"],
          ["no", "否"],
        ]),
        sel("impact", "明显困扰或影响活动", "yes", [
          ["yes", "是"],
          ["no", "未达到"],
        ]),
      ],
      presets: [
        {
          label: "持续两个月：继续记录",
          values: {
            months: 2,
            days: "most",
            upright: "yes",
            motion: "yes",
            visual: "yes",
            impact: "yes",
          },
        },
        {
          label: "多数日持续四个月",
          values: {
            months: 4,
            days: "most",
            upright: "yes",
            motion: "yes",
            visual: "yes",
            impact: "yes",
          },
        },
        {
          label: "持续4个月：仅视觉加重",
          values: {
            months: 4,
            days: "most",
            upright: "no",
            motion: "no",
            visual: "yes",
            impact: "yes",
          },
        },
      ],
      render(s) {
        const m = Number(s.months),
          r = pppdEvidence(s),
          contexts = aggravatingContexts(s);
        let b = text(35, 40, "虚构病程：持续症状可以有明显波动", C.ink, 24);
        for (let k = 0; k < 6; k++) {
          const xx = 40 + k * 143;
          b +=
            rect(xx, 74, 128, 102, k < m ? "#e0f0f3" : "#f1f4f6") +
            text(xx + 64, 103, `第 ${k + 1} 月`, C.ink, 20, "middle");
          for (let j = 0; j < 20; j++) {
            const on = k < m && (s.days === "most" ? j % 5 !== 0 : j % 7 === 0);
            b += circle(
              xx + 18 + (j % 5) * 23,
              125 + Math.floor(j / 5) * 12,
              4,
              on ? C.teal : "#d3dee4",
            );
          }
        }
        b +=
          line(
            40 + 3 * 143 - 7,
            65,
            40 + 3 * 143 - 7,
            187,
            C.orange,
            3,
            "5 4",
          ) + text(40 + 3 * 143 - 7, 215, "满 3 个月", C.orange, 20, "middle");
        const scenarios = [
          ["安静坐位", false],
          ["直立", s.upright === "yes"],
          ["运动", s.motion === "yes"],
          ["复杂视觉", s.visual === "yes"],
        ];
        scenarios.forEach(([label, active], i) => {
          const xx = 80 + i * 215,
            h = active ? 98 : 35;
          b +=
            rect(xx, 365 - h, 140, h, active ? "#dcd6fb" : "#dcebf0") +
            text(
              xx + 70,
              355,
              i === 0 ? "症状底色" : active ? "加重" : "未加重",
              active ? C.purple : C.teal,
              18,
              "middle",
            ) +
            text(xx + 70, 397, label, active ? C.purple : C.teal, 20, "middle");
        });
        b += text(38, 250, "下图表示相对加重关系，不是症状评分", C.muted, 19);
        return {
          svg: svg("PPPD 病程与加重情境", b),
          feedback: `已经记录 ${m} 个月，${r.pattern ? "多数日有症状" : "症状仅偶尔出现"}；${r.duration ? "达到持续至少 3 个月这一病程条件" : "尚未达到至少 3 个月的病程条件"}。${r.aggravation ? "直立、运动和复杂视觉三类情境均会加重症状。" : contexts.present.length ? `已记录的加重情境是${contexts.present.join("、")}；${contexts.absent.join("、")}未加重，当前不具备三类情境均加重这一条件。` : "三类情境均未加重，当前不具备这一加重条件。"}${r.impact ? "症状已影响活动，应具体了解回避了哪些生活任务。" : "当前未达到明显困扰或功能影响这一条件。"}`,
          metrics: [
            { label: "病程", value: m + " 个月" },
            {
              label: "已描述的加重情境",
              value:
                [s.upright, s.motion, s.visual].filter((x) => x === "yes")
                  .length + " / 3",
            },
          ],
          explanation:
            "PPPD 属于功能性前庭障碍，可与其他前庭病或焦虑共存。完整诊断还需核对诱发事件及其他更合适的解释。症状是真实体验，沟通从具体活动困难开始。",
        };
      },
      takeaway:
        "把持续症状、加重情境、诱发事件和生活影响连起来；“检查没有结构性异常”并不等于症状不存在。",
      sources: [S.pppd],
    },
  ];
  globalThis.VEST_LESSONS = (globalThis.VEST_LESSONS || []).concat(lessons);
  if (typeof module !== "undefined" && module.exports)
    module.exports = {
      lessons,
      models: {
        particle,
        canalFrame,
        settlingState,
        envelope,
        eyeMotion,
        durationMatches,
        onsetProfile,
        aggravatingContexts,
        comparison,
        acuteDecision,
        pppdEvidence,
      },
    };
})();
