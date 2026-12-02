/* Original interactive teaching models, Beijing Language and Culture University Ding Lab. MIT. */
(function () {
  "use strict";
  const C = {
    ink: "#172b3a",
    muted: "#526878",
    teal: "#0e7490",
    purple: "#6d5ce7",
    orange: "#d97706",
    grid: "#dbe5eb",
    pale: "#f0f6fa",
    red: "#c44747",
    blue: "#285bb2",
  };
  const esc = (s) =>
    String(s).replace(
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
  const fmt = (n, d = 1) => Number(n.toFixed(d)).toString();
  const txt = (x, y, s, color = C.ink, size = 20, anchor = "start") =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${esc(s)}</text>`;
  const line = (x1, y1, x2, y2, color = C.grid, width = 2, dash = "") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const rect = (x, y, w, h, fill = C.pale, stroke = "none", r = 10) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const circle = (x, y, r, fill = "white", stroke = C.ink) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  const path = (pts, color = C.teal, width = 3, dash = "") =>
    `<path d="${pts.map((p, i) => (i ? "L" : "M") + p.map((v) => fmt(v, 3)).join(" ")).join(" ")}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const svg = (title, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 460" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="900" height="460" fill="white"/>${body}</svg>`;
  const select = (id, label, value, options) => ({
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
  const source = (title, url) => ({ title, url });
  const S = {
    grace: source(
      "SAEM：GRACE-3 急性眩晕指南（2023）",
      "https://www.saem.org/publications/grace/grace-3",
    ),
    hit: source(
      "Suh 等：护目镜滑移对 vHIT 的影响（2017）",
      "https://pubmed.ncbi.nlm.nih.gov/27956722/",
    ),
    hitValidation: source(
      "MacDougall 等：vHIT 诊断准确性的原始验证（2009）",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC2890997/",
    ),
    caloric: source(
      "BSA：冷热试验推荐程序，Jongkees 公式",
      "https://www.thebsa.org.uk/wp-content/uploads/2023/10/Recommended-procedure-for-the-Caloric-test.pdf",
    ),
    vemp: source(
      "AAN：cVEMP 与 oVEMP 临床应用指南（2017）",
      "https://www.neurology.org/doi/10.1212/WNL.0000000000004690",
    ),
    pediatric: source(
      "美国听力学会：儿童前庭功能评估临床共识",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC12648152/",
    ),
    posture: source(
      "Shirley Ryan AbilityLab：感觉相互作用平衡检查",
      "https://www.sralab.org/rehabilitation-measures/clinical-test-sensory-interaction-balance",
    ),
    hearing: source(
      "AAO-HNS：梅尼埃病临床实践指南（2020）",
      "https://aao-hnsfjournals.onlinelibrary.wiley.com/doi/10.1177/0194599820909438",
    ),
    audiometry: source(
      "ASHA：手工纯音听阈检查指南",
      "https://www.asha.org/policy/GL2005-00014/",
    ),
    symbols: source(
      "ASHA：听力图符号",
      "https://www.asha.org/policy/GL1990-00006/",
    ),
  };
  function historyModel(s) {
    const continuous = s.pattern === "continuous",
      starts = s.trigger === "starts";
    const kind = continuous
      ? "持续性症状"
      : starts
        ? "触发性发作"
        : "自发性发作";
    const timing = {
      seconds: "约 20 秒",
      minutes: "约 20 分钟",
      hours: "约 1 小时",
      days: "约 2 天",
    }[s.duration];
    const next = continuous
      ? "继续问起病时间、行走能力、神经症状及伴随听力变化。"
      : starts
        ? "继续问具体动作、动作与发作的时间关系、停止后多久缓解。"
        : "继续问发作频率、耳部症状、偏头痛特征及发作间期状态。";
    const pulse = (t, onset, duration, height) => {
      const u = (t - onset) / duration;
      return u > 0 && u < 1 ? height * Math.sin(Math.PI * u) ** 2 : 0;
    };
    const actions =
      s.trigger === "none" ? [] : continuous ? [0.4] : [0.25, 0.65];
    const signal = (t) => {
      if (continuous)
        return 0.62 + (actions.length ? pulse(t, 0.4, 0.18, 0.25) : 0);
      if (starts)
        return actions.reduce(
          (sum, onset) => sum + pulse(t, onset, 0.2, 0.8),
          0,
        );
      const baseline = pulse(t, 0.15, 0.3, 0.45) + pulse(t, 0.55, 0.3, 0.45);
      return (
        baseline +
        actions.reduce((sum, onset) => sum + pulse(t, onset, 0.12, 0.35), 0)
      );
    };
    return {
      continuous,
      actions,
      signal,
      kind,
      timing,
      next,
      trigger:
        continuous && starts
          ? "症状原本已持续存在：此处记录为动作加重。"
          : s.trigger === "worsens"
            ? "动作让已有症状加重，并未新触发一次发作。"
            : starts
              ? "动作出现之前无症状，动作后开始一次发作。"
              : "当前没有明确动作触发。",
    };
  }
  function caloricModel({ rw, rc, lw, lc }) {
    rw = Number(rw);
    rc = Number(rc);
    lw = Number(lw);
    lc = Number(lc);
    const right = rw + rc,
      left = lw + lc,
      total = right + left,
      rightBeating = rw + lc,
      leftBeating = lw + rc;
    return {
      rw,
      rc,
      lw,
      lc,
      right,
      left,
      total,
      rightBeating,
      leftBeating,
      uw: total ? (100 * (right - left)) / total : null,
      dp: total ? (100 * (rightBeating - leftBeating)) / total : null,
    };
  }
  const gaussian = (t, m, w) => Math.exp(-0.5 * ((t - m) / w) ** 2);
  function hitModel(s) {
    const gain = Number(s.gain),
      latency = Number(s.saccade),
      artifact = s.artifact === "slip";
    const head = (t) =>
      t >= 0 && t <= 140 ? 200 * Math.sin((Math.PI * t) / 140) ** 2 : 0;
    const smooth = (t) => gain * head(t);
    const catchup = (t) =>
      (1 - gain) *
      (14000 / (14 * Math.sqrt(2 * Math.PI))) *
      gaussian(t, latency, 14);
    const bump = (t) =>
      artifact ? 105 * gaussian(t, 43, 9) - 55 * gaussian(t, 115, 10) : 0;
    const recorded = (t) => smooth(t) + catchup(t) + bump(t);
    return {
      head,
      smooth,
      catchup,
      recorded,
      gain,
      artifact,
      latency,
      apparent60: recorded(60) / head(60),
    };
  }
  function vempModel(s) {
    const c = s.type === "c",
      activation = Number(s.activation),
      older = s.age === "older";
    const scale = (activation / 100) * (older ? 0.55 : 1);
    const trace = (t) =>
      scale *
      (c
        ? gaussian(t, 13, 2.2) - 0.8 * gaussian(t, 23, 3)
        : -gaussian(t, 10, 1.8) + 0.8 * gaussian(t, 15, 2.2));
    return {
      c,
      activation,
      older,
      scale,
      trace,
      organ: c ? "球囊为主" : "椭圆囊为主",
      nerve: c ? "前庭下神经为主" : "前庭上神经为主",
      record: c ? "同侧胸锁乳突肌" : "对侧眼外肌区域",
      peaks: c ? "p13 / n23" : "n10 / p15",
    };
  }
  function postureModel(s) {
    const closed = s.eyes === "closed",
      foam = s.surface === "foam",
      profile = s.profile;
    const vision = closed ? 0 : 1,
      body = foam ? 0.25 : 1,
      vest = profile === "vestibular" ? 0.3 : 1;
    const weightedVision = vision * (profile === "visual" ? 2 : 1);
    const support = weightedVision + body + vest;
    const sway =
      11 + 38 / (support + 0.15) + (closed && profile === "visual" ? 18 : 0);
    return {
      closed,
      foam,
      vision,
      body,
      vest,
      sway,
      support,
      weights: [weightedVision / support, body / support, vest / support],
    };
  }
  function hearingModel(s) {
    const repeat = s.visit === "repeat";
    const left = [10, 10, 10, 10, 15, 15],
      freq = [250, 500, 1000, 2000, 4000, 8000];
    let air, bone;
    if (s.pattern === "fluctuating") {
      air = repeat ? [20, 20, 20, 15, 15, 20] : [45, 40, 30, 20, 15, 20];
      bone = air.slice();
    } else if (s.pattern === "high") {
      air = [10, 10, 15, 25, 50, 65];
      bone = air.slice();
    } else {
      air = [40, 40, 35, 30, 25, 25];
      bone = [10, 10, 10, 10, 15, 15];
    }
    return {
      air,
      bone: bone.slice(0, 5),
      boneFreq: freq.slice(0, 5),
      left,
      freq,
      repeat,
      lowChange: s.pattern === "fluctuating" && repeat ? 25 : 0,
    };
  }
  const lessons = [
    {
      id: "history",
      chapter: "assessment",
      title: "先画出症状的时间线",
      question: "“转头更晕”和“转头才晕”，下一步询问相同吗？",
      lead: "切换三个病史片段，先看症状在动作前是否已经存在。再改变持续时间，练习把病史放进合适的评估情境。",
      controls: [
        select("pattern", "症状如何出现", "episodic", [
          ["episodic", "分次发作，间歇缓解"],
          ["continuous", "持续存在"],
        ]),
        select("trigger", "动作与症状的关系", "starts", [
          ["starts", "动作后才开始"],
          ["worsens", "动作使已有症状加重"],
          ["none", "无明确动作诱发"],
        ]),
        select("duration", "一次发作 / 已持续时间", "seconds", [
          ["seconds", "约 20 秒"],
          ["minutes", "约 20 分钟"],
          ["hours", "约 1 小时"],
          ["days", "约 2 天"],
        ]),
      ],
      presets: [
        {
          label: "翻身后短暂发作",
          values: {
            pattern: "episodic",
            trigger: "starts",
            duration: "seconds",
          },
        },
        {
          label: "一直晕，转头更重",
          values: {
            pattern: "continuous",
            trigger: "worsens",
            duration: "days",
          },
        },
        {
          label: "无诱因反复一小时",
          values: { pattern: "episodic", trigger: "none", duration: "hours" },
        },
      ],
      render(s) {
        const m = historyModel(s);
        let b =
          txt(50, 40, "症状强度（示意）", C.muted, 18) +
          line(70, 315, 845, 315, C.ink) +
          line(70, 85, 70, 315, C.ink) +
          txt(70, 355, "观察开始", C.muted, 18) +
          txt(845, 355, "观察结束", C.muted, 18, "end");
        const values = Array.from({ length: 121 }, (_, i) => {
          const t = i / 120;
          return [70 + t * 775, 315 - m.signal(t) * 220];
        });
        b += path(values, C.purple, 4);
        if (m.actions.length) {
          for (const t of m.actions) {
            let x = 70 + t * 775;
            b +=
              line(x, 105, x, 315, C.orange, 2, "5 5") +
              txt(x, 85, "动作", C.orange, 20, "middle");
          }
        }
        b +=
          rect(80, 380, 740, 55) +
          txt(450, 414, m.kind + " · " + m.timing, C.teal, 24, "middle");
        return {
          svg: svg("症状时间线与动作位置", b),
          feedback:
            m.trigger + " 这段病史应先按“" + m.kind + "”组织。" + m.next,
          metrics: [
            { label: "时间特点", value: m.kind },
            { label: "持续时间", value: m.timing },
          ],
          explanation:
            "横轴是病史顺序，曲线高度只用于比较症状是否存在。持续性眩晕中的头动加重，与无症状状态下的动作触发，是两条不同线索。",
        };
      },
      takeaway:
        "先确定时间特点和触发因素，再选择检查；“旋转”“头昏”等词不能单独决定病因。",
      sources: [S.grace],
    },
    {
      id: "vhit",
      chapter: "assessment",
      title: "vHIT：看波形，再读增益",
      question: "眼球没有补足转头角度时，图上会出现什么？",
      lead: "先降低平滑眼动增益，再移动补偿扫视的时间。最后加入护目镜滑移，观察记录波形如何偏离真正的眼动。",
      controls: [
        range("gain", "平滑前庭眼反射增益", 1, 0.3, 1, 0.05),
        range("saccade", "补偿扫视出现时间", 175, 80, 210, 5, "ms"),
        select("artifact", "记录条件", "clean", [
          ["clean", "清洁记录"],
          ["slip", "加入护目镜滑移伪差"],
        ]),
      ],
      presets: [
        {
          label: "头眼速度匹配",
          values: { gain: 1, artifact: "clean", saccade: 175 },
        },
        {
          label: "不足后快速追上",
          values: { gain: 0.5, artifact: "clean", saccade: 175 },
        },
        {
          label: "同样眼动，加上滑移",
          values: { gain: 0.5, artifact: "slip", saccade: 175 },
        },
      ],
      render(s) {
        const m = hitModel(s),
          x = (t) => 80 + (t / 250) * 740,
          y = (v) => 345 - (v / 400) * 240;
        let b = txt(60, 38, "速度（°/s）· 眼速翻转符号后叠加", C.muted, 18);
        [0, 100, 200, 300, 400].forEach(
          (v) =>
            (b +=
              line(80, y(v), 820, y(v)) +
              txt(65, y(v) + 6, v, C.muted, 18, "end")),
        );
        [0, 50, 100, 150, 200, 250].forEach(
          (t) =>
            (b +=
              line(x(t), 100, x(t), 345, C.grid, 1) +
              txt(x(t), 375, t, C.muted, 18, "middle")),
        );
        const series = (f) =>
          Array.from({ length: 251 }, (_, t) => [x(t), y(f(t))]);
        b +=
          path(series(m.head), C.ink, 4) +
          path(series(m.smooth), C.teal, 4, "8 5") +
          path(series(m.recorded), C.orange, 3);
        if (m.gain < 1)
          b +=
            line(x(m.latency), 95, x(m.latency), 345, C.purple, 2, "4 5") +
            txt(
              x(m.latency),
              80,
              m.latency < 140 ? "隐性扫视" : "显性扫视",
              C.purple,
              20,
              "middle",
            );
        b +=
          txt(80, 421, "黑：头速", C.ink, 20) +
          txt(255, 421, "青虚线：平滑眼速", C.teal, 20) +
          txt(550, 421, "橙：记录眼速", C.orange, 20) +
          txt(820, 400, "时间（ms）", C.muted, 18, "end");
        const text =
          m.gain === 1
            ? "平滑眼速与头速相配，无需额外补偿扫视。"
            : `平滑眼速只有头速的 ${fmt(m.gain * 100, 0)}%，${m.latency} ms 出现补偿扫视，帮助视线重新接近目标。`;
        return {
          svg: svg("vHIT模拟头眼速度及补偿扫视", b),
          feedback:
            text +
            (m.artifact
              ? " 护目镜滑移加入了额外隆起和凹陷；记录曲线的改变不等于眼反射本身改变。"
              : " 比较扫视发生在头动过程中还是头动之后。"),
          metrics: [
            { label: "模型平滑增益", value: fmt(m.gain, 2) },
            { label: "60 ms 瞬时记录比值", value: fmt(m.apparent60, 2) },
          ],
          explanation:
            "模拟的是水平头脉冲。两条曲线为便于比较已对眼速取反；真实眼动方向与转头相反。增益算法、扫视、重复试次和记录质量需一起看。",
        };
      },
      takeaway:
        "vHIT评估快速头动时的前庭眼反射；低增益、补偿扫视及技术伪差需要相互核对。",
      sources: [S.hitValidation, S.hit],
    },
    {
      id: "caloric",
      chapter: "assessment",
      title: "冷热试验：左右差与方向差",
      question: "同样四个反应，为什么能算出两种不同的不对称？",
      lead: "改变四次反应的峰值慢相速度。左图按耳分组，右图按眼震快相方向重排，观察“哪只耳较弱”和“哪个方向较强”的区别。",
      controls: [
        range("rw", "右温 RW", 20, 0, 60, 1, "°/s"),
        range("rc", "右冷 RC", 20, 0, 60, 1, "°/s"),
        range("lw", "左温 LW", 20, 0, 60, 1, "°/s"),
        range("lc", "左冷 LC", 20, 0, 60, 1, "°/s"),
      ],
      presets: [
        { label: "四次反应相同", values: { rw: 20, rc: 20, lw: 20, lc: 20 } },
        { label: "只降低左耳反应", values: { rw: 30, rc: 30, lw: 10, lc: 10 } },
        {
          label: "左右耳总和相同，方向不同",
          values: { rw: 30, rc: 10, lw: 10, lc: 30 },
        },
      ],
      render(s) {
        const m = caloricModel(s);
        let b =
          txt(225, 45, "按刺激耳分组", C.ink, 23, "middle") +
          txt(675, 45, "按眼震快相方向分组", C.ink, 23, "middle");
        const bars = [
          {
            x: 95,
            a: m.rw,
            b: m.rc,
            top: "右耳",
            bottom: "RW + RC",
            c: C.teal,
            d: C.purple,
          },
          {
            x: 265,
            a: m.lw,
            b: m.lc,
            top: "左耳",
            bottom: "LW + LC",
            c: C.orange,
            d: C.blue,
          },
          {
            x: 545,
            a: m.rw,
            b: m.lc,
            top: "右向",
            bottom: "RW + LC",
            c: C.teal,
            d: C.blue,
          },
          {
            x: 715,
            a: m.lw,
            b: m.rc,
            top: "左向",
            bottom: "LW + RC",
            c: C.orange,
            d: C.purple,
          },
        ];
        [
          ["RW", m.rw, C.teal],
          ["RC", m.rc, C.purple],
          ["LW", m.lw, C.orange],
          ["LC", m.lc, C.blue],
        ].forEach(([name, value, color], i) => {
          b +=
            rect(80 + i * 205, 76, 20, 20, color, "none", 4) +
            txt(108 + i * 205, 94, name + " = " + value, color, 18);
        });
        bars.forEach((q) => {
          const scale = 1.5,
            h = q.a * scale,
            h2 = q.b * scale;
          b +=
            rect(q.x, 330 - h, 90, h, q.c, "none", 0) +
            rect(q.x, 330 - h - h2, 90, h2, q.d, "none", 0) +
            txt(q.x + 45, 350, q.top, C.ink, 20, "middle") +
            txt(q.x + 45, 380, q.bottom, C.muted, 18, "middle") +
            txt(q.x + 45, 315 - h - h2, fmt(q.a + q.b, 0), C.ink, 22, "middle");
        });
        b +=
          line(50, 330, 410, 330, C.ink) +
          line(495, 330, 855, 330, C.ink) +
          txt(
            450,
            425,
            "每个色块只换分组，不改变原始数值",
            C.muted,
            20,
            "middle",
          );
        const uw =
          m.uw === null
            ? "无总反应"
            : m.uw === 0
              ? "左右总和相同"
              : `${m.uw > 0 ? "左" : "右"}耳反应较小，差值占总反应 ${fmt(Math.abs(m.uw))}%`;
        const dp =
          m.dp === null
            ? "无法计算"
            : m.dp === 0
              ? "两个方向总和相同"
              : `${m.dp > 0 ? "右向" : "左向"}反应较强，差值占总反应 ${fmt(Math.abs(m.dp))}%`;
        return {
          svg: svg("冷热反应按刺激耳及眼震方向分别分组", b),
          feedback: `按耳比较：${uw}。按方向比较：${dp}。`,
          metrics: [
            {
              label: "左右差（右减左）",
              value: m.uw === null ? "未定义" : fmt(m.uw) + "%",
            },
            {
              label: "方向差（右向减左向）",
              value: m.dp === null ? "未定义" : fmt(m.dp) + "%",
            },
          ],
          explanation:
            "输入均为峰值慢相速度的非负大小。左右差＝[(RW+RC)−(LW+LC)]/总和；方向差＝[(RW+LC)−(LW+RC)]/总和。正的左右差表示左耳反应较小；正的方向差表示右向更强。判读还要核对自发眼震、耳部传热条件与本实验室参考范围。",
        };
      },
      takeaway:
        "单侧减弱比较两耳的总反应；优势偏向比较两种快相方向，不能把优势方向直接当作病变侧。",
      sources: [S.caloric],
    },
    {
      id: "vemp",
      chapter: "assessment",
      title: "VEMP：通路与记录条件",
      question: "波形变小，一定是耳石器功能变差了吗？",
      lead: "保持反射通路不变，先降低记录条件的完成度。再切换 cVEMP 与 oVEMP，看刺激侧、记录侧和波形极性怎样改变。",
      controls: [
        select("type", "选择反射", "c", [
          ["c", "cVEMP：颈肌反射"],
          ["o", "oVEMP：眼肌反射"],
        ]),
        range(
          "activation",
          "记录条件完成度（肌肉激活 / 维持上视）",
          100,
          0,
          100,
          10,
          "%",
        ),
        select("age", "年龄情境", "younger", [
          ["younger", "较年轻成人"],
          ["older", "老年成人情境"],
        ]),
      ],
      presets: [
        {
          label: "同一路径，记录条件充分",
          values: { type: "c", activation: 100, age: "younger" },
        },
        {
          label: "放松颈肌，波形变小",
          values: { type: "c", activation: 20, age: "younger" },
        },
        {
          label: "换看对侧眼肌反射",
          values: { type: "o", activation: 100, age: "younger" },
        },
      ],
      render(s) {
        const m = vempModel(s),
          nodes = m.c
            ? ["刺激右耳", "球囊为主", "前庭下神经", "同侧颈肌"]
            : ["刺激右耳", "椭圆囊为主", "前庭上神经", "对侧眼肌"];
        let b = "";
        nodes.forEach((t, i) => {
          const x = 35 + i * 220;
          b +=
            rect(x, 35, 175, 65, i === 3 ? "#e9e5fb" : "#e4f2f6") +
            txt(x + 87.5, 75, t, i === 3 ? C.purple : C.teal, 20, "middle");
          if (i < 3) b += line(x + 175, 68, x + 220, 68, C.muted, 2);
        });
        const x = (t) => 85 + (t / 40) * 730,
          y = (v) => 260 - v * 95;
        [-1, 0, 1].forEach(
          (v) =>
            (b +=
              line(85, y(v), 815, y(v)) +
              txt(67, y(v) + 6, fmt(v), C.muted, 18, "end")),
        );
        [0, 10, 20, 30, 40].forEach(
          (t) => (b += txt(x(t), 390, t, C.muted, 18, "middle")),
        );
        b +=
          path(
            Array.from({ length: 201 }, (_, i) => [
              x(i / 5),
              y(m.trace(i / 5)),
            ]),
            C.purple,
            4,
          ) +
          txt(65, 138, "幅度（示意单位）", C.muted, 18) +
          txt(815, 417, "潜伏期（ms）", C.muted, 18, "end") +
          txt(85, 430, m.peaks + "：典型波峰命名", C.purple, 20);
        return {
          svg: svg("VEMP通路及随记录条件改变的模拟波形", b),
          feedback: `${m.c ? "cVEMP 主要记录同侧胸锁乳突肌反应" : "oVEMP 主要记录对侧眼外肌区域反应"}。当前记录条件为 ${m.activation}%，波形${m.activation === 0 ? "未呈现" : m.activation < 50 ? "明显变小" : "较清楚"}；此时反射通路设定没有改变。${m.older ? "年龄情境也让幅度减小，需使用年龄匹配的参考资料。" : ""}`,
          metrics: [
            { label: "主要感受器", value: m.organ },
            { label: "记录位置", value: m.record },
          ],
          explanation:
            "cVEMP 的背景颈肌收缩影响原始幅度；oVEMP 受上视、眼位与记录条件影响。本图用同一个完成度参数概括这些因素，幅度系数是教学设定。刺激方式、年龄和实验室参考范围也参与判读。",
        };
      },
      takeaway:
        "VEMP 是反射通路的诱发肌电记录。先判断记录条件和重复性，再联系感受器、神经通路与临床问题。",
      sources: [S.vemp, S.pediatric],
    },
    {
      id: "posture",
      chapter: "assessment",
      title: "四种感觉条件下的站立",
      question: "闭眼再站上泡沫，哪两类线索先后变得不可靠？",
      lead: "先保持睁眼站在硬地面，再逐个改变视觉与支撑面。观察可用线索和模拟身体摆动同时发生的变化。",
      controls: [
        select("eyes", "视觉条件", "open", [
          ["open", "睁眼"],
          ["closed", "闭眼"],
        ]),
        select("surface", "支撑面", "firm", [
          ["firm", "稳定硬地面"],
          ["foam", "泡沫面"],
        ]),
        select("profile", "教学情境", "balanced", [
          ["balanced", "三类线索可用"],
          ["visual", "更依赖视觉"],
          ["vestibular", "前庭线索较弱"],
        ]),
      ],
      presets: [
        {
          label: "睁眼，硬地面",
          values: { eyes: "open", surface: "firm", profile: "balanced" },
        },
        {
          label: "只闭眼",
          values: { eyes: "closed", surface: "firm", profile: "balanced" },
        },
        {
          label: "闭眼，再换泡沫",
          values: { eyes: "closed", surface: "foam", profile: "balanced" },
        },
      ],
      render(s) {
        const m = postureModel(s);
        let b =
          txt(225, 43, "可用感觉线索", C.ink, 23, "middle") +
          txt(655, 43, "身体摆动轨迹（示意）", C.ink, 23, "middle");
        [
          ["视觉", m.vision],
          ["足底 / 本体", m.body],
          ["前庭", m.vest],
        ].forEach(([label, v], i) => {
          let y = 95 + i * 85;
          b +=
            txt(45, y + 25, label, C.ink, 20) +
            rect(190, y, 220, 32, C.pale) +
            rect(190, y, 220 * v, 32, [C.teal, C.orange, C.purple][i]) +
            txt(
              410,
              y + 57,
              v === 0 ? "暂不可用" : v === 1 ? "可用" : "可靠性下降",
              C.muted,
              18,
              "end",
            );
        });
        b +=
          line(490, 245, 830, 245) +
          line(660, 85, 660, 390) +
          circle(660, 245, 100, "none", C.grid);
        const pts = Array.from({ length: 241 }, (_, i) => {
          let t = (i / 240) * 16;
          return [
            660 + m.sway * (Math.sin(t * 1.3) + 0.25 * Math.sin(t * 4.3)),
            245 + m.sway * (Math.cos(t * 0.9) + 0.2 * Math.cos(t * 3.1)),
          ];
        });
        b +=
          path(pts, C.purple, 2) +
          circle(pts.at(-1)[0], pts.at(-1)[1], 5, C.orange, C.orange) +
          txt(
            660,
            418,
            (m.closed ? "闭眼" : "睁眼") +
              " · " +
              (m.foam ? "泡沫面" : "硬地面"),
            C.teal,
            22,
            "middle",
          );
        return {
          svg: svg("感觉条件改变与模拟身体摆动", b),
          feedback: `${m.closed ? "闭眼移除了视觉线索" : "睁眼保留视觉线索"}；${m.foam ? "泡沫让足底与支撑面相关信息更不可靠" : "稳定地面提供较可靠的足底与本体线索"}。${m.closed && m.foam ? "两者同时受限时，对前庭信息的依赖增加。" : "下一步只改变一种条件，比较摆动怎样变化。"}${s.profile === "vestibular" ? "当前前庭线索较弱，身体更难维持稳定。" : ""}`,
          metrics: [
            { label: "视觉", value: m.closed ? "不可用" : "可用" },
            { label: "支撑面线索", value: m.foam ? "可靠性下降" : "较可靠" },
          ],
          explanation:
            "这是 mCTSIB 四条件的概念模型，轨迹不是实测数据或评分。检查观察感觉条件变化后的站立表现；肌力、注意、疼痛等也可影响结果，单一条件失稳不能定位某侧前庭病变。",
        };
      },
      takeaway:
        "平衡检查是在改变信息条件后观察功能表现。比较条件比孤立看一次“站不稳”更有解释力。",
      sources: [S.posture],
    },
    {
      id: "hearing",
      chapter: "assessment",
      title: "把听力图放回眩晕病史",
      question: "低频听阈变差，再恢复，增加了哪条临床线索？",
      lead: "切换听力图形态与两次测量，追踪同一耳的听阈变化；再加入眩晕病史，看哪些信息还需要继续询问。",
      controls: [
        select("pattern", "模拟听力图", "fluctuating", [
          ["fluctuating", "右耳低频感音听力变化"],
          ["high", "右耳高频感音听力下降"],
          ["conductive", "右耳气骨导间距"],
        ]),
        select("visit", "测量时点", "first", [
          ["first", "第一次测量"],
          ["repeat", "复查"],
        ]),
        select("context", "眩晕病史片段", "unknown", [
          ["unknown", "尚未询问清楚"],
          ["episodic", "反复自发发作，约 1 小时"],
          ["positional", "翻身后数十秒，间歇缓解"],
        ]),
      ],
      presets: [
        {
          label: "先看低频听阈升高",
          values: {
            pattern: "fluctuating",
            visit: "first",
            context: "unknown",
          },
        },
        {
          label: "复查时低频改善",
          values: {
            pattern: "fluctuating",
            visit: "repeat",
            context: "unknown",
          },
        },
        {
          label: "加入一小时自发发作",
          values: {
            pattern: "fluctuating",
            visit: "repeat",
            context: "episodic",
          },
        },
      ],
      render(s) {
        const m = hearingModel(s),
          x = (i) => 110 + i * 135,
          y = (v) => 90 + (v / 80) * 260;
        let b =
          txt(75, 35, "模拟纯音听力图", C.ink, 24) +
          txt(75, 65, "听阈（dB HL）· 越往下，听阈越高", C.muted, 18);
        [0, 20, 40, 60, 80].forEach(
          (v) =>
            (b +=
              line(100, y(v), 805, y(v)) +
              txt(80, y(v) + 6, v, C.muted, 18, "end")),
        );
        m.freq.forEach(
          (f, i) =>
            (b +=
              line(x(i), 90, x(i), 350, C.grid, 1) +
              txt(x(i), 381, f, C.muted, 18, "middle")),
        );
        b +=
          path(
            m.air.map((v, i) => [x(i), y(v)]),
            C.red,
            2,
          ) +
          path(
            m.bone.map((v, i) => [x(i) - 7, y(v)]),
            C.orange,
            2,
            "5 4",
          ) +
          path(
            m.left.map((v, i) => [x(i), y(v)]),
            C.blue,
            2,
          );
        m.air.forEach((v, i) => (b += circle(x(i), y(v), 7, "white", C.red)));
        m.bone.forEach(
          (v, i) =>
            (b += txt(x(i) - 13, y(v) + 6, "[", C.orange, 22, "middle")),
        );
        m.left.forEach(
          (v, i) =>
            (b +=
              line(x(i) - 6, y(v) - 6, x(i) + 6, y(v) + 6, C.blue, 2) +
              line(x(i) - 6, y(v) + 6, x(i) + 6, y(v) - 6, C.blue, 2)),
        );
        b +=
          txt(110, 430, "○ 右气导", C.red, 20) +
          txt(330, 430, "[ 右掩蔽骨导", C.orange, 20) +
          txt(550, 430, "× 左气导", C.blue, 20) +
          txt(805, 407, "频率（Hz）", C.muted, 18, "end");
        let description =
          s.pattern === "fluctuating"
            ? m.repeat
              ? "右耳低频阈值较第一次改善，保留了“波动”的纵向证据。"
              : "右耳低频的气骨导阈值一同升高，图中没有明显气骨导间距。"
            : s.pattern === "high"
              ? "右耳听阈主要在高频升高，形态与低频波动例子不同。"
              : "右耳气导阈值高于骨导，呈气骨导间距，需结合中耳评估。";
        let context =
          s.context === "unknown"
            ? "继续采集发作时间、耳鸣、耳闷和听力变化的时间关系。"
            : s.context === "episodic"
              ? s.pattern === "fluctuating" && m.repeat
                ? "反复约1小时自发发作与本次记录到的听力波动值得联结评估，还需核对发作次数、侧别、耳鸣耳闷及其他病因。"
                : "已知反复约1小时自发发作，进一步询问有无听力波动、耳鸣或耳闷，并核对发作次数、侧别及其他病因。"
              : "数十秒位置诱发的时间特点需要位置试验线索；听力图本身不能解释全部眩晕。";
        return {
          svg: svg("模拟气骨导听力图与复查变化", b),
          feedback: description + " " + context,
          metrics: [
            { label: "右耳 250 Hz 气导", value: m.air[0] + " dB HL" },
            { label: "当前时点", value: m.repeat ? "复查" : "第一次测量" },
          ],
          explanation:
            "本图右骨导为掩蔽后获得的耳别阈值，用 [ 表示，画至 4000 Hz；8000 Hz 仅显示气导。图形态、侧别及随时间变化要与眩晕和耳部病史相互印证。所有数值为原创教学病例。",
        };
      },
      takeaway:
        "听力检查为听觉—前庭联合判断提供证据；确立病因还需要完整病史、检查与鉴别。",
      sources: [S.hearing, S.audiometry, S.symbols],
    },
  ];
  globalThis.VEST_LESSONS = (globalThis.VEST_LESSONS || []).concat(lessons);
  if (typeof module !== "undefined" && module.exports)
    module.exports = {
      lessons,
      historyModel,
      caloricModel,
      hitModel,
      vempModel,
      postureModel,
      hearingModel,
    };
})();
