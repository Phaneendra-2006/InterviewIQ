import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  headless: true,
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => console.log(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  await p.addInitScript(() => {
    window.spoken = [];
    const inputs = [
      "I reduced latency by 42 percent",
      "I compared the same workload before and after",
      "We delivered a feature together",
      "I proposed running a small test first",
    ];
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [],
        speak: (u) => {
          window.spoken.push(u.text);
          setTimeout(() => u.onend(), 750);
        },
        cancel: () => {},
      },
    });
    window.SpeechRecognition = class {
      start() {
        const part = [{ transcript: inputs.shift() }];
        part.isFinal = true;
        this.onresult({ resultIndex: 0, results: [part] });
      }
      stop() {
        this.onend();
      }
      abort() {}
    };
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw new Error("denied");
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 240;
      c.getContext("2d").fillRect(0, 0, 320, 240);
      window.media = c.captureStream();
      return window.media;
    };
  });
  await p.goto(process.env.APP_URL || "http://localhost:5173", {
    waitUntil: "networkidle",
  });
  const click = (name) => p.getByText(name, { exact: true }).first().click();
  await click("Try demo");
  await click("Start demo");
  await p.locator("select[name=count]").selectOption("2");
  await click("Start voice interview");
  await p.waitForFunction(()=>window.spoken.length===1);
  await p.waitForTimeout(600);
  await p.screenshot({ path: "../docs/face.png", fullPage: true });
  await p.evaluate(() => (window.deny = true));
  await click("Enable camera");
  await p.getByRole("alert").waitFor();
  await p.evaluate(() => (window.deny = false));
  await click("Enable camera");
  await click("Turn camera off");
  assert.equal(
    await p.evaluate(() => window.media.getTracks()[0].readyState),
    "ended",
  );
  await click("Enable camera");
  
  await p.waitForFunction(() => window.spoken.length === 2);
  assert.equal(await p.locator("textarea").count(),0);
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.getByText("Overall score",{exact:true}).waitFor({timeout:60000});
  const turns = await p.evaluate(() => window.spoken);
  assert.equal(turns.length, 4);
  assert.match(turns[1], /42/);
  assert.match(turns[3], /personally/);
  assert.match(await p.locator("body").innerText(), /same workload/);
  assert.equal(
    await p.evaluate(() => window.media.getTracks()[0].readyState),
    "ended",
  );
  p.on("dialog", (d) => d.accept());
  await click("Topics");await p.getByText("Accounting",{exact:true}).waitFor();assert.equal(await p.locator("article").count(),45);await click("Write");await p.locator("textarea").fill("First compare ledger and statement, then review timing."); await click("Review answers");await click("Finish interview");
  await p.getByText("Overall score", { exact: true }).waitFor();
  console.log(
    "PASS live local API, simulated speech and camera, 2 automatic prompts + 2 adaptive probes, transcript, review, scoring, mobile width, camera denial and cleanup",
  );
} finally {
  await browser.close();
}

