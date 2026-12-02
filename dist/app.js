"use strict";
(() => {
  const lessons = globalThis.VEST_LESSONS || [];
  const chapters = [
    {
      id: "foundations",
      title: "运动感觉的基础",
      hours: 6,
      symbol: "◎",
      description: "从内耳的传感器，到稳定视线与站姿的感觉整合。",
    },
    {
      id: "assessment",
      title: "把检查变成证据",
      hours: 8,
      symbol: "⌁",
      description: "理解每种检查刺激了什么、记录了什么，以及结果如何解释。",
    },
    {
      id: "conditions",
      title: "疾病的机制与线索",
      hours: 10,
      symbol: "◈",
      description: "把发作时间、触发因素、听觉与眼动证据放到一起比较。",
    },
    {
      id: "rehabilitation",
      title: "康复与生活参与",
      hours: 4,
      symbol: "⊙",
      description: "围绕看清、走稳和生活目标，理解训练与环境调整。",
    },
    {
      id: "practice",
      title: "病例推理与前沿",
      hours: 4,
      symbol: "◇",
      description: "逐步收集线索、选择下一步，用证据解释自己的判断。",
    },
  ];
  const $ = (s) => document.querySelector(s);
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
  const storageKey = "dinglab-vestibular-v1";
  let saved = {},
    current = null,
    state = {},
    lastResult = null,
    toastTimer;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  } catch {
    saved = {};
  }
  const chapterFor = (l) => chapters.find((c) => c.id === l.chapter);
  const cleanState = (lesson, values = {}) =>
    Object.fromEntries(
      lesson.controls.map((c) => {
        let value = values[c.id] ?? c.value;
        if (c.type === "range") {
          value = Number(value);
          value = Number.isFinite(value)
            ? Math.max(c.min, Math.min(c.max, value))
            : c.value;
        } else if (!c.options.some((o) => String(o.value) === String(value)))
          value = c.value;
        return [c.id, value];
      }),
    );
  function persist() {
    saved[current.id] = { ...state };
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {}
  }
  function toast(text) {
    clearTimeout(toastTimer);
    $("#toast").textContent = text;
    $("#toast").classList.add("show");
    toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2500);
  }
  function nav(id) {
    $("#course-nav").innerHTML =
      `<a class="nav-home ${id === "home" ? "active" : ""}" href="#home">课程总览</a>` +
      chapters
        .map(
          (c) =>
            `<details class="nav-group" ${lessons.some((l) => l.chapter === c.id && l.id === id) ? "open" : ""}><summary>${c.title}</summary>${lessons
              .filter((l) => l.chapter === c.id)
              .map(
                (l) =>
                  `<a href="#${l.id}" ${l.id === id ? 'aria-current="page"' : ""} class="${l.id === id ? "active" : ""}">${l.title}</a>`,
              )
              .join("")}</details>`,
        )
        .join("");
  }
  function heroDiagram() {
    return `<svg viewBox="0 0 510 360" aria-label="视觉、前庭与本体感觉共同支持平衡" role="img"><g fill="none" stroke="#4c8190"><circle cx="260" cy="180" r="128"/><circle cx="260" cy="180" r="88"/><path d="M260 56L374 242L146 242Z" stroke-dasharray="5 8"/></g><circle cx="260" cy="180" r="46" fill="#215766"/><text x="260" y="188" fill="white" text-anchor="middle" font-size="22">平衡</text><g fill="#c6f2e9"><circle cx="260" cy="56" r="33"/><circle cx="374" cy="242" r="33"/><circle cx="146" cy="242" r="33"/></g><g fill="#103b4a" font-size="18" text-anchor="middle"><text x="260" y="63">视觉</text><text x="374" y="249">前庭</text><text x="146" y="249">本体</text></g><g stroke="#82cdbf" stroke-width="3"><path d="M260 90V132M339 222L302 202M181 222L218 202"/></g><text x="260" y="336" fill="#9ec7d2" font-size="17" text-anchor="middle">感觉输入 · 中枢整合 · 眼动与姿势</text></svg>`;
  }
  function home() {
    $("#main").innerHTML =
      `<section class="hero"><div class="hero-copy"><div class="eyebrow">Vestibular learning lab</div><h1>眩晕与<br>平衡障碍</h1><p>转头时为什么仍能看清？闭眼后为什么更难站稳？从一个可观察的变化，理解背后的前庭机制。</p><a href="#anatomy">从内耳的传感器开始</a></div>${heroDiagram()}</section><div class="course-strip"><span><strong>5</strong>学习模块</span><span><strong>${lessons.length}</strong>交互实验</span><span><strong>32</strong>参考学时</span><span>听力语言与康复专业本科</span></div><div class="section-title"><h2>沿着临床问题学习</h2><p>先预测，再改变条件，最后用图与数值解释。</p></div><div class="chapter-grid">${chapters.map((c) => `<a class="chapter-card" href="#${lessons.find((l) => l.chapter === c.id)?.id || "guide"}"><span class="chapter-symbol">${c.symbol}</span><h3>${c.title}</h3><p>${c.description}</p><small>${lessons.filter((l) => l.chapter === c.id).length} 个实验 · 参考 ${c.hours} 学时</small></a>`).join("")}</div><div class="section-title"><h2>从这三个问题进入</h2></div><div class="feature-grid"><a class="feature-link" href="#vor"><strong>头动了，视线为何不动？</strong><p>改变补偿增益，看眼球运动与视网膜滑移。</p></a><a class="feature-link" href="#caloric"><strong>四次冷热反应说明什么？</strong><p>改动一个反应值，观察两种不对称指标。</p></a><a class="feature-link" href="#cases"><strong>下一步应该收集哪条证据？</strong><p>逐层揭示虚构病例，比较不同决策的理由。</p></a></div>`;
  }
  function field(c) {
    return `<label class="field" for="control-${esc(c.id)}"><span class="field-top"><span>${esc(c.label)}</span>${c.type === "range" ? `<output id="value-${esc(c.id)}" for="control-${esc(c.id)}"></output>` : ""}</span>${c.type === "select" ? `<select id="control-${esc(c.id)}" data-control="${esc(c.id)}">${c.options.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join("")}</select>` : `<input type="range" id="control-${esc(c.id)}" data-control="${esc(c.id)}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}"><span class="range-ends"><span>${c.min}${esc(c.unit || "")}</span><span>${c.max}${esc(c.unit || "")}</span></span>`}</label>`;
  }
  function lessonPage(lesson, query) {
    current = lesson;
    let values = saved[lesson.id] || {};
    if (query) {
      try {
        values = JSON.parse(query.get("s") || JSON.stringify(values));
      } catch {}
    }
    state = cleanState(lesson, values);
    const siblings = lessons.filter((l) => l.chapter === lesson.chapter),
      idx = lessons.indexOf(lesson);
    $("#main").innerHTML =
      `<div class="lesson-heading"><div><div class="eyebrow">${esc(chapterFor(lesson).title)}</div><h1>${esc(lesson.title)}</h1><p class="question">${esc(lesson.question)}</p></div><div class="lesson-tools"><button id="reset">重置</button><button id="share">课堂链接</button><button id="save">保存设置</button></div></div><nav class="lesson-siblings" aria-label="本模块实验">${siblings.map((l) => `<a href="#${l.id}" class="${l.id === lesson.id ? "active" : ""}" ${l.id === lesson.id ? 'aria-current="page"' : ""}>${esc(l.title)}</a>`).join("")}</nav><div class="lab-grid"><section class="visual-panel" aria-label="交互图形与解释"><div class="lesson-intro"><p>${esc(lesson.lead)}</p><div class="presets">${lesson.presets.map((p, i) => `<button data-preset="${i}">${esc(p.label)}</button>`).join("")}</div></div><div class="board-toolbar"><span>拖动参数或选择一种比较</span><div><button id="zoom">放大图形</button> <button id="svg-export">保存图形</button></div></div><div class="diagram" id="diagram"></div><div class="feedback" role="status" aria-live="polite" id="feedback"></div><div id="explanation" class="explanation"></div><div class="metrics" id="metrics"></div></section><aside class="control-panel" aria-label="实验参数"><h2>改变一个条件</h2>${lesson.controls.map(field).join("")}<p class="control-hint">参数在本机保留。重置恢复本页默认情境。</p></aside></div><section class="concept-panel"><strong>把图中的变化连起来</strong><p>${esc(lesson.takeaway)}</p></section><details class="source-details"><summary>本实验的依据与延伸阅读</summary><ul>${lesson.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join("")}</ul></details><nav class="next-prev" aria-label="前后实验">${idx > 0 ? `<a href="#${lessons[idx - 1].id}"><small>上一实验</small>${esc(lessons[idx - 1].title)}</a>` : '<a href="#home">课程总览</a>'}${idx < lessons.length - 1 ? `<a href="#${lessons[idx + 1].id}"><small>下一实验</small>${esc(lessons[idx + 1].title)}</a>` : '<a href="#home">回到课程总览</a>'}</nav>`;
    syncControls();
    draw();
    document.querySelectorAll("[data-control]").forEach((el) =>
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
        state = cleanState(lesson, {
          ...state,
          [el.dataset.control]: el.value,
        });
        draw();
        persist();
      }),
    );
    document.querySelectorAll("[data-preset]").forEach((el) =>
      el.addEventListener("click", () => {
        state = cleanState(lesson, {
          ...state,
          ...lesson.presets[+el.dataset.preset].values,
        });
        syncControls();
        draw();
        persist();
      }),
    );
    $("#reset").onclick = () => {
      state = cleanState(lesson);
      syncControls();
      draw();
      persist();
      toast("已恢复本页默认情境");
    };
    $("#zoom").onclick = () => {
      const on = $("#diagram").classList.toggle("enlarged");
      $("#zoom").textContent = on ? "适合画布" : "放大图形";
    };
    $("#share").onclick = async () => {
      const url =
        location.href.split("#")[0] +
        "#" +
        lesson.id +
        "?s=" +
        encodeURIComponent(JSON.stringify(state));
      try {
        await navigator.clipboard.writeText(url);
        toast("课堂链接已复制，包含当前参数");
      } catch {
        download("课堂链接.txt", url, "text/plain");
        toast("已下载包含参数的课堂链接");
      }
    };
    $("#save").onclick = () =>
      download(
        lesson.id + "-课堂设置.json",
        JSON.stringify({ version: 1, lesson: lesson.id, state }, null, 2),
        "application/json",
      );
    $("#svg-export").onclick = () =>
      download(lesson.id + ".svg", lastResult.svg, "image/svg+xml");
  }
  function syncControls() {
    for (const c of current.controls) $("#control-" + c.id).value = state[c.id];
  }
  function draw() {
    lastResult = current.render({ ...state });
    $("#diagram").innerHTML = lastResult.svg;
    $("#feedback").textContent = lastResult.feedback;
    $("#explanation").textContent = lastResult.explanation || "";
    $("#explanation").hidden = !lastResult.explanation;
    $("#metrics").innerHTML = (lastResult.metrics || [])
      .map(
        (m) =>
          `<div class="metric"><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>`,
      )
      .join("");
    current.controls
      .filter((c) => c.type === "range")
      .forEach(
        (c) =>
          ($("#value-" + c.id).textContent =
            Number(state[c.id]).toLocaleString("zh-CN", {
              maximumFractionDigits: 3,
            }) + (c.unit || "")),
      );
  }
  function download(name, data, type) {
    const a = document.createElement("a"),
      url = URL.createObjectURL(
        new Blob([data], { type: type + ";charset=utf-8" }),
      );
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function guide() {
    $("#main").innerHTML =
      `<article class="content-page"><div class="eyebrow">Teaching companion</div><h1>让一次操作，回答一个问题</h1><p>本网站面向听力语言与康复专业本科生。课程大纲提供五个模块和32学时参考，页面按理解机制、观察证据、形成康复思路组织。</p><div class="guide-grid"><section class="guide-card"><h2>课堂上怎么用</h2><p>先读页首的问题，请学生预测结果。选一个比较按钮，再只改变一个参数。让学生指出图中哪里变了，最后核对图下解释。</p></section><section class="guide-card"><h2>图形怎样看</h2><p>图例和坐标写在图内。手机可以横向滑动画布；“放大图形”显示更大的标签。“课堂演示”隐藏导航，适合投影。</p></section><section class="guide-card"><h2>把情境带走</h2><p>“课堂链接”保留当前参数；“保存设置”导出JSON，“保存图形”导出可编辑SVG。下方可载入老师提供的设置文件。</p><label>载入课堂设置 <input type="file" id="import-settings" accept=".json,application/json"></label></section><section class="guide-card"><h2>连接到专业训练</h2><p>病例、波形和定量模型均为教学模拟。床边检查、复位与康复操作由受训教师带教；学生在这里练习解释机制、识别证据和选择下一步。</p></section></div><h2>32学时教学安排参考</h2><table class="curriculum"><thead><tr><th>模块</th><th>参考学时</th><th>课堂成果</th></tr></thead><tbody>${chapters.map((c, i) => `<tr><td>${c.title}</td><td>${c.hours}</td><td>${["画出输入到反应的关系", "说明一项检查的刺激与记录", "用多条证据比较可能机制", "将功能困难连接到训练目标", "解释决策依据与仍需补充的信息"][i]}</td></tr>`).join("")}</tbody></table><h2>文档与离线使用</h2><div class="downloads"><a href="docs/使用说明.md" download>使用说明</a><a href="docs/开发交接.md" download>开发交接</a><a href="docs/教学设计与大纲映射.md" download>教学设计与大纲映射</a><a href="docs/内容依据与模型说明.md" download>内容依据与模型说明</a><a href="https://github.com/dingyuzero/blcu-vestibular-classroom/releases/latest" target="_blank" rel="noopener">单文件离线版与源码</a></div><p>单文件HTML包含全部演示、样式和说明文档，复制到其他电脑即可打开。外部延伸阅读需要联网。网站不上传课堂参数。</p></article>`;
    $("#import-settings").onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const data = JSON.parse(await f.text()),
          l = lessons.find((x) => x.id === data.lesson);
        if (!l || !data.state) throw Error();
        saved[l.id] = cleanState(l, data.state);
        location.hash = l.id;
        toast("已载入课堂设置");
      } catch {
        toast("文件需要包含本课程实验名称和参数");
      }
    };
  }
  function sources() {
    const all = new Map();
    lessons.forEach((l) => l.sources.forEach((s) => all.set(s.url, s)));
    $("#main").innerHTML =
      `<article class="content-page"><div class="eyebrow">Evidence & resources</div><h1>依据可以追溯，图形可以验证</h1><p>优先使用专业学会指南、诊断共识和原始研究。各实验页面列出直接相关来源；本站图形与病例为原创教学表达。资料核对日期：2026年12月3日。</p>${[...all.values()].map((s) => `<div class="resource-item"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><small>${esc(s.url)}</small></div>`).join("")}<h2>开放使用</h2><p>本网站原创代码与说明以 MIT 许可证发布。链接资料的版权归原作者或机构所有；网站未打包教材、患者影像或受限量表。</p><a href="https://github.com/dingyuzero/blcu-vestibular-classroom" target="_blank" rel="noopener">查看 GitHub 源码</a></article>`;
  }
  function route() {
    const [id0, query] = location.hash.slice(1).split("?"),
      id = id0 || "home",
      l = lessons.find((x) => x.id === id);
    current = null;
    nav(l ? id : ["home", "guide", "sources"].includes(id) ? id : "home");
    $("#sidebar").classList.remove("open");
    $("#menu").setAttribute("aria-expanded", "false");
    $("#breadcrumb").textContent = l
      ? chapterFor(l).title
      : id === "guide"
        ? "课堂指南"
        : id === "sources"
          ? "文献与学习资源"
          : "课程工作台";
    if (l) lessonPage(l, new URLSearchParams(query));
    else if (id === "guide") guide();
    else if (id === "sources") sources();
    else home();
    document.title =
      (l ? l.title : "眩晕与平衡障碍") + " · 北京语言大学 Ding Lab";
    window.scrollTo(0, 0);
  }
  $("#menu").onclick = () => {
    const on = $("#sidebar").classList.toggle("open");
    $("#menu").setAttribute("aria-expanded", String(on));
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#sidebar,#menu")) {
      $("#sidebar").classList.remove("open");
      $("#menu").setAttribute("aria-expanded", "false");
    }
  });
  $("#present").onclick = () => {
    const on = document.body.classList.toggle("presentation");
    $("#present").textContent = on ? "退出演示" : "课堂演示";
    $("#present").setAttribute("aria-pressed", String(on));
  };
  function search() {
    const q = $("#search-input").value.trim().toLowerCase();
    const found = lessons.filter((l) =>
      (l.title + " " + l.id + " " + l.question + " " + l.takeaway)
        .toLowerCase()
        .includes(q),
    );
    $("#search-results").innerHTML = found.length
      ? found
          .map(
            (l) =>
              `<a href="#${l.id}"><strong>${esc(l.title)}</strong><small>${esc(chapterFor(l).title)} · ${esc(l.question)}</small></a>`,
          )
          .join("")
      : '<p class="muted">没有找到，可尝试“眼震”“平衡”或检查缩写。</p>';
    $("#search-results")
      .querySelectorAll("a")
      .forEach((a) => (a.onclick = () => $("#search-dialog").close()));
  }
  $("#find").onclick = () => {
    $("#search-dialog").showModal();
    $("#search-input").value = "";
    search();
    $("#search-input").focus();
  };
  $("#close-search").onclick = () => $("#search-dialog").close();
  $("#search-input").oninput = search;
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.target.matches("input,select,textarea")) {
      e.preventDefault();
      $("#find").click();
    }
  });
  $(".skip").onclick = (e) => {
    e.preventDefault();
    $("#main").focus();
    $("#main").scrollIntoView({ block: "start" });
  };
  window.addEventListener("hashchange", route);
  route();
})();
