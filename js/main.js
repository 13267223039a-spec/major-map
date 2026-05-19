let registry;
let originalMajors = [];
let majors = [];
let currentMajor = null;
let currentModule = null;

const majorList = document.querySelector("#majorList");
const majorDetail = document.querySelector("#majorDetail");
const moduleDetail = document.querySelector("#moduleDetail");

const esc = value => String(value ?? "").replace(/[&<>"']/g, m => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;"
}[m]));

const clone = value => JSON.parse(JSON.stringify(value));
const storageKey = id => `majorMapEdit:${id}`;

function paragraphs(text) {
  return String(text || "").split(/\n+/).filter(Boolean).map(item => `<p>${esc(item)}</p>`).join("");
}

function list(items) {
  return `<ul class="clean">${(items || []).filter(Boolean).map(item => `<li>${esc(item)}</li>`).join("")}</ul>`;
}

function chips(items) {
  return `<ul class="chip-list">${(items || []).filter(Boolean).map(item => `<li class="chip">${esc(item)}</li>`).join("")}</ul>`;
}

async function init() {
  registry = await fetch("./data/majors/index.json").then(response => response.json());
  originalMajors = await Promise.all(registry.majors.map(major => fetch(major.file).then(response => response.json())));
  majors = originalMajors.map(major => {
    const edited = localStorage.getItem(storageKey(major.id));
    return edited ? JSON.parse(edited) : clone(major);
  });
  renderMajorList();
}

