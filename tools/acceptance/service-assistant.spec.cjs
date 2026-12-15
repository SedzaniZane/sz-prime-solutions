// Run with an isolated @playwright/test installation, using the preview origin.
const { test, expect } = require("@playwright/test");
const origin = process.env.SZ_PREVIEW_URL;
const topics = [
  ["Cleaning","cleaning"], ["Moving","relocations"],
  ["Accommodation","accommodation"], ["Facilities","facilities"],
  ["Find a provider","plug-connect"], ["Technology","tech-hub"],
  ["Business support","business-support"]
];
test.beforeEach(async ({ page }) => {
  if (!origin || !/^https:\/\/deploy-preview-\d+--sz-prime-solutions-sd53\.netlify\.app\/?$/.test(origin)) {
    throw new Error("Set SZ_PREVIEW_URL to the dedicated Netlify preview; production is excluded.");
  }
  await page.goto(origin);
});
for (const viewport of [{width:1280,height:800},{width:390,height:844}]) {
  test.describe("viewport " + viewport.width, () => {
    test.use({ viewport });
    test("all seven topics and correct quote destinations", async ({page}) => {
      await page.getByRole("button",{name:"Chat with us"}).click();
      const panel = page.locator("#sz-assistant-panel");
      await expect(panel).toBeVisible();
      for (const [label,slug] of topics) {
        await panel.getByRole("button",{name:label,exact:true}).click();
        await expect(panel.getByRole("link",{name:"Request a quote"})).toHaveAttribute("href","/contact?service="+slug);
      }
      await panel.getByRole("button",{name:"Cleaning",exact:true}).click();
      await panel.getByRole("link",{name:"Request a quote"}).click();
      await expect(page).toHaveURL(/\/contact\?service=cleaning$/);
    });
    test("account and support handoff, keyboard dismissal", async ({page}) => {
      const launcher=page.getByRole("button",{name:"Chat with us"});
      await launcher.focus();
      await page.keyboard.press("Enter");
      const panel=page.locator("#sz-assistant-panel");
      await panel.getByRole("button",{name:"My requests",exact:true}).click();
      await expect(panel.getByRole("link",{name:"Open my account"})).toHaveAttribute("href","/account");
      await panel.getByRole("button",{name:"Speak to our team",exact:true}).click();
      await expect(panel.getByRole("link",{name:"Contact our team"})).toHaveAttribute("href","/contact?channel=message");
      await page.keyboard.press("Escape");
      await expect(panel).toHaveCount(0);
      await expect(launcher).toBeFocused();
      await expect(page.locator(".site-dock")).toBeVisible();
    });
  });
}
