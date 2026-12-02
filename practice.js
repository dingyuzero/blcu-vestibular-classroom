"use strict";
(() => {
  const C = {
    ink: "#172b3a",
    teal: "#0e7490",
    purple: "#6d5ce7",
    orange: "#d97706",
    muted: "#58717e",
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
  const t = (x, y, s, color = C.ink, size = 22, anchor = "start") =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${esc(s)}</text>`;
  const textBlock = (x, y, s, max = 18, color = C.ink, size = 21) => {
    const rows = String(s).match(new RegExp(".{1," + max + "}", "gu")) || [];
    return rows.map((v, i) => t(x, y + i * 32, v, color, size)).join("");
  };
  const rect = (x, y, w, h, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}"/>`;
  const line = (x1, y1, x2, y2, color = "#dce7ec", width = 2, dash = "") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
  const svg = (label, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 460" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><rect width="900" height="460" fill="white"/>${body}</svg>`;
  const select = (id, label, value, items) => ({
    id,
    label,
    type: "select",
    value,
    options: items.map(([value, label]) => ({ value, label })),
  });
  const range = (id, label, value, min, max, step, unit = "") => ({
    id,
    label,
    type: "range",
    value,
    min,
    max,
    step,
    unit,
  });
  const GRACE = {
    title: "SAEM GRACE-3：急性眩晕与头晕评估",
    url: "https://www.saem.org/publications/grace/grace-3",
  };
  const CPG = {
    title: "APTA/ANPT 2022：周围前庭功能减退康复指南",
    url: "https://pubmed.ncbi.nlm.nih.gov/34864777/",
  };
  const ASHA = {
    title: "ASHA：Balance System Disorders",
    url: "https://www.asha.org/practice-portal/clinical-topics/balance-system-disorders/",
  };
  const caseData = {
    position: {
      title: "翻身时的短暂旋转",
      history: "48岁，翻身时旋转约20秒，静止后缓解。",
      exam: "无新发神经症状；听力近期无变化。",
      evidence: "受训人员位置试验诱发短暂、符合管平面的眼震。",
      action: "position",
      why: "病史与位置性体征相衔接，可进一步识别受累半规管并讨论复位；先评估操作适宜性。",
    },
    acute: {
      title: "突然持续的眩晕",
      history: "67岁，突发持续眩晕5小时，恶心。",
      exam: "新出现复视，独立站立困难。",
      evidence: "新发神经症状是急评线索，不应等所有前庭试验齐全。",
      action: "urgent",
      why: "及时进入急诊/卒中评估路径；不能因感觉像耳石、年龄或单项前庭结果而延误。",
    },
    fluctuating: {
      title: "反复发作与听力波动",
      history: "39岁，多次自发眩晕，每次约1小时。",
      exam: "同侧耳鸣、耳闷，听力在发作前后有变化。",
      evidence: "听力图记录低中频感音听损；仍需核对次数、时间及其他解释。",
      action: "complete",
      why: "综合耳科病史、听力资料和诊断条件，进一步评估梅尼埃病等可能；不能用一张图直接确诊。",
    },
    persistent: {
      title: "商场里更不舒服",
      history: "26岁，4个月多数日不稳与非旋转性头晕。",
      exam: "直立、运动和复杂视觉环境加重，学习活动受影响。",
      evidence: "需核对起病诱因、功能影响与其他疾病，焦虑可共存。",
      action: "complete",
      why: "继续按完整条件评估PPPD等机制，并讨论教育、功能恢复和相关专科协作；症状是真实的。",
    },
    bilateral: {
      title: "走路时景物跳动",
      history: "58岁，走路转头时景物跳动，暗处更难走稳。",
      exam: "客观检查支持双侧前庭功能减退，病因已在专科评估。",
      evidence: "日常目标是看清路标并恢复步行，需比较可用感觉和功能策略。",
      action: "rehab",
      why: "在已明确的评估基础上建立凝视稳定、替代策略和平衡步态目标，安排随访。",
    },
    standing: {
      title: "起身后的眼前发黑",
      history: "72岁，站起后短暂眼前发黑，伴近晕厥感。",
      exam: "症状与起立相关，用药需要核对。",
      evidence: "应补充体位性血压与全身性评估；晕厥、胸痛等改变优先级。",
      action: "systemic",
      why: "优先补充体位性血压、用药与相关系统评估，避免把所有“晕”归入前庭疾病。",
    },
  };
  const actions = [
    ["pending", "先预测，暂不选择"],
    ["position", "结合位置试验讨论受累管与复位"],
    ["urgent", "及时急诊 / 卒中评估"],
    ["complete", "补充资料，核对完整诊断条件"],
    ["rehab", "依据已有评估制定功能康复目标"],
    ["systemic", "补充体位性血压等全身性评估"],
  ];
  function caseModel(s) {
    const c = caseData[s.case];
    return {
      case: c,
      revealed: +s.stage,
      chosen: s.action,
      match: s.action === c.action,
      priority: c.action === "urgent" && +s.stage >= 1,
    };
  }
  const tests = {
    caloric: {
      label: "冷热试验",
      organ: "canal",
      stimulus: "低频水平半规管反应",
      signal: "温度刺激后的眼震慢相速度",
    },
    vhit: {
      label: "vHIT",
      organ: "canal",
      stimulus: "高频头脉冲反应",
      signal: "眼速/头速、补偿扫视",
    },
    cvemp: {
      label: "cVEMP",
      organ: "saccule",
      stimulus: "以球囊-下前庭神经通路为主",
      signal: "胸锁乳突肌抑制性反应",
    },
    ovemp: {
      label: "oVEMP",
      organ: "utricle",
      stimulus: "以椭圆囊-上前庭神经通路为主",
      signal: "眼外肌兴奋性反应",
    },
  };
  const tasks = {
    slow: { label: "水平半规管的低频反应", best: "caloric" },
    fast: { label: "快速转头时的眼头补偿", best: "vhit" },
    saccule: { label: "球囊相关通路", best: "cvemp" },
    utricle: { label: "椭圆囊相关通路", best: "ovemp" },
  };
  function wearableModel(s) {
    const a = +s.amplitude,
      c = +s.coupling,
      p = (+s.phase * Math.PI) / 180;
    return {
      head: a * Math.sin(p),
      trunk: a * c * Math.sin(p),
      relative: a * (1 - c) * Math.sin(p),
      headAmplitude: a,
      trunkAmplitude: a * c,
    };
  }
  const lessons = [
    {
      id: "cases",
      chapter: "practice",
      title: "病例的下一步",
      question: "新出现的一条信息，怎样改变下一步行动？",
      lead: "先读病史并预测；逐层揭示查体和补充资料，再选择下一步并说明理由。六个病例均为虚构教学情境。",
      controls: [
        {
          ...select(
            "case",
            "病例",
            "position",
            Object.entries(caseData).map(([id, c]) => [id, c.title]),
          ),
          resets: { stage: 0, action: "pending" },
        },
        {
          ...range("stage", "揭示信息的阶段", 0, 0, 2, 1),
          ticks: [
            { value: 0, label: "病史" },
            { value: 1, label: "查体" },
            { value: 2, label: "完整资料" },
          ],
        },
        select("action", "你选择的下一步", "pending", actions),
      ],
      presets: [
        { label: "从病史开始", values: { stage: 0, action: "pending" } },
        { label: "补充查体线索", values: { stage: 1 } },
        { label: "把资料连起来", values: { stage: 2 } },
      ],
      render(s) {
        const m = caseModel(s),
          c = m.case;
        let body = t(40, 43, c.title, C.ink, 28);
        const content = [c.history, c.exam, c.evidence];
        for (let i = 0; i < 3; i++) {
          body +=
            rect(
              40 + i * 285,
              85,
              265,
              260,
              i <= m.revealed ? "#edf7f8" : "#f1f4f7",
            ) +
            t(
              60 + i * 285,
              126,
              ["病史", "查体线索", "进一步资料"][i],
              i <= m.revealed ? C.teal : C.muted,
              23,
            ) +
            textBlock(
              60 + i * 285,
              176,
              i <= m.revealed ? content[i] : "尚未揭示，先做预测",
              10,
              i <= m.revealed ? C.ink : C.muted,
              21,
            );
        }
        body += textBlock(
          45,
          397,
          m.priority
            ? "复视与严重站立困难已经改变优先级：及时急评。"
            : m.chosen === "pending"
              ? "选出下一步，再用已经获得的线索解释。"
              : m.revealed < 2
                ? "随着资料增加，重新检查你的选择依据。"
                : m.match
                  ? "当前选择与本病例关键线索相衔接。"
                  : "比较你的选择与病例中尚未解决的问题。",
          35,
          m.priority ? C.orange : C.teal,
          22,
        );
        return {
          svg: svg(c.title + "分阶段病例", body),
          feedback: m.priority
            ? "已经出现新发复视与严重站立困难，应及时进入急诊/卒中评估路径，不能等待更多课堂资料再处理。"
            : m.revealed < 2
              ? "目前只根据已揭示信息提出下一步。增加一层资料，观察自己的解释是否需要调整。"
              : m.chosen === "pending"
                ? "三层资料已经展开。请先选择下一步，并指出支持选择的关键线索；选择后再比较理由。"
                : `${m.match ? "这个选择抓住了当前重点。" : "这一步与当前重点的关系需要重新检查。"}${c.why}`,
          metrics: [{ label: "已揭示资料", value: m.revealed + 1 + " / 3 层" }],
        };
      },
      takeaway:
        "临床推理包含证据收集与行动优先级。出现关键警示线索时，下一步的及时性比完成一套固定检查更重要。",
      sources: [GRACE, ASHA],
    },
    {
      id: "test-map",
      chapter: "practice",
      title: "检查覆盖的地图",
      question: "两个结果不一致，可能只是测了不同的通路或频段吗？",
      lead: "选定要回答的问题，再比较四种检查的刺激与记录。观察所选检查是否覆盖当前问题。",
      controls: [
        select(
          "question",
          "希望回答的问题",
          "fast",
          Object.entries(tasks).map(([id, x]) => [id, x.label]),
        ),
        select(
          "test",
          "准备使用的检查",
          "vhit",
          Object.entries(tests).map(([id, x]) => [id, x.label]),
        ),
      ],
      presets: [
        { label: "快转头与vHIT", values: { question: "fast", test: "vhit" } },
        {
          label: "快速转头，改看冷热",
          values: { question: "fast", test: "caloric" },
        },
        {
          label: "球囊通路与cVEMP",
          values: { question: "saccule", test: "cvemp" },
        },
      ],
      render(s) {
        let chosen = tests[s.test],
          q = tasks[s.question];
        let body = t(45, 43, "刺激不同，得到的证据也不同", C.ink, 26);
        Object.entries(tests).forEach(([id, x], i) => {
          const y = 76 + i * 87;
          body +=
            rect(40, y, 820, 75, id === s.test ? "#daf1f0" : "#f0f5f8") +
            t(60, y + 32, x.label, id === s.test ? C.teal : C.ink, 24) +
            t(265, y + 31, x.stimulus, C.ink, 21) +
            t(265, y + 60, x.signal, C.muted, 19);
          if (id === q.best)
            body += t(842, y + 31, "本题重点", C.purple, 18, "end");
        });
        return {
          svg: svg("前庭检查覆盖关系", body),
          feedback: `当前想了解“${q.label}”。${chosen.label}主要提供“${chosen.stimulus}”的证据，记录的是${chosen.signal}。${q.best === s.test ? "所选检查与问题相衔接。" : "本题更直接的检查是" + tests[q.best].label + "；保留现有结果，但不要把它替代为另一通路的结果。"}`,
          metrics: [
            {
              label: "直接对应当前问题",
              value: q.best === s.test ? "是" : "需要另一类证据",
            },
          ],
          explanation:
            "通路是主要贡献的概括，VEMP记录还受刺激方式、肌肉活动、年龄和设备参考范围影响。",
        };
      },
      takeaway:
        "检查之间的差异可以反映频段、通路或记录条件的差异。先确认“测了什么”，再讨论结果是否真的矛盾。",
      sources: [
        ASHA,
        {
          title: "AAN 2017：VEMP检查临床实践指南",
          url: "https://www.neurology.org/doi/10.1212/WNL.0000000000004690",
        },
      ],
    },
    {
      id: "communication",
      chapter: "practice",
      title: "把解释说给患者听",
      question: "怎样确认对方真正理解了，而不只是点头？",
      lead: "比较三种解释，再看对方复述的信息。把含糊的“注意休息”转化为共同理解的下一步。",
      controls: [
        select("response", "你的解释方式", "jargon", [
          ["jargon", "只说专业术语"],
          ["dismiss", "将不适归为想太多"],
          ["shared", "承认困难，解释机制并商定目标"],
        ]),
        select("check", "如何确认理解", "yesno", [
          ["yesno", "问“听懂了吗”"],
          ["teachback", "请对方用自己的话复述"],
        ]),
      ],
      presets: [
        {
          label: "术语很多，对方点头",
          values: { response: "jargon", check: "yesno" },
        },
        { label: "换成与生活相关的解释", values: { response: "shared" } },
        { label: "再请对方复述", values: { check: "teachback" } },
      ],
      render(s) {
        const sayings = {
          jargon: "“这是感觉重加权的问题，需要进行代偿训练。”",
          dismiss: "“检查没什么，就是想太多，放松就好。”",
          shared:
            "“这种不稳会影响你的活动。我们一起找出困难最大的场景，分步骤恢复。”",
        };
        const understood = s.response === "shared" && s.check === "teachback";
        let body =
          t(45, 42, "解释与理解是两件事", C.ink, 27) +
          rect(40, 85, 390, 260, "#edf5f8") +
          t(65, 125, "专业人员", C.teal, 24) +
          textBlock(65, 180, sayings[s.response], 14, C.ink, 23) +
          rect(470, 85, 390, 260, understood ? "#e6f5ef" : "#fff3e5") +
          t(495, 125, "患者的回应", understood ? C.teal : C.orange, 24) +
          textBlock(
            495,
            180,
            s.check === "yesno"
              ? "“嗯。”我们还不知道对方理解了什么。"
              : understood
                ? "“先看看哪些活动最难，再与老师一起制定目标，记录过程中的变化。”"
                : s.response === "dismiss"
                  ? "“所以只要不去想，就应该能好吗？”需要澄清对症状的归因。"
                  : "“代偿是什么意思？我接下来要做什么？”需要把术语换成具体说明。",
            14,
            C.ink,
            23,
          ) +
          t(
            45,
            411,
            understood
              ? "共同目标与下一步被具体说了出来"
              : "先核对解释是否清楚，再调整表达",
            understood ? C.teal : C.orange,
            24,
          );
        return {
          svg: svg("解释与复述确认的对话", body),
          feedback:
            s.response === "dismiss"
              ? "把症状说成“想太多”会遗漏真实的功能困难，也不能解释检查结果。先承认体验，再讨论机制与可执行目标。"
              : s.check === "yesno"
                ? "点头无法告诉我们对方如何理解。请对方用自己的话说明准备做什么、遇到困难怎样处理。"
                : understood
                  ? "复述中已经出现了具体场景、共同目标和记录变化，可以继续核对下一步安排。"
                  : "复述帮助发现解释中的空白。减少术语，把机制连接到具体活动，再次确认理解。",
          metrics: [],
        };
      },
      takeaway:
        "复述确认是在检查我们的解释是否清楚。尊重患者体验，把身体机制、相关心理因素和生活目标连接起来，避免以正常单项检查否定症状。",
      sources: [
        {
          title: "AHRQ：Teach-Back沟通方法",
          url: "https://www.ahrq.gov/patient-safety/reports/engage/teachback.html",
        },
      ],
    },
    {
      id: "wearables",
      chapter: "practice",
      title: "可穿戴设备看见什么",
      question: "头和躯干一起转，与头相对躯干转，记录有什么不同？",
      lead: "保持头部幅度不变，降低躯干跟随比例。比较两条记录与相对角度，思考标准化任务为什么重要。",
      controls: [
        range("amplitude", "头部转动幅度", 30, 10, 45, 5, "°"),
        range("coupling", "躯干跟随头部的比例", 0.8, 0, 1, 0.1),
        range("phase", "观察周期中的位置", 90, 0, 360, 5, "°"),
      ],
      animation: {
        control: "phase",
        duration: 8000,
        loop: true,
        label: "循环播放",
      },
      presets: [
        {
          label: "头与躯干几乎一起转",
          values: { amplitude: 30, coupling: 0.9, phase: 90 },
        },
        { label: "头相对躯干转动", values: { coupling: 0.2 } },
        { label: "改了任务幅度再比较", values: { amplitude: 15 } },
      ],
      render(s) {
        const m = wearableModel(s),
          x0 = 80,
          y0 = 220,
          sx = 2.05,
          sy = 3.4;
        let body = t(50, 40, "两只传感器，分开描述头与躯干", C.ink, 26);
        [-40, -20, 0, 20, 40].forEach((v) => {
          body +=
            line(x0, y0 - v * sy, 825, y0 - v * sy) +
            t(65, y0 - v * sy + 7, v + "°", C.muted, 18, "end");
        });
        [0, 90, 180, 270, 360].forEach(
          (v) =>
            (body += t(x0 + v * sx, 398, String(v), C.muted, 18, "middle")),
        );
        const plot = (fn, color) =>
          `<polyline points="${Array.from({ length: 181 }, (_, i) => {
            let p = i * 2;
            return x0 + p * sx + "," + (y0 - fn((p * Math.PI) / 180) * sy);
          }).join(" ")}" fill="none" stroke="${color}" stroke-width="4"/>`;
        body +=
          plot((p) => +s.amplitude * Math.sin(p), C.purple) +
          plot((p) => +s.amplitude * +s.coupling * Math.sin(p), C.teal) +
          plot(
            (p) => +s.amplitude * (1 - +s.coupling) * Math.sin(p),
            C.orange,
          ) +
          line(
            x0 + +s.phase * sx,
            65,
            x0 + +s.phase * sx,
            375,
            C.muted,
            2,
            "6 5",
          ) +
          t(450, 420, "周期位置（°）", C.muted, 18, "middle") +
          t(70, 450, "紫：头角度", C.purple, 21) +
          t(290, 450, "青：躯干角度", C.teal, 21) +
          t(540, 450, "橙：头相对躯干", C.orange, 21);
        return {
          svg: svg("头躯干相对角度记录", body),
          feedback: `当前头在空间内转 ${m.head.toFixed(1)}°，躯干转 ${m.trunk.toFixed(1)}°，相对角度为两者之差 ${m.relative.toFixed(1)}°。跟随比例降低时，相同的头部动作包含更多头相对躯干的运动。改变任务幅度后，必须先统一比较条件。`,
          metrics: [
            { label: "头部角度", value: m.head.toFixed(1) + "°" },
            { label: "躯干角度", value: m.trunk.toFixed(1) + "°" },
            { label: "相对角度", value: m.relative.toFixed(1) + "°" },
          ],
          explanation: "头与躯干采用同相正弦运动；橙线 = 头角度 − 躯干角度。",
        };
      },
      takeaway:
        "可穿戴技术让生活任务的运动特征更易量化。传感器数据需要明确的任务、测量定义和对照，才能回答临床或康复问题。",
      sources: [
        {
          title: "Paul等：用可穿戴传感器分析单侧前庭功能减退的头躯干协调",
          url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5710259/",
        },
      ],
    },
  ];
  globalThis.VEST_LESSONS = (globalThis.VEST_LESSONS || []).concat(lessons);
  if (typeof module !== "undefined")
    module.exports = {
      lessons,
      caseData,
      caseModel,
      wearableModel,
      tasks,
      tests,
    };
})();
