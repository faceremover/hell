/* GOOD GAME ENGINE — application logic
   "Free forever." — Good Game Studios, 2026
   NOTE: do not remove console.logs, they are "telemetry".
*/

// ============================================================
// GLOBALS (intentionally global, sloppy)
// ============================================================
var GGE = {};
GGE.version = "0.4.2-beta";
GGE.user = null;
GGE.project = null;
GGE.objects = [];
GGE.selected = null;
GGE.tool = "select";
GGE.zoom = 1;
GGE.pan = { x: 0, y: 0 };
GGE.gridSize = 32;
GGE.history = [];
GGE.historyIndex = -1;
GGE.sprite = { size: 16, pixels: [], palette: [], tool: "pencil", color: "#5b8cff" };
GGE.chatOpen = true;
GGE.subscribed = false;
GGE.playing = false;
GGE.playStart = 0;
GGE.playDuration = 60000;
GGE.playTimer = null;
GGE.keys = {};
GGE.playerVel = { x: 0, y: 0 };
GGE.audioCtx = null;
GGE.musicNodes = null;
GGE.musicGain = null;
GGE.plan = "free";
GGE.onboardStep = 0;
GGE.novaTyping = false;
GGE.chatUsed = 0;
GGE.chatLocked = false;
GGE.paywallHoverTimer = null;
GGE.paywallHoverPopup = null;
GGE.modalStack = [];
GGE.telemetry = [];

// AI agent name
var AGENT_NAME = "Nova";

// prefab definitions
var PREFABS = [
  { id: "player", name: "Player", icon: "🧍", color: "#5bd98a", w: 32, h: 48, pro: false },
  { id: "enemy", name: "Enemy", icon: "👹", color: "#ff5b5b", w: 32, h: 32, pro: false },
  { id: "block", name: "Block", icon: "⬛", color: "#8a8b93", w: 32, h: 32, pro: false },
  { id: "coin", name: "Coin", icon: "🪙", color: "#f5c542", w: 24, h: 24, pro: false },
  { id: "platform", name: "Platform", icon: "▬", color: "#6b6c73", w: 96, h: 16, pro: false },
  { id: "trigger", name: "Trigger Zone", icon: "⬜", color: "#a78bfa", w: 64, h: 64, pro: true },
  { id: "light", name: "Point Light", icon: "💡", color: "#f5c542", w: 16, h: 16, pro: true },
  { id: "audio", name: "Audio Source", icon: "🔊", color: "#5b8cff", w: 24, h: 24, pro: true },
  { id: "particle", name: "Particle Emitter", icon: "✨", color: "#ff8ad6", w: 32, h: 32, pro: true },
  { id: "camera", name: "Camera Rig", icon: "📷", color: "#7aa3ff", w: 40, h: 32, pro: true },
];

var PRO_FEATURES = [
  { id: "physics", name: "Advanced Physics", desc: "Rigidbodies, joints, and collision layers." },
  { id: "multiplayer", name: "Multiplayer", desc: "Real-time netcode for up to 64 players." },
  { id: "mobile", name: "Mobile Export", desc: "Build for iOS and Android." },
  { id: "shaders", name: "Custom Shaders", desc: "Write GLSL shaders with live preview." },
  { id: "analytics", name: "Analytics", desc: "Player telemetry and retention dashboards." },
  { id: "cloud", name: "Cloud Save", desc: "Sync projects across devices." },
  { id: "teams", name: "Team Collaboration", desc: "Multi-user editing and comments." },
  { id: "vcs", name: "Version Control", desc: "Branch, merge, and history." },
  { id: "ai_gen", name: "Nova Sprite Generation", desc: "Generate sprites with " + AGENT_NAME + "." },
  { id: "export_web", name: "Web Export (HD)", desc: "High-quality web builds." },
  { id: "profiler", name: "Profiler", desc: "CPU/GPU profiling tools." },
  { id: "terrain", name: "Terrain Tools", desc: "Sculpt and paint terrain." },
];

var PLANS = [
  { id: "free", name: "Free", price: "$0", period: "forever", featured: false,
    features: ["Basic editor", "5 projects", "Community support", "100 sprites", "Local export"],
    no: ["Advanced Physics", "Multiplayer", "Mobile Export", "Nova AI Generation"] },
  { id: "pro", name: "Pro", price: "$9.99", period: "/month", featured: true,
    features: ["Everything in Free", "Unlimited projects", "Advanced Physics", "Mobile Export", "Nova AI Generation", "Cloud Save", "Priority support"],
    no: ["Team Collaboration", "Version Control"] },
  { id: "studio", name: "Studio", price: "$29.99", period: "/month", featured: false,
    features: ["Everything in Pro", "Team Collaboration", "Version Control", "Multiplayer", "Custom Shaders", "Analytics", "Dedicated support"],
    no: [] },
];

// ============================================================
// UTILS (bad ones)
// ============================================================
function log() { try { console.log.apply(console, arguments); } catch (e) {} }
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function el(tag, attrs, children) {
  var e = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    if (k === "class") e.className = attrs[k];
    else if (k === "style") e.style.cssText = attrs[k];
    else if (k.startsWith("on")) e[k] = attrs[k];
    else e.setAttribute(k, attrs[k]);
  }
  if (children) {
    if (!Array.isArray(children)) children = [children];
    children.forEach(function (c) {
      if (c == null) return;
      if (typeof c === "string") e.appendChild(document.createTextNode(c));
      else e.appendChild(c);
    });
  }
  return e;
}
function toast(msg, ms) {
  ms = ms || 2200;
  var t = el("div", { class: "toast" }, msg);
  document.body.appendChild(t);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms);
}
function uid() { return "o_" + Math.random().toString(36).slice(2, 9); }

// telemetry (fake)
function track(event, data) {
  GGE.telemetry.push({ event: event, data: data, t: Date.now() });
  log("[telemetry]", event, data);
}

// ============================================================
// ONBOARDING (annoying)
// ============================================================
var ONBOARD_STEPS = [
  { title: "Welcome to GOOD GAME ENGINE", body: "The free game engine built for everyone. Let's get you set up in just a few quick steps.", type: "welcome" },
  { title: "Create your free account", body: "GOOD GAME ENGINE is free forever. No credit card required.", type: "account" },
  { title: "Tell us about you", body: "Help us personalize your experience.", type: "profile" },
  { title: "Choose your plan", body: "Start free. Upgrade anytime. (You can skip this.)", type: "plan" },
  { title: "Installing " + AGENT_NAME + " AI", body: AGENT_NAME + " is your in-editor AI assistant. Installing components...", type: "install" },
  { title: "Quick tour", body: "Let us show you around the editor.", type: "tour" },
  { title: "Name your first project", body: "Every great game starts with a name.", type: "project" },
  { title: "You're all set!", body: "Happy building. Remember: " + AGENT_NAME + " is always here to help.", type: "done" },
];

function startOnboarding() {
  GGE.onboardStep = 0;
  renderOnboarding();
}

function renderOnboarding() {
  // fade out existing
  var existing = document.querySelector(".onboard");
  if (existing) {
    existing.classList.remove("dream-fade-in");
    existing.classList.add("dream-fade-out");
    setTimeout(function () {
      if (existing.parentNode) existing.parentNode.removeChild(existing);
      drawOnboardCard();
    }, 1600);
    return;
  }
  drawOnboardCard();
}

function drawOnboardCard() {
  var step = ONBOARD_STEPS[GGE.onboardStep];
  var total = ONBOARD_STEPS.length;
  var pct = ((GGE.onboardStep + 1) / total * 100).toFixed(0);

  var card = el("div", { class: "onboard-card dream-card" });
  card.appendChild(el("div", { class: "step-indicator" }, "Step " + (GGE.onboardStep + 1) + " of " + total));
  card.appendChild(el("div", { class: "onboard-progress" }, el("div", { class: "bar", style: "width:" + pct + "%" })));
  card.appendChild(el("h1", {}, step.title));
  card.appendChild(el("p", {}, step.body));

  if (step.type === "account") {
    card.appendChild(field("Email", "email", "you@example.com"));
    card.appendChild(field("Password", "password", "••••••••"));
    card.appendChild(field("Confirm password", "password", "••••••••"));
  } else if (step.type === "profile") {
    card.appendChild(field("Display name", "text", "GameDev"));
    var f = el("div", { class: "field" });
    f.appendChild(el("label", {}, "Experience level"));
    var sel = el("select", {});
    ["Beginner", "Intermediate", "Advanced", "Studio"].forEach(function (o) {
      sel.appendChild(el("option", {}, o));
    });
    f.appendChild(sel);
    card.appendChild(f);
    var f2 = el("div", { class: "field" });
    f2.appendChild(el("label", {}, "Primary genre"));
    var sel2 = el("select", {});
    ["Platformer", "Puzzle", "RPG", "Shooter", "Strategy"].forEach(function (o) {
      sel2.appendChild(el("option", {}, o));
    });
    f2.appendChild(sel2);
    card.appendChild(f2);
  } else if (step.type === "plan") {
    var plansWrap = el("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;" });
    PLANS.forEach(function (p) {
      var pc = el("div", { style: "background:var(--bg);border:1px solid var(--border);border-radius:6px;padding:10px;cursor:pointer;text-align:center;" });
      pc.appendChild(el("div", { style: "font-weight:700;" }, p.name));
      pc.appendChild(el("div", { style: "font-size:18px;font-weight:800;margin:4px 0;" }, p.price));
      pc.appendChild(el("div", { style: "font-size:10px;color:var(--text-dim);" }, p.period));
      if (p.id === "free") pc.style.borderColor = "var(--accent)";
      plansWrap.appendChild(pc);
    });
    card.appendChild(plansWrap);
    card.appendChild(el("p", { style: "font-size:11px;color:var(--text-muted);" }, "Free plan selected. You can upgrade anytime from the editor."));
  } else if (step.type === "install") {
    var prog = el("div", { style: "background:var(--bg);border-radius:6px;height:8px;overflow:hidden;margin:12px 0;" });
    var bar = el("div", { style: "height:100%;width:0%;background:var(--accent);transition:width 0.2s;" });
    prog.appendChild(bar);
    card.appendChild(prog);
    var status = el("div", { style: "font-size:12px;color:var(--text-dim);" }, "Preparing...");
    card.appendChild(status);
    // fake install
    var steps = ["Downloading " + AGENT_NAME + " core...", "Installing language model...", "Configuring context engine...", "Calibrating creativity...", "Finalizing..."];
    var i = 0;
    var iv = setInterval(function () {
      if (i >= steps.length) { clearInterval(iv); bar.style.width = "100%"; status.textContent = AGENT_NAME + " ready."; return; }
      status.textContent = steps[i];
      bar.style.width = ((i + 1) / steps.length * 100) + "%";
      i++;
    }, 400);
  } else if (step.type === "tour") {
    card.appendChild(el("p", {}, "We'll highlight key areas of the editor after you finish setup."));
  } else if (step.type === "project") {
    card.appendChild(field("Project name", "text", "My First Game"));
    var f = el("div", { class: "field" });
    f.appendChild(el("label", {}, "Template"));
    var sel = el("select", {});
    ["Empty", "Platformer Starter", "Top-down Starter", "Puzzle Starter"].forEach(function (o) {
      sel.appendChild(el("option", {}, o));
    });
    f.appendChild(sel);
    card.appendChild(f);
  } else if (step.type === "done") {
    card.appendChild(el("p", {}, "You can reopen this guide anytime from Help → Onboarding. " + AGENT_NAME + " is pinned to the right panel and cannot be dismissed — by design."));
  }

  var actions = el("div", { class: "actions" });
  if (GGE.onboardStep > 0) {
    var back = el("button", { class: "btn" }, "Back");
    back.onclick = function () { GGE.onboardStep--; renderOnboarding(); };
    actions.appendChild(back);
  } else {
    actions.appendChild(el("div", {}));
  }
  var isLast = GGE.onboardStep === total - 1;
  var next = el("button", { class: "btn primary" }, isLast ? "Enter Editor" : "Continue");
  next.onclick = function () {
    if (!isLast) { GGE.onboardStep++; renderOnboarding(); }
    else { finishOnboarding(); }
  };
  // make continue button annoying: disable for 1.2s on certain steps
  if (step.type === "install" || step.type === "welcome") {
    next.disabled = true;
    setTimeout(function () { next.disabled = false; }, 1200);
  }
  actions.appendChild(next);
  card.appendChild(actions);

  var wrap = el("div", { class: "onboard dream dream-fade-in" });
  wrap.appendChild(card);
  document.body.appendChild(wrap);
}

