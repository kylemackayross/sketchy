# Sketchy

A party drawing game for 3 to 8 people on their phones.

1. One person taps **Start a new game** and shares the 4-letter room code (or the Invite link).
2. Everyone gets the secret word, except the imposter, who only sees the category.
3. Take turns adding one line each to the shared drawing.
4. Once everyone has drawn, anyone can call a vote. If the imposter is caught, they get one guess at the word to steal the win.

## How it works

It's a single static page (`index.html`), so it runs on GitHub Pages with no server of its own. Players' phones sync through the free public MQTT relay at `broker.hivemq.com`. Everything sent there is encrypted with a key made from the room code, so only people who know the code can read a room. The relay is a free test service with no uptime guarantee.

`vendor/mqtt.min.js` is [MQTT.js](https://github.com/mqttjs/MQTT.js) 5.18.1 (MIT licence, see `vendor/MQTT-LICENSE.md`).

To test several players on one computer, open extra tabs with `?as=2`, `?as=3` and so on at the end of the address.

## Hot Button (quiz show)

`quiz/` is a buzzer quiz show for the TV. Open https://kylemackayross.github.io/sketchy/quiz/ on the TV browser and press "Use this screen as the TV". Everyone else scans the QR code or types the room code on their phone. The host, Rex Royale, reads the questions out loud. Six round types: Warm Up, Quick Draw, Hot Button (buzz-in), Melting Points, Pickpocket and the All In final.

QR codes use qrcode-generator by Kazuhiko Arase (MIT), in `vendor/qrcode.js`.

The TV runs a 3D studio (Three.js r149, MIT, in `vendor/three.min.js`) with Rex, his co-host Vivi Velvet, and a cartoon contestant behind each podium. It only loads on the TV, not on phones. If a TV struggles, press "3D: on" to switch to the flat version. Voices come from the browser's text-to-speech; Microsoft Edge's "Natural" voices sound best.
