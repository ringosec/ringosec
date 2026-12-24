// The site may only offer what a visitor can use today. Each entry goes away when the thing ships.
import { readdirSync, readFileSync } from "node:fs";

const files = ["app", "content"].flatMap((dir) =>
  readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true }).filter((f) => f.endsWith(".tsx")).map((f) => `${dir}/${f}`));
const unbuilt = [
  [/npx ringosec/, "the ringosec CLI is not published"],
  [/claude mcp add/, "the MCP server is not published"],
  [/action="\/api\/checkout"/, "Team checkout is paused until the weekly fix PR exists"],
  [/sends one (grouped )?fix PR a week/, "the weekly fix PR is not built"],
  [/feedback\.ringosec\.com/, "Featurebase was dropped"],
];

const bad = files.flatMap((f) => {
  const text = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  return unbuilt.filter(([re]) => re.test(text)).map(([re, why]) => `${f}: ${re} (${why})`);
});
if (!readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8").includes("ringosec/scan@v1"))
  bad.push("app/page.tsx: does not show ringosec/scan@v1, the product that works today");

// Checkout must refuse a valid order before it reaches Stripe, and still reject bad input with 400.
const { default: worker } = await import(process.env.WORKER ?? "../worker.mjs");
let calls = 0;
globalThis.fetch = async () => (calls++, Response.json({ url: "https://checkout.stripe.com/x" }));
const order = async (org) => {
  const body = new URLSearchParams({ org, repos: "1" });
  const request = new Request("https://ringosec.com/api/checkout", { method: "POST", body });
  return (await worker.fetch(request, { STRIPE_SECRET_KEY: "unused", STRIPE_PRICE: "unused" })).status;
};
const [valid, invalid] = [await order("acme"), await order("-bad")];
if (valid !== 503 || calls) bad.push(`worker.mjs: a valid order got ${valid} and ${calls} Stripe calls, want 503 and 0`);
if (invalid !== 400) bad.push(`worker.mjs: a bad org got ${invalid}, want 400`);

if (bad.length) {
  console.error(`The site offers something that does not exist:\n${bad.join("\n")}`);
  process.exit(1);
}
console.log("claims: ok");
