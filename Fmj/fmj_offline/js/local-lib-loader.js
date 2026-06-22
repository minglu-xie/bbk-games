(function () {
  var hex = localStorage.getItem("fmjMountedLibHex");
  if (!hex) return;

  if (!/^4C4942/i.test(hex) || hex.length % 2 !== 0) {
    localStorage.removeItem("fmjMountedLibHex");
    localStorage.removeItem("fmjMountedLibName");
    return;
  }

  window.choiceLibName = "FMJ";
  fmj.rom["FMJ.LIB"] = hex;
  window.currentMountedFmjLib = {
    name: localStorage.getItem("fmjMountedLibName") || "本地 LIB",
    bytes: hex.length / 2
  };
  document.title = "伏魔记 - " + window.currentMountedFmjLib.name;
})();
