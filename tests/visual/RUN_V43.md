# Reproduce the V43 review

Serve an extracted game under localhost. The examples use a separate results directory and require Python Playwright, Chromium and Node 24 for the tests. Playing the game only needs a browser.

Run from the root of the V43 repository. Set URL to the version being captured, even for the V42 baseline. Set CHROMIUM if the executable is outside /usr/bin. Save V42 and V43 to distinct paths.

```bash
python -m http.server 8080 --bind 127.0.0.1
```

From a second shell

```bash
export URL=http://127.0.0.1:8080/
export PYTHONDONTWRITEBYTECODE=1
python tests/visual/measure.py ../results/V43
DETAILS=1 BENCH=0 python tests/visual/measure.py ../results/details43
RES=640x360 Q=medium python tests/visual/cycles.py ../results/restart
RES=640x360 Q=low python tests/visual/gameplay.py ../results/game
python tests/offline.py "$URL"
for suite in world vehicles offline-assets armory zone roads traversal
do
  node "tests/$suite.mjs" || exit 1
done
```

With both versions available

```bash
python tests/visual/validate.py ../results/V42 ../results/V43
python tests/visual/validate_details.py ../results/details42 ../results/details43
```

The measurement script captures a real WebGL canvas with a controlled loop. It disables the service worker in that one test context. The separate offline suite exercises an unmodified build with a real service worker. Visual capture uses a fixed random sequence for JS and the camera definitions in cameras.json. The clock, Web Crypto loot seed and GPU scheduling remain independent. The optional detail views acquire the Royal vehicle and the equipped weapon at runtime. Compare the recorded camera coordinates, orientation and FOV for those views.

Run timed tests individually on an idle machine. The launch options explicitly select SwiftShader. For measurements on physical hardware, use the in-game performance monitor with normal browser GPU acceleration and verify the active adapter.
