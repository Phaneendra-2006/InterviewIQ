import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  headless: true,
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1040 } });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => console.log(e.message));
  p.on("dialog", (d) => d.accept());
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const shot = async (n) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: "../docs/" + n + ".png", fullPage: true });
  };
  await p.goto(process.env.APP_URL || "http://localhost:5173", {
    waitUntil: "networkidle",
  });
  await click("Try demo");
  await click("Start demo");
  await click("Role Lab");
  await click("Use example");
  await click("Find practice topics");
  await p.getByText("Build a focused round").waitFor();
  await p
    .locator("details")
    .first()
    .evaluate((el) => (el.open = true));
  await shot("role-lab");
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.setViewportSize({ width: 1440, height: 1040 });
  await click("Start targeted round");
  async function round(answer) {
    for (let i = 0; i < 3; i++) {
      if(i===0) await click("Switch to writing");await p.locator("textarea").fill(answer);
      await click(i === 2 ? "Review answers" : "Save & next");
      if (i < 2)
        await p.getByText(new RegExp("Question " + (i + 2) + " of")).waitFor();
    }
    await click("Finish interview");
    await p.getByText("Overall score", { exact: true }).waitFor();
  }
  await round("I would inspect logs.");
  await click("Retry same questions");
  await round(
    "First I would inspect logs and the environment because a dependency changed. Then I would measure the result and compare it with the prior version.",
  );
  await p.getByText("Attempt comparison").waitFor();
  await shot("comparison");
  const dl = p.waitForEvent("download");
  await click("Export JSON");
  assert((await dl).suggestedFilename().endsWith(".json"));
  await p.emulateMedia({ media: "print" });
  assert(await p.locator("aside").isHidden());
  console.log(
    "PASS Role Lab, mobile width, two complete rounds, retry comparison, JSON download and print layout",
  );
} finally {
  await browser.close();
}

