// The site may only offer what a visitor can use today. Each entry goes away when the thing ships.
// SITE_ROOT points the page and post checks at another tree, so a test can plant a bad file.
import { globSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.env.SITE_ROOT ?? `${import.meta.dirname}/..`);
const read = (f) => readFileSync(resolve(root, f), "utf8");
const posts = globSync("content/blog/*.md", { cwd: root });
const files = [...globSync("{app,content}/**/*.tsx", { cwd: root }), ...posts];
const unbuilt = [
  [/npx ringosec/, "the ringosec CLI is not published"],
  [/claude mcp add/, "the MCP server is not published"],
  [/action="\/api\/checkout"/, "Team checkout is paused until the weekly fix PR exists"],
  [/sends one (grouped )?fix PR a week/, "the weekly fix PR is not built"],
  [/feedback\.ringosec\b/, "Featurebase was dropped"],
  [/opens one fix (PR|pull request)/i, "the weekly fix PR is not built"],
  [/teams trust/i, "no team uses it yet"],
];

const bad = files.flatMap((f) => {
  const text = read(f);
  return unbuilt.filter(([re]) => re.test(text)).map(([re, why]) => `${f}: ${re} (${why})`);
});
if (!read("app/page.tsx").includes("ringosec/scan@v1"))
  bad.push("app/page.tsx: does not show ringosec/scan@v1, the product that works today");

// A workflow gives write access to the one job that needs it, never to every job in the file.
const workflows = new URL("../.github/workflows/", import.meta.url);
for (const f of readdirSync(workflows)) {
  const top = readFileSync(new URL(f, workflows), "utf8").split(/^jobs:/m)[0];
  if (/^permissions:\s*write-all|^ +[\w-]+: *write\b/m.test(top)) bad.push(`${f}: write permission for the whole workflow; move it to the job`);
}

// Only Ofri writes `approved:`. This proves the line is there, not who typed it.
for (const f of posts) {
  const text = read(f);
  const head = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
  const field = (name) => new RegExp(`^${name}:[ \\t]*(\\S.*)$`, "m").exec(head)?.[1].trim();
  for (const name of ["title", "description", "date", "author"])
    if (!field(name)) bad.push(`${f}: front matter has no ${name}`);
  if (!/^\S.* \d{4}-\d{2}-\d{2}$/.test(field("approved") ?? ""))
    bad.push(`${f}: needs "approved: <name> YYYY-MM-DD" before it can ship`);
  if (text.includes("<!--")) bad.push(`${f}: has an HTML comment, which readers of the source can see`);
}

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
  console.error(`The site cannot ship like this:\n${bad.join("\n")}`);
  process.exit(1);
}
console.log("claims: ok");
