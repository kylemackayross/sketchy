// Room messaging over a free public MQTT relay. Every message is encrypted
// with a key made from the room code, so only people with the code can read it.
(function () {
  var BROKER = 'wss://broker.hivemq.com:8884/mqtt';
  var enc = new TextEncoder(), dec = new TextDecoder();

  async function roomKeys(code) {
    var h = await crypto.subtle.digest('SHA-256', enc.encode('hotbutton-room:' + code));
    var hex = Array.from(new Uint8Array(h)).slice(0, 10).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    var raw = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('hotbutton-salt-v1'), iterations: 60000, hash: 'SHA-256' }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return { base: 'hotbutton-v1/' + hex, key: key };
  }

  // onMsg(path, objectOrNull), onStatus(isOnline)
  window.Relay = function (code, onMsg, onStatus) {
    var k = null, client = null, chain = Promise.resolve();
    var cid = 'c' + Math.random().toString(36).slice(2, 10);
    var ready = (async function () {
      k = await roomKeys(code);
      client = mqtt.connect(BROKER, { clientId: cid, clean: true, keepalive: 30, reconnectPeriod: 2000, connectTimeout: 10000 });
      client.on('connect', function () { onStatus && onStatus(true); client.subscribe(k.base + '/#', { qos: 1 }); });
      client.on('offline', function () { onStatus && onStatus(false); });
      client.on('close', function () { onStatus && onStatus(false); });
      client.on('message', async function (topic, m) {
        var path = topic.slice(k.base.length + 1);
        if (!m.length) { onMsg(path, null); return; }
        try {
          var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: m.slice(0, 12) }, k.key, m.slice(12));
          onMsg(path, JSON.parse(dec.decode(pt)));
        } catch (e) { /* not ours */ }
      });
    })();
    async function pub(path, obj, retain) {
      await ready;
      var payload = '';
      if (obj != null) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k.key, enc.encode(JSON.stringify(obj))));
        payload = new Uint8Array(12 + ct.length); payload.set(iv); payload.set(ct, 12);
      }
      chain = chain.then(function () { return new Promise(function (r) { client.publish(k.base + '/' + path, payload, { qos: 1, retain: !!retain }, function () { r(); }); }); });
      return chain;
    }
    return { pub: pub, close: function () { try { client && client.end(true); } catch (e) {} } };
  };

  var CODE_CHARS = 'BCDFGHJKLMNPQRSTVWXZ';
  window.newRoomCode = function () { var c = '', r = crypto.getRandomValues(new Uint8Array(4)); for (var i = 0; i < 4; i++) c += CODE_CHARS[r[i] % CODE_CHARS.length]; return c; };
  window.cleanCode = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); };
})();
