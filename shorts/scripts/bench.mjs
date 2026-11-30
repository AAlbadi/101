import fs from "node:fs"; import path from "node:path";
const TMP = "/home/user/remotion-tmp"; process.env.TEMP = process.env.TMP = process.env.TMPDIR = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const cases = JSON.parse(process.argv[2]);
for (const [label, frame, post] of cases) {
  const inputProps = { post };
  const composition = await selectComposition({ serveUrl, id: "FlagpoleShort", browserExecutable, chromiumOptions, inputProps, timeoutInMilliseconds: 600000 });
  for (const rep of [0, 1]) {
    const t0 = Date.now();
    await renderStill({ composition, serveUrl, frame: frame + rep, output: `out/bench_${label}.jpg`, imageFormat: "jpeg", scale: 1.3333333333333333, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000 });
    console.log(label, frame, rep, ((Date.now() - t0) / 1000).toFixed(1) + "s");
  }
}
