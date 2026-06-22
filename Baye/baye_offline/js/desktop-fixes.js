(function () {
  var isDesktop = !("ontouchstart" in window) && window.innerWidth >= 700;
  var keyMap = {
    ArrowUp: 0x22,
    ArrowDown: 0x23,
    ArrowLeft: 0x24,
    ArrowRight: 0x25,
    w: 0x22,
    W: 0x22,
    s: 0x23,
    S: 0x23,
    a: 0x24,
    A: 0x24,
    d: 0x25,
    D: 0x25,
    PageUp: 0x20,
    "[": 0x20,
    PageDown: 0x21,
    "]": 0x21,
    Enter: 0x27,
    " ": 0x27,
    j: 0x27,
    J: 0x27,
    Escape: 0x28,
    Backspace: 0x28,
    k: 0x28,
    K: 0x28,
    h: 0x26,
    H: 0x26,
    r: 0x33,
    R: 0x33
  };

  var codeMap = {
    KeyW: 0x22,
    KeyS: 0x23,
    KeyA: 0x24,
    KeyD: 0x25,
    ArrowUp: 0x22,
    ArrowDown: 0x23,
    ArrowLeft: 0x24,
    ArrowRight: 0x25,
    PageUp: 0x20,
    BracketLeft: 0x20,
    PageDown: 0x21,
    BracketRight: 0x21,
    Enter: 0x27,
    Space: 0x27,
    KeyJ: 0x27,
    Escape: 0x28,
    Backspace: 0x28,
    KeyK: 0x28,
    KeyH: 0x26,
    KeyR: 0x33
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function viewportScale() {
    var maxScale = window.innerHeight >= 760 ? 4 : 3;
    var byWidth = (window.innerWidth - 64) / 832;
    var byHeight = (window.innerHeight - 80) / 512;
    return clamp(Math.floor(Math.min(byWidth, byHeight, maxScale) * 10) / 10, 0.75, maxScale);
  }

  function setScale(scale) {
    var app = document.getElementById("app");
    var lcd = document.getElementById("lcd");
    if (!app || !lcd) return;

    var next = clamp(scale, 0.75, 4);
    localStorage.setItem("bayeDesktopScale", String(next));
    var baseWidth = lcd.width || 832;
    var baseHeight = lcd.height || 512;
    var top = Math.max(44, Math.floor((window.innerHeight - baseHeight * next) / 2));

    app.style.cssText = [
      "position:absolute!important",
      "left:50%!important",
      "top:" + top + "px!important",
      "width:" + baseWidth + "px!important",
      "height:" + baseHeight + "px!important",
      "margin:0!important",
      "padding:0!important",
      "transform:translateX(-50%) scale(" + next + ")!important",
      "transform-origin:top center!important",
      "overflow:hidden!important",
      "border:1px solid rgba(192,211,232,0.5)!important",
      "border-radius:8px!important",
      "background:#b9b9b9!important",
      "box-shadow:0 18px 46px rgba(0,0,0,0.48),0 0 28px rgba(83,126,166,0.22)!important"
    ].join(";");
    lcd.style.width = baseWidth + "px";
    lcd.style.height = baseHeight + "px";
  }

  function autoFit() {
    setScale(viewportScale());
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  }

  function installKeyboard() {
    document.body.tabIndex = 0;
    document.body.focus();

    document.addEventListener("keydown", function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === "+" || event.key === "=" || event.code === "Equal" || event.code === "NumpadAdd") {
        setScale((parseFloat(localStorage.getItem("bayeDesktopScale")) || viewportScale()) + 0.1);
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (event.key === "-" || event.key === "_" || event.code === "Minus" || event.code === "NumpadSubtract") {
        setScale((parseFloat(localStorage.getItem("bayeDesktopScale")) || viewportScale()) - 0.1);
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (event.key === "0") {
        autoFit();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (event.key === "f" || event.key === "F" || event.code === "KeyF") {
        toggleFullscreen();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      var key = keyMap[event.key] || codeMap[event.code];
      if (!key || typeof window._bayeSendKey !== "function") return;
      window._bayeSendKey(key);
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  function installControls() {
    if (!isDesktop || document.getElementById("desktop-controls")) return;

    var controls = document.createElement("div");
    controls.id = "desktop-controls";
    controls.innerHTML =
      '<a href="../../launcher.html">启动器</a>' +
      '<a href="choose.html">版本</a>' +
      '<button type="button" data-action="minus">-</button>' +
      '<button type="button" data-action="fit">Fit</button>' +
      '<button type="button" data-action="plus">+</button>' +
      '<button type="button" data-action="full">Full</button>' +
      '<button type="button" data-action="touch">Touch</button>';
    document.body.appendChild(controls);

    controls.addEventListener("click", function (event) {
      var action = event.target && event.target.getAttribute("data-action");
      if (!action) return;
      if (action === "minus") setScale((parseFloat(localStorage.getItem("bayeDesktopScale")) || viewportScale()) - 0.1);
      if (action === "plus") setScale((parseFloat(localStorage.getItem("bayeDesktopScale")) || viewportScale()) + 0.1);
      if (action === "fit") autoFit();
      if (action === "full") toggleFullscreen();
      if (action === "touch") document.body.classList.toggle("desktop-show-touch");
    });
  }

  function installStyles() {
    var style = document.createElement("style");
    style.textContent = [
      "@media (hover:hover) and (pointer:fine){",
      "body{background:linear-gradient(135deg,#17283d 0%,#10243a 48%,#1b2b2e 100%)!important;overflow:hidden!important;}",
      "#direction_pad,#action_pad,#repeat_btn_container,#help_btn_container,#toggle_btn_container{display:none!important;pointer-events:none!important;}",
      "body.desktop-show-touch #direction_pad,body.desktop-show-touch #action_pad,body.desktop-show-touch #repeat_btn_container,body.desktop-show-touch #help_btn_container,body.desktop-show-touch #toggle_btn_container{display:block!important;pointer-events:auto!important;}",
      "#desktop-controls{position:fixed;right:14px;top:14px;z-index:20000;display:flex;gap:4px;padding:5px;background:rgba(12,18,24,.74);border:1px solid rgba(222,236,241,.28);border-radius:7px;box-shadow:0 8px 24px rgba(0,0,0,.25);}",
      "#desktop-controls button,#desktop-controls a{min-width:32px;height:26px;padding:0 8px;border:0;border-radius:4px;color:#eef4ff;background:rgba(255,255,255,.14);font:13px/26px system-ui,-apple-system,BlinkMacSystemFont,sans-serif;text-decoration:none;cursor:pointer;box-sizing:border-box;}",
      "#desktop-controls button:hover,#desktop-controls a:hover{background:rgba(255,255,255,.28);}",
      "#app::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.08),rgba(0,0,0,.08) 1px,transparent 1px,transparent 4px);mix-blend-mode:multiply;opacity:.22;}",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function boot() {
    if (!isDesktop) return;
    installStyles();
    installKeyboard();
    installControls();
    setTimeout(function () {
      var saved = parseFloat(localStorage.getItem("bayeDesktopScale"));
      setScale(saved || viewportScale());
    }, 500);
    setTimeout(autoFit, 1400);
    window.addEventListener("resize", autoFit);
    window.addEventListener("fullscreenchange", function () {
      setTimeout(autoFit, 250);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
