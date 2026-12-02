"use strict";
(() => {
  const C = {
    ink: "#172b3a",
    teal: "#0e7490",
    purple: "#6d5ce7",
    orange: "#d97706",
    muted: "#58717e",
    line: "#dce7ec",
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
  const line = (x1, y1, x2, y2, color = C.line, width = 2, dash = "") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
  const rect = (x, y, w, h, fill, stroke = "none") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}"/>`;
  const circle = (x, y, r, fill, stroke = "none") =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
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
  const f = (n) => Number(n.toFixed(2));
  const CPG = {
    title: "APTA/ANPT 2022：周围前庭功能减退康复临床实践指南",
    url: "https://pubmed.ncbi.nlm.nih.gov/34864777/",
  };
  const ASHA = {
    title: "ASHA：Balance System Disorders",
    url: "https://www.asha.org/practice-portal/clinical-topics/balance-system-disorders/",
  };
  const CDC = {
    title: "CDC STEADI：筛查、评估与跌倒预防资源",
    url: "https://www.cdc.gov/steadi/hcp/clinical-resources/",
  };
  const modelGaze = (s) => {
    const h = +s.angle,
      target = s.target === "opposite" ? -h : 0,
      required = target - h,
      eye = +s.gain * required;
    return { h, target, required, eye, gaze: h + eye, slip: target - h - eye };
  };
  const balanceModel = (s) => {
    const spacing = { wide: 150, together: 40, tandem: 0 }[s.feet];
    const width = spacing / 2 + 17.5;
    const offset = +(s.offset || 0) * 0.925;
    return {
      width,
      spacing,
      offset,
      within: Math.abs(offset) <= width,
      vision: s.vision === "open",
      surface: s.surface === "firm",
      support: s.support === "yes",
    };
  };
  const outcomeModel = (s) => {
    const improved = s.scenario !== "discordant",
      full = s.scenario === "aligned";
    const goal = {
      walk: {
        label: "独自去附近商店",
        task: "转头步行10米的停顿",
        before: 3,
        after: full ? 0 : improved ? 1 : 3,
        unit: "次",
        activity: "一周独立去商店",
        base: 0,
        follow: full ? 4 : improved ? 2 : 0,
        activityUnit: "次",
      },
      read: {
        label: "走动后能看清标签",
        task: "步行后读对5个标签",
        before: 2,
        after: improved ? 5 : 2,
        unit: "个",
        activity: "一周独立完成购物",
        base: 0,
        follow: full ? 4 : improved ? 2 : 0,
        activityUnit: "次",
      },
      work: {
        label: "恢复通勤与工作",
        task: "模拟通勤转头找站牌",
        before: 2,
        after: full ? 5 : improved ? 4 : 2,
        unit: "个 / 5个",
        activity: "一周独立通勤",
        base: 0,
        follow: full ? 5 : improved ? 3 : 0,
        activityUnit: "天",
      },
    }[s.goal];
    return {
      goal,
      rows: [
        {
          level: "身体功能",
          measure: "同条件 vHIT 增益",
          before: "0.50",
          after: s.scenario === "task" ? "0.55" : "0.80",
          direction: "指标升高",
        },
        {
          level: "活动",
          measure: goal.task,
          before: goal.before + " " + goal.unit,
          after: goal.after + " " + goal.unit,
          direction: goal.after === goal.before ? "暂未改变" : "任务改善",
        },
        {
          level: "参与",
          measure: goal.activity,
          before: goal.base + " " + goal.activityUnit,
          after: goal.follow + " " + goal.activityUnit,
          direction: goal.follow === 0 ? "仍未恢复" : "已开展活动",
        },
      ],
    };
  };
  const lessons = [
    {
      id: "gaze-training",
      chapter: "rehabilitation",
      title: "凝视稳定的目标",
      question: "头、眼和目标各动多少，视线才能落在目标上？",
      lead: "先让目标固定，再让它与头反向移动。比较所需眼动，观察补偿不足留下的视线误差。",
      controls: [
        select("target", "目标的运动", "fixed", [
          ["fixed", "目标固定：VOR×1概念"],
          ["opposite", "目标与头反向：VOR×2概念"],
        ]),
        range("angle", "头在这一刻转动的角度", 20, -30, 30, 1, "°"),
        range("gain", "完成所需眼动的比例", 0.6, 0.3, 1, 0.05),
      ],
      presets: [
        {
          label: "头转20°，目标固定",
          values: { target: "fixed", angle: 20, gain: 0.6 },
        },
        { label: "补偿恰好到位", values: { gain: 1 } },
        {
          label: "目标也向反方向移动",
          values: { target: "opposite" },
        },
      ],
      render(s) {
        const m = modelGaze(s),
          cx = 230,
          cy = 235,
          pt = (a) => [
            cx + 170 * Math.sin((a * Math.PI) / 180),
            cy - 170 * Math.cos((a * Math.PI) / 180),
          ];
        const head = pt(m.h),
          gaze = pt(m.gaze),
          target = pt(m.target);
        let body =
          t(40, 38, "视线要与目标重合", C.ink, 25) +
          circle(cx, cy, 66, "#edf4f7", C.line) +
          line(cx, cy, head[0], head[1], C.purple, 4) +
          line(cx, cy, gaze[0], gaze[1], C.teal, 5) +
          circle(target[0], target[1], 12, C.orange) +
          t(45, 355, "紫：头方向", C.purple) +
          t(45, 390, "青：实际视线", C.teal) +
          t(240, 390, "橙：目标", C.orange);
        body += t(480, 62, "当前角度的组成", C.ink, 25);
        const rows = [
          ["头在空间内", m.h, C.purple],
          ["眼在头内", m.eye, C.teal],
          ["视线 = 头 + 眼", m.gaze, C.teal],
          ["目标在空间内", m.target, C.orange],
        ];
        for (let i = 0; i < 4; i++) {
          const y = 115 + i * 68;
          body +=
            t(480, y, rows[i][0], C.muted, 20) +
            line(700, y - 8, 700 + rows[i][1] * 2, y - 8, rows[i][2], 10) +
            line(700, y - 25, 700, y + 10, C.line) +
            t(845, y, f(rows[i][1]) + "°", rows[i][2], 21, "end");
        }
        body += t(
          480,
          420,
          "视线误差 " + f(m.slip) + "°",
          Math.abs(m.slip) < 0.01 ? C.teal : C.orange,
          25,
        );
        return {
          svg: svg("凝视稳定的角度关系", body),
          feedback: `当前头转 ${m.h}°，目标为 ${m.target}°，眼在头内需要转 ${m.required}°。实际眼动 ${f(m.eye)}°，视线落在 ${f(m.gaze)}°，与目标相差 ${f(Math.abs(m.slip))}°。${Math.abs(m.slip) < 0.01 ? "视线与目标重合。" : "提高补偿比例，比较两者如何接近。"}`,
          metrics: [
            { label: "所需眼动", value: m.required + "°" },
            { label: "视线误差大小", value: f(Math.abs(m.slip)) + "°" },
          ],
          explanation:
            "角度关系为教学模型。训练时的速度、幅度和进阶由评估结果、清晰度与耐受共同决定。",
        };
      },
      takeaway:
        "凝视稳定训练把头部运动与清晰的视觉目标结合。只有眼动、头不动的追踪练习不能单独替代针对头动时视物模糊的训练。",
      sources: [CPG],
    },
    {
      id: "rehab-mechanisms",
      chapter: "rehabilitation",
      title: "三种康复机制",
      question: "适应、习服和替代，分别在改变什么？",
      lead: "完成病因评估后，选一个功能困难，再比较训练机制：校准反射、适应重复刺激，或利用其他途径完成任务。",
      controls: [
        select("problem", "当前主要困难", "blur", [
          ["blur", "转头时看不清"],
          ["motion", "特定动作诱发不适"],
          ["loss", "前庭输入明显不足"],
        ]),
        select("strategy", "准备解释的机制", "adapt", [
          ["adapt", "适应：校准反射"],
          ["habit", "习服：重复体验"],
          ["substitute", "替代：利用其他策略"],
        ]),
      ],
      presets: [
        {
          label: "视物模糊与适应",
          values: { problem: "blur", strategy: "adapt" },
        },
        {
          label: "动作敏感与习服",
          values: { problem: "motion", strategy: "habit" },
        },
        {
          label: "输入不足与替代",
          values: { problem: "loss", strategy: "substitute" },
        },
      ],
      render(s) {
        const names = {
          adapt: ["适应", "运动时的视线误差", "逐渐校准眼头配合"],
          habit: ["习服", "可耐受的重复刺激", "减少特定刺激的反应"],
          substitute: [
            "替代",
            "眼头协调、预期与其他感觉",
            "使用另一策略完成任务",
          ],
        };
        const n = names[s.strategy],
          best = { blur: "adapt", motion: "habit", loss: "substitute" }[
            s.problem
          ];
        let body = t(40, 44, n[0] + "在改变什么？", C.ink, 27);
        if (s.strategy === "adapt") {
          for (let k = 0; k < 6; k++) {
            let x = 85 + k * 125;
            body +=
              circle(x, 200, 20, C.orange) +
              circle(x + 55 * (1 - k / 6), 200, 9, C.teal) +
              t(x, 270, "阶段" + (k + 1), C.muted, 18, "middle");
          }
          body += t(55, 340, "橙色目标与青色视线逐步接近", C.teal, 24);
        }
        if (s.strategy === "habit") {
          for (let k = 0; k < 6; k++) {
            let x = 60 + k * 130,
              h = 150 * Math.exp(-k * 0.4);
            body +=
              rect(x, 260 - h, 65, h, "#b9e3e5") +
              t(x + 32, 300, "第" + (k + 1) + "次", C.muted, 20, "middle");
          }
          body +=
            line(50, 260, 850, 260) +
            t(55, 350, "重复体验相似刺激，观察反应是否下降", C.teal, 23);
        }
        if (s.strategy === "substitute") {
          body +=
            rect(40, 150, 210, 100, "#edf4f7") +
            t(145, 208, "输入减少", C.purple, 25, "middle") +
            line(250, 200, 400, 200, C.line, 4, "8 8") +
            rect(405, 70, 250, 70, "#e4f3f5") +
            t(530, 114, "预期与眼头协调", C.teal, 22, "middle") +
            rect(405, 270, 250, 70, "#e4f3f5") +
            t(530, 314, "视觉、本体信息", C.teal, 22, "middle") +
            line(250, 200, 405, 105, C.teal, 4) +
            line(250, 200, 405, 305, C.teal, 4) +
            line(655, 105, 785, 200, C.teal, 4) +
            line(655, 305, 785, 200, C.teal, 4) +
            circle(785, 200, 45, "#e5f3ec") +
            t(785, 207, "任务", C.teal, 22, "middle");
        }
        return {
          svg: svg(n[0] + "机制示意", body),
          feedback: `${n[0]}利用“${n[1]}”，目标是${n[2]}。${best === s.strategy ? "它与当前困难的主要机制相衔接。" : "当前困难通常还需优先考虑" + names[best][0] + "，并根据检查与任务表现组合干预。"}`,
          metrics: [
            {
              label: "功能目标",
              value: {
                blur: "转头时看清",
                motion: "恢复耐受活动",
                loss: "用可用信息完成任务",
              }[s.problem],
            },
          ],
          explanation: "柱高和阶段为机制示意，不代表固定疗程或个人疗效。",
        };
      },
      takeaway:
        "康复由功能困难出发，同一人可能同时需要适应、习服、替代以及平衡步态训练。选择方法时要说清楚希望改变哪一个环节。",
      sources: [CPG],
    },
    {
      id: "balance-training",
      chapter: "rehabilitation",
      title: "平衡任务怎样进阶",
      question: "一次改变一个条件，究竟增加了哪一种要求？",
      lead: "先把重心投影向一侧移动，再保持这个位置改成并脚或前后脚。比较同一个橙点是否仍在支撑范围内；另看闭眼和地面改变了哪类信息。",
      controls: [
        select("feet", "站姿", "wide", [
          ["wide", "双脚分开"],
          ["together", "双脚并拢"],
          ["tandem", "前后脚一线"],
        ]),
        select("vision", "视觉", "open", [
          ["open", "睁眼"],
          ["closed", "闭眼"],
        ]),
        select("surface", "支撑面", "firm", [
          ["firm", "坚实地面"],
          ["foam", "柔软表面"],
        ]),
        select("support", "保护条件", "yes", [
          ["yes", "有扶持与近身保护"],
          ["no", "没有近身保护"],
        ]),
        range("offset", "重心左右位置（相对分脚半宽）", 0, -100, 100, 5, "%"),
      ],
      presets: [
        {
          label: "先建立稳定的起点",
          values: {
            feet: "wide",
            vision: "open",
            surface: "firm",
            support: "yes",
            offset: 0,
          },
        },
        {
          label: "分脚站立，重心右移50%",
          values: { feet: "wide", offset: 50 },
        },
        { label: "保持重心，改成前后脚", values: { feet: "tandem" } },
        { label: "只改变视觉条件", values: { vision: "closed" } },
      ],
      render(s) {
        const m = balanceModel(s),
          w = m.width;
        let body =
          t(45, 40, "支撑范围", C.ink, 25) +
          rect(70, 340, 360, 55, m.surface ? "#dee8ed" : "#e9ddf7") +
          `<rect x="${230 - w}" y="${s.feet === "tandem" ? 190 : 245}" width="${w * 2}" height="${s.feet === "tandem" ? 150 : 65}" fill="#e6f4f3" stroke="${C.teal}" stroke-width="2"/>` +
          rect(
            230 - m.spacing / 2 - 17.5,
            s.feet === "tandem" ? 190 : 245,
            35,
            65,
            "#155b70",
          ) +
          rect(
            230 + m.spacing / 2 - 17.5,
            s.feet === "tandem" ? 275 : 245,
            35,
            65,
            "#155b70",
          ) +
          line(230 - 92.5, 277, 230 + 92.5, 277, C.orange, 2, "4 5") +
          circle(230 + m.offset, 277, 10, C.orange, "white") +
          t(230, 115, "橙点：重心投影", C.orange, 22, "middle") +
          t(
            230,
            155,
            m.within ? "仍在双脚支撑范围内" : "已越出双脚支撑范围",
            m.within ? C.teal : C.orange,
            22,
            "middle",
          ) +
          t(
            250,
            425,
            m.surface ? "地面信息较稳定" : "足底 / 踝部信息可靠性降低",
            C.muted,
            21,
            "middle",
          );
        [
          ["视觉", m.vision ? "可用" : "暂时移除", m.vision],
          ["足底与关节", m.surface ? "较可靠" : "条件改变", m.surface],
          ["前庭", "参与整合", true],
          ["保护", m.support ? "扶持 / 近身保护" : "需先补足保护", m.support],
        ].forEach((r, i) => {
          body +=
            rect(510, 65 + i * 85, 335, 65, r[2] ? "#edf8f5" : "#fff4e6") +
            t(530, 104 + i * 85, r[0], C.ink, 22) +
            t(825, 104 + i * 85, r[1], r[2] ? C.teal : C.orange, 20, "end");
        });
        return {
          svg: svg("站姿与感觉条件比较", body),
          feedback: `${s.feet === "tandem" ? "前后脚一线使左右支撑范围变窄。" : s.feet === "together" ? "并脚减少横向支撑范围。" : "分脚保留较宽的支撑范围。"}${m.within ? "当前重心投影仍在图示双脚支撑范围内。" : "当前重心投影已越出双脚支撑范围；要维持这个位置，需要迈步或借助扶持来改变支撑条件。"}${m.vision ? "睁眼可参考环境。" : "闭眼移除了视觉参照，并不改变双脚的几何范围。"}${m.surface ? "地面较稳定。" : "柔软表面改变足底和关节反馈。"}${m.support ? "比较时保留保护条件。" : "先安排扶持与近身保护。"}`,
          metrics: [
            {
              label: "重心与双脚支撑范围",
              value: m.within ? "范围内" : "范围外",
            },
          ],
          explanation:
            "俯视静态示意：浅青区域由双脚接触地面的外缘围成，橙点按同一参照移动。扶持可增加身体的外部支持；实际站立还包含持续的运动调整。",
        };
      },
      takeaway:
        "增加难度要指出具体改变：支撑面、感觉可靠性、头部运动或双任务。根据动作质量与症状反应进阶，同时保留相应保护。",
      sources: [CPG, CDC],
    },
    {
      id: "falls",
      chapter: "rehabilitation",
      title: "把跌倒风险放回环境",
      question: "改善环境时，哪些具体问题被移除了？",
      lead: "从夜间起身的动线出发，逐个改善照明、地面和扶手。身体因素仍需要另外评估。",
      controls: [
        select("light", "照明", "dim", [
          ["dim", "夜间光线不足"],
          ["bright", "增加夜灯"],
        ]),
        select("rug", "动线", "loose", [
          ["loose", "散落地毯与电线"],
          ["clear", "清理动线"],
        ]),
        select("rail", "浴室支持", "absent", [
          ["absent", "缺少扶手"],
          ["present", "安装合适扶手"],
        ]),
        select("standing", "起身时症状", "yes", [
          ["yes", "伴眼前发黑 / 近晕厥"],
          ["no", "未报告这些症状"],
        ]),
      ],
      presets: [
        {
          label: "查看夜间环境",
          values: {
            light: "dim",
            rug: "loose",
            rail: "absent",
            standing: "yes",
          },
        },
        {
          label: "先改善照明与动线",
          values: { light: "bright", rug: "clear" },
        },
        { label: "再增加浴室扶手", values: { rail: "present" } },
      ],
      render(s) {
        let n =
          (s.light === "dim") + (s.rug === "loose") + (s.rail === "absent");
        let body =
          rect(
            45,
            80,
            800,
            300,
            s.light === "dim" ? "#e8edf4" : "#f5fbef",
            C.line,
          ) +
          t(65, 52, "从床边到浴室的动线", C.ink, 26) +
          rect(80, 170, 180, 110, "#a7c7d3") +
          rect(95, 185, 55, 80, "white") +
          t(170, 315, "床边", C.muted, 22, "middle") +
          rect(650, 140, 150, 140, "#d5e9eb") +
          t(725, 315, "浴室", C.muted, 22, "middle") +
          line(290, 225, 610, 225, C.teal, 5, "9 10");
        if (s.rug === "loose")
          body +=
            rect(365, 165, 140, 120, "#f9d5ad") +
            `<path d="M400 170q80 100 160 10" fill="none" stroke="#b76b2b" stroke-width="7"/>` +
            t(440, 327, "地毯 / 电线", C.orange, 21, "middle");
        else body += t(450, 285, "动线已清理", C.teal, 22, "middle");
        body +=
          circle(330, 115, 20, s.light === "bright" ? "#f8dc69" : "#c8d0da") +
          t(
            365,
            123,
            s.light === "bright" ? "夜灯打开" : "照明不足",
            C.muted,
            21,
          );
        if (s.rail === "present") body += line(665, 170, 785, 170, C.teal, 10);
        body += t(
          60,
          425,
          s.standing === "yes"
            ? "起身眼前发黑：补充体位性血压、用药与心血管评估"
            : "继续询问既往跌倒、步态、视力、用药与生活目标",
          s.standing === "yes" ? C.orange : C.muted,
          22,
        );
        return {
          svg: svg("夜间环境风险改造", body),
          feedback: `当前还有 ${n} 个图中环境问题需要处理。${s.light === "bright" ? "夜灯提供视觉参照；" : ""}${s.rug === "clear" ? "清理动线减少绊倒机会；" : ""}${s.rail === "present" ? "扶手提供可用支持。" : ""}${s.standing === "yes" ? "起身时眼前发黑提示还要评估全身性因素，不能只用耳石解释。" : "环境调整与个人功能评估共同制定预防计划。"}`,
          metrics: [{ label: "图中待处理的环境问题", value: n + " 项" }],
        };
      },
      takeaway:
        "跌倒预防同时关注人、任务与环境。把“注意安全”具体化为照明、动线、支持和需要转介评估的身体因素。",
      sources: [CDC],
    },
    {
      id: "lifespan",
      chapter: "rehabilitation",
      title: "儿童与老年的评估适配",
      question: "同一种困难，换一个年龄阶段，应怎样获取可靠信息？",
      lead: "改变年龄情境和沟通方式，比较症状、任务观察与生活参与三条信息能否被充分收集。",
      controls: [
        select("age", "年龄情境", "child", [
          ["child", "学龄儿童"],
          ["adult", "工作年龄成人"],
          ["older", "老年人"],
        ]),
        select("approach", "信息收集方式", "single", [
          ["single", "只问“有没有眩晕”"],
          ["adapt", "结合任务、本人描述与相关观察"],
        ]),
      ],
      presets: [
        {
          label: "儿童只回答“没有晕”",
          values: { age: "child", approach: "single" },
        },
        { label: "结合具体活动和相关观察", values: { approach: "adapt" } },
        {
          label: "老年人的生活任务",
          values: { age: "older", approach: "adapt" },
        },
      ],
      render(s) {
        const map = {
          child: [
            "运动游戏与发育经历",
            "家长及学校的任务观察",
            "上学、阅读与同伴活动",
          ],
          adult: [
            "本人描述发作与触发",
            "步行转头等目标任务",
            "工作、通勤与家庭活动",
          ],
          older: [
            "本人描述与跌倒经历",
            "步态、用药、视听及体位变化",
            "夜间起身与社区活动",
          ],
        };
        const active = s.approach === "adapt";
        let body = t(45, 45, "让信息适配这个人", C.ink, 27);
        for (let i = 0; i < 3; i++) {
          body +=
            rect(65 + i * 275, 95, 245, 270, active ? "#edf8f6" : "#edf1f5") +
            circle(187 + i * 275, 155, 33, active ? "#bce6dd" : "#d6e0e6") +
            t(
              187 + i * 275,
              164,
              ["症状", "任务", "参与"][i],
              C.teal,
              24,
              "middle",
            ) +
            t(
              187 + i * 275,
              235,
              map[s.age][i].slice(0, 8),
              C.ink,
              21,
              "middle",
            ) +
            t(187 + i * 275, 270, map[s.age][i].slice(8), C.ink, 21, "middle") +
            t(
              187 + i * 275,
              330,
              active
                ? "已纳入询问 / 观察"
                : i === 0
                  ? "只有一个笼统问题"
                  : "尚未收集",
              active ? C.teal : C.orange,
              19,
              "middle",
            );
        }
        return {
          svg: svg("年龄适配的信息收集", body),
          feedback: active
            ? `${{ child: "儿童可能难以准确描述运动错觉，可通过具体活动、发育经历与照护者观察补充，并采用适龄任务。", adult: "成人的功能困难要连接到工作和通勤等真实目标。", older: "老年评估结合跌倒经历、用药、视听及感觉运动功能，避免把所有不稳归为正常衰老。" }[s.age]} 当前已把症状、任务和参与一起纳入。`
            : "仅问“有没有眩晕”容易遗漏不稳、视物跳动或活动受限。改用具体场景，观察学生能补充哪类信息。",
          metrics: [
            {
              label: "收集的信息层面",
              value: active ? "症状 + 任务 + 参与" : "笼统症状",
            },
          ],
        };
      },
      takeaway:
        "年龄改变表达方式、任务要求和资料来源。测试方法与参考范围需要适配年龄、合作程度和设备；把结果放回这个人的日常活动解释。",
      sources: [ASHA, CDC],
    },
    {
      id: "outcomes",
      chapter: "rehabilitation",
      title: "康复效果看哪一层",
      question: "一个检查指标改善了，是否就等于生活已经恢复？",
      lead: "先只看检查，再逐层打开任务和生活记录。改变本人目标，查看应该随访的具体任务怎样变化。每一行都保留自己的单位。",
      controls: [
        select("scenario", "随访情境", "discordant", [
          ["discordant", "检查改善，活动仍受限"],
          ["task", "任务改善，检查变化小"],
          ["aligned", "多个层面共同改善"],
        ]),
        select("goal", "患者最在意的目标", "walk", [
          ["walk", "独自去附近商店"],
          ["read", "走动后能看清标签"],
          ["work", "恢复通勤与工作"],
        ]),
        select("reveal", "查看到哪一层", "test", [
          ["test", "先看检查"],
          ["task", "再看任务"],
          ["all", "最后看生活参与"],
        ]),
      ],
      presets: [
        {
          label: "检查改善，生活还未恢复",
          values: { scenario: "discordant", reveal: "all" },
        },
        {
          label: "生活任务先改善",
          values: { scenario: "task", reveal: "all" },
        },
        {
          label: "多个层面共同改善",
          values: { scenario: "aligned", reveal: "all" },
        },
      ],
      render(s) {
        const m = outcomeModel(s),
          revealed = { test: 0, task: 1, all: 2 }[s.reveal || "all"];
        let body =
          t(45, 38, "虚构随访：" + m.goal.label, C.ink, 26) +
          t(535, 88, "首次", C.muted, 21, "middle") +
          t(725, 88, "随访", C.muted, 21, "middle");
        m.rows.forEach((row, i) => {
          const y = 108 + i * 105,
            shown = i <= revealed;
          body +=
            rect(40, y, 820, 90, shown ? "#edf7f8" : "#f2f4f7") +
            t(60, y + 31, row.level, [C.purple, C.teal, C.orange][i], 22) +
            t(60, y + 65, row.measure, C.ink, 20);
          body += shown
            ? t(535, y + 52, row.before, C.muted, 25, "middle") +
              t(725, y + 52, row.after, C.teal, 25, "middle")
            : t(630, y + 52, "打开这一层，再下结论", C.muted, 22, "middle");
        });
        body += t(45, 450, "同条件重复测量 · 各行使用各自单位", C.muted, 19);
        return {
          svg: svg("检查任务参与三个层面", body),
          feedback:
            revealed === 0
              ? "目前只看到了检查增益的变化，还不知道实际任务与生活是否恢复。打开下一层，寻找与本人目标相关的证据。"
              : revealed === 1
                ? `任务记录显示：${m.rows[1].measure}，由${m.rows[1].before}变为${m.rows[1].after}。继续看生活参与，判断能力是否在日常活动中用起来。`
                : `当前目标是“${m.goal.label}”。${s.scenario === "discordant" ? "检查增益提高，但任务与生活记录未改变；仍要追问具体困难和环境障碍。" : s.scenario === "task" ? "检查变化较小，任务与生活活动已经改善；功能策略与任务练习的价值需要从这些记录里观察。" : "多个层面共同改善，再和本人确认是否达到重视的目标。"}`,
          metrics: [],
          explanation:
            "虚构随访记录；每行保留自己的单位，在相同任务与测量条件下比较前后变化。",
        };
      },
      takeaway:
        "用相同的任务和测量条件进行随访，同时询问实际生活。检查、功能和参与各自回答不同问题，不能彼此替代。",
      sources: [CPG, ASHA],
    },
  ];
  globalThis.VEST_LESSONS = (globalThis.VEST_LESSONS || []).concat(lessons);
  if (typeof module !== "undefined")
    module.exports = { lessons, modelGaze, balanceModel, outcomeModel };
})();
