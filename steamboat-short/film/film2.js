// node film2.js <shots.json> <outdir> <w> <h> <worker> <nworkers> [probeFraction]
// frames f0..f1-1 -> out/main/fNNNNN.jpg; tail frames f1..f1+tail-1 (for the dissolve into the next shot) -> out/tail/fNNNNN.jpg
const { chromium } = require("playwright"); const fs = require("fs");
(async () => {
  const [sj, out, w, h, k, n, probe] = process.argv.slice(2);
  for (const d of ["main", "tail", "probe"]) fs.mkdirSync(`${out}/${d}`, { recursive: true });
  const shots = JSON.parse(fs.readFileSync(sj)).filter((s) => s.i % +n === +k);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const s of shots) {
    const p = await b.newPage({ viewport: { width: +w, height: +h } });
    p.on("pageerror", (e) => console.log("pageerror:", s.i, e.message));
    await p.goto("http://localhost:8792/shots.html");
    await p.waitForFunction("typeof window.setup === 'function'", null, { timeout: 60000 });
    await p.evaluate((sc) => window.setup(sc), s.scene);
    await p.waitForFunction("window.ready === true", null, { timeout: 300000 });
    const N = s.f1 - s.f0, last = s.f1 + (s.tail || 0), t0 = Date.now();
    const list = probe ? [s.f0 + Math.round(+probe * (N - 1))] : Array.from({ length: last - s.f0 }, (_, j) => s.f0 + j);
    for (const g of list) {
      const fn = probe ? `${out}/probe/p${String(s.i).padStart(2, "0")}.jpg` : `${out}/${g < s.f1 ? "main" : "tail"}/f${String(g).padStart(5, "0")}.jpg`;
      if (!probe && fs.existsSync(fn)) continue;
      const u = (g - s.f0) / Math.max(1, N - 1), e = u <= 1 ? 1 - Math.pow(1 - u, 2.2) : 1 + (u - 1) * 0.15;
      const c = s.c0.map((v, j) => v + (s.c1[j] - v) * e);
      await p.evaluate((a) => window.cam(...a), [...c, g / 30]);
      await p.screenshot({ path: fn, type: "jpeg", quality: 93 });
    }
    console.log("shot", s.i, Date.now() - t0, "ms");
    await p.close();
  }
  await b.close();
})();
