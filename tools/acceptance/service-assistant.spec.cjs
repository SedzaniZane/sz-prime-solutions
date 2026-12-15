const { test, expect } = require("@playwright/test");
const origin=process.env.SZ_PREVIEW_URL;
const topics=[["Cleaning","cleaning"],["Moving","relocations"],["Accommodation","accommodation"],["Facilities","facilities"],["Find a provider","plug-connect"],["Technology","tech-hub"],["Business support","business-support"]];
test.beforeEach(async({page})=>{
 if(!origin||!/^https:\/\/deploy-preview-\d+--sz-prime-solutions-sd53\.netlify\.app\/?$/.test(origin))throw new Error("Dedicated preview required");
 await page.goto(origin);
 await page.getByRole("button",{name:"Chat with us"}).click();
});
async function send(panel,text){
 await panel.getByRole("textbox",{name:"Your message"}).fill(text);
 await panel.getByRole("button",{name:"Send",exact:true}).click();
}
for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
 test.describe("viewport "+viewport.width,()=>{
  test.use({viewport});
  test("seven services route to correct quotation",async({page})=>{
   const panel=page.locator("#sz-assistant-panel");
   for(const [label,slug] of topics){
    await panel.getByRole("button",{name:"Start new chat"}).click();
    await send(panel,label);
    await expect(panel.getByRole("link",{name:"Request a quote",exact:true})).toHaveAttribute("href","/contact?service="+slug);
   }
  });
  test("cleaning conversation answers before handoff",async({page})=>{
   const panel=page.locator("#sz-assistant-panel");
   await send(panel,"I need cleaning");
   await expect(panel.getByRole("log")).toContainText("Residential");
   await expect(panel.getByRole("link",{name:"Contact our team"})).toHaveCount(0);
   await panel.getByRole("button",{name:"Apartment",exact:true}).click();
   await expect(panel.getByRole("log")).toContainText("Which suburb");
   await send(panel,"Pretoria");
   await expect(panel.getByRole("log")).toContainText("preferred date");
   await send(panel,"Next week");
   await expect(panel.getByRole("log")).toContainText("Nothing has been booked");
   await expect(panel.getByRole("link",{name:"Request a quote"}).last()).toHaveAttribute("href","/contact?service=cleaning");
  });
  test("unknown question clarifies then offers human support",async({page})=>{
   const panel=page.locator("#sz-assistant-panel");
   await send(panel,"unrecognised question alpha");
   await expect(panel.getByRole("log")).toContainText("Could you tell me a little more");
   await expect(panel.getByRole("link",{name:"Contact our team"})).toHaveCount(0);
   await send(panel,"unrecognised question beta");
   await expect(panel.getByRole("link",{name:"Contact our team"})).toHaveAttribute("href","/contact?channel=message");
  });
  test("account privacy and direct human escalation, reset and Escape",async({page})=>{
   const panel=page.locator("#sz-assistant-panel");
   await send(panel,"Where is my invoice?");
   await expect(panel.getByRole("log")).toContainText("cannot access private records");
   await expect(panel.getByRole("link",{name:"Open my account"})).toHaveAttribute("href","/account");
   await panel.getByRole("button",{name:"Human support",exact:true}).click();
   await expect(panel.getByRole("link",{name:"Contact our team"})).toHaveAttribute("href","/contact?channel=message");
   await panel.getByRole("button",{name:"Start new chat"}).click();
   await expect(panel.getByRole("log")).not.toContainText("Where is my invoice?");
   await panel.getByRole("textbox",{name:"Your message"}).focus();
   await page.keyboard.press("Escape");
   await expect(panel).toHaveCount(0);
   await expect(page.getByRole("button",{name:"Chat with us"})).toBeFocused();
  });
 });
}