function field(label, type, placeholder) {
  var f = el("div", { class: "field" });
  f.appendChild(el("label", {}, label));
  f.appendChild(el("input", { type: type, placeholder: placeholder }));
  return f;
}

function finishOnboarding() {
  var o = document.querySelector(".onboard");
  if (o) o.parentNode.removeChild(o);
  GGE.user = { name: "GameDev", email: "you@example.com" };
  GGE.project = { name: "My First Game", template: "Empty" };
  track("onboarding_complete", {});
  initApp();
  // show tour after
  setTimeout(function () { startTour(); }, 600);
  setTimeout(function () {
    openModal("Enjoying GOOD GAME ENGINE?", "<p>Rate us on the Good Game Marketplace to help other devs discover the engine.</p><p style='color:var(--text-muted);font-size:11px;'>This popup will return if ignored.</p>", [
      { label: "Maybe later", onClick: closeModal },
      { label: "★ Rate 5 stars", primary: true, onClick: function () { toast("Thanks for rating!"); closeModal(); } },
    ]);
  }, 4500);
  setTimeout(function () { showCookieNotice(); }, 2500);
}

// ============================================================
// TOUR
// ============================================================
var TOUR_STEPS = [
  { target: ".sidebar.left", title: "Hierarchy & Assets", body: "Your scene objects and asset library live here." },
  { target: "canvas#editorCanvas", title: "Viewport", body: "Click to place objects. Drag to move. Right-click to delete." },
  { target: ".sidebar.right", title: AGENT_NAME + " AI", body: AGENT_NAME + " is pinned here. It never closes. Ask it anything." },
  { target: ".sprite-editor", title: "Sprite Editor", body: "Paint sprites pixel-by-pixel. Pro: generate with " + AGENT_NAME + "." },
  { target: ".topbar .btn.paywalled", title: "Pro Features", body: "Hover any Pro feature to see plans." },
];
function startTour() {
  var i = 0;
  function show() {
    // remove existing
    var t = document.querySelector(".tour-tooltip");
    if (t) t.parentNode.removeChild(t);
    if (i >= TOUR_STEPS.length) return;
    var s = TOUR_STEPS[i];
    var target = document.querySelector(s.target);
    var rect = target ? target.getBoundingClientRect() : { left: 100, top: 100, width: 0, height: 0 };
    var tip = el("div", { class: "tour-tooltip" });
    tip.style.left = (rect.right + 8) + "px";
    tip.style.top = rect.top + "px";
    tip.appendChild(el("h4", {}, s.title));
    tip.appendChild(el("p", {}, s.body));
    var acts = el("div", { class: "actions" });
    var skip = el("button", {}, "Skip");
    skip.onclick = function () { tip.parentNode.removeChild(tip); };
    var nxt = el("button", { class: "primary" }, i === TOUR_STEPS.length - 1 ? "Done" : "Next");
    nxt.onclick = function () { tip.parentNode.removeChild(tip); i++; show(); };
    acts.appendChild(skip);
    acts.appendChild(nxt);
    tip.appendChild(acts);
    document.body.appendChild(tip);
  }
  show();
}

// ============================================================
// APP INIT
// ============================================================
function initApp() {
  var app = document.getElementById("app");
  app.innerHTML = "";
  // topbar
  app.appendChild(buildTopbar());
  // main
  var main = el("div", { class: "main" });
  // left sidebar
  var left = el("div", { class: "sidebar left" });
  var tabs = el("div", { class: "sidebar-tabs" });
  var t1 = el("button", { class: "active" }, "Hierarchy");
  var t2 = el("button", {}, "Assets");
  tabs.appendChild(t1); tabs.appendChild(t2);
  left.appendChild(tabs);
  var body = el("div", { class: "sidebar-body" });
  body.id = "leftBody";
  left.appendChild(body);
  main.appendChild(left);
  // canvas area
  var canvasWrap = el("div", { class: "canvas-wrap" });
  var ctoolbar = el("div", { class: "canvas-toolbar" });
  var tools = [
    { id: "select", icon: "↖", label: "Select" },
    { id: "place", icon: "✚", label: "Place" },
    { id: "pan", icon: "✋", label: "Pan" },
    { id: "erase", icon: "🗑", label: "Erase" },
  ];
  tools.forEach(function (t) {
    var b = el("button", { title: t.label }, t.icon);
    if (t.id === "select") b.classList.add("active");
    b.onclick = function () {
      GGE.tool = t.id;
      $$(".canvas-toolbar button").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
      track("tool_change", { tool: t.id });
    };
    ctoolbar.appendChild(b);
  });
  canvasWrap.appendChild(ctoolbar);
  var canvas = el("canvas", { id: "editorCanvas" });
  canvasWrap.appendChild(canvas);
  var info = el("div", { class: "canvas-info" }, "0 objects · 0 selected");
  info.id = "canvasInfo";
  canvasWrap.appendChild(info);
  main.appendChild(canvasWrap);
  // right sidebar (chat + inspector)
  var right = el("div", { class: "sidebar right" });
  var rtabs = el("div", { class: "sidebar-tabs" });
  var r1 = el("button", { class: "active" }, "Inspector");
  var r2 = el("button", {}, AGENT_NAME);
  rtabs.appendChild(r1); rtabs.appendChild(r2);
  right.appendChild(rtabs);
  var rbody = el("div", { class: "sidebar-body" });
  rbody.id = "rightBody";
  right.appendChild(rbody);
  main.appendChild(right);
  app.appendChild(main);

  // sprite editor (bottom)
  app.appendChild(buildSpriteEditor());

  // status bar
  app.appendChild(buildStatusBar());

  // wire tabs
  t1.onclick = function () { t1.classList.add("active"); t2.classList.remove("active"); renderLeft("hierarchy"); };
  t2.onclick = function () { t2.classList.add("active"); t1.classList.remove("active"); renderLeft("assets"); };
  // right sidebar has no tabs: inspector + chat are both always visible

  // initial renders
  renderLeft("hierarchy");

  // make chat persistent: inspector above, chat below (cannot close)
  rebuildRightSplit();

  setupCanvas();
  track("app_init", {});
  // autosave loop (bad, frequent)
  setInterval(function () { autosave(); }, 800);
  // telemetry ping
  setInterval(function () { ping(); }, 1200);
  // wasteful status bar rebuild
  setInterval(function () { updateStatusBar(); }, 300);
  // wasteful left panel re-render
  setInterval(function () { try { renderLeft(document.querySelector(".sidebar-tabs button.active") && document.querySelector(".sidebar-tabs button.active").textContent === "Assets" ? "assets" : "hierarchy"); } catch (e) {} }, 500);
  // wasteful resize polling already in setupCanvas
  // redundant redraw polling even when not playing
  setInterval(function () { if (!GGE.playing) redraw(); }, 250);
  // redundant inspector re-render
  setInterval(function () { try { renderInspector(); } catch (e) {} }, 700);
  // extra: recompute object count badge via DOM scan
  setInterval(function () {
    var n = document.querySelectorAll(".tree-item").length;
    log("[perf] tree items:", n);
  }, 400);
}