function showOnly(view) {
  [majorList, majorDetail, moduleDetail].forEach(item => item.classList.add("hidden"));
  view.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderMajorList() {
  currentMajor = null;
  currentModule = null;
  showOnly(majorList);
  majorList.innerHTML = `
    <div class="section-title">
      <div>
        <h2>专业列表</h2>
        <p class="muted">当前收录 ${majors.length} 个专业，后续可继续扩展。</p>
      </div>
    </div>
    <div class="major-grid">${majors.map(renderMajorCard).join("")}</div>
  `;
  majorList.querySelectorAll(".major-card").forEach(card => {
    card.addEventListener("click", () => showMajor(card.dataset.major));
  });
}

function renderMajorCard(major) {
  return `
    <button class="major-card" type="button" data-major="${major.id}">
      <p class="eyebrow">${esc(major.typeLabel)}</p>
      <h2>${esc(major.name)}</h2>
      <p>${esc((major.intro || major.systemDesign || "").split("\n")[0])}</p>
      <span class="button primary">查看专业能力地图</span>
    </button>
  `;
}

function showMajor(id) {
  currentMajor = majors.find(major => major.id === id);
  if (!currentMajor) return;
  showOnly(majorDetail);
  majorDetail.innerHTML = `
    <div class="toolbar">
      <button class="button back-primary back-list" type="button">返回专业列表</button>
      <div class="toolbar-actions">
        <button class="button edit-button" type="button">编辑内容</button>
        <button class="button restore-button" type="button">恢复本专业原始内容</button>
        <a class="link-button primary" href="${encodeURI(currentMajor.wordFile)}">导出 Word 文档</a>
      </div>
    </div>
    <section class="edit-panel hidden">
      <h3>编辑当前专业数据</h3>
      <p class="muted">修改会保存到本浏览器 localStorage，不会改动正式 JSON 文件。</p>
      <textarea class="json-editor" spellcheck="false">${esc(JSON.stringify(currentMajor, null, 2))}</textarea>
      <div class="edit-actions">
        <button class="button primary save-edit" type="button">保存修改</button>
        <button class="button cancel-edit" type="button">取消</button>
      </div>
    </section>
    <section class="detail-head">
      <div class="panel">
        <p class="eyebrow">${esc(currentMajor.typeLabel)}</p>
        <h2>${esc(currentMajor.name)}</h2>
        <div class="meta-row">
          <span class="tag">${esc(currentMajor.level)}</span>
          <span class="tag">${esc(currentMajor.duration)}</span>
          <span class="tag green">${esc(currentMajor.unitLabel)}</span>
        </div>
        <h3>专业介绍</h3>
        ${paragraphs(currentMajor.intro)}
        <h3>系统设计说明</h3>
        ${paragraphs(currentMajor.systemDesign)}
        ${currentMajor.readingNote ? `<h3>阅读提醒</h3>${paragraphs(currentMajor.readingNote)}` : ""}
      </div>
      <aside class="panel">
        <h3>核心系统</h3>
        <ol class="core-list">${(currentMajor.coreSystem || []).map(item => `<li>${esc(String(item).replace(/^\d{2}｜/, ""))}</li>`).join("")}</ol>
      </aside>
    </section>
    <div class="section-title">
      <div>
        <h2>${esc(currentMajor.unitLabel)}列表</h2>
        <p class="muted">点击卡片进入大屏详情，再按内容块展开阅读。</p>
      </div>
    </div>
    <div class="module-grid">${(currentMajor.modules || []).map(renderModuleCard).join("")}</div>
    ${currentMajor.summary ? `
      <button class="scroll-cue" type="button" title="查看下方内容">↓</button>
      <section id="overallReminder" class="panel" style="margin-top:18px">
        <h3>整体学习提醒</h3>
        ${paragraphs(currentMajor.summary)}
        ${currentMajor.supplement ? `<h3>补充说明</h3>${paragraphs(currentMajor.supplement)}` : ""}
      </section>
    ` : ""}
  `;

  majorDetail.querySelector(".back-list").addEventListener("click", renderMajorList);
  majorDetail.querySelector(".edit-button").addEventListener("click", () => majorDetail.querySelector(".edit-panel").classList.remove("hidden"));
  majorDetail.querySelector(".cancel-edit").addEventListener("click", () => majorDetail.querySelector(".edit-panel").classList.add("hidden"));
  majorDetail.querySelector(".save-edit").addEventListener("click", saveCurrentMajorEdit);
  majorDetail.querySelector(".restore-button").addEventListener("click", restoreCurrentMajor);
  majorDetail.querySelectorAll(".module-card").forEach(card => card.addEventListener("click", () => showModule(card.dataset.module)));
  const cue = majorDetail.querySelector(".scroll-cue");
  if (cue) cue.addEventListener("click", () => majorDetail.querySelector("#overallReminder").scrollIntoView({ behavior: "smooth" }));
}

function saveCurrentMajorEdit() {
  const textarea = majorDetail.querySelector(".json-editor");
  try {
    const updated = JSON.parse(textarea.value);
    localStorage.setItem(storageKey(updated.id), JSON.stringify(updated));
    majors = majors.map(major => major.id === updated.id ? updated : major);
    currentMajor = updated;
    showMajor(updated.id);
  } catch (error) {
    alert(`JSON 格式有误：${error.message}`);
  }
}

function restoreCurrentMajor() {
  if (!currentMajor) return;
  localStorage.removeItem(storageKey(currentMajor.id));
  const original = clone(originalMajors.find(major => major.id === currentMajor.id));
  majors = majors.map(major => major.id === original.id ? original : major);
  currentMajor = original;
  showMajor(original.id);
}

function renderModuleCard(module) {
  return `
    <button class="module-card" type="button" data-module="${module.id}">
      <div class="module-number">${esc(module.number)}</div>
      <div class="module-title">${esc(module.title)}</div>
      <p class="muted">${esc(module.essence || module.subtitle || "")}</p>
    </button>
  `;
}

function showModule(id) {
  currentModule = currentMajor.modules.find(module => module.id === id);
  if (!currentModule) return;
  showOnly(moduleDetail);
  const blocks = getBlocks(currentModule);
  moduleDetail.innerHTML = `
    <div class="toolbar">
      <div>
        <button class="button back-secondary back-modules" type="button">返回${esc(currentMajor.unitLabel)}列表</button>
        <button class="button back-primary back-list" type="button">返回专业列表</button>
      </div>
      <a class="link-button primary" href="${encodeURI(currentMajor.wordFile)}">导出 Word 文档</a>
    </div>
    <section class="panel">
      <p class="eyebrow">${esc(currentMajor.unitLabel)} ${esc(currentModule.number)}</p>
      <h2>${esc(currentModule.title)}</h2>
      <p class="muted">选择下方内容块展开阅读；再次点击可收起。</p>
    </section>
    <div class="content-block-grid">${blocks.map(block => `
      <button class="block-card" type="button" data-block="${block.id}">
        <strong>${esc(block.title)}</strong>
        <span class="muted">${esc(block.hint || "点击展开内容")}</span>
      </button>`).join("")}
    </div>
    <div id="blockContent" class="block-content"></div>
  `;
  moduleDetail.querySelector(".back-modules").addEventListener("click", () => showMajor(currentMajor.id));
  moduleDetail.querySelector(".back-list").addEventListener("click", renderMajorList);
  moduleDetail.querySelectorAll(".block-card").forEach(card => card.addEventListener("click", () => toggleBlock(card.dataset.block)));
}

function toggleBlock(id) {
  const box = moduleDetail.querySelector("#blockContent");
  if (box.dataset.open === id) {
    box.innerHTML = "";
    box.dataset.open = "";
    moduleDetail.querySelectorAll(".block-card").forEach(card => card.classList.remove("active"));
    return;
  }
  const block = getBlocks(currentModule).find(item => item.id === id);
  box.dataset.open = id;
  box.innerHTML = `<section class="block-panel">${block.render()}</section>`;
  moduleDetail.querySelectorAll(".block-card").forEach(card => card.classList.toggle("active", card.dataset.block === id));
  box.scrollIntoView({ behavior: "smooth", block: "start" });
}

function getBlocks(module) {
  if (currentMajor.type === "flow_port_type") {
    return [
      { id: "essence", title: "本质任务", hint: "这个端口处理什么", render: () => `<h3>本质任务</h3><p>${esc(module.essence)}</p>` },
      { id: "ability", title: "总体能力", hint: "能力名称与说明", render: () => `<h3>总体能力</h3><p><strong>${esc(module.overallAbility?.name)}</strong></p><p>${esc(module.overallAbility?.description)}</p><h3>对应课程</h3>${chips(module.courses)}` },
      { id: "questions", title: "核心问题与能力拆解", hint: "按问题继续展开", render: () => `<h3>核心问题与能力拆解</h3>${(module.questions || []).map(renderFlowQuestion).join("")}` },
      { id: "summary", title: "AI辅助与人的判断", hint: "替代风险与深入方向", render: () => `<h3>值得深入的能力主线</h3><div class="ability-grid">${(module.deepAbilitySummary || []).map(item => `<article class="ability-card"><h3>${esc(item.name)}</h3><p>${esc(item.description)}</p></article>`).join("")}</div><h3>探索提醒</h3><p>${esc(module.explorationReminder)}</p>` },
      { id: "jobs", title: "相关岗位 / 现实提醒", hint: "岗位线索和自查", render: () => `<div class="split"><div><h3>相关岗位</h3>${chips(module.jobClues)}</div><div><h3>自查提醒</h3>${list(module.selfCheck)}</div></div>` }
    ];
  }

  const positionsTitle = module.observableLabel || (currentMajor.id === "ecommerce" ? "典型应用场景" : "可观察位置");
  const abilitiesTitle = module.aiAbilities ? "能力训练与AI协作判断" : "值得深入的能力与训练方式";
  return [
    { id: "essence", title: "本质任务", hint: "该模块解决什么", render: () => `<h3>本质任务</h3><p>${esc(module.essence)}</p>` },
    { id: "courses", title: "对应课程", hint: "课程标签", render: () => `<h3>对应课程</h3>${chips(module.courses)}` },
    { id: "positions", title: positionsTitle, hint: "场景与观察材料", render: () => `<h3>${esc(positionsTitle)}</h3><div class="mini-grid">${(module.observablePositions || []).map(item => `<div class="info-card"><strong>${esc(item.role)}</strong><p>${esc(item.info)}</p></div>`).join("")}</div>` },
    { id: "questions", title: "关键问题", hint: "编号卡片", render: () => `<h3>关键问题</h3><div class="question-grid">${(module.keyQuestions || []).map(item => `<div class="question-card">${esc(item)}</div>`).join("")}</div>` },
    { id: "abilities", title: abilitiesTitle, hint: "能力卡片", render: () => `<h3>${esc(abilitiesTitle)}</h3><div class="ability-grid">${(module.abilities || []).map(ability => renderAbility(ability, module.aiAbilities)).join("")}</div>` },
    { id: "directions", title: "可能关联方向", hint: "岗位方向标签", render: () => `<h3>可能关联方向</h3>${chips(module.careerDirections)}` },
    { id: "selfcheck", title: "岗位识别提醒 / 自查提醒", hint: "看岗位时要判断什么", render: () => `<h3>岗位识别提醒 / 自查提醒</h3>${list(module.selfCheck)}` }
  ];
}

function renderAbility(ability, aiMode = false) {
  return `
    <article class="ability-card">
      <h3>${esc(ability.name)}</h3>
      <span class="field-label">这项能力要解决什么</span><p>${esc(ability.solves)}</p>
      <span class="field-label">可以训练的动作</span><p>${esc(ability.trainingAction)}</p>
      ${aiMode ? `<span class="field-label">AI可以做到哪一步</span><p>${esc(ability.aiCanDo)}</p><span class="field-label">人还需要负责什么</span><p>${esc(ability.humanResponsible)}</p>` : ""}
      <span class="field-label">常用工具 / 资料来源</span><p>${esc(ability.tools)}</p>
      ${ability.termNote ? `<span class="field-label">术语备注</span><p>${esc(ability.termNote)}</p>` : ""}
    </article>
  `;
}

function renderFlowQuestion(question) {
  return `
    <details class="question-block">
      <summary>${esc(question.title)}</summary>
      <p class="muted">${esc(question.related)}</p>
      <p>${esc(question.summary)}</p>
      <div class="skill-columns">
        <div class="skill-column basic"><h3>基础技能</h3>${(question.basicSkills || []).map(skill => `<div class="skill-item"><strong>${esc(skill.name)}</strong><span class="field-label">作用</span><p>${esc(skill.purpose)}</p><span class="field-label">AI可处理程度</span><p>${esc(skill.aiLevel)}</p><span class="field-label">AI需要的信息</span>${list(skill.aiNeeds)}</div>`).join("")}</div>
        <div class="skill-column advanced"><h3>进阶技能</h3>${(question.advancedSkills || []).map(skill => `<div class="skill-item"><strong>${esc(skill.name)}</strong><span class="field-label">难点 / 作用</span><p>${esc(skill.purpose)}</p><span class="field-label">AI可辅助程度</span><p>${esc(skill.aiLevel)}</p><span class="field-label">人需要补充的信息 / 判断</span>${list(skill.humanNeeds)}</div>`).join("")}</div>
        <div class="skill-column judgement"><h3>综合判断</h3><span class="field-label">基础执行替代风险</span><p>${esc(question.judgement?.basicReplacementRisk)}</p><span class="field-label">进阶判断替代风险</span><p>${esc(question.judgement?.advancedReplacementRisk)}</p><span class="field-label">值得深入的点</span><p>${esc(question.judgement?.deepValue)}</p></div>
      </div>
    </details>
  `;
}

init().catch(error => {
  document.body.innerHTML = `<main><section class="panel"><h2>页面加载失败</h2><p>${esc(error.message)}</p></section></main>`;
});
