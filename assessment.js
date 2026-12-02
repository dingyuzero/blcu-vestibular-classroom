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
    vempMuscle: source(
      "Rosengren：颈肌收缩与 cVEMP 幅度的原始研究（2015）",
      "https://pubmed.ncbi.nlm.nih.gov/25666729/",
    ),
    vempGaze: source(
      "Kantner 与 Gürkov：上视角度与 oVEMP 幅度（2014）",
      "https://pubmed.ncbi.nlm.nih.gov/23988989/",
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
    const durationSeconds = {
      seconds: 20,
      minutes: 1200,
      hours: 3600,
      days: 172800,
    }[s.duration];
    const episodeWidth = continuous ? 1 : starts ? 0.2 : 0.3;
    const windowSeconds = durationSeconds / episodeWidth;
    const timeUnit =
      s.duration === "seconds"
        ? "秒"
        : s.duration === "minutes"
          ? "分钟"
          : "小时";
    const timeDivisor = timeUnit === "秒" ? 1 : timeUnit === "分钟" ? 60 : 3600;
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
      durationSeconds,
      episodeWidth,
      windowSeconds,
      timeUnit,
      timeDivisor,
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
    // A finite 40 ms pulse: the slider denotes onset, not the peak.
    // Its integral is exactly the 14-degree head rotation missing from smooth VOR.
    const saccadeDuration = 40;
    const catchup = (t) => {
      const u = (t - latency) / saccadeDuration;
      return u > 0 && u < 1
        ? (1 - gain) * (28000 / saccadeDuration) * Math.sin(Math.PI * u) ** 2
        : 0;
    };
    const bump = (t) =>
      artifact ? 105 * gaussian(t, 43, 9) - 55 * gaussian(t, 115, 10) : 0;
    const recorded = (t) => smooth(t) + catchup(t) + bump(t);
    const probe = Number(s.probe ?? 60);
    return {
      head,
      smooth,
      catchup,
      recorded,
      gain,
      artifact,
      latency,
      saccadeEnd: latency + saccadeDuration,
      covert: latency < 140,
      probe,
      probeRatio: head(probe) > 1e-6 ? recorded(probe) / head(probe) : null,
      apparent60: recorded(60) / head(60),
    };
  }
  function vempModel(s) {
    const c = s.type === "c",
      emg = Number(s.emg ?? 100),
      older = s.age === "older";
    const gaze = s.gaze || "up";
    const ageScale = older ? 0.55 : 1;
    const scale = (c ? emg : gaze === "up" ? 10 : 3.5) * ageScale;
    const shape = (t) =>
      c
        ? gaussian(t, 13, 2.2) - 0.8 * gaussian(t, 23, 3)
        : -gaussian(t, 10, 1.8) + 0.8 * gaussian(t, 15, 2.2);
    const trace = (t) => scale * shape(t);
    const normalized = (t) => (c && emg > 0 ? trace(t) / emg : null);
    const samples = Array.from({ length: 401 }, (_, i) => trace(i / 10));
    const peakToPeak = Math.max(...samples) - Math.min(...samples);
    return {
      c,
      emg,
      older,
      scale,
      trace,
      normalized,
      gaze,
      peakToPeak,
      normalizedPP: c && emg > 0 ? peakToPeak / emg : null,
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
      firstAir:
        s.pattern === "fluctuating" ? [45, 40, 30, 20, 15, 20] : air.slice(),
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
          txt(845, 370, "时间（" + m.timeUnit + "）", C.muted, 18, "end");
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const x = 70 + t * 775;
          b +=
            line(x, 315, x, 323, C.ink) +
            txt(
              x,
              348,
              fmt((t * m.windowSeconds) / m.timeDivisor, 1),
              C.muted,
              18,
              "middle",
            );
        }
        const values = Array.from({ length: 121 }, (_, i) => {
          const t = i / 120;
          return [70 + t * 775, 315 - m.signal(t) * 220];
        });
        b += path(values, C.purple, 4);
        const episodeStart = m.continuous
          ? 0
          : s.trigger === "starts"
            ? 0.25
            : 0.15;
        const bx = 70 + episodeStart * 775,
          ex = bx + m.episodeWidth * 775;
        b +=
          line(bx, 58, ex, 58, C.purple, 2) +
          line(bx, 51, bx, 65, C.purple) +
          line(ex, 51, ex, 65, C.purple) +
          txt(
            (bx + ex) / 2,
            35,
            (m.continuous ? "已持续 " : "一次发作 ") + m.timing,
            C.purple,
            20,
            "middle",
          );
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
          metrics: [{ label: "时间特点", value: m.kind }],
          explanation:
            "括线标出一次发作或已持续的时段；横轴按所选时长换算，曲线高度示意症状强弱，两次发作间隔为示意。",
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
        {
          ...range("saccade", "补偿扫视开始时间", 175, 80, 210, 5, "ms"),
          hiddenWhen: { gain: 1 },
        },
        select("artifact", "记录条件", "clean", [
          ["clean", "清洁记录"],
          ["slip", "加入护目镜滑移伪差"],
        ]),
        range("probe", "波形读数游标", 60, 0, 250, 5, "ms"),
      ],
      animation: {
        control: "probe",
        duration: 10000,
        loop: false,
        label: "逐步读波形",
      },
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
          values: { artifact: "slip" },
        },
      ],
      render(s) {
        const m = hitModel(s),
          x = (t) => 80 + (t / 260) * 740,
          y = (v) => 330 - (v / 700) * 245;
        let b =
          txt(60, 32, "模拟速度（°/s）· 眼速翻转符号后叠加", C.muted, 18) +
          rect(x(0), 50, x(140) - x(0), 25, "#e4f2f6", "none", 0) +
          txt((x(0) + x(140)) / 2, 70, "头动 0–140 ms", C.teal, 18, "middle") +
          line(x(140), 80, x(140), 365, C.teal, 2, "5 5");
        if (m.gain < 1)
          b += rect(
            x(m.latency),
            82,
            x(m.saccadeEnd) - x(m.latency),
            13,
            "#e9e5fb",
            "none",
            0,
          );
        [-100, 0, 200, 400, 600].forEach(
          (v) =>
            (b +=
              line(80, y(v), 820, y(v)) +
              txt(65, y(v) + 6, v, C.muted, 18, "end")),
        );
        [0, 50, 100, 150, 200, 250].forEach(
          (t) =>
            (b +=
              line(x(t), 110, x(t), 365, C.grid, 1) +
              txt(x(t), 390, t, C.muted, 18, "middle")),
        );
        const series = (f) =>
          Array.from({ length: 261 }, (_, t) => [x(t), y(f(t))]);
        b +=
          path(series(m.head), C.ink, 4) +
          path(series(m.smooth), C.teal, 4, "8 5") +
          path(series(m.recorded), C.orange, 3);
        if (m.gain < 1)
          b +=
            line(x(m.latency), 96, x(m.latency), 365, C.purple, 2, "4 5") +
            txt(
              x(m.latency),
              105,
              m.covert ? "隐性扫视开始" : "显性扫视开始",
              C.purple,
              18,
              "start",
            );
        b +=
          line(x(m.probe), 100, x(m.probe), 365, C.red, 2, "3 4") +
          circle(x(m.probe), y(m.head(m.probe)), 5, "white", C.ink) +
          circle(x(m.probe), y(m.recorded(m.probe)), 5, "white", C.orange);
        b +=
          txt(80, 440, "黑：头速", C.ink, 20) +
          txt(255, 440, "青虚线：平滑眼速", C.teal, 20) +
          txt(550, 440, "橙：记录眼速", C.orange, 20) +
          txt(820, 415, "时间（ms）", C.muted, 18, "end");
        const text =
          m.gain === 1
            ? "平滑眼速与头速相配，已补足转头角度。先降低增益，再观察缺失角度与补偿扫视。"
            : `平滑眼速只有头速的 ${fmt(m.gain * 100, 0)}%。扫视从 ${m.latency} ms 开始，${m.covert ? "开始时头仍在转动，属于隐性扫视" : "开始时头动已结束，属于显性扫视"}。`;
        return {
          svg: svg("vHIT模拟头眼速度及补偿扫视", b),
          feedback:
            text +
            (m.artifact
              ? " 护目镜滑移加入了额外隆起和凹陷；记录曲线的改变不等于眼反射本身改变。"
              : m.gain < 1
                ? " 比较扫视发生在头动过程中还是头动之后。"
                : "") +
            ` 游标 ${m.probe} ms：头速 ${fmt(m.head(m.probe))}°/s，记录眼速 ${fmt(m.recorded(m.probe))}°/s。`,
          metrics: [
            { label: "模型平滑增益", value: fmt(m.gain, 2) },
            {
              label: `${m.probe} ms 瞬时记录比值`,
              value:
                m.probeRatio === null
                  ? "头速为零，不求比值"
                  : fmt(m.probeRatio, 2),
            },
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
        select("stimulus", "追踪一次刺激的去向", "rw", [
          ["rw", "右耳温刺激 RW"],
          ["rc", "右耳冷刺激 RC"],
          ["lw", "左耳温刺激 LW"],
          ["lc", "左耳冷刺激 LC"],
        ]),
      ],
      presets: [
        { label: "四次反应相同", values: { rw: 20, rc: 20, lw: 20, lc: 20 } },
        { label: "四次均小，仍然对称", values: { rw: 2, rc: 2, lw: 2, lc: 2 } },
        { label: "左耳反应较小", values: { rw: 30, rc: 30, lw: 10, lc: 10 } },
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
        const keys = [
          ["rw", "rc"],
          ["lw", "lc"],
          ["rw", "lc"],
          ["lw", "rc"],
        ];
        bars.forEach((q, i) => {
          const scale = 1.5,
            h = q.a * scale,
            h2 = q.b * scale;
          b +=
            rect(q.x, 330 - h, 90, h, q.c, "none", 0) +
            rect(q.x, 330 - h - h2, 90, h2, q.d, "none", 0) +
            txt(q.x + 45, 350, q.top, C.ink, 20, "middle") +
            txt(q.x + 45, 380, q.bottom, C.muted, 18, "middle") +
            txt(q.x + 45, 315 - h - h2, fmt(q.a + q.b, 0), C.ink, 22, "middle");
          if (keys[i][0] === s.stimulus)
            b += rect(q.x - 4, 330 - h - 3, 98, h + 6, "none", C.ink, 2);
          if (keys[i][1] === s.stimulus)
            b += rect(q.x - 4, 330 - h - h2 - 3, 98, h2 + 6, "none", C.ink, 2);
        });
        const chosen = {
          rw: "右温 RW → 右向快相：归入右耳，也归入右向",
          rc: "右冷 RC → 左向快相：归入右耳，也归入左向",
          lw: "左温 LW → 左向快相：归入左耳，也归入左向",
          lc: "左冷 LC → 右向快相：归入左耳，也归入右向",
        }[s.stimulus || "rw"];
        b +=
          line(50, 330, 410, 330, C.ink) +
          line(495, 330, 855, 330, C.ink) +
          txt(450, 425, chosen, C.muted, 20, "middle");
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
          feedback: `按耳比较：${uw}。按方向比较：${dp}。四次反应总和为 ${m.total}°/s；按比例同时缩小四项，两个百分比保持不变。`,
          metrics: [
            {
              label: "左右差（右减左）",
              value: m.uw === null ? "未定义" : fmt(m.uw) + "%",
            },
            {
              label: "方向差（右向减左向）",
              value: m.dp === null ? "未定义" : fmt(m.dp) + "%",
            },
            { label: "四次反应总和", value: m.total + "°/s" },
          ],
          explanation:
            "常规仰卧、头抬约30°的冷热检查中，温刺激的快相指向同侧，冷刺激指向对侧。输入为慢相速度的非负大小。左右差＝[(RW+RC)−(LW+LC)]/总和×100%；方向差＝[(RW+LC)−(LW+RC)]/总和×100%。正的左右差表示左耳反应较小；正的方向差表示右向更强。对称还需结合绝对反应量、自发眼震、传热条件和本实验室参考范围。",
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
      lead: "先改变颈肌收缩，比较 cVEMP 原始幅度与肌电校正幅度；再切到 oVEMP，只改变眼位，观察记录条件怎样影响波形。",
      controls: [
        select("type", "选择反射", "c", [
          ["c", "cVEMP：颈肌反射"],
          ["o", "oVEMP：眼肌反射"],
        ]),
        {
          ...range("emg", "刺激前颈肌平均整流肌电", 100, 0, 200, 20, "μV"),
          visibleWhen: { type: "c" },
        },
        {
          ...select("gaze", "记录时的眼位", "up", [
            ["up", "保持上视"],
            ["forward", "改为平视"],
          ]),
          visibleWhen: { type: "o" },
        },
        select("age", "年龄情境", "younger", [
          ["younger", "较年轻成人"],
          ["older", "老年成人情境"],
        ]),
      ],
      presets: [
        {
          label: "颈肌收缩：100 μV",
          values: { type: "c", emg: 100, age: "younger" },
        },
        {
          label: "放松颈肌：20 μV",
          values: { type: "c", emg: 20, age: "younger" },
        },
        {
          label: "换看对侧眼肌反射",
          values: { type: "o", gaze: "up", age: "younger" },
        },
        {
          label: "oVEMP：平视记录",
          values: { type: "o", gaze: "forward", age: "younger" },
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
        function drawWave(left, width, trace, limit, title, color) {
          const x = (t) => left + (t / 40) * width,
            y = (v) => 265 - (v / limit) * 90;
          let out = txt(left + width / 2, 138, title, color, 20, "middle");
          for (const v of [-limit, 0, limit])
            out +=
              line(left, y(v), left + width, y(v)) +
              txt(left - 9, y(v) + 6, fmt(v), C.muted, 18, "end");
          for (const t of [0, 10, 20, 30, 40])
            out += txt(x(t), 400, t, C.muted, 18, "middle");
          out +=
            line(x(0), 160, x(0), 360, C.orange, 2, "4 4") +
            txt(left, 425, "0 = 刺激开始", C.orange, 18);
          if (trace) {
            out += path(
              Array.from({ length: 201 }, (_, i) => [
                x(i / 5),
                y(trace(i / 5)),
              ]),
              color,
              3,
            );
            for (const [t, name] of m.c
              ? [
                  [13, "p13"],
                  [23, "n23"],
                ]
              : [
                  [10, "n10"],
                  [15, "p15"],
                ]) {
              const py = y(trace(t));
              out +=
                circle(x(t), py, 4, "white", color) +
                txt(
                  x(t),
                  py + (trace(t) > 0 ? -12 : 24),
                  name,
                  color,
                  18,
                  "middle",
                );
            }
          } else
            out +=
              txt(left + width / 2, 262, "无背景肌电", C.muted, 20, "middle") +
              txt(
                left + width / 2,
                292,
                "不计算校正幅度",
                C.muted,
                20,
                "middle",
              );
          return out;
        }
        if (m.c) {
          b +=
            drawWave(65, 335, m.trace, 200, "原始波形（μV）", C.purple) +
            drawWave(
              515,
              335,
              m.emg > 0 ? m.normalized : null,
              1,
              "波形 ÷ 背景肌电（无量纲）",
              C.teal,
            );
        } else {
          b += drawWave(
            95,
            720,
            m.trace,
            10,
            (m.gaze === "up" ? "保持上视" : "改为平视") + " · 原始波形（μV）",
            C.purple,
          );
        }
        b += txt(835, 448, "刺激后时间（ms）· 模拟波形", C.muted, 18, "end");
        const condition = m.c
          ? m.emg === 0
            ? "颈肌未激活，模型中未记录到反应，也无法用零肌电作除数。先建立可测的背景收缩。"
            : `背景肌电 ${m.emg} μV；原始峰峰幅度 ${fmt(m.peakToPeak)} μV，除以背景肌电后为 ${fmt(m.normalizedPP, 2)}。改变肌肉收缩时，右图保留了同一通路的相对反应。`
          : `${m.gaze === "up" ? "保持上视" : "平视时波形较小"}：眼位改变了眼外肌记录条件；颈肌收缩不参与本页 oVEMP 模型。`;
        return {
          svg: svg("VEMP通路及随记录条件改变的模拟波形", b),
          feedback:
            condition +
            (m.older
              ? " 老年情境示意幅度衰减；实际比较需用年龄匹配的参考资料。"
              : ""),
          metrics: [
            { label: "原始峰峰幅度（模拟）", value: fmt(m.peakToPeak) + " μV" },
            ...(m.c
              ? [
                  {
                    label: "校正峰峰幅度（无量纲）",
                    value:
                      m.normalizedPP === null
                        ? "未定义（背景肌电为0）"
                        : fmt(m.normalizedPP, 2),
                  },
                ]
              : []),
          ],
          explanation:
            "cVEMP 校正用原始峰峰幅度除以刺激前平均整流肌电；极弱收缩时真实波形可不完整，单纯除法不能恢复缺失信息。本图用理想比例关系说明校正。oVEMP 的平视和上视分别呈现；幅度及年龄系数为教学设定。固定声刺激下比较，实际还需一致的刺激、记录方法和实验室参考范围。",
        };
      },
      takeaway:
        "VEMP 是反射通路的诱发肌电记录。先判断记录条件和重复性，再联系感受器、神经通路与临床问题。",
      sources: [S.vempMuscle, S.vempGaze, S.vemp, S.pediatric],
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
          values: { eyes: "closed" },
        },
        {
          label: "闭眼，再换泡沫",
          values: { eyes: "closed", surface: "foam" },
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
        const conditions = [
          ["open", "firm", "睁眼 · 硬地面"],
          ["closed", "firm", "闭眼 · 硬地面"],
          ["open", "foam", "睁眼 · 泡沫面"],
          ["closed", "foam", "闭眼 · 泡沫面"],
        ];
        conditions.forEach(([eyes, surface, label], index) => {
          const q = postureModel({ eyes, surface, profile: s.profile });
          const active = eyes === s.eyes && surface === s.surface;
          const cx = index % 2 ? 765 : 560,
            cy = index < 2 ? 160 : 330;
          b +=
            rect(
              cx - 87,
              cy - 70,
              174,
              140,
              active ? "#f0ecff" : "white",
              active ? C.purple : C.grid,
              8,
            ) +
            line(cx - 65, cy, cx + 65, cy) +
            line(cx, cy - 57, cx, cy + 57);
          const pts = Array.from({ length: 241 }, (_, i) => {
            const t = (i / 240) * 16;
            return [
              cx +
                0.65 * q.sway * (Math.sin(t * 1.3) + 0.25 * Math.sin(t * 4.3)),
              cy +
                0.65 * q.sway * (Math.cos(t * 0.9) + 0.2 * Math.cos(t * 3.1)),
            ];
          });
          b +=
            path(pts, active ? C.purple : C.muted, active ? 2.5 : 1.5) +
            txt(cx, cy + 93, label, active ? C.purple : C.muted, 18, "middle");
        });
        b +=
          txt(
            225,
            395,
            s.profile === "visual"
              ? "当前情境：更依赖视觉"
              : s.profile === "vestibular"
                ? "当前情境：前庭线索较弱"
                : "当前情境：三类线索可用",
            C.teal,
            20,
            "middle",
          ) + txt(225, 430, "右侧四图使用相同绘图比例", C.muted, 18, "middle");
        return {
          svg: svg("感觉条件改变与模拟身体摆动", b),
          feedback: `${m.closed ? "闭眼移除了视觉线索" : "睁眼保留视觉线索"}；${m.foam ? "泡沫让足底与支撑面相关信息更不可靠" : "稳定地面提供较可靠的足底与本体线索"}。${m.closed && m.foam ? "两者同时受限时，对前庭信息的依赖增加。" : "右侧同时保留四条件，紫框标出当前选择。"}${s.profile === "vestibular" ? "比较四图，当前前庭线索较弱时，闭眼加泡沫的影响最明显。" : s.profile === "visual" ? "更依赖视觉时，比较同一行的睁眼与闭眼，观察失去视觉后的额外变化。" : ""}`,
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
        select("frequency", "读取哪个频率", "250", [
          ["250", "250 Hz"],
          ["500", "500 Hz"],
          ["1000", "1000 Hz"],
          ["2000", "2000 Hz"],
          ["4000", "4000 Hz"],
          ["8000", "8000 Hz"],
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
            context: "episodic",
          },
        },
      ],
      render(s) {
        const m = hearingModel(s),
          x = (i) => 110 + i * 135,
          y = (v) => 90 + (v / 80) * 260;
        const probe = m.freq.indexOf(Number(s.frequency || 250));
        const improvement = m.firstAir[probe] - m.air[probe];
        let b =
          txt(75, 35, "模拟纯音听力图", C.ink, 24) +
          txt(75, 65, "听阈（dB HL）· 越往下，听阈越高", C.muted, 18) +
          rect(x(probe) - 20, 90, 40, 260, "#f3f0fc", "none", 0);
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
        if (m.repeat)
          b +=
            path(
              m.firstAir.map((v, i) => [x(i), y(v)]),
              "#7d8c95",
              3,
              "7 6",
            ) + txt(450, 35, "灰虚线：第一次右气导", C.muted, 20);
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
        b += circle(x(probe), y(m.air[probe]), 12, "none", C.purple);
        if (m.repeat && improvement !== 0)
          b +=
            line(
              x(probe) + 22,
              y(m.firstAir[probe]),
              x(probe) + 22,
              y(m.air[probe]),
              C.purple,
              3,
            ) +
            line(
              x(probe) + 16,
              y(m.firstAir[probe]),
              x(probe) + 28,
              y(m.firstAir[probe]),
              C.purple,
            ) +
            line(
              x(probe) + 16,
              y(m.air[probe]),
              x(probe) + 28,
              y(m.air[probe]),
              C.purple,
            );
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
          feedback:
            description +
            (m.repeat
              ? ` ${m.freq[probe]} Hz 的右气导由 ${m.firstAir[probe]} 变为 ${m.air[probe]} dB HL，${improvement ? "听阈降低 " + improvement + " dB" : "两次相同"}。`
              : ` 当前读取 ${m.freq[probe]} Hz：右气导 ${m.air[probe]} dB HL。`) +
            " " +
            context,
          metrics: [
            {
              label: `右耳 ${m.freq[probe]} Hz 气导`,
              value: m.air[probe] + " dB HL",
            },
            {
              label: m.repeat ? "与第一次相比" : "当前频率的气骨导间距",
              value: m.repeat
                ? improvement
                  ? "听阈降低 " + improvement + " dB"
                  : "没有变化"
                : probe < 5
                  ? m.air[probe] - m.bone[probe] + " dB"
                  : "未测骨导",
            },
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