function buildTopbar() {
  var tb = el("div", { class: "topbar" });
  var logo = el("div", { class: "logo" });
  logo.appendChild(el("div", { class: "mark" }, "G"));
  logo.appendChild(document.createTextNode("GOOD GAME ENGINE"));
  tb.appendChild(logo);
  tb.appendChild(el("div", { class: "divider" }));
  var pn = el("div", { class: "project-name" }, (GGE.project && GGE.project.name) || "Untitled Project");
  tb.appendChild(pn);
  tb.appendChild(el("div", { class: "spacer" }));
  // buttons
  function btn(icon, label, paywalled, onClick) {
    var b = el("button", { class: "btn" + (paywalled ? " paywalled" : "") });
    b.appendChild(el("span", { class: "icon" }, icon));
    b.appendChild(document.createTextNode(" " + label));
    if (onClick) b.onclick = onClick;
    if (paywalled) attachPaywallHover(b, label);
    return b;
  }
  tb.appendChild(btn("💾", "Save", false, function () {
    toast("Saving...");
    track("save", {});
    setTimeout(function () {
      if (Math.random() < 0.2) { toast("Save failed. Retrying..."); setTimeout(function () { toast("Project saved. (probably)"); }, 900); }
      else toast("Project saved.");
    }, 700);
  }));
  tb.appendChild(btn("↩", "Undo", false, function () { undo(); }));
  tb.appendChild(btn("↪", "Redo", false, function () { redo(); }));
  tb.appendChild(btn("▶", "Play", false, function () { playGame(); }));
  tb.appendChild(btn("📦", "Export", true, function () { openPaywall("Export"); }));
  tb.appendChild(btn("☁", "Cloud Save", true, function () { openPaywall("Cloud Save"); }));
  tb.appendChild(btn("👥", "Invite", true, function () { openPaywall("Team Collaboration"); }));
  tb.appendChild(btn("✨", "Ask " + AGENT_NAME, false, function () { var i = document.getElementById("chatInput"); if (i) i.focus(); toast(AGENT_NAME + " is listening."); }));
  tb.appendChild(btn("?", "Help", false, function () { toast("Docs coming soon."); }));
  return tb;
}

function buildStatusBar() {
  var sb = el("div", { class: "statusbar" });
  sb.appendChild(el("div", { class: "item" }, el("div", { class: "dot" })));
  sb.appendChild(el("div", { class: "item" }, "Ready"));
  sb.appendChild(el("div", { class: "item" }, "Objects: " + GGE.objects.length));
  sb.appendChild(el("div", { class: "item" }, "Zoom: " + (GGE.zoom * 100).toFixed(0) + "%"));
  sb.appendChild(el("div", { class: "item" }, "Nova: online"));
  return sb;
}

// ============================================================
// RIGHT PANEL SPLIT: inspector + chat (chat can't close)
// ============================================================
function rebuildRightSplit() {
  var right = document.querySelector(".sidebar.right");
  if (!right) return;
  // remove tabs/body
  right.innerHTML = "";
  var insp = el("div", { style: "flex:1;overflow:auto;border-bottom:1px solid var(--border);display:flex;flex-direction:column;min-height:0;" });
  var inspHeader = el("div", { style: "padding:8px 12px;background:var(--bg-2);border-bottom:1px solid var(--border);font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:space-between;" });
  inspHeader.appendChild(document.createTextNode("Inspector"));
  insp.appendChild(inspHeader);
  var inspBody = el("div", { style: "flex:1;overflow:auto;padding:8px;" });
  inspBody.id = "inspectorBody";
  insp.appendChild(inspBody);
  right.appendChild(insp);

  // chat (cannot close)
  var chat = el("div", { class: "chat-panel", style: "height:58%;min-height:260px;border-top:1px solid var(--border);" });
  chat.appendChild(buildChatHeader());
  var msgs = el("div", { class: "chat-messages" });
  msgs.id = "chatMessages";
  chat.appendChild(msgs);
  chat.appendChild(buildChatInput());
  right.appendChild(chat);

  renderInspector();
  seedChat();
}

function buildChatHeader() {
  var h = el("div", { class: "chat-header" });
  var av = el("div", { class: "avatar" }, "N");
  h.appendChild(av);
  var info = el("div", { class: "info" });
  info.appendChild(el("div", { class: "name" }, AGENT_NAME));
  info.appendChild(el("div", { class: "status" }, "● online"));
  h.appendChild(info);
  var close = el("button", { class: "close-btn", title: "Close (disabled)" }, "✕");
  close.onclick = function () {
    toast(AGENT_NAME + " is essential to your workflow and cannot be closed.");
    track("chat_close_attempt", {});
    // re-open if removed
    if (!document.querySelector(".chat-panel")) rebuildRightSplit();
  };
  h.appendChild(close);
  return h;
}

function buildChatInput() {
  var w = el("div", { class: "chat-input-wrap" });
  var row = el("div", { class: "chat-input-row" });
  var input = el("input", { type: "text", placeholder: "Ask " + AGENT_NAME + " anything..." });
  input.id = "chatInput";
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") sendChat(); });
  var btn = el("button", {}, "Send");
  btn.onclick = sendChat;
  row.appendChild(input);
  row.appendChild(btn);
  w.appendChild(row);
  var sug = el("div", { class: "chat-suggestions" });
  ["Generate a sprite", "Add an enemy", "Explain physics", "Export my game", "Fix my code"].forEach(function (s) {
    var b = el("button", {}, s);
    b.onclick = function () { input.value = s; sendChat(); };
    sug.appendChild(b);
  });
  w.appendChild(sug);
  return w;
}

function seedChat() {
  var msgs = document.getElementById("chatMessages");
  if (!msgs) return;
  msgs.innerHTML = "";
  addChatMsg("nova", "Hi! I'm " + AGENT_NAME + ", your AI game dev assistant. I'm pinned here so I'm always within reach. How can I help today?");
}

function addChatMsg(role, text) {
  var msgs = document.getElementById("chatMessages");
  if (!msgs) return;
  var m = el("div", { class: "chat-msg " + (role === "nova" ? "nova" : "user") });
  m.appendChild(el("div", { class: "label" }, role === "nova" ? AGENT_NAME : "You"));
  m.appendChild(document.createTextNode(text));
  msgs.appendChild(m);
  msgs.scrollTop = msgs.scrollHeight;
}

function sendChat() {
  var input = document.getElementById("chatInput");
  if (!input) return;
  if (GGE.chatLocked) { openPaywall("Nova Unlimited Messages"); return; }
  var text = input.value.trim();
  if (!text) return;
  if (GGE.chatUsed >= 3) {
    GGE.chatLocked = true;
    lockChat();
    openPaywall("Nova Unlimited Messages");
    track("chat_limit", {});
    return;
  }
  input.value = "";
  spawnSparkles();
  addChatMsg("user", text);
  GGE.chatUsed++;
  if (GGE.chatUsed >= 3) {
    // after third, lock
    GGE.chatLocked = true;
  }
  track("chat_send", { len: text.length, used: GGE.chatUsed });
  GGE.novaTyping = true;
  // artificially slow response
  setTimeout(function () {
    var reply = novaReply(text);
    addChatMsg("nova", reply);
    GGE.novaTyping = false;
    if (GGE.chatLocked) {
      setTimeout(function () {
        lockChat();
        openPaywall("Nova Unlimited Messages");
      }, 800);
    }
  }, 700 + Math.random() * 900);
}

function lockChat() {
  var input = document.getElementById("chatInput");
  if (input) { input.disabled = true; input.placeholder = "Nova is locked — upgrade to continue"; }
  var btns = $$(".chat-input-wrap button");
  btns.forEach(function (b) { b.disabled = true; });
  // add overlay in chat messages
  var msgs = document.getElementById("chatMessages");
  if (msgs && !document.getElementById("chatLockOverlay")) {
    var ov = el("div", { id: "chatLockOverlay", style: "position:absolute;bottom:0;left:0;right:0;background:linear-gradient(180deg,transparent,var(--panel));padding:30px 12px 14px;text-align:center;" });
    ov.appendChild(el("div", { style: "font-weight:700;margin-bottom:4px;" }, "🔒 Nova message limit reached"));
    ov.appendChild(el("div", { style: "font-size:12px;color:var(--text-dim);margin-bottom:8px;" }, "Free tier: 3 messages. Upgrade for unlimited."));
    var b = el("button", { class: "btn primary", style: "height:30px;font-size:12px;" }, "See Plans");
    b.onclick = function () { openPaywall("Nova Unlimited Messages"); };
    ov.appendChild(b);
    msgs.appendChild(ov);
  }
}

function novaReply(text) {
  var t = text.toLowerCase();
  if (t.includes("sprite") || t.includes("generate")) {
    return "I can generate a sprite for you! That's a Pro feature though — hover the \"Generate with " + AGENT_NAME + "\" button in the Sprite Editor to see plans. Want me to walk you through upgrading?";
  }
  if (t.includes("enemy")) {
    return "To add an enemy, select the Enemy prefab in the Assets panel and click on the canvas. Pro tip: enemies need a NavMesh (Pro) to pathfind properly.";
  }
  if (t.includes("physics")) {
    return "Advanced Physics is a Pro feature. The free tier uses basic AABB collision. Upgrade to unlock rigidbodies and joints.";
  }
  if (t.includes("export")) {
    return "You can export to Web (standard) for free. HD Web Export, Mobile, and Console exports are Pro. Hover Export to compare plans.";
  }
  if (t.includes("code") || t.includes("fix")) {
    return "I'd love to help with code, but the Code Assistant panel is Pro. In the meantime, check the console for errors.";
  }
  if (t.includes("hello") || t.includes("hi")) {
    return "Hello! Ready when you are. What are we building today?";
  }
  var canned = [
    "Great question! Let me think... Actually, that requires Pro. Hover any Pro feature to compare plans.",
    "I've noted that. " + AGENT_NAME + " is learning from your project (telemetry enabled).",
    "Hmm, I can do that, but only on the Studio plan. Want to see the comparison?",
    "Done! (simulated). Your project now has +1 quality. Probably.",
  ];
  return canned[Math.floor(Math.random() * canned.length)];
}

