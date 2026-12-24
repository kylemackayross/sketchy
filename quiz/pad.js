// The phone: a buzzer with four coloured answer buttons. Also runs the home screen.
(function () {
  var $ = HB.$, esc = HB.esc;
  var relay = null, code = null, me = null, name = '', S = null, recvAt = 0, online = false, lastHtml = '', lastCap = '';
  var myAns = {}, myBuzz = {}, myWager = null, timerKey = '', timerMax = 1;
  var params = new URLSearchParams(location.search);

  function myId() {
    var id = HB.store.get('hb-id'); if (!id) { id = 'p' + HB.rnd(); HB.store.set('hb-id', id); }
    if (params.get('as')) id += '-' + params.get('as').replace(/[^a-z0-9]/gi, '').slice(0, 6); // ?as=2 = a second test player
    return id;
  }
  function send(o) { if (relay) relay.pub('a/' + me, o, false); }
  function hello() { if (relay) relay.pub('p/' + me, { n: name, at: Number(HB.store.get('hb-at')) || Date.now() }, true); }

  HB.startPad = function (c, n) {
    code = c; name = n; me = myId();
    HB.store.set('hb-name', n); HB.store.set('hb-room', c);
    if (HB.store.get('hb-atroom') !== c) { HB.store.set('hb-at', String(Date.now())); HB.store.set('hb-atroom', c); }
    document.body.className = 'padmode'; $('home').hidden = true; $('pad').hidden = false;
    HB.active = true; HB.wake();
    if (location.hash.slice(1) !== c) history.replaceState(null, '', location.pathname + location.search + '#' + c);
    $('pRoom').textContent = 'Room ' + c;
    relay = Relay(c, onMsg, function (on) { online = on; if (on) hello(); render(); });
    setInterval(function () { send({ k: 'hi' }); }, 5000);
    setInterval(tickTimer, 150);
    render();
  };

  function onMsg(path, o) {
    if (path !== 's' || !o) { if (path === 's' && !o) { S = null; render(); } return; }
    if (S && o.v < S.v && S.v - o.v < 30) return; // an older update arriving late
    var prev = S; S = o; recvAt = Date.now();
    var P = S.players && S.players[me];
    if (!P && online && S.phase === 'lobby') hello();
    if (S.buzzer === me && (!prev || prev.buzzer !== me)) HB.vibrate([90, 40, 90]);
    if (S.phase === 'reveal' && (!prev || prev.phase !== 'reveal')) { var d = S.results && S.results[me]; HB.vibrate(d > 0 ? [40, 30, 40] : d < 0 ? 250 : 15); }
    if (S.phase === 'wager' && (!prev || prev.phase !== 'wager')) myWager = null;
    render();
  }

  function msg(title, text, extra) { return '<div class="msg"><h2>' + esc(title) + '</h2>' + (text ? '<p>' + esc(text) + '</p>' : '') + (extra || '') + '</div>'; }
  function nm(id) { return S.players[id] ? S.players[id].n : 'Someone'; }
  function standings() { return Object.keys(S.players).sort(function (a, b) { return S.players[b].score - S.players[a].score || S.players[a].at - S.players[b].at; }); }
  function ord(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function place() { var r = standings(); return 'You’re ' + ord(r.indexOf(me) + 1) + ' of ' + r.length; }

  function pads(act, mine, open) {
    return '<div class="pads">' + S.q.ans.map(function (a, k) {
      var cls = HB.LET[k] + (mine != null && mine !== k ? ' dim' : '') + (mine === k ? ' pick' : '');
      return '<button type="button" class="' + cls + '" style="background:' + HB.ACOL[k] + '" data-a="' + act + '" data-c="' + k + '"' + (open ? '' : ' disabled') + '><b>' + HB.LET[k] + '</b>' + esc(a) + '</button>';
    }).join('') + '</div>';
  }
  function bar() { return '<div class="ptimer"><i id="pt"></i></div>'; }

  function render() {
    var P = S && S.players && S.players[me];
    $('pDot').style.background = P ? HB.PCOL[P.ci % 8] : '#7a8';
    $('pName').textContent = P ? P.n : name;
    $('pScore').textContent = P ? P.score : '';
    var h = '', cap = '', isCap = !!(S && S.captain === me);
    if (!S) h = msg('Finding the TV…', online ? 'Make sure the show is open on the TV with room code ' + code + '.' : 'Connecting…');
    else if (!P) h = Object.keys(S.players).length >= 8 ? msg('The show is full', '8 players max. Enjoy watching!') : msg('Joining…', 'Hang on a second.');
    else switch (S.phase) {
      case 'lobby':
        h = msg('You’re in!', isCap ? 'You’re the captain. Start the show once everyone has joined.' : 'Look at the TV. The captain will start the show soon.', '<p class="huge" style="color:' + HB.PCOL[P.ci % 8] + '">' + esc(P.n) + '</p>');
        if (isCap) cap = '<button class="btn y" type="button" data-a="start">Start the show</button><button class="btn ghost" type="button" data-a="len">' + (S.len === 'quick' ? 'Quick show (10 min)' : 'Full show (20 min)') + '</button>';
        break;
      case 'intro': h = msg('Get ready!', 'The show is starting. Eyes on the TV!'); break;
      case 'round': h = msg(S.round ? S.round.name : '', S.round ? S.round.desc : ''); break;
      case 'question': {
        var mine = myAns[S.q.id], open = S.open && mine == null;
        h = bar() + (!S.open && mine == null ? '<p class="capnote" style="font-size:16px;color:#fff">Listen to the question…</p>' : '') + pads('ans', mine, open) +
          (mine != null ? '<p class="capnote" style="font-size:16px;color:#fff">Locked in! Look at the TV.</p>' : '');
        break;
      }
      case 'buzz': {
        if (S.buzzer === me) {
          var mb = myBuzz[S.q.id];
          h = '<div class="msg" style="flex:0"><h2>You buzzed!</h2><p>Pick your answer, quick!</p></div>' + bar() + pads('bans', mb, mb == null);
        } else if (S.buzzer) h = msg(nm(S.buzzer) + ' buzzed in!', 'Fingers crossed they get it wrong…');
        else {
          var locked = S.locked.indexOf(me) >= 0;
          h = bar() + '<div class="buzzer"><button type="button" data-a="buzz"' + (S.open && !locked ? '' : ' disabled') + '>' + (locked ? 'Out' : 'Buzz') + '</button></div>' +
            '<p class="capnote" style="font-size:16px;color:#fff">' + (locked ? 'You got that one wrong. Wait for the next question.' : S.open ? 'Know it? Hit the button!' : 'Listen to the question…') + '</p>';
        }
        break;
      }
      case 'wager': {
        var base = Math.max(P.score, 200), opts = [[0, 'Play it safe'], [25, 'A little'], [50, 'Half'], [100, 'All in!']];
        h = '<div class="msg" style="flex:0"><h2>Place your bet</h2><p>Category: ' + esc(S.nextCat || '') + '</p></div>' + bar() +
          '<div class="pads">' + opts.map(function (o, k) {
            var amt = Math.round(base * o[0] / 100 / 10) * 10;
            return '<button type="button" class="' + HB.LET[k] + (myWager != null && myWager !== o[0] ? ' dim' : '') + (myWager === o[0] ? ' pick' : '') + '" style="background:' + HB.ACOL[k] + '" data-a="wager" data-p="' + o[0] + '"' + (S.open ? '' : ' disabled') + '><b>' + o[0] + '%</b>' + o[1] + '<br>' + amt + ' pts</button>';
          }).join('') + '</div>';
        break;
      }
      case 'reveal': {
        var d = S.results ? S.results[me] : 0, right = S.q ? S.q.ans[S.correct] : '';
        var title = d > 0 ? 'Correct! +' + d : d < 0 ? (S.q && S.q.kind === 'steal' && S.correct != null && myAns[S.q.id] === S.correct ? 'Robbed! ' + d : 'Ouch! ' + d) : 'No points';
        h = msg(title, 'The answer was ' + right, '<p class="huge" style="color:' + (d > 0 ? 'var(--D)' : d < 0 ? 'var(--A)' : '#fff') + '">' + P.score + '</p><p>' + esc(place()) + '</p>');
        break;
      }
      case 'scores': h = msg(place(), 'You have ' + P.score + ' points'); break;
      case 'final': {
        var w = (S.winner || []).indexOf(me) >= 0;
        h = msg(w ? 'You won!' : 'Game over', w ? 'Champion of Hot Button!' : place() + ' with ' + P.score + ' points', '<p class="huge">' + (w ? '🏆' : P.score) + '</p>');
        if (isCap) cap = '<button class="btn y" type="button" data-a="again">Play again</button>';
        break;
      }
    }
    if (isCap && S && ['intro', 'round', 'question', 'buzz', 'wager', 'reveal', 'scores'].indexOf(S.phase) >= 0) cap = '<p class="capnote">You’re the captain</p><button class="btn ghost" type="button" data-a="skip">Skip ahead</button>';
    if (h !== lastHtml) { lastHtml = h; $('padMain').innerHTML = h; }
    if (cap !== lastCap) { lastCap = cap; $('padCap').innerHTML = cap; }
    tickTimer();
  }
  function tickTimer() {
    var i = document.getElementById('pt'); if (!i || !S) return;
    var key = S.v && S.q ? S.q.id + S.phase + (S.buzzer || '') + (S.locked || []).length : S.phase;
    var left = Math.max(0, (S.remain || 0) - (Date.now() - recvAt));
    if (key !== timerKey) { timerKey = key; timerMax = Math.max(1, left); }
    if (left > timerMax) timerMax = left;
    i.style.width = (S.open || (S.phase === 'buzz' && S.buzzer) ? left / timerMax * 100 : 0) + '%';
  }

  $('pad').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b || !S) return;
    var a = b.dataset.a; HB.wake();
    if (a === 'ans' && S.q && myAns[S.q.id] == null && S.open) { myAns[S.q.id] = +b.dataset.c; send({ k: 'ans', q: S.q.id, c: +b.dataset.c }); HB.vibrate(30); render(); }
    else if (a === 'bans' && S.q && myBuzz[S.q.id] == null) { myBuzz[S.q.id] = +b.dataset.c; send({ k: 'bans', q: S.q.id, c: +b.dataset.c }); HB.vibrate(30); render(); }
    else if (a === 'buzz' && S.q && S.open) { send({ k: 'buzz', q: S.q.id }); HB.vibrate(70); b.disabled = true; }
    else if (a === 'wager' && S.open) { myWager = +b.dataset.p; send({ k: 'wager', p: myWager }); HB.vibrate(30); render(); }
    else if (a === 'start' || a === 'len' || a === 'skip' || a === 'again') { send({ k: a }); HB.vibrate(20); }
  });

  /* ---------- home screen ---------- */
  $('homeHost').innerHTML = HB.HOST_SVG;
  var savedName = HB.store.get('hb-name'); if (savedName) $('jname').value = savedName;
  $('jcode').addEventListener('input', function (e) { var v = cleanCode(e.target.value); if (e.target.value !== v) e.target.value = v; });
  $('joinForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = HB.cleanName($('jname').value), c = cleanCode($('jcode').value);
    if (!n) { HB.toast('Type your name first.'); $('jname').focus(); return; }
    if (c.length !== 4) { HB.toast('The room code is the 4 letters on the TV.'); $('jcode').focus(); return; }
    HB.startPad(c, n);
  });
  $('beTv').addEventListener('click', function () { HB.startTV(); });
  var hc = cleanCode(location.hash.slice(1));
  if (hc.length === 4) {
    $('jcode').value = hc;
    if (savedName && HB.store.get('hb-room') === hc && !params.get('as')) HB.startPad(hc, savedName);
    else (savedName ? $('jcode') : $('jname')).focus();
  }
  if (typeof mqtt === 'undefined') HB.toast('Couldn’t load the game. Check your connection and reload.');
})();
