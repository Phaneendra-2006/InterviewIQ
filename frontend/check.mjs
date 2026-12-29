import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  headless: true,
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => console.log(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  p.on("dialog", (d) => d.accept());
  await p.goto(process.env.APP_URL || "http://127.0.0.1:5173", {
    waitUntil: "networkidle",
  });
  const shot = async (name) => {
    await p.waitForTimeout(650);
    await p.screenshot({ path: "../docs/" + name + ".png", fullPage: true });
  };
  const click = (name) => p.getByText(name, { exact: true }).first().click();
  await shot("landing");
  await click("Try demo");
  await click("Start demo");
  await click("Start interview");
  await p
    .locator("textarea")
    .fill(
      "First I checked the baseline. Then I changed one thing because we needed a result. The time dropped by 30 percent.",
    );
  await shot("studio");
  await click("Save & next");
  await p
    .locator("textarea")
    .fill(
      "My team proposed a change. I asked for evidence and the result was a decision by consensus.",
    );
  await click("Save & next");
  await p
    .locator("textarea")
    .fill("The role aligns with my goal of learning how to support a team.");
  await click("Review answers");
  await click("Finish interview");
  await p.getByText("Overall score", { exact: true }).waitFor();
  await shot("report");
  await click("Dashboard");
  await p.locator(".entry").first().waitFor();
  await shot("dashboard");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  if (await p.evaluate(() => document.body.scrollWidth > innerWidth))
    throw Error("mobile overflow");
  await click("Delete");
  await p.getByText("Your saved interviews will appear here.").waitFor();
  await click("Sign out");
  console.log(
    "PASS desktop guest practice, review, report, mobile dashboard, deletion, logout",
  );
} finally {
  await browser.close();
}