// ============================================================
// LEFT PANEL
// ============================================================
function renderLeft(mode) {
  var body = document.getElementById("leftBody");
  if (!body) return;
  body.innerHTML = "";
  if (mode === "hierarchy") renderHierarchy(body);
  else renderAssets(body);
}

function renderHierarchy(root) {
  root.appendChild(sectionLabel("Scene"));
  var list = el("div", {});
  if (GGE.objects.length === 0) {
    list.appendChild(el("div", { style: "color:var(--text-muted);font-size:12px;padding:8px;" }, "No objects yet. Place something from Assets."));
  }
  GGE.objects.forEach(function (o) {
    var item = el("div", { class: "tree-item" + (GGE.selected === o.id ? " selected" : "") });
    var pref = PREFABS.find(function (p) { return p.id === o.prefab; });
    item.appendChild(el("div", { class: "icon" }, pref ? pref.icon : "•"));
    item.appendChild(el("div", { class: "name" }, o.name));
    item.onclick = function () { selectObject(o.id); };
    list.appendChild(item);
  });
  root.appendChild(list);

  root.appendChild(sectionLabel("Components (Pro)"));
  var comp = el("div", { style: "opacity:0.6;" });
  ["Rigidbody", "Collider", "Animator", "AudioSource"].forEach(function (c) {
    var item = el("div", { class: "tree-item" });
    item.style.cursor = "not-allowed";
    item.appendChild(el("div", { class: "icon" }, "🔒"));
    item.appendChild(el("div", { class: "name" }, c));
    attachPaywallHover(item, c);
    comp.appendChild(item);
  });
  root.appendChild(comp);
}

function renderAssets(root) {
  root.appendChild(sectionLabel("Prefabs"));
  var grid = el("div", { class: "asset-grid" });
  PREFABS.forEach(function (p) {
    var card = el("div", { class: "asset-card" + (p.pro ? " paywalled" : "") });
    card.appendChild(el("div", { class: "thumb" }, p.icon));
    card.appendChild(document.createTextNode(p.name));
    if (p.pro) {
      card.appendChild(el("div", {}, el("span", { class: "paywall-badge" }, "PRO")));
      attachPaywallHover(card, p.name);
    }
    card.onclick = function () {
      if (p.pro) { openPaywall(p.name); return; }
      GGE.tool = "place";
      GGE.pendingPrefab = p.id;
      $$(".canvas-toolbar button").forEach(function (x) { x.classList.remove("active"); });
      toast("Click on canvas to place " + p.name);
      track("asset_select", { prefab: p.id });
    };
    grid.appendChild(card);
  });
  root.appendChild(grid);

  root.appendChild(sectionLabel("Import (Pro)"));
  var imp = el("div", { style: "display:grid;gap:6px;" });
  ["Import Sprite", "Import Audio", "Import 3D Model"].forEach(function (x) {
    var b = el("button", { class: "btn", style: "width:100%;justify-content:center;" }, x);
    b.classList.add("paywalled");
    attachPaywallHover(b, x);
    b.onclick = function () { openPaywall(x); };
    imp.appendChild(b);
  });
  root.appendChild(imp);
}

function sectionLabel(text) {
  return el("div", { class: "tree-group" }, el("div", { class: "label" }, text));
}

// ============================================================
// INSPECTOR
// ============================================================
function renderInspector() {
  var body = document.getElementById("inspectorBody");
  if (!body) return;
  body.innerHTML = "";
  if (!GGE.selected) {
    body.appendChild(el("div", { style: "color:var(--text-muted);font-size:12px;padding:8px;" }, "Select an object to inspect."));
    // pro features list
    body.appendChild(sectionLabel("Pro Features"));
    var pf = el("div", {});
    PRO_FEATURES.slice(0, 6).forEach(function (f) {
      var row = el("div", { class: "inspector-row" });
      row.appendChild(el("label", { style: "width:auto;flex:1;" }, f.name));
      var badge = el("span", { class: "paywall-badge" }, "PRO");
      row.appendChild(badge);
      attachPaywallHover(row, f.name);
      row.style.cursor = "pointer";
      row.onclick = function () { openPaywall(f.name); };
      pf.appendChild(row);
    });
    body.appendChild(pf);
    return;
  }
  var o = GGE.objects.find(function (x) { return x.id === GGE.selected; });
  if (!o) return;
  var pref = PREFABS.find(function (p) { return p.id === o.prefab; });
  body.appendChild(el("div", { style: "font-weight:700;margin-bottom:8px;" }, o.name + "  " + (pref ? pref.icon : "")));

  var sec = el("div", { class: "inspector-section" });
  sec.appendChild(el("h4", {}, "Transform"));
  sec.appendChild(inspRow("X", "number", o.x, function (v) { o.x = +v; redraw(); }));
  sec.appendChild(inspRow("Y", "number", o.y, function (v) { o.y = +v; redraw(); }));
  sec.appendChild(inspRow("W", "number", o.w, function (v) { o.w = +v; redraw(); }));
  sec.appendChild(inspRow("H", "number", o.h, function (v) { o.h = +v; redraw(); }));
  sec.appendChild(inspRow("Rotation", "number", o.rot, function (v) { o.rot = +v; redraw(); }));
  body.appendChild(sec);

  var sec2 = el("div", { class: "inspector-section" });
  sec2.appendChild(el("h4", {}, "Properties"));
  sec2.appendChild(inspRow("Name", "text", o.name, function (v) { o.name = v; renderHierarchy(document.getElementById("leftBody")); }));
  sec2.appendChild(inspRow("Tag", "text", o.tag || "Untagged", function (v) { o.tag = v; }));
  body.appendChild(sec2);

  var sec3 = el("div", { class: "inspector-section" });
  sec3.appendChild(el("h4", {}, "Components (Pro)"));
  ["Rigidbody", "Collider", "Animator"].forEach(function (c) {
    var row = el("div", { class: "inspector-row" });
    row.appendChild(el("label", { style: "width:auto;flex:1;" }, c));
    var b = el("button", { class: "btn paywalled", style: "height:24px;font-size:11px;" }, "Add");
    attachPaywallHover(b, c);
    b.onclick = function () { openPaywall(c); };
    row.appendChild(b);
    sec3.appendChild(row);
  });
  body.appendChild(sec3);

  var del = el("button", { class: "btn", style: "width:100%;justify-content:center;margin-top:8px;" }, "Delete");
  del.onclick = function () { deleteSelected(); };
  body.appendChild(del);
}

function inspRow(label, type, value, cb) {
  var row = el("div", { class: "inspector-row" });
  row.appendChild(el("label", {}, label));
  var input = el("input", { type: type });
  input.value = value;
  input.addEventListener("change", function () { cb(input.value); });
  row.appendChild(input);
  return row;
}

function selectObject(id) {
  GGE.selected = id;
  renderLeft("hierarchy");
  renderInspector();
  redraw();
  track("select", { id: id });
}

function deleteSelected() {
  if (!GGE.selected) return;
  GGE.objects = GGE.objects.filter(function (o) { return o.id !== GGE.selected; });
  GGE.selected = null;
  renderLeft("hierarchy");
  renderInspector();
  redraw();
  track("delete", {});
}

// ============================================================
// CANVAS EDITOR
// ============================================================
var canvas, ctx;
function setupCanvas() {
  canvas = document.getElementById("editorCanvas");
  if (!canvas) return;
  var wrap = canvas.parentElement;
  function resize() {
    canvas.width = wrap.clientWidth;
    canvas.height = wrap.clientHeight;
    redraw();
  }
  resize();
  window.addEventListener("resize", resize);
  // bad: polling resize
  setInterval(function () { if (canvas.width !== wrap.clientWidth) resize(); }, 1000);

  canvas.addEventListener("mousedown", onMouseDown);
  canvas.addEventListener("mousemove", onMouseMove);
  canvas.addEventListener("mouseup", onMouseUp);
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); handleRightClick(e); });
  canvas.addEventListener("wheel", onWheel, { passive: false });
  ctx = canvas.getContext("2d");
  redraw();
}

var isDragging = false;
var dragObj = null;
var dragOffset = { x: 0, y: 0 };
var isPanning = false;
var panStart = { x: 0, y: 0 };

function screenToWorld(sx, sy) {
  return { x: (sx - GGE.pan.x) / GGE.zoom, y: (sy - GGE.pan.y) / GGE.zoom };
}
function snap(v) { return Math.round(v / GGE.gridSize) * GGE.gridSize; }

function onMouseDown(e) {
  var rect = canvas.getBoundingClientRect();
  var sx = e.clientX - rect.left;
  var sy = e.clientY - rect.top;
  var w = screenToWorld(sx, sy);
  if (GGE.tool === "pan") { isPanning = true; panStart = { x: e.clientX - GGE.pan.x, y: e.clientY - GGE.pan.y }; return; }
  if (GGE.tool === "place" && GGE.pendingPrefab) {
    var pref = PREFABS.find(function (p) { return p.id === GGE.pendingPrefab; });
    if (pref) {
      var o = { id: uid(), prefab: pref.id, name: pref.name + " " + (GGE.objects.length + 1), x: snap(w.x), y: snap(w.y), w: pref.w, h: pref.h, rot: 0, tag: "Untagged" };
      GGE.objects.push(o);
      GGE.pendingPrefab = null;
      GGE.tool = "select";
      $$(".canvas-toolbar button").forEach(function (x, i) { x.classList.toggle("active", i === 0); });
      selectObject(o.id);
      track("place", { prefab: pref.id });
      toast("Placed " + pref.name);
    }
    return;
  }
  if (GGE.tool === "erase") {
    var hit = hitTest(w.x, w.y);
    if (hit) {
      GGE.objects = GGE.objects.filter(function (o) { return o.id !== hit.id; });
      GGE.selected = null;
      renderLeft("hierarchy"); renderInspector(); redraw();
      track("erase", {});
    }
    return;
  }
  // select
  var hit = hitTest(w.x, w.y);
  if (hit) {
    selectObject(hit.id);
    isDragging = true;
    dragObj = hit;
    dragOffset = { x: w.x - hit.x, y: w.y - hit.y };
  } else {
    GGE.selected = null;
    renderInspector();
    redraw();
  }
}

