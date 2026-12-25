(function () {
  var isMacDesktop = !("ontouchstart" in window) && window.innerWidth >= 700;
  var isTouchDevice = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || ("ontouchstart" in window) || window.innerWidth < 700;
  var MAX_GAME_FILE_BYTES = 2500000;
  var BUILTIN_ROMS = [
    { key: "FMJWMB", name: "伏魔记完美版（旭哥出品）" },
    { key: "LGSCQ", name: "伏魔记之老观寺传奇（旭哥出品）" },
    { key: "FMJLL", name: "伏魔记乐乐圆梦（木子出品）" },
    { key: "FMJFYJ", name: "伏魔记之伏羊记" },
    { key: "FMJYMQZQ", name: "伏魔记之圆梦前奏曲（木子01）" },
    { key: "FMJSNLWQ", name: "伏魔记之神女轮舞曲（木子02）" },
    { key: "FMJMVKXQ", name: "伏魔记之魔女狂想曲（木子03）" },
    { key: "FMJHMAHQ", name: "伏魔记之回梦安魂曲（木子04）" },
    { key: "JYQXZ", name: "金庸群侠传" },
    { key: "XKX", name: "侠客行" },
    { key: "CBZZZSYZF", name: "赤壁之战之谁与争锋" },
    { key: "YZCQ2", name: "一中传奇2" },
    { key: "XXJWMB", name: "仙剑奇侠传完美版" },
    { key: "XJQXZEZHJFJ", name: "仙剑奇侠传二之虎啸飞剑" },
    { key: "XJQXZSZLHQY", name: "仙剑奇侠传三之轮回情缘" },
    { key: "XJQXZSHYMYX", name: "仙剑奇侠传四之回梦游仙" },
    { key: "XBMT", name: "新版魔塔" },
    { key: "YXTS", name: "英雄坛说" },
    { key: "WDSJ", name: "我的世界" }
  ];

  function getAvailableBuiltinRoms() {
    var romMap = window.fmj && window.fmj.rom;
    if (!romMap) return [];
    return BUILTIN_ROMS.filter(function (item) {
      return typeof romMap[item.key + ".LIB"] === "string" && romMap[item.key + ".LIB"].length > 0;
    }).map(function (item) {
      var hex = romMap[item.key + ".LIB"];
      return {
        key: item.key,
        name: item.name,
        size: Math.floor(hex.length / 2)
      };
    });
  }

  function getActiveBuiltinRomKey() {
    if (window.currentMountedFmjLib || window.currentOfficialFmjVersion || window.currentCustomFmjVersion) return "";
    var key = String(window.choiceLibName || localStorage.getItem("choiceLibName") || "FMJ").toUpperCase();
    if (key === "FMJ") return "";
    var romMap = window.fmj && window.fmj.rom;
    return romMap && typeof romMap[key + ".LIB"] === "string" ? key : "";
  }

  function selectBuiltinRom(key) {
    clearMountedData();
    localStorage.setItem("officialFmjVersion", "bundled");
    localStorage.removeItem("fmjCustomVersion");
    localStorage.setItem("choiceLibName", key);
    window.location.reload();
  }

  function syncBuiltinTitle() {
    var activeKey = getActiveBuiltinRomKey();
    if (!activeKey) return;
    var match = BUILTIN_ROMS.find(function (item) { return item.key === activeKey; });
    if (match) document.title = "伏魔记 - " + match.name;
  }
  var keyMap = {
    ArrowUp: 1,
    ArrowDown: 2,
    ArrowLeft: 3,
    ArrowRight: 4,
    w: 1,
    W: 1,
    s: 2,
    S: 2,
    a: 3,
    A: 3,
    d: 4,
    D: 4,
    PageUp: 5,
    "[": 5,
    PageDown: 6,
    "]": 6,
    Enter: 7,
    j: 7,
    J: 7,
    Escape: 8,
    Backspace: 8,
    k: 8,
    K: 8,
    " ": 7,
    r: 9,
    R: 9,
    h: 11,
    H: 11
  };

  var codeMap = {
    ArrowUp: 1,
    ArrowDown: 2,
    ArrowLeft: 3,
    ArrowRight: 4,
    KeyW: 1,
    KeyS: 2,
    KeyA: 3,
    KeyD: 4,
    PageUp: 5,
    BracketLeft: 5,
    PageDown: 6,
    BracketRight: 6,
    Enter: 7,
    KeyJ: 7,
    Escape: 8,
    Backspace: 8,
    KeyK: 8,
    Space: 7,
    KeyR: 9,
    KeyH: 11
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function viewportScale() {
    var maxScale = window.innerHeight >= 760 ? 4 : 3;
    var byWidth = (window.innerWidth - 64) / 320;
    var byHeight = (window.innerHeight - 72) / 192;
    return clamp(Math.floor(Math.min(byWidth, byHeight, maxScale) * 10) / 10, 1, maxScale);
  }

  function setDesktopScale(scale) {
    if (typeof window.applyLandscapeScale !== "function") return;
    window.landscapeMinScale = 1;
    window.landscapeMaxScale = 4;
    window.landscapeScale = clamp(scale, 1, 4);
    localStorage.setItem("landscape_scale", String(window.landscapeScale));
    window.applyLandscapeScale();
    polishFrame();
  }

  window.__fmjDesktopSetScale = setDesktopScale;
  window.__fmjDesktopAutoFitScale = autoFitScale;

  var mazeRefreshPending = false;

  function autoFitScale() {
    setDesktopScale(viewportScale());
  }

  function polishFrame() {
    if (!isMacDesktop) return;
    var app = document.getElementById("app");
    if (!app) return;

    var scale = window.landscapeScale || 1;
    var scaledHeight = 192 * scale;
    var top = Math.max(44, Math.floor((window.innerHeight - scaledHeight) / 2));

    app.style.top = top + "px";
    app.style.border = "1px solid rgba(192, 211, 232, 0.5)";
    app.style.boxShadow = [
      "0 18px 46px rgba(0, 0, 0, 0.48)",
      "0 0 0 1px rgba(255, 255, 255, 0.08)",
      "0 0 28px rgba(83, 126, 166, 0.22)"
    ].join(", ");
    app.style.backgroundColor = "#b9b9b9";
    app.classList.add("desktop-game-frame");
  }

  function toggleFullscreen() {
    var root = document.documentElement;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (root.requestFullscreen) {
      root.requestFullscreen();
    }
  }

  // Only free movement gets a repeat clock. Menus keep native keyboard repeat.
  function walkingMap() {
    var game = window.fmjGame;
    var scene = game && game.mainScene;
    if (!scene || !scene.player || !game.screenStack_0 ||
        game.screenStack_0.getCurScreen() !== scene || scene.scriptProcess.running ||
        game.combat.IsActive()) return null;
    return scene.currentMap;
  }

  function toListArray(list) {
    if (!list) return [];
    if (Array.isArray(list)) return list;
    if (typeof list.toArray === "function") return list.toArray();
    var out = [];
    if (typeof list.iterator === "function") {
      var it = list.iterator();
      while (it && it.hasNext()) out.push(it.next());
    }
    return out;
  }

  function activeCombatContext() {
    var core = window["fmj.core"] && window["fmj.core"].fmj;
    var game = window.fmjGame || (core && core.game);
    var scene = game && game.mainScene;
    if (!game || !scene || !game.screenStack_0 ||
        game.screenStack_0.getCurScreen() !== scene ||
        (scene.scriptProcess && scene.scriptProcess.running) ||
        !game.combat || typeof game.combat.IsActive !== "function" ||
        !game.combat.IsActive()) {
      return null;
    }
    var combat = game.combat.sInstance_0;
    if (!combat) return null;
    return { game: game, combat: combat, core: core };
  }

  function isAtCombatMainMenu(combat) {
    if (!combat || combat.mIsAutoAttack_0) return false;
    if (!combat.mCombatState_0 || combat.mCombatState_0.name !== "SelectAction") return false;
    var ui = combat.mCombatUI_0;
    if (!ui || typeof ui.getCurScreen !== "function") return false;
    var cur = ui.getCurScreen();
    var meta = cur && cur.constructor && cur.constructor.$metadata$;
    if (!meta || meta.simpleName !== "MainMenu") return false;
    var player = ui.selectedPlayer_0;
    if (player && (player.isSleeping || player.isConfusing)) return false;
    return true;
  }

  function hasThrowableGoods(game, core) {
    var bag = game && game.bag;
    if (!bag) return false;
    var goods = toListArray(bag.goodsList);
    for (var i = 0; i < goods.length; i += 1) {
      if (goods[i] && goods[i].type === 8) return true;
    }
    var allowTossArm = !!(core && core.scene && core.scene.SaveLoadGame && core.scene.SaveLoadGame.allowTossArm);
    if (allowTossArm) {
      var equips = toListArray(bag.equipList);
      for (var j = 0; j < equips.length; j += 1) {
        if (equips[j] && equips[j].type === 7) return true;
      }
    }
    return false;
  }

  function triggerCombatAction(action, isRepeat) {
    var ctx = activeCombatContext();
    if (!ctx) return false;

    if (action === "auto") {
      if (ctx.combat.mIsAutoAttack_0) {
        if (!isRepeat) {
          stopDirections();
          ctx.combat.mIsAutoAttack_0 = false;
        }
        syncMobileCombatUI();
        return true;
      }
      if (!isAtCombatMainMenu(ctx.combat)) return false;
      if (!isRepeat) {
        stopDirections();
        ctx.combat.onAutoAttack();
      }
      syncMobileCombatUI();
      return true;
    }

    if (!isAtCombatMainMenu(ctx.combat)) return false;

    if (action === "flee") {
      if (!isRepeat) {
        stopDirections();
        ctx.combat.onFlee();
      }
      syncMobileCombatUI();
      return true;
    }

    if (action === "throw") {
      if (!isRepeat && typeof window.onKeyDown === "function" && hasThrowableGoods(ctx.game, ctx.core)) {
        stopDirections();
        var seq = [2, 7, 2, 7, 2, 7];
        for (var i = 0; i < seq.length; i += 1) {
          window.onKeyDown(seq[i]);
        }
      }
      syncMobileCombatUI();
      return true;
    }

    return false;
  }

  function handleCombatShortcut(event) {
    var isAutoKey = event.key === "q" || event.key === "Q" || event.code === "KeyQ";
    var isFleeKey = event.key === "t" || event.key === "T" || event.code === "KeyT";
    var isThrowKey = event.key === "g" || event.key === "G" || event.code === "KeyG";
    if (isAutoKey) return triggerCombatAction("auto", !!event.repeat);
    if (isFleeKey) return triggerCombatAction("flee", !!event.repeat);
    if (isThrowKey) return triggerCombatAction("throw", !!event.repeat);
    return false;
  }

  var held = new Map();
  // Keep suppressing OS repeats after stepping into a script, until keyup.
  var walkingKeys = new Set();
  var repeatTimer;

  function stopDirections() {
    clearTimeout(repeatTimer);
    held.clear();
  }

  function isMapTransitionOp(op) {
    if (!op) return true;
    var name = op.constructor && op.constructor.name;
    if (name === "ScriptVM_init$cmd_showscenename$lambda$ObjectLiteral" ||
        name === "ScriptVM_init$cmd_loadmap$lambda$ObjectLiteral" ||
        name === "ScriptVM_init$cmd_showscreen$lambda$ObjectLiteral" ||
        name === "ScriptVM_init$cmd_createactor$lambda$ObjectLiteral" ||
        name === "ScriptVM_init$cmd_facetoface$lambda$ObjectLiteral" ||
        name === "ScriptVM_init$cmd_facetoface$lambda$ObjectLiteral_0") {
      return true;
    }
    var meta = op.constructor && op.constructor.$metadata$;
    var ifaces = meta && meta.interfaces;
    if (Array.isArray(ifaces)) {
      for (var i = 0; i < ifaces.length; i += 1) {
        if (ifaces[i] && ifaces[i].$metadata$ && ifaces[i].$metadata$.simpleName === "OperateDrawOnce") {
          return true;
        }
      }
    }
    return false;
  }

  function isWaitingMapScript() {
    var game = window.fmjGame;
    var scene = game && game.mainScene;
    if (!scene || !scene.player || !game.screenStack_0 ||
        game.screenStack_0.getCurScreen() !== scene ||
        !scene.scriptProcess || !scene.scriptProcess.running ||
        (game.combat && game.combat.IsActive())) {
      return false;
    }
    return isMapTransitionOp(scene.scriptProcess.curOp_0);
  }

  function getSceneNameBannerOp() {
    var game = window.fmjGame;
    var scene = game && game.mainScene;
    if (!scene || !scene.scriptProcess || !scene.scriptProcess.running) return null;
    if (!game.screenStack_0 || game.screenStack_0.getCurScreen() !== scene) return null;
    if (game.combat && game.combat.IsActive()) return null;
    var op = scene.scriptProcess.curOp_0;
    var name = op && op.constructor && op.constructor.name;
    if (name === "ScriptVM_init$cmd_showscenename$lambda$ObjectLiteral") return op;
    return null;
  }

  function dismissSceneNameBanner() {
    var op = getSceneNameBannerOp();
    if (op && op.closure$isAnyKeyDown) {
      op.closure$isAnyKeyDown.v = true;
      return true;
    }
    return false;
  }

  function step(direction, first) {
    clearTimeout(repeatTimer);
    var map = walkingMap();
    if (direction.walking) {
      if (!map) {
        if (isWaitingMapScript()) {
          dismissSceneNameBanner();
          repeatTimer = setTimeout(function () { step(direction, true); }, 25);
        } else {
          stopDirections();
        }
        return;
      }
      window.onKeyDown(direction.key);
      if (!walkingMap()) {
        if (isWaitingMapScript()) {
          dismissSceneNameBanner();
          repeatTimer = setTimeout(function () { step(direction, true); }, 25);
        } else {
          stopDirections();
        }
        return;
      }
      var speed = window.gameSpeedMultiple || 1;
      var delay = Math.max(80, (first ? 160 : 120) / Math.max(1, speed));
      repeatTimer = setTimeout(function () { step(direction, false); }, delay);
      return;
    }

    if (map) {
      stopDirections();
      return;
    }
    window.onKeyDown(direction.key);
    if (walkingMap()) {
      stopDirections();
      return;
    }
    var menuSpeed = window.gameSpeedMultiple || 1;
    var menuDelay = menuSpeed <= 1 ? 300 : menuSpeed <= 2 ? 150 : 100;
    repeatTimer = setTimeout(function () { step(direction, false); }, menuDelay);
  }

  function holdDirection(source, key) {
    var old = held.get(source);
    if (old && old.key === key) return;
    var direction = { key: key, walking: !!(walkingMap() || isWaitingMapScript()) };
    held.delete(source);
    held.set(source, direction);
    step(direction, true);
  }

  function releaseDirection(source) {
    var order = Array.from(held.keys());
    if (!held.delete(source) || order[order.length - 1] !== source) return;
    clearTimeout(repeatTimer);
    if (held.size) {
      var previous = held.get(order[order.length - 2]);
      repeatTimer = setTimeout(function () { step(previous, false); }, 120);
    }
  }

  function installDirections() {
    var pad = document.getElementById("direction_pad");
    var keys = {dir_up: 1, dir_down: 2, dir_left: 3, dir_right: 4};
    var pointer = null;
    var active = null;
    function pointAt(button) {
      if (button === active) return;
      if (active) active.classList.remove("active");
      active = button;
      if (button) {
        button.classList.add("active");
        holdDirection("pad", keys[button.id]);
      } else {
        releaseDirection("pad");
      }
    }
    function buttonAt(event) {
      var rect = pad.getBoundingClientRect();
      var dx = event.clientX - rect.left - rect.width / 2;
      var dy = event.clientY - rect.top - rect.height / 2;
      var x = Math.abs(dx), y = Math.abs(dy);
      // Include the transparent rim, but stop when sliding off the pad.
      if (x > rect.width / 2 + 16 || y > rect.height / 2 + 28 || x * x + y * y < 49) return null;
      // A thumb resting near a diagonal should not repeatedly switch axes.
      var horizontal = x > y;
      if (active && Math.abs(x - y) < 8) horizontal = keys[active.id] >= 3;
      var id = horizontal ? (dx < 0 ? "dir_left" : "dir_right") : (dy < 0 ? "dir_up" : "dir_down");
      return document.getElementById(id);
    }
    // Let mobile hit testing treat the entire pad as a touch target, not a gap next to H/R.
    pad.addEventListener("click", function (event) { event.preventDefault(); });
    pad.addEventListener("pointerdown", function (event) {
      if (pointer !== null || event.button !== 0) return;
      event.preventDefault();
      pointer = event.pointerId;
      pad.setPointerCapture(pointer);
      pointAt(buttonAt(event));
    });
    pad.addEventListener("pointermove", function (event) {
      if (event.pointerId === pointer) pointAt(buttonAt(event));
    });
    function end(event) {
      if (event.pointerId !== pointer) return;
      pointer = null;
      pointAt(null);
    }
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (name) {
      pad.addEventListener(name, end);
    });
    function reset() {
      pointer = null;
      pointAt(null);
      walkingKeys.clear();
      stopDirections();
    }
    window.addEventListener("blur", reset);
    window.addEventListener("pagehide", reset);
    window.addEventListener("orientationchange", reset);
    document.addEventListener("visibilitychange", reset);
  }

  window.fmjJoystickDirection = function (key) {
    if (key) holdDirection("stick", key);
    else releaseDirection("stick");
  };

  function installKeyboard() {
    document.body.tabIndex = 0;
    document.body.focus();

    document.addEventListener("mousedown", function () {
      document.body.focus();
    }, true);

    document.addEventListener("keydown", function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      var eventTarget = event.target;
      if (eventTarget && /^(INPUT|TEXTAREA|SELECT)$/.test(eventTarget.tagName)) return;

      if (event.key === "+" || event.key === "=" || event.code === "Equal" || event.code === "NumpadAdd") {
        setDesktopScale((window.landscapeScale || 1) + 0.25);
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (event.key === "-" || event.key === "_" || event.code === "Minus" || event.code === "NumpadSubtract") {
        setDesktopScale((window.landscapeScale || 1) - 0.25);
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (event.key === "0") {
        autoFitScale();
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

      if (event.key === "`" || event.key === "~" || event.code === "Backquote") {
        if (!event.repeat) toggleCheatPanel();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (handleCombatShortcut(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      var key = keyMap[event.key] || codeMap[event.code];
      if (!key || typeof window.onKeyDown !== "function") return;

      var source = event.code || event.key;
      if (key <= 4 && (walkingMap() || walkingKeys.has(source) || getSceneNameBannerOp())) {
        if (!event.repeat) {
          walkingKeys.add(source);
          holdDirection(source, key);
        }
      } else {
        stopDirections();
        window.onKeyDown(key);
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    document.addEventListener("keyup", function (event) {
      var source = event.code || event.key;
      walkingKeys.delete(source);
      releaseDirection(source);
    }, true);
  }

  function installControls() {
    if (!isMacDesktop || document.getElementById("desktop-controls")) return;

    var controls = document.createElement("div");
    controls.id = "desktop-controls";
    controls.innerHTML =
      '<select id="fmj-visual-select" title="画面风格">' +
      '<option value="classic">原始</option>' +
      '<option value="paper">柔和纸屏</option>' +
      '<option value="green">绿屏</option>' +
      '<option value="amber">琥珀屏</option>' +
      '<option value="contrast">高对比</option>' +
      '</select>' +
      '<button type="button" data-action="minus" title="Shrink">-</button>' +
      '<button type="button" data-action="fit" title="Fit to window">Fit</button>' +
      '<button type="button" data-action="plus" title="Enlarge">+</button>' +
      '<button type="button" data-action="map" title="迷宫辅助">Map</button>' +
      '<button type="button" data-action="full" title="Fullscreen">Full</button>' +
      '<button type="button" data-action="touch" title="Show touch controls">Touch</button>' +
      '<button type="button" data-action="load-lib" title="加载本地 LIB">LIB</button>' +
      '<button type="button" data-action="built-in" title="恢复内置版本">Built-in</button>' +
      '<input id="fmj-local-lib-input" type="file" accept=".lib,application/octet-stream" hidden>';
    document.body.appendChild(controls);

    if (Array.isArray(window.FMJ_OFFICIAL_VERSIONS) && window.FMJ_OFFICIAL_VERSIONS.length > 1) {
      var select = document.createElement("select");
      select.id = "fmj-version-select";
      select.title = "选择伏魔记版本";
      var selected = localStorage.getItem("officialFmjVersion") || "bundled";
      var selectedCustom = localStorage.getItem("fmjCustomVersion") || "";
      var activeBuiltinKey = getActiveBuiltinRomKey();
      var officialGroup = document.createElement("optgroup");
      officialGroup.label = "伏魔记官方版";
      window.FMJ_OFFICIAL_VERSIONS.forEach(function (version) {
        var option = document.createElement("option");
        option.value = version.id;
        option.textContent = version.name;
        option.selected = !window.currentMountedFmjLib && !selectedCustom && !activeBuiltinKey && version.id === selected;
        officialGroup.appendChild(option);
      });
      select.appendChild(officialGroup);
      var builtinRoms = getAvailableBuiltinRoms();
      if (builtinRoms.length) {
        var builtinGroup = document.createElement("optgroup");
        builtinGroup.label = "已内置版本";
        builtinRoms.forEach(function (rom) {
          var option = document.createElement("option");
          option.value = "builtin:" + rom.key;
          option.textContent = rom.name;
          option.selected = !window.currentMountedFmjLib && !selectedCustom && rom.key === activeBuiltinKey;
          builtinGroup.appendChild(option);
        });
        select.appendChild(builtinGroup);
      }
      var customVersions = window.FMJ_CUSTOM_LIB_VERSIONS || [];
      if (customVersions.length) {
        var customGroup = document.createElement("optgroup");
        customGroup.label = "内置 LIB";
        customVersions.forEach(function (version) {
          var option = document.createElement("option");
          option.value = "custom:" + version.id;
          option.textContent = version.name;
          option.selected = !window.currentMountedFmjLib && version.id === selectedCustom;
          customGroup.appendChild(option);
        });
        select.appendChild(customGroup);
      }
      if (window.currentMountedFmjLib) {
        var mountedOption = document.createElement("option");
        mountedOption.value = "mounted";
        mountedOption.textContent = "本地：" + window.currentMountedFmjLib.name;
        mountedOption.selected = true;
        select.appendChild(mountedOption);
      }
      controls.insertBefore(select, controls.firstChild);
      select.addEventListener("change", function () {
        if (select.value === "mounted") return;
        if (select.value.indexOf("builtin:") === 0) {
          selectBuiltinRom(select.value.slice(8));
          return;
        }
        clearMountedData();
        localStorage.removeItem("choiceLibName");
        if (select.value.indexOf("custom:") === 0) {
          localStorage.setItem("fmjCustomVersion", select.value.slice(7));
          localStorage.setItem("officialFmjVersion", "bundled");
        } else {
          localStorage.removeItem("fmjCustomVersion");
          localStorage.setItem("officialFmjVersion", select.value);
        }
        window.location.reload();
      });
    }

    controls.addEventListener("click", function (event) {
      var action = event.target && event.target.getAttribute("data-action");
      if (!action) return;
      if (action === "minus") setDesktopScale((window.landscapeScale || 1) - 0.25);
      if (action === "plus") setDesktopScale((window.landscapeScale || 1) + 0.25);
      if (action === "fit") autoFitScale();
      if (action === "map") toggleMazeAssist();
      if (action === "full") toggleFullscreen();
      if (action === "touch") document.body.classList.toggle("desktop-show-touch");
      if (action === "load-lib") document.getElementById("fmj-local-lib-input").click();
      if (action === "built-in") clearMountedLib();
    });

    document.getElementById("fmj-local-lib-input").addEventListener("change", loadLocalLib);

    var visualSelect = document.getElementById("fmj-visual-select");
    if (visualSelect) {
      visualSelect.value = getInitialVisualTheme();
      visualSelect.addEventListener("change", function () {
        applyVisualTheme(visualSelect.value);
      });
    }
  }

  var mobileExtrasSyncTimer = null;
  var mobileCheatStatusTimer = null;

  function isMobileExtrasEnabled() {
    return localStorage.getItem("fmjMobileExtras") === "true";
  }

  function syncMobileCombatUI() {
    var bar = document.getElementById("mobile-combat-shortcuts");
    if (!bar || typeof bar.querySelector !== "function") return;
    var ctx = activeCombatContext();
    var inAuto = !!(ctx && ctx.combat && ctx.combat.mIsAutoAttack_0);
    var atMain = !!(ctx && isAtCombatMainMenu(ctx.combat));
    var autoBtn = bar.querySelector('[data-combat="auto"]');
    var fleeBtn = bar.querySelector('[data-combat="flee"]');
    var throwBtn = bar.querySelector('[data-combat="throw"]');
    if (autoBtn) {
      autoBtn.classList.toggle("is-active", inAuto);
      autoBtn.classList.toggle("is-ready", atMain || inAuto);
    }
    if (fleeBtn) fleeBtn.classList.toggle("is-ready", atMain);
    if (throwBtn) throwBtn.classList.toggle("is-ready", atMain);
  }

  function setMobileExtras(enabled) {
    var next = !!enabled;
    localStorage.setItem("fmjMobileExtras", next ? "true" : "false");
    document.body.classList.toggle("mobile-extras-on", next);
    var toggleBtn = document.getElementById("mobile-extras-toggle");
    if (toggleBtn) toggleBtn.classList.toggle("is-active", next);
    if (mobileExtrasSyncTimer) {
      clearInterval(mobileExtrasSyncTimer);
      mobileExtrasSyncTimer = null;
    }
    if (next) {
      syncMobileCombatUI();
      mobileExtrasSyncTimer = setInterval(syncMobileCombatUI, 250);
    }
  }

  function toggleMobileExtras() {
    setMobileExtras(!isMobileExtrasEnabled());
  }

  function installMobileQuickControls() {
    if (!isTouchDevice || document.getElementById("mobile-quick-controls")) return;

    var hasCustomOrMounted = !!(window.currentMountedFmjLib || getActiveBuiltinRomKey() || localStorage.getItem("fmjCustomVersion"));
    var controls = document.createElement("div");
    controls.id = "mobile-quick-controls";
    controls.innerHTML =
      '<button type="button" data-action="map" title="迷宫辅助">Map</button>' +
      '<button type="button" data-action="load-lib" title="加载本地 LIB">LIB</button>' +
      (hasCustomOrMounted ? '<button type="button" data-action="built-in" title="恢复内置版本">原版</button>' : "") +
      '<button type="button" id="mobile-extras-toggle" data-action="extras" title="展开/收起快捷控制">···</button>' +
      '<input id="fmj-mobile-lib-input" type="file" accept=".lib,application/octet-stream" hidden>';
    document.body.appendChild(controls);

    controls.addEventListener("click", function (event) {
      var action = event.target && event.target.getAttribute("data-action");
      if (action === "map") toggleMazeAssist();
      if (action === "load-lib") openMobileLibMenu();
      if (action === "built-in") clearMountedLib();
      if (action === "extras") toggleMobileExtras();
    });
    document.getElementById("fmj-mobile-lib-input").addEventListener("change", loadLocalLib);

    var combatBar = document.createElement("div");
    combatBar.id = "mobile-combat-shortcuts";
    combatBar.innerHTML =
      '<button type="button" data-combat="auto">Q 围攻</button>' +
      '<button type="button" data-combat="throw">G 投掷</button>' +
      '<button type="button" data-combat="flee">T 逃跑</button>';
    document.body.appendChild(combatBar);

    combatBar.addEventListener("pointerdown", function (event) {
      var btn = event.target && event.target.closest ? event.target.closest("button[data-combat]") : null;
      if (!btn) return;
      event.preventDefault();
      triggerCombatAction(btn.getAttribute("data-combat"), false);
    });

    var cheatBar = document.createElement("div");
    cheatBar.id = "mobile-cheat-bar";
    cheatBar.innerHTML =
      '<div class="mobile-cheat-row">' +
      '<button type="button" data-cheat="level-up-3">全员+3级</button>' +
      '<button type="button" data-cheat="add-money-10000">+10000钱</button>' +
      '</div>' +
      '<div id="mobile-cheat-status" aria-live="polite"></div>';
    document.body.appendChild(cheatBar);

    cheatBar.addEventListener("click", function (event) {
      var btn = event.target && event.target.closest ? event.target.closest("button[data-cheat]") : null;
      if (!btn) return;
      var action = btn.getAttribute("data-cheat");
      if (action === "level-up-3") cheatLevelUp3();
      if (action === "add-money-10000") cheatAddMoney10000();
      if (btn.blur) btn.blur();
    });

    setMobileExtras(isMobileExtrasEnabled());
  }

  function openMobileLibMenu() {
    var input = document.getElementById("fmj-mobile-lib-input");
    var versions = window.FMJ_CUSTOM_LIB_VERSIONS || [];
    var builtins = getAvailableBuiltinRoms();
    if (!versions.length && !builtins.length) {
      input.click();
      return;
    }

    var existing = document.getElementById("mobile-lib-menu");
    if (existing) {
      existing.remove();
      return;
    }

    var menu = document.createElement("div");
    menu.id = "mobile-lib-menu";
    var localButton = document.createElement("button");
    localButton.type = "button";
    localButton.textContent = "选择本地文件";
    localButton.addEventListener("click", function () {
      menu.remove();
      input.click();
    });
    menu.appendChild(localButton);

    var bundledButton = document.createElement("button");
    bundledButton.type = "button";
    bundledButton.textContent = "当前打包版";
    bundledButton.addEventListener("click", function () {
      clearMountedData();
      localStorage.removeItem("choiceLibName");
      localStorage.removeItem("fmjCustomVersion");
      localStorage.setItem("officialFmjVersion", "bundled");
      window.location.reload();
    });
    menu.appendChild(bundledButton);

    versions.forEach(function (version) {
      var versionButton = document.createElement("button");
      versionButton.type = "button";
      versionButton.textContent = version.name;
      versionButton.addEventListener("click", function () {
        clearMountedData();
        localStorage.removeItem("choiceLibName");
        localStorage.setItem("fmjCustomVersion", version.id);
        localStorage.setItem("officialFmjVersion", "bundled");
        window.location.reload();
      });
      menu.appendChild(versionButton);
    });

    builtins.forEach(function (rom) {
      var romButton = document.createElement("button");
      romButton.type = "button";
      romButton.textContent = rom.name;
      romButton.addEventListener("click", function () {
        selectBuiltinRom(rom.key);
      });
      menu.appendChild(romButton);
    });
    document.body.appendChild(menu);
  }

  function loadLocalLib(event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_GAME_FILE_BYTES) {
      window.alert("请选择不超过 2.5 MB 的 LIB 文件。");
      return;
    }

    var reader = new FileReader();
    reader.onerror = function () {
      window.alert("无法读取这个 LIB 文件。");
    };
    reader.onload = function () {
      var bytes = new Uint8Array(reader.result);
      if (bytes.length < 3 || bytes[0] !== 0x4c || bytes[1] !== 0x49 || bytes[2] !== 0x42) {
        window.alert("这不是伏魔记引擎可加载的 LIB 文件。三国霸业请从三国霸业入口启动。");
        return;
      }

      mountGamePayload(bytes, file.name.replace(/\.lib$/i, ""));
    };
    reader.readAsArrayBuffer(file);
  }

  function mountGamePayload(bytes, name) {
    // Make room for a legacy hex mount. The Base64 write is the commit point.
    var oldHex = localStorage.getItem("fmjMountedLibHex");
    var oldName = localStorage.getItem("fmjMountedLibName");
    try {
      localStorage.removeItem("fmjMountedLibHex");
      localStorage.removeItem("choiceLibName");
      localStorage.setItem("fmjMountedLibName", name || "本地游戏");
      localStorage.setItem("fmjMountedLibBase64", bytesToBase64(bytes));
    } catch (error) {
      if (oldName === null) localStorage.removeItem("fmjMountedLibName");
      else localStorage.setItem("fmjMountedLibName", oldName);
      if (oldHex) localStorage.setItem("fmjMountedLibHex", oldHex);
      window.alert("浏览器可用空间不足，未切换游戏。请尝试较小的文件，不要清除存档。");
      return;
    }
    window.location.reload();
  }

  function bytesToBase64(bytes) {
    var chunks = [];
    var chunkSize = 8192;
    for (var start = 0; start < bytes.length; start += chunkSize) {
      var end = Math.min(start + chunkSize, bytes.length);
      var chunk = "";
      for (var offset = start; offset < end; offset += 1) {
        chunk += String.fromCharCode(bytes[offset]);
      }
      chunks.push(chunk);
    }
    return window.btoa(chunks.join(""));
  }

  function hasMountedLib() {
    return !!(localStorage.getItem("fmjMountedLibBase64") || localStorage.getItem("fmjMountedLibHex"));
  }

  function clearMountedData() {
    localStorage.removeItem("fmjMountedLibBase64");
    localStorage.removeItem("fmjMountedLibHex");
    localStorage.removeItem("fmjMountedLibName");
  }

  function clearMountedLib() {
    var hasBuiltin = !!getActiveBuiltinRomKey();
    var hasCustom = !!localStorage.getItem("fmjCustomVersion");
    if (!hasMountedLib() && !hasBuiltin && !hasCustom) return;
    clearMountedData();
    localStorage.removeItem("choiceLibName");
    localStorage.removeItem("fmjCustomVersion");
    window.location.reload();
  }

  function getInitialVisualTheme() {
    var saved = localStorage.getItem("fmjVisualTheme");
    var migrated = localStorage.getItem("fmjVisualThemePerfDefaulted") === "true";
    if (!migrated && (!saved || saved === "paper")) {
      localStorage.setItem("fmjVisualThemePerfDefaulted", "true");
      localStorage.setItem("fmjVisualTheme", "classic");
      return "classic";
    }
    return saved || "classic";
  }

  function applyVisualTheme(theme) {
    var next = theme || "classic";
    localStorage.setItem("fmjVisualTheme", next);
    document.body.setAttribute("data-fmj-theme", next);
  }

  function isMazeAssistEnabled() {
    return localStorage.getItem("fmjMazeAssist") === "true";
  }

  function installMazeAssistPanel() {
    if ((!isMacDesktop && !isTouchDevice) || document.getElementById("maze-assist")) return;

    var panel = document.createElement("aside");
    panel.id = "maze-assist";
    panel.innerHTML =
      '<div class="maze-head">' +
      '<strong>迷宫辅助</strong>' +
      '<button type="button" id="maze-close" title="关闭">x</button>' +
      '</div>' +
      '<div class="maze-meta" id="maze-meta">等待地图</div>' +
      '<div class="maze-map-wrap">' +
      '<img id="maze-map" alt="地图">' +
      '<canvas id="maze-overlay"></canvas>' +
      '</div>';
    document.body.appendChild(panel);

    document.getElementById("maze-close").addEventListener("click", function () {
      setMazeAssist(false);
    });

    setMazeAssist(localStorage.getItem("fmjMazeAssist") === "true");
    wrapMapHooks();
  }

  function shouldRenderFullMap() {
    if (isMazeAssistEnabled()) return true;
    return !!(window.mapContainerState && window.innerHeight > window.innerWidth);
  }

  var originalGenerateMapBase64 = null;

  function installLazyMapRender() {
    if (window.__fmjLazyMapInstalled) return;
    var core = window["fmj.core"] && window["fmj.core"].fmj;
    var proto = core && core.scene && core.scene.ScreenMainGame && core.scene.ScreenMainGame.prototype;
    if (!proto || typeof proto.generateMapBase64 !== "function") {
      setTimeout(installLazyMapRender, 120);
      return;
    }
    window.__fmjLazyMapInstalled = true;
    originalGenerateMapBase64 = proto.generateMapBase64;
    proto.generateMapBase64 = function () {
      if (!shouldRenderFullMap()) {
        this.__fmjMapBase64Dirty = true;
        return;
      }
      this.__fmjMapBase64Dirty = false;
      return originalGenerateMapBase64.apply(this, arguments);
    };
  }

  function flushDirtyMapBase64() {
    var core = window["fmj.core"] && window["fmj.core"].fmj;
    var game = window.fmjGame || (core && core.game);
    var scene = game && game.mainScene;
    if (scene && scene.__fmjMapBase64Dirty && originalGenerateMapBase64) {
      scene.__fmjMapBase64Dirty = false;
      originalGenerateMapBase64.call(scene);
    }
  }

  function setMazeAssist(enabled) {
    localStorage.setItem("fmjMazeAssist", enabled ? "true" : "false");
    document.body.classList.toggle("maze-assist-on", !!enabled);
    if (enabled) {
      flushDirtyMapBase64();
      scheduleMazeRefresh();
    }
  }

  function toggleMazeAssist() {
    setMazeAssist(localStorage.getItem("fmjMazeAssist") !== "true");
  }

  function wrapMapHooks() {
    if (window.__fmjMazeHooksInstalled) return;
    window.__fmjMazeHooksInstalled = true;

    var originalShowMapBase64 = window.showMapBase64;
    window.showMapBase64 = function (base64Data) {
      var result = originalShowMapBase64 && originalShowMapBase64.apply(this, arguments);
      scheduleMazeRefresh(120);
      return result;
    };

    var originalUpdatePlayerPosition = window.updatePlayerPosition;
    window.updatePlayerPosition = function () {
      var result = originalUpdatePlayerPosition && originalUpdatePlayerPosition.apply(this, arguments);
      if (isMazeAssistEnabled()) {
        recordTrail(arguments[2], arguments[3], arguments[4], arguments[5]);
        scheduleMazeRefresh();
      }
      return result;
    };

    var originalUpdateTreasureBoxes = window.updateTreasureBoxes;
    window.updateTreasureBoxes = function (treasureBoxes, mapWidth, mapHeight) {
      window.__fmjTreasureBoxes = { treasureBoxes: treasureBoxes || [], mapWidth: mapWidth, mapHeight: mapHeight };
      var result = originalUpdateTreasureBoxes && originalUpdateTreasureBoxes.apply(this, arguments);
      scheduleMazeRefresh();
      return result;
    };
  }

  function scheduleMazeRefresh(delay) {
    if (!isMazeAssistEnabled()) return;
    if (delay) {
      window.setTimeout(scheduleMazeRefresh, delay);
      return;
    }
    if (mazeRefreshPending) return;
    mazeRefreshPending = true;
    var schedule = window.requestAnimationFrame || function (callback) {
      return window.setTimeout(callback, 16);
    };
    schedule(function () {
      mazeRefreshPending = false;
      refreshMazeAssist();
    });
  }

  function trailKey(width, height) {
    var version = localStorage.getItem("fmjMountedLibName") || getActiveBuiltinRomKey() || localStorage.getItem("officialFmjVersion") || "bundled";
    return version + ":" + (width || 0) + "x" + (height || 0);
  }

  function recordTrail(x, y, width, height) {
    if (typeof x !== "number" || typeof y !== "number") return;
    var key = trailKey(width, height);
    window.__fmjTrail = window.__fmjTrail || {};
    window.__fmjTrail[key] = window.__fmjTrail[key] || {};
    window.__fmjTrail[key][x + "," + y] = true;
  }

  function refreshMazeAssist() {
    if (!isMazeAssistEnabled()) return;
    var panel = document.getElementById("maze-assist");
    var mapImg = document.getElementById("maze-map");
    var overlay = document.getElementById("maze-overlay");
    var meta = document.getElementById("maze-meta");
    var sourceMap = document.getElementById("map-preview");
    if (!panel || !mapImg || !overlay || !meta) return;

    if (sourceMap && sourceMap.src && mapImg.src !== sourceMap.src) {
      mapImg.src = sourceMap.src;
    }

    var pos = window.currentPlayerPosition;
    if (!pos) {
      meta.textContent = "等待地图";
      return;
    }

    meta.textContent = "坐标 " + pos.mapX + "," + pos.mapY + " / 地图 " + pos.mapWidth + "x" + pos.mapHeight;
    if (!mapImg.complete || !mapImg.naturalWidth) {
      mapImg.onload = function () {
        scheduleMazeRefresh();
      };
      return;
    }

    var rect = mapImg.getBoundingClientRect();
    var width = Math.max(1, Math.round(rect.width));
    var height = Math.max(1, Math.round(rect.height));
    if (overlay.width !== width) overlay.width = width;
    if (overlay.height !== height) overlay.height = height;
    overlay.style.width = rect.width + "px";
    overlay.style.height = rect.height + "px";

    var ctx = overlay.getContext("2d");
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    var tileW = overlay.width / pos.mapWidth;
    var tileH = overlay.height / pos.mapHeight;
    var key = trailKey(pos.mapWidth, pos.mapHeight);
    var trail = (window.__fmjTrail && window.__fmjTrail[key]) || {};

    ctx.fillStyle = "rgba(66, 180, 255, 0.34)";
    Object.keys(trail).forEach(function (point) {
      var parts = point.split(",");
      var x = Number(parts[0]);
      var y = Number(parts[1]);
      ctx.fillRect(x * tileW, y * tileH, Math.max(2, tileW), Math.max(2, tileH));
    });

    var boxes = window.__fmjTreasureBoxes && window.__fmjTreasureBoxes.treasureBoxes;
    if (Array.isArray(boxes)) {
      boxes.forEach(function (box) {
        if (box.isCollected) return;
        ctx.fillStyle = box.isActive ? "rgba(255, 234, 70, 0.95)" : "rgba(71, 126, 255, 0.9)";
        ctx.strokeStyle = "rgba(0,0,0,0.65)";
        var bx = (box.x + 0.5) * tileW;
        var by = (box.y + 0.5) * tileH;
        var size = Math.max(5, Math.min(tileW, tileH) * 0.8);
        ctx.fillRect(bx - size / 2, by - size / 2, size, size);
        ctx.strokeRect(bx - size / 2, by - size / 2, size, size);
      });
    }

    ctx.fillStyle = "rgba(255, 58, 58, 0.96)";
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    var px = (pos.mapX + 0.5) * tileW;
    var py = (pos.mapY + 0.5) * tileH;
    var radius = Math.max(4, Math.min(9, Math.min(tileW, tileH) * 0.75));
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function getCheatCoreAndGame() {
    var core = window["fmj.core"] && window["fmj.core"].fmj;
    var game = window.fmjGame || (core && core.game);
    return { core: core, game: game };
  }

  function setCheatStatus(msg) {
    var status = document.getElementById("fmj-cheat-status");
    if (status) status.textContent = msg;
    var mobileStatus = document.getElementById("mobile-cheat-status");
    if (mobileStatus) {
      mobileStatus.textContent = msg;
      mobileStatus.classList.add("is-visible");
      if (mobileCheatStatusTimer) clearTimeout(mobileCheatStatusTimer);
      mobileCheatStatusTimer = setTimeout(function () {
        mobileStatus.classList.remove("is-visible");
      }, 2400);
    }
  }

  function cheatLevelUp3() {
    var ctx = getCheatCoreAndGame();
    var players = ctx.game && toListArray(ctx.game.playerList);
    if (!players || !players.length) {
      setCheatStatus("请先进入游戏或读取存档");
      return;
    }
    var summary = [];
    var upgraded = 0;
    for (var i = 0; i < players.length; i += 1) {
      var p = players[i];
      if (!p) continue;
      var curLv = p.level || 1;
      var chain = p.levelupChain;
      var maxLv = chain && typeof chain.maxLevel === "number" ? chain.maxLevel : 99;
      if (maxLv <= 0) {
        summary.push((p.name || ("角色" + (i + 1))) + " 无等级成长");
        continue;
      }
      var targetLv = Math.min(curLv + 3, maxLv);
      if (targetLv <= curLv) {
        summary.push((p.name || ("角色" + (i + 1))) + " 已满级(Lv." + curLv + ")");
        continue;
      }
      if (typeof p.levelUp_za3lpa$ === "function") {
        p.levelUp_za3lpa$(targetLv);
      } else {
        p.level = targetLv;
        p.hp = p.maxHP;
        p.mp = p.maxMP;
      }
      upgraded += 1;
      summary.push((p.name || ("角色" + (i + 1))) + " Lv." + curLv + "→" + p.level);
    }
    setCheatStatus(upgraded ? "升3级成功：" + summary.join(" / ") : summary.join(" / "));
  }

  function cheatAddMoney10000() {
    var ctx = getCheatCoreAndGame();
    var players = ctx.game && toListArray(ctx.game.playerList);
    if (!players || !players.length) {
      setCheatStatus("请先进入游戏或读取存档");
      return;
    }
    var PlayerClass = ctx.core && ctx.core.characters && ctx.core.characters.Player;
    var holder = (PlayerClass && PlayerClass.Companion && PlayerClass.Companion.sMoney !== undefined)
      ? PlayerClass.Companion
      : (PlayerClass && PlayerClass.sMoney !== undefined ? PlayerClass : null);
    if (!holder) {
      setCheatStatus("当前引擎暂不支持修改金钱");
      return;
    }
    var nextMoney = Math.min((holder.sMoney || 0) + 10000, 9999999);
    holder.sMoney = nextMoney;
    setCheatStatus("金钱 +10000（当前 " + nextMoney + "）");
  }

  function installCheatPanel() {
    if (!isMacDesktop || document.getElementById("fmj-cheat-panel")) return;
    var panel = document.createElement("aside");
    panel.id = "fmj-cheat-panel";
    panel.setAttribute("aria-hidden", "true");
    panel.innerHTML =
      '<div class="fmj-cheat-head">' +
      '<strong>金手指</strong>' +
      '<button type="button" id="fmj-cheat-close" title="关闭 (`)">x</button>' +
      '</div>' +
      '<div class="fmj-cheat-actions">' +
      '<button type="button" data-cheat="level-up-3">全员 +3 级</button>' +
      '<button type="button" data-cheat="add-money-10000">+10000 钱</button>' +
      '</div>' +
      '<div id="fmj-cheat-status">按 ` 键可随时隐藏</div>';
    document.body.appendChild(panel);

    document.getElementById("fmj-cheat-close").addEventListener("click", function (event) {
      toggleCheatPanel(false);
      if (event.target && event.target.blur) event.target.blur();
      document.body.focus();
    });

    panel.addEventListener("click", function (event) {
      var btn = event.target && event.target.closest ? event.target.closest("button[data-cheat]") : null;
      if (!btn) return;
      var action = btn.getAttribute("data-cheat");
      if (action === "level-up-3") cheatLevelUp3();
      if (action === "add-money-10000") cheatAddMoney10000();
      if (btn.blur) btn.blur();
      document.body.focus();
    });
  }

  function toggleCheatPanel(forceState) {
    if (!isMacDesktop) return;
    var panel = document.getElementById("fmj-cheat-panel");
    if (!panel) {
      installCheatPanel();
      panel = document.getElementById("fmj-cheat-panel");
    }
    if (!panel) return;
    var nextOpen = typeof forceState === "boolean" ? forceState : !panel.classList.contains("is-open");
    panel.classList.toggle("is-open", nextOpen);
    panel.setAttribute("aria-hidden", nextOpen ? "false" : "true");
    document.body.focus();
  }

  function installStyles() {
    if (document.getElementById("desktop-fixes-style")) return;

    var style = document.createElement("style");
    style.id = "desktop-fixes-style";
    style.textContent = [
      "@media (hover: hover) and (pointer: fine) and (min-width: 700px) {",
      "  body.landscape #zone,",
      "  body.landscape #direction_pad,",
      "  body.landscape #action_pad,",
      "  body.landscape #repeat_btn_container,",
      "  body.landscape #help_btn_container { display: none !important; pointer-events: none !important; }",
      "  body.landscape.desktop-show-touch #zone,",
      "  body.landscape.desktop-show-touch #direction_pad,",
      "  body.landscape.desktop-show-touch #action_pad,",
      "  body.landscape.desktop-show-touch #repeat_btn_container,",
      "  body.landscape.desktop-show-touch #help_btn_container { display: block !important; pointer-events: auto !important; }",
      "  body.landscape {",
      "    background:",
      "      linear-gradient(135deg, #18283a 0%, #10243a 46%, #1b2b2e 100%) !important;",
      "  }",
      "  body.landscape::after {",
      "    content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 0;",
      "    background-image: linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);",
      "    background-size: 48px 48px; opacity: 0.35;",
      "  }",
      "  #app.desktop-game-frame::after {",
      "    content: ''; position: absolute; inset: 0; pointer-events: none;",
      "    background: repeating-linear-gradient(0deg, rgba(0,0,0,0.08), rgba(0,0,0,0.08) 1px, transparent 1px, transparent 4px);",
      "    mix-blend-mode: multiply; opacity: 0.25; display: none;",
      "  }",
      "  body[data-fmj-theme='paper'] #app.desktop-game-frame::after,",
      "  body[data-fmj-theme='green'] #app.desktop-game-frame::after,",
      "  body[data-fmj-theme='amber'] #app.desktop-game-frame::after,",
      "  body[data-fmj-theme='contrast'] #app.desktop-game-frame::after { display: block; }",
      "  body[data-fmj-theme='classic'] #lcd { filter: none !important; }",
      "  body[data-fmj-theme='paper'] #lcd { filter: sepia(0.22) saturate(1.25) contrast(1.18) brightness(1.04) !important; }",
      "  body[data-fmj-theme='green'] #lcd { filter: sepia(1) hue-rotate(68deg) saturate(1.65) contrast(1.18) brightness(0.95) !important; }",
      "  body[data-fmj-theme='amber'] #lcd { filter: sepia(1) saturate(1.85) hue-rotate(-18deg) contrast(1.16) brightness(1.03) !important; }",
      "  body[data-fmj-theme='contrast'] #lcd { filter: grayscale(1) contrast(1.8) brightness(1.08) !important; }",
      "  #desktop-controls {",
      "    position: fixed; right: 14px; top: 14px; z-index: 20000;",
      "    display: flex; gap: 4px; padding: 5px;",
      "    background: rgba(12, 18, 24, 0.74); border: 1px solid rgba(222,236,241,0.28);",
      "    border-radius: 7px; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);",
      "    box-shadow: 0 8px 24px rgba(0,0,0,0.25);",
      "  }",
      "  #desktop-controls button, #fmj-visual-select {",
      "    min-width: 32px; height: 26px; border: 0; border-radius: 4px;",
      "    color: #eef4ff; background: rgba(255,255,255,0.14);",
      "    font: 13px/1 system-ui, -apple-system, BlinkMacSystemFont, sans-serif;",
      "    cursor: pointer;",
      "  }",
      "  #desktop-controls button:hover { background: rgba(255,255,255,0.28); }",
      "  #fmj-version-select, #fmj-visual-select {",
      "    height: 26px; max-width: 196px; border: 0; border-radius: 4px;",
      "    color: #eef4ff; background: rgba(255,255,255,0.14);",
      "    font: 13px/1 system-ui, -apple-system, BlinkMacSystemFont, sans-serif;",
      "    padding: 0 6px; outline: none;",
      "  }",
      "  #fmj-visual-select { max-width: 92px; }",
      "  #maze-assist {",
      "    position: fixed; left: 14px; top: 14px; width: 300px; max-height: calc(100vh - 28px);",
      "    z-index: 19000; display: none; padding: 8px;",
      "    background: rgba(12,18,24,.78); border: 1px solid rgba(222,236,241,.28);",
      "    border-radius: 8px; box-shadow: 0 14px 34px rgba(0,0,0,.32);",
      "    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);",
      "  }",
      "  body.maze-assist-on #maze-assist { display: block; }",
      "  .maze-head { display: flex; align-items: center; justify-content: space-between; color: #eef4ff; font: 13px/1.2 system-ui, sans-serif; margin-bottom: 6px; }",
      "  #maze-close { width: 24px; height: 22px; border: 0; border-radius: 4px; color: #eef4ff; background: rgba(255,255,255,.14); cursor: pointer; }",
      "  .maze-meta { color: rgba(238,244,247,.72); font: 12px/1.4 system-ui, sans-serif; margin-bottom: 6px; }",
      "  .maze-map-wrap { position: relative; overflow: auto; max-height: calc(100vh - 96px); border-radius: 5px; background: rgba(0,0,0,.28); }",
      "  #maze-map { display: block; width: 100%; height: auto; image-rendering: pixelated; }",
      "  #maze-overlay { position: absolute; left: 0; top: 0; pointer-events: none; }",
      "  #fmj-cheat-panel {",
      "    position: fixed; left: 14px; bottom: 14px; z-index: 20500; display: none; min-width: 224px;",
      "    padding: 8px 10px; color: #eef4ff; background: rgba(12,18,24,.86);",
      "    border: 1px solid rgba(222,236,241,.28); border-radius: 8px;",
      "    box-shadow: 0 12px 30px rgba(0,0,0,.38); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);",
      "    font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif;",
      "  }",
      "  #fmj-cheat-panel.is-open { display: block; }",
      "  .fmj-cheat-head { display: flex; align-items: center; justify-content: space-between; font-size: 13px; margin-bottom: 8px; }",
      "  #fmj-cheat-close { width: 22px; height: 22px; border: 0; border-radius: 4px; color: #eef4ff; background: rgba(255,255,255,.14); cursor: pointer; }",
      "  .fmj-cheat-actions { display: flex; gap: 6px; margin-bottom: 6px; }",
      "  .fmj-cheat-actions button { flex: 1; height: 28px; padding: 0 10px; border: 0; border-radius: 5px; color: #eef4ff; background: rgba(111,167,204,.28); font-size: 13px; cursor: pointer; }",
      "  .fmj-cheat-actions button:hover { background: rgba(111,167,204,.46); }",
      "  #fmj-cheat-status { font-size: 12px; color: rgba(238,244,255,.76); line-height: 1.35; max-width: 280px; }",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function installScale() {
    if (!isMacDesktop) return;

    var saved = parseFloat(localStorage.getItem("landscape_scale"));
    var initialized = localStorage.getItem("desktop_scale_initialized") === "true";
    if (!initialized || !saved || saved <= 1.1) {
      localStorage.setItem("desktop_scale_initialized", "true");
      autoFitScale();
    } else {
      setDesktopScale(saved);
    }

    window.addEventListener("resize", function () {
      if (document.body.classList.contains("landscape")) autoFitScale();
    });
  }

  function boot() {
    syncBuiltinTitle();
    installStyles();
    applyVisualTheme(getInitialVisualTheme());
    installKeyboard();
    installDirections();
    installControls();
    installMobileQuickControls();
    installMazeAssistPanel();
    installLazyMapRender();
    installCheatPanel();
    setTimeout(installScale, 250);
    setTimeout(installScale, 1000);
    window.addEventListener("load", function () {
      setTimeout(installScale, 250);
    });
    window.addEventListener("fullscreenchange", function () {
      setTimeout(autoFitScale, 250);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
