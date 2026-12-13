// Simulated "AI agent builds the page" intro.
// The page content is real HTML in index.html; this script only plays a scripted
// build log and reveals each [data-build] section as the agent "writes" it.

(() => {
  const body = document.body;
  const log = document.getElementById("log");
  const status = document.getElementById("agent-status");
  const skipBtn = document.getElementById("skip");
  const minBtn = document.getElementById("minimize");
  const replayBtn = document.getElementById("replay");
  document.getElementById("year").textContent = new Date().getFullYear();

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Each step: [kind, text, extra]
  //   user  – the prompt the "agent" was given
  //   think – a short italic reasoning line
  //   tool  – a tool call: name + argument
  //   res   – a dim result line under a tool call
  //   add   – a green "+ lines" diff summary
  //   build – reveal the [data-build=<text>] section (no log output)
  //   wait  – pause in ms
  const script = [
    ["user", "Build me a portfolio. Use everything from my old site — bio, projects, experience, skills, certs, contact."],
    ["think", "Let me look at what's already there first."],
    ["tool", "Read", "ninjacad.github.io/index.html"],
    ["res", "Read 669 lines · 6 projects · 8 certificates · 3 roles"],
    ["tool", "Glob", "images/**"],
    ["res", "portrait.jpeg, favicon.png, datascience.png, advancedcybersecurity.png"],
    ["think", "Dark terminal theme, monospace accents, teal + violet. Starting with the shell."],
    ["tool", "Write", "index.html  <header>"],
    ["build", "header"],
    ["add", "+ nav: projects · about · skills · certs · contact"],
    ["tool", "Write", "index.html  <section.hero>"],
    ["build", "hero"],
    ["add", "+ whoami → \"Caedmon Julian\""],
    ["add", "+ portrait.jpeg · Los Angeles, CA · open to work"],
    ["tool", "Bash", "curl -sI ninjacad.github.io/SpriteFlight"],
    ["res", "HTTP/2 200 — demos are live"],
    ["tool", "Write", "index.html  <section#projects>"],
    ["build", "projects"],
    ["add", "+ Sprite Flight, Space Dodge, Time Puzzle"],
    ["add", "+ Zork, Gertrude, Data Structures"],
    ["tool", "Write", "index.html  <section#about>"],
    ["build", "about"],
    ["add", "+ The Master's University · CS (AI emphasis)"],
    ["add", "+ 3 experience entries"],
    ["tool", "Write", "index.html  <section#skills>"],
    ["build", "skills"],
    ["add", "+ 6 skill groups, animating bars"],
    ["tool", "Write", "index.html  <section#certificates>"],
    ["build", "certificates"],
    ["add", "+ Meta ×4 · Google ×2 · CodeHS ×2"],
    ["tool", "Write", "index.html  <section#contact>"],
    ["build", "contact"],
    ["add", "+ contact form → formspree"],
    ["build", "footer"],
    ["tool", "Bash", "npx html-validate index.html"],
    ["res", "0 errors · 0 warnings"],
    ["think", "Looks good. Handing it over."],
    ["final", "✓ Build complete — welcome to caedmonjulian.com"],
    ["wait", 900],
  ];

  const speed = { char: 14, step: 260 };
  let skipping = false;
  let running = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, skipping ? 0 : ms));
  const scrollLog = () => { log.scrollTop = log.scrollHeight; };

  async function typeInto(el, text) {
    if (skipping || reduced) { el.textContent += text; return; }
    el.classList.add("typing");
    for (const ch of text) {
      if (skipping) { el.textContent = text; break; }
      el.textContent += ch;
      if (el.textContent.length % 3 === 0) scrollLog();
      await sleep(speed.char);
    }
    el.classList.remove("typing");
  }

  function line(cls, html) {
    const el = document.createElement("div");
    el.className = "line " + cls;
    if (html !== undefined) el.innerHTML = html;
    log.appendChild(el);
    scrollLog();
    return el;
  }

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function reveal(name) {
    const el = document.querySelector(`[data-build="${name}"]`);
    if (!el) return;
    document.querySelectorAll("[data-build].writing").forEach((n) => n.classList.remove("writing"));
    el.classList.add("built", "writing");
    if (!skipping && name !== "header" && name !== "footer") {
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  }

  async function run() {
    running = true;
    skipping = false;
    log.innerHTML = "";
    status.className = "agent-status";
    status.innerHTML = '<span class="spinner"></span>working';
    replayBtn.hidden = true;
    document.querySelectorAll("[data-build]").forEach((n) => n.classList.remove("built", "writing"));
    body.classList.remove("done", "peek");
    body.classList.add("building");
    window.scrollTo(0, 0);

    for (const [kind, text, extra] of script) {
      switch (kind) {
        case "user": {
          const el = line("user", "");
          await typeInto(el, text);
          await sleep(500);
          break;
        }
        case "think": {
          const el = line("think", "");
          await typeInto(el, text);
          await sleep(speed.step);
          break;
        }
        case "tool":
          line("tool", `<span class="dot">●</span> <span class="name">${esc(text)}</span>(<span class="arg">${esc(extra)}</span>)`);
          await sleep(speed.step * 2);
          break;
        case "res":
          line("res", esc(text));
          await sleep(speed.step);
          break;
        case "add":
          line("add", esc(text));
          await sleep(speed.step);
          break;
        case "build":
          reveal(text);
          await sleep(speed.step * 1.6);
          break;
        case "final":
          line("final", esc(text));
          break;
        case "wait":
          await sleep(text);
          break;
      }
    }
    finish();
  }

  function finish() {
    document.querySelectorAll("[data-build]").forEach((n) => { n.classList.add("built"); n.classList.remove("writing"); });
    status.className = "agent-status done";
    status.textContent = "● done";
    body.classList.remove("building", "peek");
    body.classList.add("done");
    replayBtn.hidden = false;
    running = false;
    if (skipping) window.scrollTo({ top: 0 });
    try { sessionStorage.setItem("cj-built", "1"); } catch (_) {}
  }

  skipBtn.addEventListener("click", () => {
    if (running) skipping = true;
    else body.classList.remove("peek");
  });
  minBtn.addEventListener("click", () => {
    if (running) skipping = true;
    body.classList.remove("peek");
  });
  replayBtn.addEventListener("click", () => run());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && running) skipping = true;
  });

  // Play once per browser session; returning in the same tab goes straight to the site.
  let seen = false;
  try { seen = sessionStorage.getItem("cj-built") === "1"; } catch (_) {}
  if (seen || location.hash) {
    skipping = true;
    finish();
  } else {
    run();
  }
})();
