// Simulated agent intro + dynamic layer for the portfolio.
// All real content lives in index.html. This script plays an abstract agent log
// that "brings each section online", then adds the live touches: typed roles,
// card spotlight/tilt, scroll reveals, a status ticker and a mini terminal.
// The 3D background lives in bg.js (three.js) and reads body.building / body.done.

(() => {
  const body = document.body;
  const $ = (id) => document.getElementById(id);
  const log = $("log");
  const status = $("agent-status");
  const replayBtn = $("replay");
  $("year").textContent = new Date().getFullYear();

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ───────────── 1. Agent intro (abstract) ───────────── */

  // [kind, text, extra]
  const script = [
    ["user", "wake up."],
    ["think", "listening for signal…"],
    ["tool", "Scan", "curiosity"],
    ["res", "signal strong · source: Los Angeles, CA"],
    ["tool", "Compose", "identity"],
    ["build", "header"],
    ["add", "+ name resolved · CJ"],
    ["tool", "Render", "first_impression"],
    ["build", "hero"],
    ["add", "+ voice: curious, builder, learner"],
    ["think", "gathering the things they've made…"],
    ["tool", "Assemble", "worlds[3]"],
    ["build", "projects"],
    ["add", "+ 1 live site · 2 open source"],
    ["tool", "Trace", "path"],
    ["build", "about"],
    ["add", "+ CS × AI · 3 active roles"],
    ["tool", "Calibrate", "toolkit"],
    ["build", "skills"],
    ["add", "+ 7 domains in tune · Claude: proficient"],
    ["tool", "Verify", "credentials"],
    ["build", "certificates"],
    ["add", "+ 8 signatures valid"],
    ["tool", "Open", "channel"],
    ["build", "contact"],
    ["build", "footer"],
    ["add", "+ line open · replies ≤ 2 days"],
    ["think", "everything is in place."],
    ["final", "✓ online"],
    ["wait", 800],
  ];

  const speed = { char: 22, step: 240 };
  let skipping = false;
  let running = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, skipping ? 0 : ms));
  const scrollLog = () => { log.scrollTop = log.scrollHeight; };

  async function typeInto(el, text) {
    if (skipping || reduced) { el.textContent = text; return; }
    el.classList.add("typing");
    for (const ch of text) {
      if (skipping) { el.textContent = text; break; }
      el.textContent += ch;
      await sleep(speed.char);
    }
    el.classList.remove("typing");
    scrollLog();
  }

  function line(cls, html = "") {
    const el = document.createElement("div");
    el.className = "line " + cls;
    el.innerHTML = html;
    log.appendChild(el);
    scrollLog();
    return el;
  }

  function reveal(name) {
    const el = document.querySelector(`[data-build="${name}"]`);
    if (!el) return;
    document.querySelectorAll("[data-build].writing").forEach((n) => n.classList.remove("writing"));
    el.classList.add("built", "writing");
    window.dispatchEvent(new CustomEvent("agent:step"));
    if (!skipping && name !== "header" && name !== "footer") {
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  }

  async function run() {
    running = true;
    skipping = false;
    log.innerHTML = "";
    status.className = "agent-status";
    status.innerHTML = '<span class="spinner"></span>thinking';
    replayBtn.hidden = true;
    document.querySelectorAll("[data-build]").forEach((n) => n.classList.remove("built", "writing"));
    document.querySelectorAll(".rv").forEach((n) => n.classList.remove("rv", "in"));
    body.classList.remove("done");
    body.classList.add("building");
    window.scrollTo(0, 0);

    for (const [kind, text, extra] of script) {
      if (kind === "user") { await typeInto(line("user"), text); await sleep(450); }
      else if (kind === "think") { await typeInto(line("think"), text); await sleep(speed.step); }
      else if (kind === "tool") {
        line("tool", `<span class="dot">●</span> <span class="name">${esc(text)}</span>(<span class="arg">${esc(extra)}</span>)`);
        await sleep(speed.step * 2);
      }
      else if (kind === "res" || kind === "add") { line(kind, esc(text)); await sleep(speed.step); }
      else if (kind === "build") { reveal(text); await sleep(speed.step * 1.6); }
      else if (kind === "final") line("final", esc(text));
      else if (kind === "wait") await sleep(text);
    }
    finish();
  }

  function finish() {
    const wasSkipped = skipping;
    document.querySelectorAll("[data-build]").forEach((n) => { n.classList.add("built"); n.classList.remove("writing"); });
    status.className = "agent-status done";
    status.textContent = "● online";
    body.classList.remove("building");
    body.classList.add("done");
    replayBtn.hidden = false;
    running = false;
    if (wasSkipped) window.scrollTo({ top: 0 });
    try { sessionStorage.setItem("cj-built", "1"); } catch (_) {}
    window.dispatchEvent(new CustomEvent("agent:done"));
    setupReveal();
  }

  const skip = () => { if (running) skipping = true; };
  $("skip").addEventListener("click", skip);
  $("minimize").addEventListener("click", skip);
  replayBtn.addEventListener("click", () => run());

  /* ───────────── 2. Scroll reveal ───────────── */

  let revealObs;
  function setupReveal() {
    if (reduced || !("IntersectionObserver" in window)) return;
    if (revealObs) revealObs.disconnect();
    const vh = window.innerHeight;
    document.querySelectorAll("main .sec-title, main .card, footer").forEach((el) => {
      if (el.getBoundingClientRect().top < vh) return; // already on screen
      const sibs = el.parentElement ? [...el.parentElement.children] : [];
      el.style.setProperty("--d", `${Math.min(sibs.indexOf(el), 5) * 70}ms`);
      el.classList.add("rv");
    });
    revealObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add("in");
        revealObs.unobserve(el);
        setTimeout(() => { el.classList.remove("rv", "in"); el.style.removeProperty("--d"); }, 1300);
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".rv").forEach((el) => revealObs.observe(el));
  }

  /* ───────────── 3. Typed rotating roles ───────────── */

  const roles = [
    "building games",
    "shipping web apps",
    "studying AI",
    "building with Claude",
    "debugging the weird stuff",
    "running live production",
    "always learning",
  ];
  const roleEl = $("role");
  (async function cycleRoles() {
    if (reduced) return;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 1; ; i++) {
      await wait(1900);
      const word = roles[i % roles.length];
      for (let n = roleEl.textContent.length; n >= 0; n--) { roleEl.textContent = roleEl.textContent.slice(0, n); await wait(28); }
      for (let n = 1; n <= word.length; n++) { roleEl.textContent = word.slice(0, n); await wait(55); }
    }
  })();

  /* ───────────── 4. Card spotlight + tilt ───────────── */

  if (finePointer && !reduced) {
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest && e.target.closest(".card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      card.style.setProperty("--mx", x + "px");
      card.style.setProperty("--my", y + "px");
      if (card.classList.contains("project") && !card.classList.contains("rv")) {
        const rx = ((y / r.height) - 0.5) * -6;
        const ry = ((x / r.width) - 0.5) * 6;
        card.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
      }
    });
    document.querySelectorAll(".project").forEach((c) =>
      c.addEventListener("pointerleave", () => { c.style.transform = ""; })
    );
  }

  /* ───────────── 5. Ambient status ticker ───────────── */

  const ticker = $("ticker");
  const ticks = ["online", "idle · listening", "watching the cursor", "thinking about games", "open to work"];
  let t = 0;
  setInterval(() => { if (!replayBtn.hidden && !reduced) ticker.textContent = ticks[++t % ticks.length]; }, 3200);

  /* ───────────── 6. Mini terminal ───────────── */

  const term = $("term"), out = $("term-out"), input = $("term-input");
  const say = (html, cls = "out") => { const d = document.createElement("div"); d.className = "line " + cls; d.innerHTML = html; out.appendChild(d); out.scrollTop = out.scrollHeight; };
  const go = (id) => { closeTerm(); document.getElementById(id).scrollIntoView({ behavior: reduced ? "auto" : "smooth" }); };
  const commands = {
    help: () => say("commands: <b>whoami</b> · <b>ls</b> · <b>projects</b> · <b>about</b> · <b>skills</b> · <b>certs</b> · <b>contact</b> · <b>socials</b> · <b>resume</b> · <b>replay</b> · <b>clear</b> · <b>exit</b>"),
    whoami: () => say("Caedmon Julian — CS student (AI emphasis) at The Master's University, software developer, Los Angeles. Proficient with Claude."),
    ls: () => say("projects/  README.md  skills.json  certs/  send_message.sh  Caedmon-Julian-Resume.pdf"),
    resume: () => say('<a href="Caedmon-Julian-Resume.pdf" download>Caedmon-Julian-Resume.pdf</a> (download)'),
    projects: () => go("projects"),
    about: () => go("about"),
    skills: () => go("skills"),
    certs: () => go("certificates"),
    contact: () => go("contact"),
    socials: () => say('<a href="https://github.com/NinjaCad" target="_blank" rel="noopener">github.com/NinjaCad</a> · <a href="https://www.linkedin.com/in/caedmonjulian" target="_blank" rel="noopener">linkedin.com/in/caedmonjulian</a> · contact@caedmonjulian.com'),
    replay: () => { closeTerm(); run(); },
    clear: () => { out.innerHTML = ""; },
    exit: () => closeTerm(),
    sudo: () => say("nice try."),
  };
  function openTerm() {
    if (running) return;
    term.hidden = false;
    if (!out.childElementCount) say("type <b>help</b> to see what I can do.");
    input.focus();
  }
  function closeTerm() { term.hidden = true; }
  $("term-open").addEventListener("click", openTerm);
  $("term-close").addEventListener("click", closeTerm);
  $("term-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    input.value = "";
    if (!raw) return;
    say(esc(raw), "cmd");
    const fn = commands[raw.toLowerCase().split(/\s+/)[0]];
    fn ? fn() : say(`command not found: ${esc(raw)} — try <b>help</b>`);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (running) skipping = true; else closeTerm(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.key === "/" || e.key === "`") && !typing) { e.preventDefault(); openTerm(); }
  });

  /* ───────────── start ───────────── */

  let seen = false;
  try { seen = sessionStorage.getItem("cj-built") === "1"; } catch (_) {}
  if (seen || location.hash) { skipping = true; finish(); }
  else run();
})();