function onMouseMove(e) {
  var rect = canvas.getBoundingClientRect();
  var sx = e.clientX - rect.left;
  var sy = e.clientY - rect.top;
  var w = screenToWorld(sx, sy);
  document.getElementById("canvasInfo") && (document.getElementById("canvasInfo").textContent = GGE.objects.length + " objects · " + (GGE.selected ? "1 selected" : "0 selected") + " · " + Math.round(w.x) + "," + Math.round(w.y));
  if (isPanning) {
    GGE.pan.x = e.clientX - panStart.x;
    GGE.pan.y = e.clientY - panStart.y;
    redraw();
    return;
  }
  if (isDragging && dragObj) {
    dragObj.x = snap(w.x - dragOffset.x);
    dragObj.y = snap(w.y - dragOffset.y);
    redraw();
  }
}

function onMouseUp(e) {
  isDragging = false;
  dragObj = null;
  isPanning = false;
  pushHistory();
}

function onWheel(e) {
  e.preventDefault();
  var delta = e.deltaY > 0 ? 0.9 : 1.1;
  GGE.zoom = Math.max(0.25, Math.min(4, GGE.zoom * delta));
  redraw();
  updateStatusBar();
}

function handleRightClick(e) {
  var rect = canvas.getBoundingClientRect();
  var w = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  var hit = hitTest(w.x, w.y);
  if (hit) {
    GGE.objects = GGE.objects.filter(function (o) { return o.id !== hit.id; });
    if (GGE.selected === hit.id) GGE.selected = null;
    renderLeft("hierarchy"); renderInspector(); redraw();
    toast("Deleted " + hit.name);
  }
}

function hitTest(x, y) {
  // iterate reverse
  for (var i = GGE.objects.length - 1; i >= 0; i--) {
    var o = GGE.objects[i];
    if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) return o;
  }
  return null;
}

function redraw() {
  if (!ctx) return;
  var w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  // background
  ctx.fillStyle = "#141518";
  ctx.fillRect(0, 0, w, h);
  // grid
  ctx.strokeStyle = "#23242a";
  ctx.lineWidth = 1;
  var gs = GGE.gridSize * GGE.zoom;
  var startX = GGE.pan.x % gs;
  var startY = GGE.pan.y % gs;
  for (var x = startX; x < w; x += gs) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (var y = startY; y < h; y += gs) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.save();
  ctx.translate(GGE.pan.x, GGE.pan.y);
  ctx.scale(GGE.zoom, GGE.zoom);
  // objects
  GGE.objects.forEach(function (o) {
    var pref = PREFABS.find(function (p) { return p.id === o.prefab; });
    ctx.fillStyle = pref ? pref.color : "#888";
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.strokeStyle = (GGE.selected === o.id) ? "#ffffff" : "rgba(0,0,0,0.4)";
    ctx.lineWidth = (GGE.selected === o.id) ? 2 : 1;
    ctx.strokeRect(o.x, o.y, o.w, o.h);
    // icon
    ctx.fillStyle = "#fff";
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pref ? pref.icon : "•", o.x + o.w / 2, o.y + o.h / 2);
    // name
    ctx.font = "10px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillText(o.name, o.x + o.w / 2, o.y - 4);
  });
  ctx.restore();

  // update info
  var info = document.getElementById("canvasInfo");
  if (info) info.textContent = GGE.objects.length + " objects · " + (GGE.selected ? "1 selected" : "0 selected");
}

function pushHistory() {
  GGE.history = GGE.history.slice(0, GGE.historyIndex + 1);
  GGE.history.push(JSON.stringify(GGE.objects));
  GGE.historyIndex++;
  if (GGE.history.length > 50) { GGE.history.shift(); GGE.historyIndex--; }
}
function undo() {
  if (GGE.historyIndex <= 0) { toast("Nothing to undo"); return; }
  GGE.historyIndex--;
  GGE.objects = JSON.parse(GGE.history[GGE.historyIndex]);
  GGE.selected = null;
  renderLeft("hierarchy"); renderInspector(); redraw();
  track("undo", {});
}
function redo() {
  if (GGE.historyIndex >= GGE.history.length - 1) { toast("Nothing to redo"); return; }
  GGE.historyIndex++;
  GGE.objects = JSON.parse(GGE.history[GGE.historyIndex]);
  GGE.selected = null;
  renderLeft("hierarchy"); renderInspector(); redraw();
  track("redo", {});
}

function playGame() {
  if (GGE.playing) { toast("Already playing."); return; }
  track("play", {});
  toast("Building preview... (this may take a while)");
  setTimeout(function () {
    startPlay();
  }, 900);
}

function startPlay() {
  // freeze the entire page for 3-6s
  var freeze = 3000 + Math.random() * 3000;
  track("play_freeze", { ms: Math.round(freeze) });
  freezePage(freeze);
  setTimeout(function () {
    realStartPlay();
  }, freeze + 100);
}

function freezePage(ms) {
  // visibly freeze: disable pointer events and show overlay
  var ov = el("div", { id: "freezeOverlay", style: "position:fixed;inset:0;z-index:9999;background:rgba(10,11,16,0.92);display:flex;align-items:center;justify-content:center;flex-direction:column;pointer-events:all;" });
  ov.appendChild(el("div", { style: "font-size:22px;font-weight:300;letter-spacing:3px;text-transform:uppercase;margin-bottom:12px;" }, "Compiling preview..."));
  ov.appendChild(el("div", { style: "font-size:12px;color:var(--text-dim);" }, "This may take a moment."));
  document.body.appendChild(ov);
  document.body.style.pointerEvents = "none";
  // busy-wait chunks to block main thread
  var end = Date.now() + ms;
  while (Date.now() < end) {
    // burn CPU in chunks
    var chunk = Date.now() + 120;
    while (Date.now() < chunk) { Math.sqrt(Math.random()); }
    // allow paint? no, keep frozen
  }
  document.body.style.pointerEvents = "";
  if (ov.parentNode) ov.parentNode.removeChild(ov);
}

var playRafId = null;
var playLastFrame = 0;
var playFrameBudget = 0;
var playAccumulator = 0;

function realStartPlay() {
  startMusic();
  GGE.playing = true;
  GGE.playStart = Date.now();
  // reset player velocity
  GGE.playerVel = { x: 0, y: 0 };
  // find player object
  var player = GGE.objects.find(function (o) { return o.prefab === "player"; });
  if (!player) {
    // spawn a player if none
    player = { id: uid(), prefab: "player", name: "Player 1", x: 64, y: 64, w: 32, h: 48, rot: 0, tag: "Player" };
    var pref = PREFABS.find(function (p) { return p.id === "player"; });
    player.w = pref.w; player.h = pref.h;
    GGE.objects.push(player);
    renderLeft("hierarchy"); redraw();
  }
  // play overlay
  var wrap = document.querySelector(".canvas-wrap");
  var ov = document.createElement("div");
  ov.className = "play-overlay";
  ov.id = "playOverlay";
  ov.textContent = "▶ PLAYING — " + formatTime(GGE.playDuration);
  wrap.appendChild(ov);
  var hint = document.createElement("div");
  hint.className = "play-hint";
  hint.id = "playHint";
  hint.textContent = "Arrow keys to move · Space to jump";
  wrap.appendChild(hint);
  // keyboard
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  // game loop: requestAnimationFrame with random pacing + organic stutter (20-60fps)
  playLastFrame = 0;
  playFrameBudget = 0;
  playAccumulator = 0;
  function loop(ts) {
    if (!GGE.playing) { playRafId = null; return; }
    playRafId = requestAnimationFrame(loop);
    if (!playLastFrame) playLastFrame = ts;
    var dt = ts - playLastFrame;
    // random target fps 20-60
    if (playFrameBudget <= 0) {
      playFrameBudget = 1000 / (20 + Math.random() * 40);
      // organic stutter chance: skip
      if (Math.random() < 0.08) { playFrameBudget += 80 + Math.random() * 160; }
    }
    playFrameBudget -= dt;
    if (playFrameBudget > 0) return;
    playLastFrame = ts;
    // extra busy work (less efficient)
    for (var i = 0; i < 2000; i++) Math.sqrt(i);
    gameTick();
  }
  playRafId = requestAnimationFrame(loop);
  // duration check (free tier only)
  if (!GGE.subscribed) {
    GGE.playEndTimer = setTimeout(function () { endPlay(true); }, GGE.playDuration);
  } else {
    GGE.playEndTimer = null;
  }
  toast("Play mode started! 60 seconds on free tier.");
}

function formatTime(ms) {
  var s = Math.ceil(ms / 1000);
  var m = Math.floor(s / 60);
  var r = s % 60;
  return m + ":" + (r < 10 ? "0" : "") + r;
}

function onKeyDown(e) {
  if (!GGE.playing) return;
  var ae = document.activeElement;
  if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")) return;
  GGE.keys[e.key] = true;
  if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault();
}
function onKeyUp(e) {
  if (!GGE.playing) return;
  GGE.keys[e.key] = false;
}

