/**
 * 重定向守卫
 * 检测是否需要跳转到主页，防止直接访问游戏页面
 */

(function() {
    'use strict';

    // 设置调试模式
    window.bayeDebugMode = window.location.href.match(/(localhost|debug=1)/);

    // The original app package required a temporary hash before direct entry.
    // A static GitHub Pages site must allow its launcher to open pc.html directly.
})();
