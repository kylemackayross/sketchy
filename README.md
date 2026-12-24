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

## More games for the TV

- [Hot Button](https://kylemackayross.github.io/hot-button/) ([repo](https://github.com/kylemackayross/hot-button)): a buzzer quiz show hosted by Rex Royale and Vivi Velvet. It used to live in `quiz/` here, which now redirects to its new address.
- [Jungle Jam](https://kylemackayross.github.io/jungle-jam/) ([repo](https://github.com/kylemackayross/jungle-jam)): a frog party game with nine minigames.