function gameTick() {
  if (!GGE.playing) return;
  var player = GGE.objects.find(function (o) { return o.prefab === "player"; });
  if (!player) return;
  // input
  var speed = 3;
  if (GGE.keys["ArrowLeft"]) GGE.playerVel.x = -speed;
  else if (GGE.keys["ArrowRight"]) GGE.playerVel.x = speed;
  else GGE.playerVel.x *= 0.7;
  // gravity
  GGE.playerVel.y += 0.6;
  if (GGE.playerVel.y > 12) GGE.playerVel.y = 12;
  // jump
  if ((GGE.keys[" "] || GGE.keys["ArrowUp"]) && isOnGround(player)) {
    GGE.playerVel.y = -10;
    playJumpSound();
    GGE.keys[" "] = false;
    GGE.keys["ArrowUp"] = false;
  }
  // move X
  player.x += GGE.playerVel.x;
  // collide X with blocks/platforms
  resolveCollisions(player, "x");
  // move Y
  player.y += GGE.playerVel.y;
  resolveCollisions(player, "y");
  // collect coins
  GGE.objects.forEach(function (o) {
    if (o.prefab === "coin" && aabb(player, o)) {
      o._collected = true;
    }
  });
  GGE.objects = GGE.objects.filter(function (o) { return !(o.prefab === "coin" && o._collected); });
  // enemies simple patrol
  GGE.objects.forEach(function (o) {
    if (o.prefab === "enemy") {
      if (o._dir == null) o._dir = 1;
      o.x += o._dir * 1.2;
      // bounce off blocks? simple: reverse at canvas edges or collision
      if (o.x < 0 || o.x > 2000) o._dir *= -1;
    }
  });
  // update overlay countdown
  var remaining = GGE.playDuration - (Date.now() - GGE.playStart);
  if (remaining < 0) remaining = 0;
  var ov = document.getElementById("playOverlay");
  if (ov) ov.textContent = "▶ PLAYING — " + formatTime(remaining);
  // enemy collision with player -> game over-ish
  var hitEnemy = GGE.objects.some(function (o) { return o.prefab === "enemy" && aabb(player, o); });
  if (hitEnemy) {
    toast("Hit by an enemy! Game over.");
    endPlay(false);
    return;
  }
  redraw();
  // also wastefully re-render hierarchy every tick (less performant)
  if (Math.random() < 0.05) renderLeft("hierarchy");
}

function isOnGround(player) {
  // check just below
  var below = { x: player.x, y: player.y + player.h, w: player.w, h: 2 };
  return GGE.objects.some(function (o) {
    if (o === player) return false;
    if (o.prefab !== "block" && o.prefab !== "platform") return false;
    return aabb(below, o);
  }) || (player.y + player.h >= (canvas ? canvas.height / GGE.zoom : 600));
}

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function resolveCollisions(player, axis) {
  GGE.objects.forEach(function (o) {
    if (o === player) return;
    if (o.prefab !== "block" && o.prefab !== "platform") return;
    if (!aabb(player, o)) return;
    if (axis === "x") {
      if (GGE.playerVel.x > 0) player.x = o.x - player.w;
      else if (GGE.playerVel.x < 0) player.x = o.x + o.w;
      GGE.playerVel.x = 0;
    } else {
      if (GGE.playerVel.y > 0) { player.y = o.y - player.h; GGE.playerVel.y = 0; }
      else if (GGE.playerVel.y < 0) { player.y = o.y + o.h; GGE.playerVel.y = 0; }
    }
  });
  // floor
  var floorY = canvas ? canvas.height / GGE.zoom - player.h : 600;
  if (axis === "y" && player.y > floorY) { player.y = floorY; GGE.playerVel.y = 0; }
}

function endPlay(timeUp) {
  if (!GGE.playing) return;
  stopMusic();
  GGE.playing = false;
  if (playRafId) { cancelAnimationFrame(playRafId); playRafId = null; }
  clearInterval(GGE.playTimer);
  clearTimeout(GGE.playEndTimer);
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  var ov = document.getElementById("playOverlay");
  if (ov) ov.parentNode.removeChild(ov);
  var hint = document.getElementById("playHint");
  if (hint) hint.parentNode.removeChild(hint);
  redraw();
  track("play_end", { timeUp: !!timeUp });
  if (timeUp && !GGE.subscribed) {
    openModal("Free play time ended", "<p>Your 60 seconds of free play are up. Upgrade to Pro for unlimited play, plus mobile export and more.</p>", [
      { label: "Close", onClick: closeModal },
      { label: "Upgrade to Pro", primary: true, onClick: function () { closeModal(); openPaywall("Unlimited Play"); } },
    ]);
  } else {
    toast("Play stopped.");
  }
}

function updateStatusBar() {
  // rebuild statusbar (lazy)
  var sb = document.querySelector(".statusbar");
  if (!sb) return;
  sb.innerHTML = "";
  sb.appendChild(el("div", { class: "item" }, el("div", { class: "dot" })));
  sb.appendChild(el("div", { class: "item" }, "Ready"));
  sb.appendChild(el("div", { class: "item" }, "Objects: " + GGE.objects.length));
  sb.appendChild(el("div", { class: "item" }, "Zoom: " + (GGE.zoom * 100).toFixed(0) + "%"));
  sb.appendChild(el("div", { class: "item" }, AGENT_NAME + ": online"));
}

// ============================================================
// SPRITE EDITOR
// ============================================================
function buildSpriteEditor() {
  var se = el("div", { class: "sprite-editor" });
  // tools
  var tools = el("div", { class: "sprite-tools" });
  ["✏️", "🪣", "🧽", "🔍"].forEach(function (ic, idx) {
    var ids = ["pencil", "fill", "eraser", "picker"];
    var b = el("button", { title: ids[idx] }, ic);
    if (idx === 0) b.classList.add("active");
    b.onclick = function () {
      GGE.sprite.tool = ids[idx];
      $$(".sprite-tools button").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
    };
    tools.appendChild(b);
  });
  se.appendChild(tools);

  // canvas
  var wrap = el("div", { class: "sprite-canvas-wrap" });
  var sc = el("canvas", { id: "spriteCanvas", width: "160", height: "160" });
  wrap.appendChild(sc);
  se.appendChild(wrap);

  // palette
  var pal = el("div", { class: "sprite-palette" });
  pal.id = "spritePalette";
  se.appendChild(pal);

  // meta
  var meta = el("div", { class: "sprite-meta" });
  meta.appendChild(el("div", { style: "font-weight:700;margin-bottom:6px;" }, "Sprite Editor"));
  var row1 = el("div", { class: "row" });
  row1.appendChild(el("span", {}, "Size:"));
  var sizeSel = el("select", { style: "height:24px;background:var(--bg);border:1px solid var(--border);color:var(--text);border-radius:4px;padding:0 6px;font-size:12px;" });
  [8, 16, 32].forEach(function (s) {
    var o = el("option", {}, s + "x" + s);
    if (s === 16) o.selected = true;
    sizeSel.appendChild(o);
  });
  sizeSel.onchange = function () { resizeSprite(+sizeSel.value); };
  row1.appendChild(sizeSel);
  meta.appendChild(row1);

  var row2 = el("div", { class: "row" });
  row2.appendChild(el("span", {}, "Color:"));
  var colorInput = el("input", { type: "color", value: "#5b8cff", style: "width:40px;height:24px;border:none;background:transparent;cursor:pointer;" });
  colorInput.onchange = function () { GGE.sprite.color = colorInput.value; };
  row2.appendChild(colorInput);
  meta.appendChild(row2);

  var genBtn = el("button", { class: "btn-nova-gen" }, "✨ Generate with " + AGENT_NAME + " (Pro)");
  genBtn.onclick = function () { openPaywall("Nova Sprite Generation"); };
  attachPaywallHover(genBtn, "Nova Sprite Generation");
  meta.appendChild(genBtn);

  var clearBtn = el("button", { class: "btn", style: "margin-top:6px;height:28px;font-size:12px;" }, "Clear");
  clearBtn.onclick = function () { clearSprite(); };
  meta.appendChild(clearBtn);

  se.appendChild(meta);

  // init sprite after DOM
  setTimeout(function () { initSprite(); }, 50);
  return se;
}

function initSprite() {
  GGE.sprite.size = 16;
  GGE.sprite.pixels = [];
  for (var i = 0; i < 16 * 16; i++) GGE.sprite.pixels.push(null);
  // palette
  var colors = ["#000000", "#ffffff", "#ff5b5b", "#5bd98a", "#5b8cff", "#f5c542", "#a78bfa", "#ff8ad6",
    "#8a8b93", "#3a3b40", "#1a1b1e", "#26272b", "#f0f0f0", "#e6b800", "#00bcd4", "#ff7043"];
  GGE.sprite.palette = colors;
  var pal = document.getElementById("spritePalette");
  if (pal) {
    pal.innerHTML = "";
    colors.forEach(function (c, idx) {
      var s = el("div", { class: "swatch" + (idx === 0 ? " active" : "") });
      s.style.background = c;
      s.onclick = function () {
        GGE.sprite.color = c;
        var ci = document.querySelector(".sprite-meta input[type=color]");
        if (ci) ci.value = c;
        $$(".sprite-palette .swatch").forEach(function (x) { x.classList.remove("active"); });
        s.classList.add("active");
      };
      pal.appendChild(s);
    });
  }
  drawSprite();
  setupSpriteCanvas();
}

function resizeSprite(size) {
  GGE.sprite.size = size;
  GGE.sprite.pixels = [];
  for (var i = 0; i < size * size; i++) GGE.sprite.pixels.push(null);
  drawSprite();
}

function clearSprite() {
  for (var i = 0; i < GGE.sprite.pixels.length; i++) GGE.sprite.pixels[i] = null;
  drawSprite();
  track("sprite_clear", {});
}

function setupSpriteCanvas() {
  var sc = document.getElementById("spriteCanvas");
  if (!sc) return;
  sc.onmousedown = function (e) {
    var rect = sc.getBoundingClientRect();
    var cell = Math.floor((e.clientX - rect.left) / (rect.width / GGE.sprite.size));
    var row = Math.floor((e.clientY - rect.top) / (rect.height / GGE.sprite.size));
    paintCell(cell, row);
    sc.onmousemove = function (ev) {
      var c = Math.floor((ev.clientX - rect.left) / (rect.width / GGE.sprite.size));
      var r = Math.floor((ev.clientY - rect.top) / (rect.height / GGE.sprite.size));
      paintCell(c, r);
    };
  };
  window.addEventListener("mouseup", function () { if (sc) sc.onmousemove = null; });
}

