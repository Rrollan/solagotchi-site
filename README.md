# Solagotchi · Website

[Visit the website](https://rrollan.github.io/solagotchi-site/) · [Android source and wallet guide](https://github.com/Rrollan/solagotchi-seeker) · [Android releases](https://github.com/Rrollan/solagotchi-seeker/releases)

[![Pip, your Solana wallet’s pet gecko](site/share.jpg)](https://rrollan.github.io/solagotchi-site/)

Meet Pip in 3D, move a sample portfolio chart, preview the home screen widget [preview four growth stages](https://rrollan.github.io/solagotchi-site/#growth) and watch gameplay captured in the Android app. The website uses sample data. It does not connect to a wallet, make trades or require API keys.

## Run locally

From this repository’s root, run `python3 -m http.server 8080 --bind 127.0.0.1` and open [localhost:8080](http://localhost:8080/). No install or build step is required.

## Make changes

- Edit `index.html` for page content, app version and APK links. The [QR code](site/android.png) opens the [download section](https://rrollan.github.io/solagotchi-site/#download) so it stays valid across releases.
- Edit `site/main.css` and `site/app.js` for styles, responsive layouts and interactions.
- See [Pip on the web](site/motion/README.md) to rebuild the optional 3D animation. A static portrait is available when WebGL is unavailable or motion is reduced.
- Verify mobile and desktop layouts, the video player and the download links before publishing. Push to `main` to deploy the root directory through GitHub Pages.

The Android code and signed APKs stay in [solagotchi-seeker](https://github.com/Rrollan/solagotchi-seeker). Website edits can ship independently.

## Credits

[Three.js](site/motion/THREE-LICENSE.txt) · [Fredoka](site/Fredoka-OFL.txt) · [Nunito](Nunito-OFL.txt) · [Caveat](site/Caveat-OFL.txt). The app uses [CoinGecko](https://www.coingecko.com/) and [GeckoTerminal](https://www.geckoterminal.com/) market data.
