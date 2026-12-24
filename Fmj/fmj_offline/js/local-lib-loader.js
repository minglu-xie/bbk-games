(function () {
  var base64 = localStorage.getItem("fmjMountedLibBase64");
  var hex = localStorage.getItem("fmjMountedLibHex");
  if (!base64 && !hex) {
    if (!window.currentOfficialFmjVersion && !window.currentCustomFmjVersion) {
      var chosen = (window.choiceLibName || "FMJ").toUpperCase();
      if (chosen !== "FMJ" && !(window.fmj && window.fmj.rom && window.fmj.rom[chosen + ".LIB"])) {
        window.choiceLibName = "FMJ";
        localStorage.removeItem("choiceLibName");
      } else {
        window.choiceLibName = chosen;
      }
    }
    return;
  }

  if (base64) {
    try {
      hex = base64ToHex(base64);
    } catch (error) {
      clearMountedData();
      return;
    }
  }

  if (!/^4C4942/i.test(hex || "") || hex.length % 2 !== 0) {
    clearMountedData();
    return;
  }

  function clearMountedData() {
    localStorage.removeItem("fmjMountedLibBase64");
    localStorage.removeItem("fmjMountedLibHex");
    localStorage.removeItem("fmjMountedLibName");
  }

  function base64ToHex(value) {
    var binary = window.atob(value);
    if (binary.length < 3 || binary.slice(0, 3) !== "LIB") {
      throw new Error("Invalid LIB header");
    }
    var table = [];
    for (var valueIndex = 0; valueIndex < 256; valueIndex += 1) {
      table[valueIndex] = (valueIndex + 256).toString(16).slice(1).toUpperCase();
    }
    var chunks = [];
    var chunkSize = 8192;
    for (var start = 0; start < binary.length; start += chunkSize) {
      var end = Math.min(start + chunkSize, binary.length);
      var chunk = new Array(end - start);
      for (var offset = start; offset < end; offset += 1) {
        chunk[offset - start] = table[binary.charCodeAt(offset)];
      }
      chunks.push(chunk.join(""));
    }
    return chunks.join("");
  }

  window.choiceLibName = "FMJ";
  fmj.rom["FMJ.LIB"] = hex;
  window.currentMountedFmjLib = {
    name: localStorage.getItem("fmjMountedLibName") || "本地 LIB",
    bytes: hex.length / 2
  };
  document.title = "伏魔记 - " + window.currentMountedFmjLib.name;
})();