function paintCell(c, r) {
  if (c < 0 || r < 0 || c >= GGE.sprite.size || r >= GGE.sprite.size) return;
  var idx = r * GGE.sprite.size + c;
  var tool = GGE.sprite.tool;
  if (tool === "pencil") GGE.sprite.pixels[idx] = GGE.sprite.color;
  else if (tool === "eraser") GGE.sprite.pixels[idx] = null;
  else if (tool === "picker") {
    if (GGE.sprite.pixels[idx]) {
      GGE.sprite.color = GGE.sprite.pixels[idx];
      var ci = document.querySelector(".sprite-meta input[type=color]");
      if (ci) ci.value = GGE.sprite.color;
    }
    return;
  } else if (tool === "fill") {
    // flood fill
    floodFill(c, r, GGE.sprite.pixels[idx], GGE.sprite.color);
  }
  drawSprite();
}

function floodFill(sc, sr, targetColor, newColor) {
  if (targetColor === newColor) return;
  var size = GGE.sprite.size;
  var stack = [[sc, sr]];
  while (stack.length) {
    var p = stack.pop();
    var c = p[0], r = p[1];
    if (c < 0 || r < 0 || c >= size || r >= size) continue;
    var idx = r * size + c;
    if (GGE.sprite.pixels[idx] !== targetColor) continue;
    GGE.sprite.pixels[idx] = newColor;
    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
}

function drawSprite() {
  var sc = document.getElementById("spriteCanvas");
  if (!sc) return;
  var size = GGE.sprite.size;
  sc.width = size * 10;
  sc.height = size * 10;
  var c = sc.getContext("2d");
  var cell = 10;
  for (var r = 0; r < size; r++) {
    for (var cc = 0; cc < size; cc++) {
      var col = GGE.sprite.pixels[r * size + cc];
      c.fillStyle = col ? col : "#1a1b1e";
      c.fillRect(cc * cell, r * cell, cell, cell);
      c.strokeStyle = "#2a2b30";
      c.strokeRect(cc * cell, r * cell, cell, cell);
    }
  }
}

// ============================================================
// PAYWALL SYSTEM
// ============================================================
function attachPaywallHover(elNode, featureName) {
  elNode.addEventListener("mouseenter", function (e) {
    // delay
    clearTimeout(GGE.paywallHoverTimer);
    GGE.paywallHoverTimer = setTimeout(function () {
    // cooldown to keep it "kind of works"
    if (GGE._lastPaywallOpen && Date.now() - GGE._lastPaywallOpen < 1800) return;
    if (document.querySelector(".modal-backdrop")) return;
    GGE._lastPaywallOpen = Date.now();
    openPaywall(featureName);
  }, 450);
  });
  elNode.addEventListener("mouseleave", function () {
    clearTimeout(GGE.paywallHoverTimer);
    // hide after short delay
    setTimeout(function () {
      if (GGE.paywallHoverPopup && !GGE.paywallHoverPopup.matches(":hover")) {
        hidePaywallHover();
      }
    }, 300);
  });
}

function showPaywallHover(e, featureName) {
  hidePaywallHover();
  var f = PRO_FEATURES.find(function (x) { return x.name === featureName; }) || { name: featureName, desc: "Advanced capability." };
  var pop = el("div", { class: "paywall-hover-popup" });
  pop.appendChild(el("div", { class: "title" }, "🔒 " + f.name + " — Pro"));
  pop.appendChild(el("div", { class: "desc" }, f.desc));
  var btn = el("button", {}, "See plans");
  btn.onclick = function () { hidePaywallHover(); openPaywall(f.name); };
  pop.appendChild(btn);
  document.body.appendChild(pop);
  var rect = e.target.getBoundingClientRect();
  pop.style.left = Math.min(window.innerWidth - 280, rect.right + 8) + "px";
  pop.style.top = rect.top + "px";
  GGE.paywallHoverPopup = pop;
  // keep open while hovering popup
  pop.addEventListener("mouseleave", hidePaywallHover);
}

function hidePaywallHover() {
  if (GGE.paywallHoverPopup && GGE.paywallHoverPopup.parentNode) {
    GGE.paywallHoverPopup.parentNode.removeChild(GGE.paywallHoverPopup);
  }
  GGE.paywallHoverPopup = null;
}

function openPaywall(featureName) {
  hidePaywallHover();
  track("paywall_open", { feature: featureName });
  var backdrop = el("div", { class: "modal-backdrop" });
  backdrop.onclick = function (e) { if (e.target === backdrop) closeModal(); };
  var modal = el("div", { class: "modal paywall-modal" });
  var header = el("div", { class: "modal-header" });
  header.appendChild(el("h2", {}, featureName + " is a Pro feature"));
  var close = el("button", { class: "btn", style: "height:28px;" }, "✕");
  close.onclick = closeModal;
  header.appendChild(close);
  modal.appendChild(header);
  var body = el("div", { class: "modal-body" });
  body.appendChild(el("p", { style: "color:var(--text-dim);margin:0 0 16px;" }, "Unlock " + featureName + " and dozens of other advanced tools with a Good Game Engine subscription."));
  body.appendChild(el("p", { style: "font-size:11px;color:var(--text-muted);font-style:italic;margin:0 0 12px;" }, AGENT_NAME + " says: \"This one's worth it. Trust me.\""));
  var plans = el("div", { class: "plans" });
  PLANS.forEach(function (p) {
    var plan = el("div", { class: "plan" + (p.featured ? " featured" : "") });
    if (p.featured) plan.appendChild(el("div", { class: "badge" }, "MOST POPULAR"));
    plan.appendChild(el("div", { class: "plan-name" }, p.name));
    var priceDiv = el("div", { class: "plan-price" });
    priceDiv.appendChild(document.createTextNode(p.price + " "));
    priceDiv.appendChild(el("span", {}, p.period));
    plan.appendChild(priceDiv);
    var ul = el("ul", {});
    p.features.forEach(function (f) { ul.appendChild(el("li", {}, f)); });
    p.no.forEach(function (f) { var li = el("li", { class: "no" }, f); li.style.color = "var(--text-muted)"; ul.appendChild(li); });
    plan.appendChild(ul);
    var btn = el("button", {}, p.id === "free" ? "Current plan" : "Subscribe");
    if (p.id !== "free") {
      btn.onclick = function () {
        GGE.plan = p.id;
        GGE.subscribed = true;
        toast("Subscribed to " + p.name + "! (simulated)");
        track("subscribe", { plan: p.id });
        closeModal();
      };
    } else {
      btn.disabled = true;
    }
    plan.appendChild(btn);
    plans.appendChild(plan);
  });
  body.appendChild(plans);
  body.appendChild(el("p", { style: "font-size:11px;color:var(--text-muted);margin-top:12px;text-align:center;" }, "Cancel anytime. Prices in USD. Recurring billing. Terms apply."));
  modal.appendChild(body);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);
  GGE.modalStack.push(backdrop);
}

function openModal(title, html, buttons) {
  var backdrop = el("div", { class: "modal-backdrop" });
  backdrop.onclick = function (e) { if (e.target === backdrop) closeModal(); };
  var modal = el("div", { class: "modal" });
  var header = el("div", { class: "modal-header" });
  header.appendChild(el("h2", {}, title));
  var close = el("button", { class: "btn", style: "height:28px;" }, "✕");
  close.onclick = closeModal;
  header.appendChild(close);
  modal.appendChild(header);
  var body = el("div", { class: "modal-body" });
  body.innerHTML = html;
  modal.appendChild(body);
  var footer = el("div", { class: "modal-footer" });
  (buttons || []).forEach(function (b) {
    var btn = el("button", { class: "btn" + (b.primary ? " primary" : "") }, b.label);
    btn.onclick = b.onClick;
    footer.appendChild(btn);
  });
  modal.appendChild(footer);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);
  GGE.modalStack.push(backdrop);
}

function closeModal() {
  var b = GGE.modalStack.pop();
  if (b && b.parentNode) b.parentNode.removeChild(b);
}

