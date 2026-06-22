(function () {
  window.FMJ_CUSTOM_LIB_VERSIONS = [];

  window.applyCustomFmjVersion = function () {
    var selected = localStorage.getItem("fmjCustomVersion") || "";
    var versions = window.FMJ_CUSTOM_LIB_VERSIONS || [];
    var version = versions.find(function (item) { return item.id === selected; });
    if (!version || !version.hex) return;
    window.choiceLibName = "FMJ";
    fmj.rom["FMJ.LIB"] = version.hex;
    window.currentCustomFmjVersion = version;
    document.title = "FMJ - " + version.name;
  };

  window.applyCustomFmjVersion();
})();
