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
  HB.ACOL = ['#8f5bff', '#2f8cff', '#22c55e', '#ffc61a'];
  HB.ADARK = [false, false, true, true]; // dark text on the light keys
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

  // Vivi Velvet, the co-host: big golden hair, sparkly blue gown
  HB.CO_SVG = '<svg class="hostsvg" viewBox="0 0 220 300" aria-label="Vivi Velvet, the co-host">' +
    '<path d="M44 120C36 70 66 32 110 32C154 32 184 70 176 120C186 152 184 186 172 214C164 228 150 232 142 222C152 196 150 170 146 150L74 150C70 170 68 196 78 222C70 232 56 228 48 214C36 186 34 152 44 120Z" fill="#e3a93a"/>' +
    '<path d="M58 132C52 160 54 190 62 212M162 132C168 160 166 190 158 212" stroke="#c48a24" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<path d="M98 168H122V212L136 214L110 230L84 214L98 212Z" fill="#f6d3b8"/>' +
    '<path d="M24 300C26 250 52 224 84 214L110 230L136 214C168 224 194 250 196 300Z" fill="#2f55d4"/>' +
    '<path d="M84 214L110 230L136 214" stroke="#ffd166" stroke-width="4" fill="none" stroke-linejoin="round"/>' +
    '<g fill="#fff"><circle cx="58" cy="262" r="2.5"/><circle cx="152" cy="256" r="3"/><circle cx="102" cy="282" r="2.5"/><circle cx="176" cy="284" r="2"/><circle cx="128" cy="268" r="2"/><circle cx="44" cy="290" r="2"/><circle cx="84" cy="250" r="2"/><circle cx="140" cy="290" r="2"/><circle cx="114" cy="252" r="1.8"/></g>' +
    '<circle cx="110" cy="222" r="4.5" fill="#e8f6ff" stroke="#fff" stroke-width="1.5"/>' +
    '<ellipse cx="110" cy="120" rx="47" ry="57" fill="#f6d3b8"/>' +
    '<path d="M66 150C58 180 56 206 70 230C60 236 48 230 44 216C38 194 46 166 58 144Z" fill="#e3a93a"/><path d="M154 150C162 180 164 206 150 230C160 236 172 230 176 216C182 194 174 166 162 144Z" fill="#e3a93a"/>' +
    '<path d="M62 112C56 66 88 42 116 44C148 44 168 70 158 114C150 88 130 70 102 76C86 80 72 94 62 112Z" fill="#f2c14e"/>' +
    '<path d="M66 104C74 80 94 66 120 66M86 58C102 50 128 50 144 60" stroke="#ffe08a" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<path d="M150 62l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#fffbe6" stroke="#ffd166" stroke-width="1.5"/>' +
    '<path d="M76 96Q88 88 100 94M120 94Q132 88 144 96" stroke="#a8742a" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '<g class="eyes"><ellipse cx="88" cy="108" rx="14" ry="8" fill="#c084fc" opacity=".35"/><ellipse cx="132" cy="108" rx="14" ry="8" fill="#c084fc" opacity=".35"/>' +
    '<ellipse cx="88" cy="112" rx="10" ry="11" fill="#fff"/><ellipse cx="132" cy="112" rx="10" ry="11" fill="#fff"/><circle cx="90" cy="114" r="6" fill="#3a7bd5"/><circle cx="134" cy="114" r="6" fill="#3a7bd5"/><circle cx="90" cy="114" r="3" fill="#111"/><circle cx="134" cy="114" r="3" fill="#111"/><circle cx="92" cy="111" r="1.8" fill="#fff"/><circle cx="136" cy="111" r="1.8" fill="#fff"/>' +
    '<path d="M78 106l-7-5M81 102l-5-7M86 100l-2-7M142 106l7-5M139 102l5-7M134 100l2-7" stroke="#1b1b1b" stroke-width="2.5" stroke-linecap="round"/></g>' +
    '<path d="M110 120Q115 133 106 135" stroke="#d9a283" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="78" cy="137" rx="9" ry="5" fill="#ff7aa2" opacity=".35"/><ellipse cx="142" cy="137" rx="9" ry="5" fill="#ff7aa2" opacity=".35"/><circle cx="141" cy="150" r="1.8" fill="#6b4a3a"/>' +
    '<g class="m-closed"><path d="M92 152Q110 170 128 152Q110 158 92 152Z" fill="#d61f5b"/><path d="M92 152Q101 146 110 150Q119 146 128 152" stroke="#d61f5b" stroke-width="3.5" fill="none" stroke-linejoin="round"/></g>' +
    '<g class="m-open"><ellipse cx="110" cy="158" rx="14" ry="11" fill="#5b1616"/><rect x="100" y="149" width="20" height="5" rx="2" fill="#fff"/><path d="M95 155Q110 143 125 155" stroke="#d61f5b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M97 164Q110 174 123 164" stroke="#d61f5b" stroke-width="5" fill="none" stroke-linecap="round"/></g>' +
    '<g fill="#e8f6ff" stroke="#fff" stroke-width="1.2"><circle cx="66" cy="150" r="2.5"/><circle cx="66" cy="160" r="4.5"/><circle cx="154" cy="150" r="2.5"/><circle cx="154" cy="160" r="4.5"/></g>' +
    '<g transform="rotate(-10 40 240)"><rect x="16" y="196" width="40" height="54" rx="4" fill="#fff" stroke="#ffd166" stroke-width="3"/><rect x="26" y="192" width="40" height="54" rx="4" fill="#fffaf0" stroke="#ffd166" stroke-width="3"/><text x="46" y="226" font-family="Bungee,Arial Black,sans-serif" font-size="17" fill="#ff2e88" text-anchor="middle">10</text></g>' +
    '<ellipse cx="38" cy="250" rx="15" ry="12" fill="#f6d3b8"/>' +
    '</svg>';
})();