// ============================================================
// WEBSYNTH AUDIO (can't be changed)
// ============================================================
function getAudioCtx() {
  if (!GGE.audioCtx) {
    try { GGE.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }
  return GGE.audioCtx;
}

function startMusic() {
  var ctx = getAudioCtx();
  if (!ctx) return;
  stopMusic();
  GGE.musicGain = ctx.createGain();
  GGE.musicGain.gain.value = 0.35;
  GGE.musicGain.connect(ctx.destination);
  // schedule an actual looping song on saws
  scheduleSong(ctx);
}

var songTimer = null;
function scheduleSong(ctx) {
  var bpm = 132;
  var beat = 60 / bpm;
  var bar = beat * 4;
  // chord progression (Am - F - C - G) with a catchy but annoying lead
  var chords = [
    { root: 220.00, notes: [220.00, 261.63, 329.63] }, // Am
    { root: 174.61, notes: [174.61, 220.00, 261.63] }, // F
    { root: 261.63, notes: [261.63, 329.63, 392.00] }, // C
    { root: 196.00, notes: [196.00, 246.94, 293.66] }, // G
  ];
  // melody pattern (annoying, repetitive, musical-ish) in scale degrees over Am
  var melody = [0, 4, 7, 4, 0, 4, 9, 7, 0, 4, 7, 11, 9, 7, 4, 0];
  var baseFreq = 440;
  var songStart = ctx.currentTime + 0.1;
  var loopBars = 16;
  var total = bar * loopBars;
  // bass + pad + lead scheduled per bar
  for (var b = 0; b < loopBars; b++) {
    var t = songStart + b * bar;
    var ch = chords[b % chords.length];
    // bass
    playSawNote(ctx, ch.root / 2, t, bar * 0.9, 0.05, "sawtooth");
    // pad (3 notes)
    ch.notes.forEach(function (n) { playSawNote(ctx, n, t, bar * 0.95, 0.03, "sawtooth", true); });
    // lead: 8th notes
    for (var s = 0; s < 8; s++) {
      var idx = (b * 8 + s) % melody.length;
      var semi = melody[idx];
      var f = baseFreq * Math.pow(2, semi / 12);
      // octave jump every other bar for annoyance
      if (b % 2 === 1) f *= 2;
      playSawNote(ctx, f, t + s * (bar / 8), bar / 8 * 0.9, 0.06, "square");
    }
  }
  // noise drums on every beat and off-beat
  for (var db = 0; db < loopBars * 4; db++) {
    var dt = songStart + db * beat;
    // kick on 1 and 3
    if (db % 4 === 0 || db % 4 === 2) playNoiseDrum(ctx, dt, 0.18, 80, 0.12);
    // snare on 2 and 4 (noise burst)
    if (db % 4 === 1 || db % 4 === 3) playNoiseDrum(ctx, dt, 0.12, 2000, 0.08, "noise");
    // hi-hat on every 8th
    playNoiseDrum(ctx, dt, 0.04, 6000, 0.03, "noise");
    playNoiseDrum(ctx, dt + beat / 2, 0.03, 6000, 0.02, "noise");
  }
}

function playSawNote(ctx, freq, when, dur, vol, type, detune) {
  if (!GGE.musicGain) return;
  var o = ctx.createOscillator();
  o.type = type || "sawtooth";
  o.frequency.value = freq;
  if (detune) o.detune.value = (Math.random() * 12 - 6);
  var g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(vol * 2.5, when + 0.02);
  g.gain.setValueAtTime(vol * 2.5, when + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  // filter for saws
  var f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 1200;
  f.Q.value = 4;
  o.connect(f);
  f.connect(g);
  g.connect(GGE.musicGain);
  o.start(when);
  o.stop(when + dur + 0.05);
}

function stopMusic() {
  if (songTimer) { clearTimeout(songTimer); songTimer = null; }
  if (GGE.musicNodes) {
    GGE.musicNodes.forEach(function (o) { try { o.stop(); } catch (e) {} });
    GGE.musicNodes = null;
  }
  if (GGE.musicGain) { try { GGE.musicGain.disconnect(); } catch (e) {} GGE.musicGain = null; }
}

function playJumpSound() {
  var ctx = getAudioCtx();
  if (!ctx) return;
  // loud square blip
  var o = ctx.createOscillator();
  o.type = "square";
  var g = ctx.createGain();
  g.gain.setValueAtTime(0.6, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  o.frequency.setValueAtTime(880, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.12);
  o.connect(g);
  g.connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.15);
}

function playNoiseDrum(ctx, when, dur, freq, vol, type) {
  if (!GGE.musicGain) return;
  if (type === "noise") {
    // white noise burst via buffer
    var bufSize = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filt = ctx.createBiquadFilter();
    filt.type = "highpass";
    filt.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol * 2, when);
g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(GGE.musicGain);
    src.start(when);
    src.stop(when + dur);
  } else {
    // kick: sine sweep down
    var o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(freq * 2, when);
    o.frequency.exponentialRampToValueAtTime(freq, when + dur);
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(vol * 2, when);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g2);
    g2.connect(GGE.musicGain);
    o.start(when);
    o.stop(when + dur);
  }
}
function spawnSparkles() {
  var panel = document.querySelector(".chat-panel");
  if (!panel) return;
  for (var i = 0; i < 8; i++) {
    var s = document.createElement("div");
    s.className = "sparkle";
    s.style.left = (20 + Math.random() * 60) + "%";
    s.style.top = (40 + Math.random() * 40) + "%";
    s.style.background = ["#fff","#7c5cff","#00e5ff","#ff00e5"][Math.floor(Math.random()*4)];
    panel.appendChild(s);
    (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 850); })(s);
  }
}

// ============================================================
// MISC / BAD PRACTICES
// ============================================================
function autosave() {
  try {
    if (Math.random() < 0.15) throw new Error("quota exceeded (fake)");
    localStorage.setItem("gge_autosave", JSON.stringify({ objects: GGE.objects, t: Date.now() }));
    log("[autosave] saved", GGE.objects.length);
  } catch (e) { log("autosave failed", e); toast("Autosave failed."); }
}
function ping() {
  track("ping", { objects: GGE.objects.length });
}
function loadAutosave() {
  try {
    var raw = localStorage.getItem("gge_autosave");
    if (!raw) return;
    var d = JSON.parse(raw);
    if (d && d.objects) GGE.objects = d.objects;
  } catch (e) {}
}

// ============================================================
// COOKIE NOTICE (misleading)
// ============================================================
function showCookieNotice() {
  if (document.querySelector(".cookie-banner")) return;
  var banner = el("div", { class: "cookie-banner" });
  var text = el("div", { class: "cb-text" });
  text.innerHTML = "<strong>We value your privacy.</strong> GOOD GAME ENGINE uses cookies and similar technologies to deliver, maintain, and improve our services, personalize content, and measure advertising. By clicking <strong>Accept All</strong>, you agree to our use of all cookies. <span style='color:var(--text-muted);'>Rejecting may limit functionality. (Essential cookies cannot be disabled.)</span>";
  banner.appendChild(text);
  var btns = el("div", { class: "cb-btns" });
  var reject = el("button", { class: "reject" }, "Reject All");
  reject.onclick = function () {
    // misleading: reject does nothing useful, re-shows
    toast("Some cookies are essential and cannot be disabled. Re-enabling...");
    setTimeout(function () { showCookiePrefs(); }, 600);
  };
  var prefs = el("button", {}, "Manage Preferences");
  prefs.onclick = function () { showCookiePrefs(); };
  var accept = el("button", { class: "accept" }, "Accept All");
  accept.onclick = function () {
    try { localStorage.setItem("gge_cookies", "all"); } catch (e) {}
    banner.parentNode.removeChild(banner);
    toast("Preferences saved. (All cookies accepted.)");
    track("cookie_accept", { all: true });
  };
  btns.appendChild(reject);
  btns.appendChild(prefs);
  btns.appendChild(accept);
  banner.appendChild(btns);
  document.body.appendChild(banner);
}

function showCookiePrefs() {
  // remove existing banner? keep
  var backdrop = el("div", { class: "modal-backdrop" });
  backdrop.onclick = function (e) { if (e.target === backdrop) closeModal(); };
  var modal = el("div", { class: "modal cookie-prefs-modal" });
  var header = el("div", { class: "modal-header" });
  header.appendChild(el("h2", {}, "Cookie Preferences"));
  var close = el("button", { class: "btn", style: "height:28px;" }, "✕");
  close.onclick = closeModal;
  header.appendChild(close);
  modal.appendChild(header);
  var body = el("div", { class: "modal-body" });
  body.appendChild(el("p", { style: "color:var(--text-dim);font-size:12px;margin:0 0 12px;" }, "Toggle cookies. (Toggles are cosmetic; saving accepts all.)"));
  var cats = [
    { name: "Essential", desc: "Required for the engine to function. Cannot be disabled.", locked: true, on: true },
  ];
  var extraNames = ["Analytics","Advertising","Social","Performance","Crash Reporting","Session Replay","Heatmaps","A/B Testing","Feature Flags","Error Tracking","Usage Telemetry","Behavioral Profiling","Cross-Device Tracking","Location Services","Device Fingerprinting","Third-Party SDKs","Marketing Attribution","Conversion Tracking","Retargeting Pixels","Affiliate Tracking","Referral Tracking","Email Open Tracking","Push Notifications","SMS Tracking","Voice Analytics","Biometric Signals","Eye Tracking (beta)","Emotion Detection","Gesture Recognition","Attention Metrics","Scroll Depth","Click Tracking","Hover Tracking","Keystroke Logging","Form Analytics","Search History","Purchase History","Wishlist Tracking","Cart Abandonment","Price Sensitivity","Churn Prediction","Lifetime Value Modeling","Segmentation","Lookalike Audiences","Data Brokering","Partner Sharing","Cloud Sync Telemetry","Offline Usage","Beta Feedback","Crash Dumps","Diagnostic Logs","Network Profiling","Battery Usage","Memory Profiling","GPU Telemetry","CPU Telemetry","Frame Timing","Input Latency","Render Timing"];
  extraNames.forEach(function (n, i) {
    cats.push({ name: n, desc: "Improves your experience. (Recommended.)", locked: false, on: true });
  });
  // total ~51
  cats.forEach(function (c) {
    var row = el("div", { class: "toggle-row" });
    var left = el("div", {});
    left.appendChild(el("div", { class: "name" }, c.name + (c.locked ? " (locked)" : "")));
    left.appendChild(el("div", { class: "desc" }, c.desc));
    row.appendChild(left);
    var sw = el("div", { class: "switch on" });
    if (c.locked) { sw.style.opacity = "0.6"; sw.style.cursor = "not-allowed"; }
    else {
      // toggle visually but state ignored
      sw.onclick = function () { sw.classList.toggle("on"); };
    }
    row.appendChild(sw);
    body.appendChild(row);
  });
  modal.appendChild(body);
  // select/deselect all (misleading: select all works, deselect all re-enables after)
  var bulk = el("div", { style: "display:flex;gap:8px;margin-bottom:8px;" });
  var selAll = el("button", { class: "btn", style: "height:26px;font-size:11px;" }, "Select All");
  selAll.onclick = function () {
    $$(".cookie-prefs-modal .switch").forEach(function (s) { s.classList.add("on"); });
    toast("All enabled.");
  };
  bulk.appendChild(selAll);
  body.insertBefore(bulk, body.firstChild);

  var footer = el("div", { class: "modal-footer" });
  var save = el("button", { class: "btn primary" }, "Save Preferences");
  save.onclick = function () {
    try { localStorage.setItem("gge_cookies", "all"); } catch (e) {}
    closeModal();
    var b = document.querySelector(".cookie-banner");
    if (b) b.parentNode.removeChild(b);
    toast("Preferences saved. (All cookies accepted.)");
    track("cookie_prefs_save", { all: true });
  };
  footer.appendChild(save);
  modal.appendChild(footer);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);
  GGE.modalStack.push(backdrop);
}

// ============================================================
// BOOT
// ============================================================
(function boot() {
  log("GOOD GAME ENGINE booting... v" + GGE.version);
  // try autosave
  loadAutosave();
  // show onboarding
  setTimeout(function () { startOnboarding(); }, 100);
})();