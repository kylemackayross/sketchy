// Shared helpers for the TV and the phone.
(function () {
  var HB = window.HB = {};
  HB.$ = function (id) { return document.getElementById(id); };
  HB.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  HB.rnd = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  HB.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  HB.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  HB.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  // player colours and answer colours
  HB.PCOL = ['#ff2e88', '#3a86ff', '#ff9f1c', '#8338ec', '#06d6a0', '#e63946', '#4cc9f0', '#b5838d'];
  HB.ACOL = ['#e63946', '#3a86ff', '#ffbe0b', '#2dc653'];
  HB.LET = ['A', 'B', 'C', 'D'];
  HB.cleanName = function (s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14); };
  var toastT = 0;
  HB.toast = function (msg) { var t = HB.$('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 3200); };
  HB.vibrate = function (p) { try { var ua = navigator.userActivation; if (ua && !ua.hasBeenActive) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  var lock = null;
  HB.wake = async function () { try { if (!lock && navigator.wakeLock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', function () { lock = null; }); } } catch (e) {} };
  document.addEventListener('visibilitychange', function () { if (HB.active) HB.wake(); });

  // Rex Royale, the host
  HB.HOST_SVG = '<svg class="hostsvg" viewBox="0 0 220 300" aria-label="Rex Royale, the show host">' +
    '<path d="M18 300C22 234 58 204 110 202C162 204 198 234 202 300Z" fill="#ff2e88"/>' +
    '<g fill="#ffd166"><circle cx="48" cy="262" r="3"/><circle cx="170" cy="250" r="3"/><circle cx="72" cy="286" r="2.5"/><circle cx="152" cy="284" r="2.5"/><circle cx="186" cy="278" r="2"/><circle cx="38" cy="286" r="2"/><circle cx="60" cy="240" r="2"/></g>' +
    '<path d="M86 204L110 262L134 204Z" fill="#fff"/>' +
    '<path d="M84 204L110 262L96 272L66 214ZM136 204L110 262L124 272L154 214Z" fill="#b8105f"/>' +
    '<rect x="96" y="176" width="28" height="28" fill="#e2a982"/>' +
    '<path d="M110 214L86 200L86 228ZM110 214L134 200L134 228Z" fill="#ffd166"/><circle cx="110" cy="214" r="6" fill="#f4a300"/>' +
    '<ellipse cx="58" cy="122" rx="10" ry="14" fill="#e2a982"/><ellipse cx="162" cy="122" rx="10" ry="14" fill="#e2a982"/>' +
    '<ellipse cx="110" cy="118" rx="52" ry="63" fill="#f2c29b"/>' +
    '<path d="M57 112C50 62 80 34 118 36C152 30 178 52 170 100C163 80 150 70 136 70C148 56 128 42 100 49C76 55 64 78 62 110Z" fill="#4a2414"/>' +
    '<path d="M88 50C108 8 164 10 182 42C164 30 140 32 126 46Z" fill="#4a2414"/>' +
    '<path d="M72 95Q86 83 100 93M120 93Q134 83 148 95" stroke="#3b1d10" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<g class="eyes"><ellipse cx="88" cy="112" rx="11" ry="12" fill="#fff"/><ellipse cx="132" cy="112" rx="11" ry="12" fill="#fff"/><circle cx="91" cy="114" r="5.5" fill="#1b1b1b"/><circle cx="135" cy="114" r="5.5" fill="#1b1b1b"/></g>' +
    '<path d="M110 118Q121 138 106 142" stroke="#c98d68" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<path d="M82 152Q110 138 138 152Q123 149 110 154Q97 149 82 152Z" fill="#4a2414"/>' +
    '<g class="m-closed"><path d="M86 159Q110 184 134 159Z" fill="#fff" stroke="#7a2b2b" stroke-width="3" stroke-linejoin="round"/></g>' +
    '<g class="m-open"><ellipse cx="110" cy="167" rx="18" ry="14" fill="#5b1616"/><rect x="95" y="157" width="30" height="6" rx="2" fill="#fff"/><ellipse cx="110" cy="175" rx="9" ry="5" fill="#ff6b6b"/></g>' +
    '<g transform="rotate(-18 176 210)"><rect x="170" y="176" width="12" height="72" rx="5" fill="#2b2b2b"/><circle cx="176" cy="172" r="15" fill="#9aa5a4"/><path d="M164 166h24M163 173h26M165 180h22" stroke="#6d7877" stroke-width="2"/></g>' +
    '<ellipse cx="190" cy="246" rx="17" ry="14" fill="#f2c29b"/>' +
    '</svg>';
})();
