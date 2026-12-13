// Run against a clean local server so deploy previews and pull requests test their own code.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const pages = [
  "/", "/projects/", "/photographs/", "/blog/",
  "/blog/this-website-was-vibe-coded.html", "/blog/quantum-computing-hsbc-ibm.html",
  "/paddock/", "/blog/sample-post.html",
];
const noIndex = new Set(["/paddock/", "/blog/sample-post.html"]);
const thresholds = { performance: 90, accessibility: 95, "best-practices": 95, seo: 95 };
const reports = resolve(process.env.RUNNER_TEMP || "work", "lighthouse");
mkdirSync(reports, { recursive: true });
const table = [
  "| Page | Performance | Accessibility | Best practices | SEO |",
  "| --- | ---: | ---: | ---: | ---: |",
];
function audit(path, attempt) {
  const name = path.slice(1).replaceAll("/", "-") || "home";
  const file = resolve(reports, `${name}-${attempt}.json`);
  execFileSync("lighthouse", [
    "http://127.0.0.1:4173" + path,
    "--chrome-flags=--headless --no-sandbox",
    "--only-categories=" + Object.keys(thresholds).join(","),
    "--output=json", "--output-path=" + file, "--quiet",
  ], { stdio: "inherit" });
  const report = JSON.parse(readFileSync(file, "utf8"));
  if (report.runtimeError || report.audits["http-status-code"].score !== 1) {
    throw new Error("Page failed to load");
  }
  const { performance } = report.categories;
  const lcp = report.audits["largest-contentful-paint"].numericValue;
  const blocking = report.audits["total-blocking-time"].numericValue;
  console.log(`${path} run ${attempt}: ${performance.score * 100}, LCP ${Math.round(lcp)}ms, blocking ${Math.round(blocking)}ms`);
  return report;
}

for (const path of pages) {
  try {
    const report = audit(path, 1);
    // Recheck a slow measurement on a shared runner. Keep every run as an artifact.
    const timings = [report.categories.performance.score];
    if (timings[0] * 100 < thresholds.performance) {
      timings.push(audit(path, 2).categories.performance.score, audit(path, 3).categories.performance.score);
      timings.sort((a, b) => a - b);
    }
    const scores = Object.entries(thresholds).map(([category, minimum]) => {
      if (category === "seo" && noIndex.has(path)) return "noindex";
      const result = category === "performance" ? timings[Math.floor(timings.length / 2)] : report.categories[category].score;
      const score = Math.round(100 * result);
      if (score < minimum) {
        console.error(`${path} ${category} scored ${score}, below ${minimum}`);
        process.exitCode = 1;
      }
      return score;
    });
    table.push(`| ${path} | ${scores.join(" | ")} |`);
    console.log(table.at(-1));
  } catch (error) {
    console.error(path, error.message);
    process.exitCode = 1;
  }
}
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, table.join("\n") + "\n");
}
