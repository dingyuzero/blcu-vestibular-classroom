"use strict";
(() => {
  const visible = (control, state) =>
    (!control.visibleWhen ||
      Object.entries(control.visibleWhen).every(
        ([key, value]) => state[key] === value,
      )) &&
    (!control.hiddenWhen ||
      !Object.entries(control.hiddenWhen).every(
        ([key, value]) => state[key] === value,
      ));
  const normalize = (lesson, values = {}) =>
    Object.fromEntries(
      lesson.controls.map((c) => {
        let value = values?.[c.id] ?? c.value;
        if (c.type === "range") {
          value = Number(value);
          if (!Number.isFinite(value)) value = c.value;
          value = Math.max(c.min, Math.min(c.max, value));
          value = Number(
            (c.min + Math.round((value - c.min) / c.step) * c.step).toFixed(8),
          );
        } else
          value =
            c.options.find((o) => String(o.value) === String(value))?.value ??
            c.value;
        return [c.id, value];
      }),
    );
  const change = (lesson, state, patch) => {
    const next = normalize(lesson, { ...state, ...patch });
    for (const c of lesson.controls) {
      if (
        Object.hasOwn(patch, c.id) &&
        next[c.id] !== state[c.id] &&
        c.resets
      ) {
        for (const [id, value] of Object.entries(c.resets))
          if (!Object.hasOwn(patch, id)) next[id] = value;
      }
    }
    const a = lesson.animation;
    if (
      a &&
      !Object.hasOwn(patch, a.control) &&
      (a.resetOn || []).some(
        (id) => Object.hasOwn(patch, id) && next[id] !== state[id],
      )
    ) {
      next[a.control] = lesson.controls.find((c) => c.id === a.control).min;
    }
    return next;
  };
  const frame = (control, animation, start, elapsed, speed = 1) => {
    const span = control.max - control.min;
    const raw = start + ((elapsed * speed) / animation.duration) * span;
    const done = !animation.loop && raw >= control.max;
    const position =
      animation.loop && raw > control.max
        ? control.min + ((raw - control.min) % span)
        : Math.min(control.max, raw);
    const value = Math.min(
      control.max,
      Math.max(
        control.min,
        control.min +
          Math.round((position - control.min) / control.step) * control.step,
      ),
    );
    return { value: Number(value.toFixed(8)), done };
  };
  const labelValue = (control, value) =>
    control.type === "select"
      ? control.options.find((o) => String(o.value) === String(value))?.label ||
        String(value)
      : Number(value).toLocaleString("zh-CN", { maximumFractionDigits: 3 }) +
        (control.unit || "");
  const differences = (lesson, before, after) =>
    lesson.controls
      .filter(
        (c) =>
          before[c.id] !== after[c.id] &&
          (visible(c, before) || visible(c, after)),
      )
      .map((c) => ({
        label: c.label,
        before: visible(c, before)
          ? labelValue(c, before[c.id])
          : "此情境不使用",
        after: visible(c, after) ? labelValue(c, after[c.id]) : "此情境不使用",
      }));
  const paths = [
    {
      id: "gaze",
      title: "从转头到看清",
      description: "眼动补偿、检查波形与训练目标连起来。",
      lessons: ["vor", "vhit", "gaze-training", "wearables"],
    },
    {
      id: "balance",
      title: "从站稳到生活任务",
      description: "改变感觉、支撑与环境，观察各自的作用。",
      lessons: ["sensory", "posture", "balance-training", "falls", "outcomes"],
    },
    {
      id: "reasoning",
      title: "从病史到下一步",
      description: "先看时间线，再看眼震与行动依据。",
      lessons: ["history", "duration", "patterns", "acute", "cases"],
    },
  ];
  const keywords = {
    anatomy: "前庭解剖 椭圆囊 球囊 耳蜗 inner ear",
    canals: "推拉机制 静息放电 双侧不对称 push-pull",
    otolith: "重力 线性加速度 倾斜平移歧义 otolith",
    vor: "VOR 前庭眼反射 vestibulo-ocular reflex 视网膜滑移",
    sensory: "感觉整合 视觉依赖 本体感觉 sensory reweighting",
    nystagmus: "眼球震颤 慢相速度 SPV nystagmus",
    history: "病史采集 触发因素 持续性眩晕 发作性眩晕 timing triggers",
    vhit: "视频头脉冲试验 甩头试验 video head impulse test 补偿扫视",
    caloric: "温度试验 冷热水试验 caloric test UW CP DP SPV",
    vemp: "cVEMP oVEMP 前庭诱发肌源性电位 cervical ocular 颈肌 眼肌 EMG 肌电校正",
    posture: "mCTSIB 改良感觉相互作用平衡试验 泡沫闭眼 静态平衡",
    hearing: "纯音测听 气骨导间距 听力波动 感音神经性听力损失 audiogram",
    bppv: "耳石症 良性阵发性位置性眩晕 benign paroxysmal positional vertigo",
    patterns: "位置试验 位置性眼球震颤 潜伏期 疲劳性 下跳眼震",
    duration: "发作持续时间 时间带 眩晕鉴别 episodic vertigo",
    migraine: "前庭性偏头痛 VM 梅尼埃病 美尼尔 Ménière vestibular migraine",
    acute: "HINTS 急性前庭综合征 AVS 卒中 头脉冲 眼偏斜",
    pppd: "持续性姿势知觉性头晕 持续性姿势-知觉性头晕 persistent postural-perceptual dizziness",
    "gaze-training":
      "VOR×1 VOR x1 VOR×2 VOR x2 凝视稳定训练 gaze stabilization",
    "rehab-mechanisms": "前庭康复 VRT 适应 习服 替代 vestibular rehabilitation",
    "balance-training": "支撑面 重心投影 并脚 前后脚 tandem stance",
    falls: "防跌倒 居家安全 环境调整 fall prevention",
    lifespan: "儿童前庭 老年平衡 年龄适配 家长观察",
    outcomes: "ICF 身体功能 活动 参与 随访 康复效果",
    cases: "病例推理 鉴别诊断 临床决策 case-based learning",
    "test-map": "检查选择 通路 频段 vHIT 冷热试验 cVEMP oVEMP",
    communication: "医患沟通 复述确认 共同决策 teach-back",
    wearables: "IMU 惯性测量单元 头躯干协调 运动传感器 wearable",
  };
  const searchText = (s) =>
    String(s || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[\s\-–—×]/g, "");
  function searchLessons(lessons, query) {
    const q = searchText(query);
    if (!q) return lessons;
    const terms = query.trim().split(/\s+/).map(searchText);
    return lessons
      .map((l) => {
        const heading = searchText(l.title + " " + l.id);
        const aliases = searchText(keywords[l.id]);
        const body = searchText(
          [
            l.question,
            l.lead,
            l.takeaway,
            ...l.controls.flatMap((c) => [
              c.label,
              ...(c.options || []).map((o) => o.label),
            ]),
          ].join(" "),
        );
        const all = heading + aliases + body;
        const score = heading.includes(q)
          ? 3
          : aliases.includes(q)
            ? 2
            : body.includes(q)
              ? 1
              : terms.every((t) => all.includes(t))
                ? 0
                : -1;
        return { lesson: l, score };
      })
      .filter((r) => r.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.lesson);
  }
  const api = {
    visible,
    normalize,
    change,
    frame,
    labelValue,
    differences,
    paths,
    searchLessons,
  };
  globalThis.VEST_CLASSROOM = api;
  if (typeof module !== "undefined") module.exports = api;
})();
