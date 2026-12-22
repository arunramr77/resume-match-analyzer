"use strict";

const assert = require("node:assert/strict");
const { analyse, extractTerms, formatReport } = require("../analyzer.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

test("scores an exact keyword match highly", () => {
  const result = analyse(
    "Customer service, patient education, Microsoft Excel and record keeping.",
    "Customer service, patient education, Microsoft Excel and record keeping."
  );
  assert.equal(result.score, 100);
  assert.equal(result.missingCount, 0);
});

test("identifies missing terms", () => {
  const result = analyse(
    "Customer service and Microsoft Excel.",
    "Customer service, Microsoft Excel, data protection and quality assurance."
  );
  const missing = result.missing.map((item) => item.term);
  assert.ok(missing.includes("data protection"));
  assert.ok(missing.includes("quality assurance"));
  assert.ok(result.score < 100);
});

test("recognises common synonyms", () => {
  const result = analyse(
    "Built JS tools and improved SEO.",
    "JavaScript and search engine optimisation experience."
  );
  const matched = result.matched.map((item) => item.term);
  assert.ok(matched.includes("javascript"));
  assert.ok(matched.includes("search engine optimisation"));
});

test("removes common job-advert filler", () => {
  const terms = extractTerms("We are looking for an excellent candidate with strong skills and experience in dentistry.")
    .map((item) => item.term);
  assert.ok(terms.includes("dentistry"));
  assert.ok(!terms.includes("candidate"));
  assert.ok(!terms.includes("excellent"));
});

test("handles empty input safely", () => {
  const result = analyse("", "");
  assert.equal(result.score, 0);
  assert.equal(result.totalTerms, 0);
  assert.ok(result.suggestions.length > 0);
});

test("formats a plain-text report", () => {
  const report = formatReport(analyse("Customer service", "Customer service and data protection"));
  assert.match(report, /Match score:/);
  assert.match(report, /data protection/);
  assert.match(report, /honestly evidence/);
});

console.log(`\n${passed} tests passed.`);
