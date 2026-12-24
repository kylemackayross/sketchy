// The TV: runs the show, keeps the score, and talks.
(function () {
  var $ = HB.$, esc = HB.esc, pick = HB.pick;
  var relay = null, code = null, S = null, running = false, answers = {}, seen = {}, skipNow = false, buzzAns = null;
  var muted = HB.store.get('hb-muted') === '1', ends = 0, voice = null, revealMap = null, lastStage = '', qrSvg = '', qrFor = '';
  var STOP = { stop: true };

  var ROUNDS = {
    warm: { name: 'Warm Up', desc: 'Everyone answers. Every right answer scores 500.' },
    quick: { name: 'Quick Draw', desc: 'Fastest right answer scores 1000, then 750, 500 and 250.' },
    buzz: { name: 'Hot Button', desc: 'Slam the big red buzzer to answer first. Right: +750. Wrong: −250.' },
    melt: { name: 'Melting Points', desc: 'Points melt away every second. Answer right to bank what’s left.' },
    steal: { name: 'Pickpocket', desc: 'The fastest right answer steals 300 points from the leader.' },
    allin: { name: 'All In', desc: 'Bet some or all of your points on one final question.' }
  };
  var PLAN = {
    quick: [['warm', 3], ['quick', 3], ['buzz', 3], ['melt', 3], ['steal', 2], ['allin', 1]],
    full: [['warm', 4], ['quick', 4], ['buzz', 5], ['melt', 4], ['steal', 3], ['allin', 1]]
  };

  var L = {
    intro: ["Gooood evening, and welcome to Hot Button! The only quiz show filmed entirely in your living room! I'm your host, Rex Royale!",
      "Ladies and gentlemen, boys and girls, and whoever is hiding behind the couch, welcome to Hot Button! I'm Rex Royale, and yes, the hair is real.",
      "Welcome to Hot Button, where the questions are tricky, the buzzers are loud, and the host is devastatingly handsome. That's me. Rex Royale."],
    lobby: ["Grab your phones and join the show! Scan the code on the screen, or type in the room code.",
      "Come on in, the quizzing's lovely! Grab a phone and join the show."],
    join: ["Welcome, {n}! The crowd goes... mildly interested!", "{n} has entered the building! Somebody open a window.",
      "Here comes {n}! Looking sharp. Ish.", "{n} is here! Finally, a real contender. Probably.",
      "Say hello to {n}! Their mum says they're very clever.", "{n} joins the show! I've heard great things. Well, things.",
      "Ooh, it's {n}! Don't be nervous. Be very nervous."],
    round: {
      warm: ["Round one: Warm Up! Everyone answers, and every right answer is worth 500 points. Nice and gentle, like a bath. A quiz bath.",
        "Let's stretch those brain muscles with a Warm Up! Right answers score 500. No pressure. Some pressure."],
      quick: ["Quick Draw! The faster you answer correctly, the more you score. Hesitate, and you're toast. Lightly buttered toast.",
        "It's Quick Draw! Speed is everything. The first right answer gets a thousand. Slowpokes get crumbs."],
      buzz: ["It's the round this show is named after. Hot Button! Slam that big red buzzer to answer first. Right answer, 750. Wrong answer, minus 250, and my respect.",
        "Fingers on buzzers! It's the Hot Button round. Buzz first, answer fast. Get it wrong and the points go bye-bye."],
      melt: ["Melting Points! Every question starts at a thousand, and the points melt away every second. Answer before your points turn into a puddle!",
        "Is it getting hot in here? It's Melting Points! The longer you wait, the less you get."],
      steal: ["Pickpocket! Be the fastest right answer and you'll steal 300 points straight out of the leader's pocket. Totally legal. I checked.",
        "Hide your wallets! It's Pickpocket. The fastest correct answer robs the leader of 300 points."],
      allin: ["The final round. All In! Bet as much of your score as you dare on one last question. Fortune favours the brave. And the lucky. Mostly the lucky.",
        "This is it. The All In final! Place your bets on your phones. Win big or go home. Well, you are home. Win big or go to bed."]
    },
    next: ["Next question!", "Here it comes.", "Fingers ready.", "Ooh, I like this one.", "Concentrate now.", "Don't panic. Here we go."],
    allRight: ["Everyone got it! Was that too easy? Don't answer that.", "A full house! I'm so proud I could cry. I won't. But I could."],
    someRight: ["Lovely stuff from {names}!", "{names}, take a bow!", "Correct! Well done, {names}!", "Big brain energy from {names}!"],
    noneRight: ["Nobody? Not one of you? The answer was {a}. I'm going to need a minute.", "Zero correct! Impressive, in its own way. It was {a}.",
      "The answer was {a}. I'll pretend I didn't see that."],
    buzzIn: ["{n} buzzes in!", "It's {n}! Bold move!", "{n} on the buzzer!", "{n} slams the button!"],
    buzzRight: ["{n} nails it! 750 points!", "Correct! {n}, you absolute legend!", "Yes! {n} takes the points!"],
    buzzWrong: ["Oh no no no. That's minus 250 for {n}.", "Wrong! {n}, sit down. Metaphorically.", "Ouch! {n} loses 250. Anyone else?"],
    buzzNone: ["Nobody buzzed. The buzzer feels very lonely. It was {a}.", "Silence. Beautiful, awkward silence. The answer was {a}."],
    steal: ["{n} reaches into {v}'s pocket and pinches 300 points! Shameless!", "Daylight robbery! {n} steals 300 from {v}!"],
    melt: ["{n} banks {p} points before they melted!", "Speedy! {n} grabs {p} points."],
    wager: ["Place your bets on your phones! How confident are you feeling?", "Time to bet! Play it safe, or go all in?"],
    locked: ["Bets are locked! Here's your final question.", "No more bets! Here comes the final question."],
    leader: ["At the end of that round, {n} is in the lead with {p} points!", "{n} is on top with {p}. Everyone else, try harder!", "Look at {n} go! Leading with {p} points."],
    tie: ["It's neck and neck at the top! Nobody blink."],
    winner: ["And the winner of tonight's Hot Button is... {n}! Give them a round of applause! Or at least a biscuit!",
      "Our champion is {n}! Bow down! Or carry on with your evening, that's fine too."],
    winTie: ["We have a tie! {names} share the crown. How very festive."]
  };
  // Vivi Velvet, the co-host, and the two of them bickering
  var V = {
    intro: [
      [['rex', "Gooood evening, and welcome to Hot Button! The only quiz show filmed entirely in your living room! I'm your host, Rex Royale!"], ['vivi', "And I'm Vivi Velvet, the brains of the operation."], ['rex', "She's joking. Mostly."]],
      [['rex', "Ladies and gentlemen, boys and girls, it's Hot Button! I'm Rex Royale, and the hair is real."], ['vivi', "I'm Vivi Velvet, and I can confirm, the hair is not real."], ['rex', "Vivi! Not on air!"]],
      [['rex', "Welcome to Hot Button, where the questions are tricky and the host is devastatingly handsome."], ['vivi', "Thank you, Rex. I am, aren't I?"], ['rex', "I meant me."], ['vivi', "I know you did, darling."]],
      [['vivi', "Good evening, darlings! Welcome to Hot Button. I'm Vivi Velvet."], ['rex', "And I'm Rex Royale! The star of the show."], ['vivi', "He thinks the show is named after his jacket."]]
    ],
    lobby: ["Grab your phones, darlings! Scan the code on the screen to join the show.", "Come on in! Scan the code, type your name, and get ready to buzz."],
    join: ["Ooh, {n}! Love the name. Very quiz champion.", "Hello, {n}! Rex, be nice to this one.", "{n} is here! Now it's a party.", "Welcome, {n}, darling. Don't let Rex distract you."],
    round: {
      warm: [[['vivi', "Don't worry, everyone. Rex wrote these ones himself, so they're very easy."], ['rex', "Hey!"]], [['vivi', "Nice and gentle to start. Like Rex's singing voice."]]],
      quick: [[['vivi', "Speed is everything in this round. Unlike Rex getting ready in the morning."], ['rex', "Perfection takes time, Vivi."]], [['vivi', "Fast fingers, darlings! The slowpokes get crumbs."]]],
      buzz: [[['vivi', "Ooh, I love this round. The buzzers are so loud."], ['rex', "And so are the wrong answers."]], [['vivi', "Only buzz if you know it, darlings. Rex never does."], ['rex', "I'm the host! I don't need to buzz!"]]],
      melt: [[['vivi', "The points melt, just like Rex's ice cream on the beach."], ['rex', "That was one time, Vivi."]], [['vivi', "Tick tock, darlings. The points won't wait for you."]]],
      steal: [[['vivi', "Rex, keep a hand on your wallet."], ['rex', "I don't have a wallet. I have a sequinned pouch."]], [['vivi', "Being the leader is lovely. Until someone pinches your points."]]],
      allin: [[['vivi', "This is where legends are made, darlings."], ['rex', "Or lost. Mostly lost."]], [['vivi', "Bet big, darlings! Fortune favours the fabulous."]]]
    },
    noneRight: ["Rex, I think we broke them.", "Don't worry, darlings. I didn't know that one either. I did. But still.", "Oh dear. Shall we pretend that never happened?"],
    allRight: ["Too easy! Rex, were you reading from the kids' cards again?", "Everyone got it! I'm so proud, I might cry. Waterproof mascara, darlings."],
    someRight: ["Ooh, look at {names} go!", "{names}, you clever things!", "Brains AND good looks. Well done, {names}."],
    buzzWrong: ["Oof. That's going to sting.", "Bless. Brave, but wrong.", "Rex, that was your answer too, wasn't it?"],
    steal: ["Rex, I told you to hold on to your wallet!", "Cheeky! I love it."],
    scores: ["Let's check the scoreboard, darlings! {n} is out in front with {p} points.", "Here are the scores! {n} leads the pack with {p} points.", "Ooh, {n} is on top with {p} points. Everyone else, chin up!"],
    scoresTie: ["It's neck and neck at the top, darlings! Nobody blink."],
    scoresQuip: [[['rex', "And remember, it's not about winning."], ['vivi', "Rex, it's a quiz show. It's entirely about winning."]], [['rex', "Plenty of points still up for grabs!"]], [['rex', "Anything can happen on Hot Button!"], ['vivi', "Except Rex getting a haircut."]]],
    winner: [
      [['rex', "And the winner of tonight's Hot Button is..."], ['vivi', "{n}! Congratulations, darling! You're a Hot Button champion!"], ['rex', "Cue the confetti!"]],
      [['vivi', "Drum roll please, Rex."], ['rex', "Brrrrrrrr..."], ['vivi', "Our champion is {n}! Take a bow, darling!"]]
    ],
    winTie: [[['rex', "We have a tie!"], ['vivi', "{names} share the crown, darlings. How very festive!"]]],
    bye: [[['rex', "That's all for tonight's Hot Button! I've been Rex Royale."], ['vivi', "And I've been fabulous. Goodnight, darlings!"]]]
  };
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }

  /* ---------- sound ---------- */
  var ac = null;
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f, dur, type, vol, when, slide) {
    var a = audio(); if (!a || muted) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var sfx = {
    join: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.2, i * 0.08); }); },
    lock: function () { tone(880, 0.08, 'square', 0.07); },
    buzz: function (i) { tone(220 + i * 40, 0.5, 'sawtooth', 0.25, 0, 110 + i * 20); },
    right: function () { tone(784, 0.14, 'triangle', 0.25); tone(1047, 0.35, 'triangle', 0.25, 0.12); },
    wrong: function () { tone(196, 0.25, 'square', 0.15); tone(147, 0.45, 'square', 0.15, 0.2); },
    tick: function () { tone(1200, 0.04, 'square', 0.05); },
    fanfare: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i === 5 ? 0.7 : 0.16, 'triangle', 0.22, i * 0.13); }); },
    whoosh: function () { tone(300, 0.5, 'sawtooth', 0.07, 0, 1200); },
    applause: function (secs) {
      var a = audio(); if (!a || muted) return;
      secs = secs || 2.5;
      var key = 'ap' + secs, buf = clapCache[key];
      if (!buf) {
        var n = Math.floor(a.sampleRate * secs); buf = a.createBuffer(1, n, a.sampleRate); var d = buf.getChannelData(0), len = Math.floor(a.sampleRate * .05);
        for (var c = 0, claps = Math.floor(secs * 70); c < claps; c++) { var st = Math.floor(Math.random() * (n - len)), amp = .3 + Math.random() * .7; for (var k = 0; k < len; k++) d[st + k] += (Math.random() * 2 - 1) * amp * Math.exp(-k / (a.sampleRate * .006)); }
        for (var i = 0; i < n; i++) { var f = i / n; d[i] *= Math.min(1, f * 6) * Math.min(1, (1 - f) * 2.2) * .22; }
        clapCache[key] = buf;
      }
      var src = a.createBufferSource(); src.buffer = buf;
      var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = .6;
      src.connect(bp); bp.connect(a.destination); src.start();
    }
  };
  var clapCache = {};

  /* ---------- Rex and Vivi's voices ---------- */
  var voices = { rex: null, vivi: null };
  var FEM = /female|zira|hazel|susan|samantha|karen|moira|tessa|serena|libby|sonia|maisie|natasha|aria|jenny|michelle|kate|fiona|victoria|allison|ava|emma|olivia|catherine|martha|leah|clara|sara|nancy|jane/i;
  var MALE = /\b(male|daniel|david|george|guy|ryan|arthur|fred|james|thomas|mark|aaron|rishi|oliver|william|brian|eric|tom|andrew|christopher|davis|roger|steffan|connor|liam|tony|jason|alfie|elliot|ethan|noah)\b/i;
  // best voice first: natural/neural voices, then Google's, with a showbiz British or Aussie accent if there is one
  function rank(v, fem) {
    var n = v.name, s = 0;
    if (/natural|neural|online|premium|enhanced/i.test(n)) s += 50;
    if (/google/i.test(n)) s += 20;
    if (/GB|AU|ZA|IE|NZ/i.test(v.lang)) s += 8;
    var isF = FEM.test(n), isM = MALE.test(n) && !/female/i.test(n);
    if (fem ? isF : isM) s += 30; if (fem ? isM : isF) s -= 40;
    return s;
  }
  function pickVoice() {
    var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    var en = vs.filter(function (v) { return /^en/i.test(v.lang); });
    if (!en.length) { voices.rex = voices.vivi = null; return; }
    function best(fem, not) { return en.filter(function (v) { return v !== not; }).sort(function (a, b) { return rank(b, fem) - rank(a, fem); })[0] || null; }
    voices.rex = best(false); voices.vivi = best(true, voices.rex) || voices.rex;
  }
  function natural(v) { return v && /natural|neural|online|premium|enhanced/i.test(v.name); }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  var talkIv = null;
  function mouth(who, on, text, rate) {
    clearInterval(talkIv);
    ['tvHost', 'tvCo'].forEach(function (id) { var e = document.querySelector('#' + id + ' .hostsvg'); if (e) e.classList.remove('open'); });
    var h = document.querySelector((who === 'vivi' ? '#tvCo' : '#tvHost') + ' .hostsvg');
    if (on && h) talkIv = setInterval(function () { h.classList.toggle('open'); }, 130);
    if (HB.studio) { if (on) HB.studio.speak(who, text, rate); else HB.studio.hush(who); }
  }
  function say(text, who) {
    who = who === 'vivi' ? 'vivi' : 'rex';
    $('bubble').textContent = who === 'rex' ? text : '';
    $('bubble2').textContent = who === 'vivi' ? text : '';
    return new Promise(function (res) {
      var est = Math.min(9000, 900 + text.length * 62), done = false, sk, spoke = false, minEnd = Date.now() + Math.min(6000, 700 + text.length * 42);
      var v = voices[who], rate = who === 'rex' ? 1.07 : 1.08;
      // keep the line up long enough to read, even if the voice finishes early or isn't there
      function fin() {
        if (done) return;
        var w = minEnd - Date.now();
        if (w > 60 && !skipNow) { if (spoke) mouth(who, false); setTimeout(fin, w); minEnd = 0; return; }
        done = true; mouth(who, false); clearInterval(sk); res();
      }
      sk = setInterval(function () { if (skipNow) { skipNow = false; minEnd = 0; try { speechSynthesis.cancel(); } catch (e) {} fin(); } }, 100);
      mouth(who, true, text, rate);
      if (!muted && v && window.speechSynthesis && window.SpeechSynthesisUtterance) {
        try {
          speechSynthesis.cancel();
          var u = new SpeechSynthesisUtterance(text);
          u.voice = v; u.lang = v.lang; u.rate = rate;
          // neural voices sound best near their natural pitch; robotic ones get pushed further apart
          u.pitch = who === 'rex' ? (natural(v) ? .92 : .8) : (voices.vivi === voices.rex ? 1.45 : natural(v) ? 1.05 : 1.15);
          u.onstart = function () { spoke = true; if (HB.studio) HB.studio.speak(who, text, rate); };
          u.onboundary = function (e) { if (HB.studio && e.name !== 'sentence') HB.studio.boundary(who, e.charIndex); };
          u.onend = fin; u.onerror = fin;
          speechSynthesis.speak(u);
          setTimeout(fin, est + 5000);
        } catch (e) { setTimeout(fin, est); }
      } else setTimeout(fin, est);
    });
  }
  // a bit of back-and-forth: a string is Rex; [[who, text], ...] is a conversation
  async function talk(seq, o) {
    if (typeof seq === 'string') seq = [['rex', seq]];
    for (var i = 0; i < seq.length; i++) {
      await say(fill(seq[i][1], o || {}), seq[i][0]);
      if (!running && S.phase !== 'lobby' && S.phase !== 'final') return;
    }
  }
  function chance(p) { return Math.random() < p; }

  /* ---------- waiting ---------- */
  function timerBar(f) { var i = $('timer').firstElementChild; if (i) i.style.width = Math.max(0, Math.min(1, f)) * 100 + '%'; }
  function until(cond, ms, showTimer) {
    ends = Date.now() + ms;
    var total = ms, lastSec = null;
    return new Promise(function (res) {
      var iv = setInterval(function () {
        var left = ends - Date.now();
        if (showTimer) { timerBar(left / total); var s = Math.ceil(left / 1000); if (s <= 5 && s > 0 && s !== lastSec) { lastSec = s; sfx.tick(); } }
        if (cond() || left <= 0 || skipNow || !running) { skipNow = false; clearInterval(iv); if (showTimer) timerBar(0); res(); }
      }, 100);
    });
  }
  function sleep(ms) { return until(function () { return false; }, ms, false); }
  async function chk(p) { await p; if (!running) throw STOP; }

  /* ---------- state ---------- */
  function fresh() { return { v: 0, phase: 'lobby', len: 'quick', captain: null, players: {}, round: null, q: null, open: false, answered: [], correct: null, buzzer: null, locked: [], results: {}, winner: null, melt: null, wagers: null, nextCat: null }; }
  var pubT = 0;
  function pub() {
    render();
    if (pubT) return;
    pubT = setTimeout(function () {
      pubT = 0; S.v = (S.v || 0) + 1; S.remain = Math.max(0, ends - Date.now());
      if (relay) relay.pub('s', S, true);
      HB.store.set('hb-tv', JSON.stringify({ t: Date.now(), code: code, S: S }));
    }, 40);
  }
  function nm(id) { return S.players[id] ? S.players[id].n : 'Someone'; }
  function names(ids) { var n = ids.map(nm); return n.length < 2 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }
  function pcol(id) { return S.players[id] ? HB.PCOL[S.players[id].ci % 8] : '#888'; }
  function active() { return Object.keys(S.players).filter(function (id) { return !S.players[id].away; }); }
  function standings() { return Object.keys(S.players).sort(function (a, b) { return S.players[b].score - S.players[a].score || S.players[a].at - S.players[b].at; }); }
  function fixCaptain() {
    if (S.captain && S.players[S.captain]) return;
    var ids = Object.keys(S.players).sort(function (a, b) { return S.players[a].at - S.players[b].at; });
    S.captain = ids[0] || null;
  }
  function apply(res) { Object.keys(res).forEach(function (id) { if (S.players[id]) S.players[id].score += res[id]; }); }
  function usedList() { try { return JSON.parse(HB.store.get('hb-used') || '[]'); } catch (e) { return []; } }
  function nextQ() {
    var used = usedList(), pool = QUESTIONS.filter(function (q) { return used.indexOf(q[1]) < 0; });
    if (pool.length < 5) { used = []; pool = QUESTIONS.slice(); }
    var q = pick(pool); used.push(q[1]); HB.store.set('hb-used', JSON.stringify(used.slice(-140))); return q;
  }

  /* ---------- messages from phones ---------- */
  function onMsg(path, o) {
    var i = path.indexOf('/'); if (i < 0) return;
    var kind = path.slice(0, i), id = path.slice(i + 1); if (!id) return;
    if (kind === 'p') {
      if (!o) { if (S.players[id] && !running) { delete S.players[id]; fixCaptain(); pub(); } return; }
      var n = HB.cleanName(o.n); if (!n) return;
      seen[id] = Date.now();
      var P = S.players[id];
      if (!P) {
        var ids = Object.keys(S.players); if (ids.length >= 8) return;
        var usedC = ids.map(function (k) { return S.players[k].ci; }), ci = 0; while (usedC.indexOf(ci) >= 0) ci++;
        S.players[id] = { n: n, ci: ci, score: 0, at: o.at || Date.now() };
        fixCaptain(); sfx.join(); if (!running) { if (chance(0.45)) say(fill(pick(V.join), { n: n }), 'vivi'); else say(fill(pick(L.join), { n: n })); } pub();
      } else { var ch = false; if (P.n !== n) { P.n = n; ch = true; } if (P.away) { P.away = false; ch = true; } if (ch) pub(); }
      return;
    }
    if (kind === 'a' && o && S.players[id]) {
      seen[id] = Date.now();
      if (S.players[id].away) { S.players[id].away = false; pub(); }
      act(id, o);
    }
  }
  function act(id, o) {
    var q = S.q;
    switch (o.k) {
      case 'start': if (id === S.captain && S.phase === 'lobby') startShow(); break;
      case 'len': if (id === S.captain && S.phase === 'lobby') { S.len = S.len === 'quick' ? 'full' : 'quick'; pub(); } break;
      case 'skip': if (id === S.captain && running) skipNow = true; break;
      case 'again': if (id === S.captain && S.phase === 'final') toLobby(); break;
      case 'ans':
        if (S.phase === 'question' && S.open && q && o.q === q.id && !answers[id] && o.c >= 0 && o.c < 4) {
          answers[id] = { c: o.c | 0, t: Date.now() }; S.answered.push(id); sfx.lock(); pub();
        } break;
      case 'buzz': if (S.phase === 'buzz' && S.open && q && o.q === q.id && !S.buzzer && S.locked.indexOf(id) < 0) { S.buzzer = id; S.open = false; pub(); } break;
      case 'bans': if (S.phase === 'buzz' && S.buzzer === id && q && o.q === q.id && buzzAns === null && o.c >= 0 && o.c < 4) buzzAns = o.c | 0; break;
      case 'wager':
        if (S.phase === 'wager' && S.open && [0, 25, 50, 100].indexOf(o.p) >= 0) {
          S.wagers[id] = o.p; if (S.answered.indexOf(id) < 0) S.answered.push(id); sfx.lock(); pub();
        } break;
    }
  }
  function checkAway() {
    var ch = false, now = Date.now();
    Object.keys(S.players).forEach(function (id) { var away = now - (seen[id] || 0) > 20000; if (!!S.players[id].away !== away) { S.players[id].away = away; ch = true; } });
    if (ch) pub();
  }

  /* ---------- the show ---------- */
  async function startShow() {
    if (running) return;
    if (!Object.keys(S.players).length) { HB.toast('Wait for at least one player to join.'); return; }
    running = true; audio();
    Object.keys(S.players).forEach(function (id) { S.players[id].score = 0; });
    S.winner = null; S.q = null; S.round = null; S.phase = 'intro'; pub(); sfx.fanfare(); sfx.applause(3.5);
    try {
      await chk(talk(pick(V.intro)));
      var plan = PLAN[S.len] || PLAN.quick;
      for (var r = 0; r < plan.length; r++) await runRound(plan[r][0], plan[r][1], r, plan.length);
      await finale();
    } catch (e) { if (e !== STOP) console.error(e); }
    running = false;
  }
  async function runRound(kind, count, r, of) {
    S.phase = 'round'; S.round = { k: kind, name: ROUNDS[kind].name, desc: ROUNDS[kind].desc, i: r + 1, of: of }; S.q = null; S.results = {}; pub(); sfx.whoosh();
    await chk(say(pick(L.round[kind])));
    if (chance(0.7)) await chk(talk(pick(V.round[kind])));
    await chk(sleep(500));
    var pre = null;
    if (kind === 'allin') { pre = nextQ(); await wagerPhase(pre); }
    for (var i = 0; i < count; i++) await askQ(kind, i, count, pre);
    if (kind !== 'allin') await scoresPhase();
  }
  function stake(id) { var p = S.wagers && S.wagers[id] != null ? S.wagers[id] : 25; return Math.round(Math.max(S.players[id].score, 200) * p / 100 / 10) * 10; }
  async function wagerPhase(q) {
    S.phase = 'wager'; S.wagers = {}; S.answered = []; S.nextCat = q[0]; S.open = true;
    var p = until(function () { var a = active(); return a.length > 0 && a.every(function (id) { return S.wagers[id] != null; }); }, 20000, true);
    pub(); say(pick(L.wager));
    await chk(p);
    S.open = false; ends = 0;
    Object.keys(S.players).forEach(function (id) { if (S.wagers[id] == null) S.wagers[id] = 25; });
    pub();
    await chk(say(pick(L.locked)));
  }
  async function askQ(kind, i, count, pre) {
    var q = pre || nextQ(), order = HB.shuffle([0, 1, 2, 3]), ans = order.map(function (k) { return q[2 + k]; }), right = order.indexOf(0);
    answers = {}; buzzAns = null; revealMap = null;
    S.phase = kind === 'buzz' ? 'buzz' : 'question';
    S.q = { id: HB.rnd(), cat: q[0], text: q[1], ans: ans, i: i + 1, of: count, kind: kind };
    S.open = false; S.answered = []; S.correct = null; S.results = {}; S.buzzer = null; S.locked = []; S.melt = null; ends = 0; pub();
    await chk(say((i === 0 ? '' : pick(L.next) + ' ') + q[1]));
    if (kind === 'buzz') return buzzQ(right);
    var T = kind === 'warm' || kind === 'allin' ? 20000 : 15000, openAt = Date.now(), meltIv = null;
    S.open = true; if (kind === 'melt') S.melt = 1000;
    var p = until(function () { var a = active(); return a.length > 0 && a.every(function (id) { return answers[id]; }); }, T, true);
    pub();
    if (kind === 'melt') meltIv = setInterval(function () { S.melt = Math.max(100, Math.round(1000 * (1 - (Date.now() - openAt) / T) / 10) * 10); var m = $('melt'); if (m) m.textContent = S.melt; }, 150);
    try { await chk(p); } finally { clearInterval(meltIv); }
    S.open = false; ends = 0;
    var rightIds = Object.keys(answers).filter(function (id) { return answers[id].c === right; }).sort(function (a, b) { return answers[a].t - answers[b].t; });
    var res = {}, line = '';
    if (kind === 'warm') rightIds.forEach(function (id) { res[id] = 500; });
    else if (kind === 'quick') rightIds.forEach(function (id, k) { res[id] = Math.max(250, 1000 - 250 * k); });
    else if (kind === 'melt') rightIds.forEach(function (id) { res[id] = Math.max(100, Math.round(1000 * (1 - (answers[id].t - openAt) / T) / 10) * 10); });
    else if (kind === 'steal' && rightIds.length) {
      var thief = rightIds[0], victim = standings().filter(function (id) { return id !== thief; })[0];
      res[thief] = 300; if (victim) { res[victim] = -300; line = fill(pick(L.steal), { n: nm(thief), v: nm(victim) }); }
      rightIds.slice(1).forEach(function (id) { res[id] = (res[id] || 0) + 100; });
    } else if (kind === 'allin') Object.keys(S.players).forEach(function (id) { var st = stake(id); if (st) res[id] = answers[id] && answers[id].c === right ? st : -st; });
    apply(res); revealMap = answers;
    S.correct = right; S.phase = 'reveal'; S.results = res; pub();
    if (rightIds.length) { sfx.right(); sfx.applause(rightIds.length >= active().length ? 3 : 2); } else sfx.wrong();
    if (HB.studio) HB.studio.react(rightIds, Object.keys(S.players));
    var a = ans[right], act = active();
    if (!rightIds.length) line = fill(pick(L.noneRight), { a: a });
    else if (kind === 'melt') line = fill(pick(L.melt), { n: nm(rightIds[0]), p: res[rightIds[0]] });
    else if (line) { /* pickpocket line */ }
    else if (kind !== 'allin' && act.length > 1 && rightIds.length >= act.length) line = pick(L.allRight);
    else line = fill(pick(L.someRight), { names: names(rightIds) });
    await chk(say(line));
    if (kind !== 'allin' && chance(0.3)) {
      var vq = !rightIds.length ? pick(V.noneRight) : kind === 'steal' ? pick(V.steal) : (act.length > 1 && rightIds.length >= act.length) ? pick(V.allRight) : fill(pick(V.someRight), { names: names(rightIds) });
      await chk(say(vq, 'vivi'));
    }
    await chk(sleep(1500));
  }
  async function buzzQ(right) {
    var left = 15000, winner = null, res = {};
    while (true) {
      S.buzzer = null; S.open = true;
      var p = until(function () { var a = active(); return !!S.buzzer || (a.length > 0 && a.every(function (id) { return S.locked.indexOf(id) >= 0; })); }, left, true);
      pub();
      var t0 = Date.now(); await chk(p); left -= Date.now() - t0;
      if (!S.buzzer) break;
      var b = S.buzzer; S.open = false; buzzAns = null; sfx.buzz(S.players[b] ? S.players[b].ci : 0);
      var p2 = until(function () { return buzzAns !== null; }, 8000, true);
      pub(); say(fill(pick(L.buzzIn), { n: nm(b) }));
      await chk(p2);
      if (buzzAns === right) { winner = b; break; }
      res[b] = (res[b] || 0) - 250; apply((function () { var o = {}; o[b] = -250; return o; })());
      S.locked.push(b); S.buzzer = null; sfx.wrong(); if (HB.studio) HB.studio.react([], [b]); pub();
      await chk(say(fill(pick(L.buzzWrong), { n: nm(b) })));
      if (chance(0.35)) await chk(say(pick(V.buzzWrong), 'vivi'));
      var a = active();
      if (a.every(function (id) { return S.locked.indexOf(id) >= 0; }) || left <= 0) break;
      left = Math.max(left, 6000);
    }
    S.open = false; ends = 0;
    if (winner) { res[winner] = (res[winner] || 0) + 750; S.players[winner].score += 750; }
    S.buzzer = winner; S.correct = right; S.phase = 'reveal'; S.results = res; pub();
    if (winner) { sfx.right(); sfx.applause(2); if (HB.studio) HB.studio.react([winner], []); } else sfx.wrong();
    await chk(say(winner ? fill(pick(L.buzzRight), { n: nm(winner) }) : fill(pick(L.buzzNone), { a: S.q.ans[right] })));
    await chk(sleep(1800));
  }
  async function scoresPhase() {
    S.phase = 'scores'; S.q = null; pub();
    var r = standings(), top = S.players[r[0]];
    var line = r.length > 1 && S.players[r[1]].score === top.score ? pick(V.scoresTie) : fill(pick(V.scores), { n: top.n, p: top.score });
    await chk(say(line, 'vivi'));
    if (chance(0.5)) await chk(talk(pick(V.scoresQuip)));
    await chk(sleep(2000));
  }
  async function finale() {
    var r = standings(), best = S.players[r[0]].score;
    var wins = r.filter(function (id) { return S.players[id].score === best; });
    S.phase = 'final'; S.winner = wins; S.q = null; pub(); sfx.fanfare(); sfx.applause(5); if (!HB.studio) confetti();
    await talk(wins.length > 1 ? pick(V.winTie) : pick(V.winner), { n: nm(wins[0]), names: names(wins) });
    await sleep(1200);
    await talk(pick(V.bye));
  }
  function toLobby() {
    running = false; skipNow = false; try { speechSynthesis.cancel(); } catch (e) {}
    Object.keys(S.players).forEach(function (id) { S.players[id].score = 0; });
    S.phase = 'lobby'; S.q = null; S.round = null; S.open = false; S.buzzer = null; S.winner = null; ends = 0; timerBar(0); pub();
    lobbyLine();
  }
  function lobbyLine() { if (chance(0.5)) say(pick(V.lobby), 'vivi'); else say(pick(L.lobby)); }

  /* ---------- drawing the TV ---------- */
  function render() {
    if (!S) return;
    $('tvCode').textContent = code;
    $('tvRound').textContent = S.round && ['round', 'question', 'buzz', 'reveal', 'wager', 'scores'].indexOf(S.phase) >= 0 ? S.round.name + ' · round ' + S.round.i + ' of ' + S.round.of : '';
    $('mute').textContent = muted ? 'Sound: off' : 'Sound: on';
    $('view3d').textContent = HB.store.get('hb-3d') === '0' ? '3D: off' : '3D: on';
    renderStage(); renderPods();
    if (HB.studio) try { HB.studio.update(S); } catch (e) { console.error(e); }
  }
  function joinUrl() { return location.origin + location.pathname.replace(/index\.html$/, '') + '#' + code; }
  function qr() {
    if (qrFor === code) return qrSvg;
    try { var g = qrcode(0, 'M'); g.addData(joinUrl()); g.make(); qrSvg = g.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); qrFor = code; } catch (e) { qrSvg = ''; }
    return qrSvg;
  }
  function pickers(k) {
    if (!revealMap) return '';
    return Object.keys(revealMap).filter(function (id) { return revealMap[id].c === k; }).map(function (id) { return '<i style="background:' + pcol(id) + '"></i>'; }).join('');
  }
  function renderStage() {
    var h = '', n = Object.keys(S.players).length;
    if (S.phase === 'lobby') {
      var cap = S.captain && S.players[S.captain];
      h = '<div class="joinbox"><div class="qr">' + qr() + '</div><div><p class="sub" style="margin:0">Join on your phone: scan the code, or go to</p>' +
        '<p style="font-weight:900;font-size:1.8vw;color:var(--sun);margin:.3vw 0 1vw">' + esc(location.host + location.pathname.replace(/index\.html$/, '')) + '</p>' +
        '<p class="sub" style="margin:0">and enter room code</p><div class="codebig">' + esc(code) + '</div></div></div>' +
        '<p class="sub" style="margin-top:1.6vw">' + (n ? (cap ? esc(cap.n) + ' is the captain and can start the show from their phone.' : '') : 'Waiting for players to join…') + '</p>' +
        '<div class="tvbtns"><button class="btn y" type="button" data-tv="start"' + (n ? '' : ' disabled') + '>Start the show</button>' +
        '<button class="btn ghost" type="button" data-tv="len">Length: ' + (S.len === 'quick' ? 'quick (about 10 min)' : 'full (about 20 min)') + '</button>' +
        '<button class="btn ghost" type="button" data-tv="new">New room</button></div>';
    } else if (S.phase === 'intro') {
      h = '<h2 class="big">Hot Button!</h2><p class="sub">Starring Rex Royale, and our contestants ' + esc(names(Object.keys(S.players))) + '</p>';
    } else if (S.phase === 'round' && S.round) {
      h = '<p class="sub" style="margin:0">Round ' + S.round.i + ' of ' + S.round.of + '</p><h2 class="big">' + esc(S.round.name) + '</h2><p class="sub">' + esc(S.round.desc) + '</p>';
    } else if (S.phase === 'wager') {
      var done = S.answered.length;
      h = '<h2 class="big">All In</h2><p class="sub">The final category is <span style="color:var(--sun)">' + esc(S.nextCat || '') + '</span>.</p><p class="sub">Bet on your phone: 0%, 25%, 50% or ALL of your points. Right answer wins your bet, wrong answer loses it.</p><p class="sub" style="color:var(--mute)">' + done + ' of ' + n + ' bets placed</p>';
    } else if ((S.phase === 'question' || S.phase === 'buzz' || S.phase === 'reveal') && S.q) {
      var q = S.q, rev = S.phase === 'reveal';
      h = '<div class="qcat"><span>' + esc(q.cat) + '</span> Question ' + q.i + ' of ' + q.of + '</div><p class="qtext">' + esc(q.text) + '</p>' +
        '<div class="answers' + (rev ? ' reveal' : '') + '">' + q.ans.map(function (a, k) {
          return '<div class="ans' + (rev && k === S.correct ? ' right' : '') + '"><span class="k" style="background:' + HB.ACOL[k] + (HB.ADARK[k] ? ';color:#2a1d00' : '') + '">' + HB.LET[k] + '</span>' + esc(a) + (rev ? '<span class="who">' + pickers(k) + '</span>' : '') + '</div>';
        }).join('') + '</div>';
      if (S.phase === 'buzz') h += '<div class="buzzbanner">' + (S.buzzer ? '<span style="color:' + pcol(S.buzzer) + '">' + esc(nm(S.buzzer)) + '</span> buzzed in! Answer on your phone…' : (S.open ? 'Buzzers open! Hit your big red button' : 'Listen carefully…')) + '</div>';
      if (S.phase === 'question' && S.melt != null) h += '<div class="meltnum"><span id="melt">' + S.melt + '</span> points and melting</div>';
    } else if (S.phase === 'scores') {
      h = '<h2 class="big" style="font-size:3.4vw;margin-bottom:1.4vw">Scores</h2>' + rankHtml();
    } else if (S.phase === 'final') {
      var w = S.winner || [];
      h = '<p class="sub" style="margin:0">And the winner is…</p><h2 class="big">' + esc(names(w)) + '!</h2><div style="margin-top:1.4vw">' + rankHtml() + '</div>' +
        '<div class="tvbtns"><button class="btn y" type="button" data-tv="again">Play again</button><button class="btn ghost" type="button" data-tv="new">New room</button></div>';
    }
    if (h !== lastStage) { lastStage = h; $('stage').innerHTML = h; }
  }
  function rankHtml() {
    var r = standings(), max = Math.max(1, ...r.map(function (id) { return S.players[id].score; }));
    return '<div class="rank">' + r.map(function (id, i) {
      var P = S.players[id], w = Math.max(8, Math.round(Math.max(0, P.score) / max * 100));
      return '<div class="r"><span class="pos">' + (i + 1) + '</span><div class="bar" style="width:' + w + '%;background:' + HB.PCOL[P.ci % 8] + '">' + esc(P.n) + ' · ' + P.score + '</div></div>';
    }).join('') + '</div>';
  }
  function renderPods() {
    var box = $('podiums'), ids = Object.keys(S.players).sort(function (a, b) { return S.players[a].at - S.players[b].at; });
    Array.prototype.slice.call(box.children).forEach(function (el) { if (!S.players[el.dataset.id]) el.remove(); });
    ids.forEach(function (id) {
      var el = null;
      for (var c = 0; c < box.children.length; c++) if (box.children[c].dataset.id === id) el = box.children[c];
      if (!el) { el = document.createElement('div'); el.className = 'pod'; el.dataset.id = id; el.innerHTML = '<span class="light"></span><span class="cap" hidden>Captain</span><div class="nm"></div><div class="sc"></div>'; box.appendChild(el); }
      var P = S.players[id];
      el.style.background = HB.PCOL[P.ci % 8];
      el.querySelector('.nm').textContent = P.n;
      el.querySelector('.sc').textContent = P.score;
      el.querySelector('.cap').hidden = !(id === S.captain && (S.phase === 'lobby' || S.phase === 'final'));
      el.classList.toggle('in', (S.phase === 'question' || S.phase === 'wager') && S.answered.indexOf(id) >= 0);
      el.classList.toggle('buzz', S.buzzer === id && (S.phase === 'buzz' || S.phase === 'reveal'));
      el.classList.toggle('out', S.phase === 'buzz' && S.locked.indexOf(id) >= 0);
      el.classList.toggle('away', !!P.away);
      var key = S.phase === 'reveal' && S.q ? S.q.id : null, d = S.results && S.results[id];
      if (key && d && el.dataset.dk !== key) {
        el.dataset.dk = key;
        var s = document.createElement('span'); s.className = 'delta'; s.textContent = (d > 0 ? '+' : '') + d; s.style.color = d > 0 ? '#fff' : '#ffd0d0';
        el.appendChild(s); setTimeout(function () { s.remove(); }, 2700);
      }
    });
  }
  function confetti() {
    var cv = $('confetti'), ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var bits = []; for (var i = 0; i < 180; i++) bits.push({ x: Math.random() * cv.width, y: -Math.random() * cv.height, vy: 2 + Math.random() * 4, vx: -1 + Math.random() * 2, r: Math.random() * 6.3, c: HB.PCOL[i % 8], s: 6 + Math.random() * 8 });
    var t0 = performance.now();
    (function step(t) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      bits.forEach(function (b) { b.x += b.vx; b.y += b.vy; b.r += 0.1; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); ctx.restore(); });
      if (t - t0 < 6000) requestAnimationFrame(step); else ctx.clearRect(0, 0, cv.width, cv.height);
    })(t0);
  }

  /* ---------- controls ---------- */
  var armNew = 0;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tv]'); if (!b || !S) return;
    audio();
    var a = b.dataset.tv;
    if (a === 'start') startShow();
    else if (a === 'len') { S.len = S.len === 'quick' ? 'full' : 'quick'; pub(); }
    else if (a === 'again') toLobby();
    else if (a === 'new') {
      if (Date.now() - armNew > 3000) { armNew = Date.now(); HB.toast('Press New room again to close this room and make a new one.'); return; }
      newRoom();
    }
  });
  $('view3d').addEventListener('click', function () {
    var off = HB.store.get('hb-3d') === '0';
    if (running && !confirm('Switching 3D on or off restarts the page and ends this game. Continue?')) return;
    HB.store.set('hb-3d', off ? '1' : '0'); location.reload();
  });
  $('mute').addEventListener('click', function () { muted = !muted; HB.store.set('hb-muted', muted ? '1' : '0'); if (muted) try { speechSynthesis.cancel(); } catch (e) {} audio(); render(); });
  document.addEventListener('keydown', function (e) {
    if (!S || $('tv').hidden) return;
    if ((e.key === 'ArrowRight' || e.key === 'n' || e.key === 'MediaTrackNext') && running) skipNow = true;
    if (e.key === 'm') $('mute').click();
  });

  function connect() {
    if (relay) relay.close();
    relay = Relay(code, onMsg, function (on) { if (on) pub(); });
  }
  function newRoom() {
    running = false; skipNow = false;
    if (relay) relay.pub('s', null, true);
    code = newRoomCode(); S = fresh(); seen = {}; lastStage = '';
    $('podiums').innerHTML = '';
    connect(); pub(); lobbyLine();
  }
  HB.startTV = function () {
    document.body.className = 'tvmode'; $('home').hidden = true; $('tv').hidden = false; $('tvHost').innerHTML = HB.HOST_SVG; $('tvCo').innerHTML = HB.CO_SVG;
    HB.active = true; HB.wake(); audio();
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    var saved = null; try { saved = JSON.parse(HB.store.get('hb-tv') || 'null'); } catch (e) {}
    if (saved && saved.code && saved.S && Date.now() - saved.t < 6 * 3600e3) {
      code = saved.code; S = saved.S;
      if (S.phase !== 'final') { S.phase = 'lobby'; S.q = null; S.round = null; Object.keys(S.players).forEach(function (id) { S.players[id].score = 0; }); }
      S.open = false; S.buzzer = null;
      Object.keys(S.players).forEach(function (id) { seen[id] = Date.now(); });
    } else { code = newRoomCode(); S = fresh(); }
    connect(); pub(); lobbyLine();
    setInterval(checkAway, 2000);
    load3D();
  };
  function load3D() {
    if (HB.store.get('hb-3d') === '0') return;
    function js(src, ok) { var el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = function () { console.warn('3D studio did not load'); }; document.head.appendChild(el); }
    js('../vendor/three.min.js', function () {
      js('studio.js?v=18', function () {
        try { HB.studio = HB.makeStudio && HB.makeStudio($('studio')); } catch (e) { console.error(e); HB.studio = null; }
        if (HB.studio) { document.body.classList.add('three'); lastStage = ''; render(); }
      });
    });
  };
})();
