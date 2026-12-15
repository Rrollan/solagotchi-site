# Pip on the web

The landing page runs as static files. From the repository root, run `python3 -m http.server 8080` and visit http://localhost:8080/. All artwork, 3D geometry, fonts and clips are served from this directory tree. The market playground is illustrative. It never connects to a wallet.

The checked-in browser bundle is built from `character.js` and `spring.js` with Three.js and esbuild. To rebuild, run these commands in a temporary copy of this directory. Copy the resulting actor.js to site/ and keep pip.glb next to it.

```sh
npm install --no-save three@0.187.0 esbuild@0.28.2
npx esbuild character.js --bundle --format=esm --minify --legal-comments=inline --outfile=actor.js
```

The static portrait is also the fallback when WebGL is unavailable. Reduced motion starts in this mode. Use the motion control in the footer to enable or pause animation. The demo video shows a sample portfolio and an external test wallet.
