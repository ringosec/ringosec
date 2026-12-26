// The privacy article says what each part of Ringo sends: the Action, the weekly fix, the plugin and the terminal scan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const help = readFileSync(new URL("../content/help.tsx", import.meta.url), "utf8");
const article = help.split(/(?=slug: ')/).find((a) => a.startsWith("slug: 'privacy'"));
const line = (label) => article.match(new RegExp(`<li><strong>${label}</strong>(.*?)</li>`))?.[1] ?? "";

test("the summary does not limit it to the weekly fix PR", () => {
  assert.doesNotMatch(article.match(/summary: '(.*)'/)[1], /weekly fix PR only/);
});

test("the Action's code scan sends nothing", () => {
  assert.match(line("The code scan in the Action"), /sends nothing/);
});

for (const label of ["The weekly fix PR", "The Claude Code plugin", "A scan in your terminal"]) {
  test(`${label} names both services it asks`, () => {
    assert.match(line(label), /api\.osv\.dev/);
    assert.match(line(label), /npm registry/);
  });
}

test("it says that private package names are sent too", () => {
  assert.match(article, /private packages/);
});

// The PostHog project has these on, so the page has to refuse them: the article lists only page views, clicks and forms.
test("the site refuses recordings and the other capture the article does not mention", () => {
  const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const options = layout.match(/posthog\.init\(.*?,(\{.*?\})\)/)?.[1] ?? "";
  for (const option of [
    "disable_session_recording:true",
    "capture_heatmaps:false",
    "capture_exceptions:false",
    "capture_performance:false",
    "capture_dead_clicks:false",
  ]) assert.ok(options.includes(option), `posthog.init lacks ${option}`);
  assert.doesNotMatch(options, /capture_pageview|autocapture/);
});
