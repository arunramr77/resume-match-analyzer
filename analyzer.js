/*
 * Resume Match Analyzer core logic.
 * Pure functions only: no network, storage, or DOM access.
 * Works in browsers (window.ResumeAnalyzer) and Node (module.exports).
 */
(function (global) {
  "use strict";

  var STOP_WORDS = new Set([
    "a", "about", "above", "after", "again", "against", "all", "also", "am", "an", "and", "any", "are", "as", "at",
    "be", "because", "been", "before", "being", "below", "between", "both", "but", "by",
    "can", "could",
    "did", "do", "does", "doing", "down", "during",
    "each", "etc",
    "few", "for", "from", "further",
    "had", "has", "have", "having", "he", "her", "here", "hers", "him", "his", "how",
    "i", "if", "in", "into", "is", "it", "its", "itself",
    "just",
    "me", "more", "most", "must", "my",
    "no", "nor", "not", "now",
    "of", "off", "on", "once", "only", "or", "other", "our", "ours", "out", "over", "own",
    "per",
    "same", "she", "should", "so", "some", "such",
    "than", "that", "the", "their", "theirs", "them", "then", "there", "these", "they", "this", "those", "through", "to", "too",
    "under", "until", "up", "us", "using",
    "very", "via",
    "was", "we", "were", "what", "when", "where", "which", "while", "who", "whom", "why", "will", "with", "within", "would",
    "you", "your", "yours", "yourself",
    // Common job-advert filler that rarely proves a skill by itself.
    "ability", "able", "across", "apply", "candidate", "candidates", "day", "days", "description", "desirable", "duties",
    "ensure", "essential", "excellent", "experience", "experienced", "good", "great", "help", "high", "ideal",
    "including", "individual", "job", "join", "key", "looking", "opportunity", "please", "proven", "required",
    "requirements", "responsibilities", "role", "skills", "strong", "successful", "support", "team", "work", "working", "years"
  ]);

  // Recognised multi-word skills/terms. Matching phrases first gives a fairer
  // result than treating every word independently.
  var PHRASES = [
    "accounts payable", "accounts receivable", "agile methodology", "artificial intelligence",
    "business development", "change management", "clinical governance", "cloud computing",
    "conflict resolution", "content management", "continuous improvement", "customer experience",
    "customer relationship management", "customer service", "customer success", "data analysis",
    "data entry", "data protection", "dental nursing", "digital marketing", "document control",
    "electronic health records", "event planning", "financial reporting", "front of house",
    "google analytics", "google workspace", "health and safety", "human resources",
    "incident management", "infection control", "information governance", "inventory management",
    "machine learning", "manual handling", "market research", "microsoft excel", "microsoft office",
    "microsoft outlook", "microsoft powerpoint", "microsoft teams", "microsoft word",
    "moving and handling", "natural language processing", "office administration", "patient care",
    "patient education", "performance management", "power bi", "problem solving", "process improvement",
    "product management", "project management", "quality assurance", "quality control",
    "record keeping", "risk assessment", "risk management", "salesforce crm", "search engine optimisation",
    "search engine optimization", "social media", "software development", "stakeholder management",
    "stock control", "supply chain", "team leadership", "technical support", "time management",
    "treatment planning", "user experience", "user interface", "web development"
  ];

  var SYNONYMS = {
    "js": "javascript",
    "ts": "typescript",
    "node": "node.js",
    "nodejs": "node.js",
    "reactjs": "react",
    "vuejs": "vue",
    "postgres": "postgresql",
    "k8s": "kubernetes",
    "ml": "machine learning",
    "ai": "artificial intelligence",
    "crm": "customer relationship management",
    "seo": "search engine optimisation",
    "ux": "user experience",
    "ui": "user interface",
    "optimisation": "optimization",
    "optimise": "optimize",
    "organisation": "organization",
    "organised": "organized"
  };

  function normalizeText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9+#.\s-]/g, " ")
      .replace(/\.(?=\s|$)/g, " ")
      .replace(/(^|\s)\.+/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function canonical(term) {
    var value = normalizeText(term).replace(/^-+|-+$/g, "");
    return SYNONYMS[value] || value;
  }

  function countOccurrences(haystack, needle) {
    if (!needle) return 0;
    var count = 0;
    var index = 0;
    var padded = " " + haystack + " ";
    var target = " " + needle + " ";
    while (true) {
      index = padded.indexOf(target, index);
      if (index === -1) break;
      count += 1;
      index += target.length - 1;
    }
    return count;
  }

  function extractTerms(text, options) {
    options = options || {};
    var normalized = normalizeText(text);
    var counts = new Map();

    PHRASES.forEach(function (phrase) {
      var canonicalPhrase = canonical(phrase);
      var count = countOccurrences(normalized, phrase);
      if (count > 0) counts.set(canonicalPhrase, (counts.get(canonicalPhrase) || 0) + count);
    });

    normalized.split(" ").forEach(function (raw) {
      var term = canonical(raw.replace(/^\.+|\.+$/g, ""));
      if (!term || term.length < 2) return;
      if (/^\d+$/.test(term)) return;
      if (STOP_WORDS.has(term)) return;
      // Words already represented by a matched phrase still count once in the
      // source, but phrase matches carry the meaningful signal. Keep single
      // terms too so niche vocabulary is not lost.
      counts.set(term, (counts.get(term) || 0) + 1);
    });

    var terms = Array.from(counts.entries()).map(function (entry) {
      return { term: entry[0], count: entry[1] };
    });

    terms.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.term.localeCompare(b.term);
    });

    if (options.limit) terms = terms.slice(0, options.limit);
    return terms;
  }

  function termWeight(term, count) {
    var phraseBonus = term.indexOf(" ") !== -1 ? 1.6 : 1;
    // Repeated JD terms matter, with diminishing returns.
    return phraseBonus * (1 + Math.log2(count));
  }

  function hasTerm(normalizedCv, term) {
    if (countOccurrences(normalizedCv, term) > 0) return true;
    // Accept a synonym appearing in the CV for a canonical JD term.
    return Object.keys(SYNONYMS).some(function (alias) {
      return SYNONYMS[alias] === term && countOccurrences(normalizedCv, alias) > 0;
    });
  }

  function analyse(cvText, jobText, options) {
    options = options || {};
    var maxTerms = options.maxTerms || 60;
    var normalizedCv = normalizeText(cvText);
    var jdTerms = extractTerms(jobText, { limit: maxTerms });

    var matched = [];
    var missing = [];
    var totalWeight = 0;
    var matchedWeight = 0;

    jdTerms.forEach(function (item) {
      var weight = termWeight(item.term, item.count);
      totalWeight += weight;
      var record = {
        term: item.term,
        jobCount: item.count,
        cvCount: countOccurrences(normalizedCv, item.term),
        weight: Math.round(weight * 100) / 100
      };
      if (hasTerm(normalizedCv, item.term)) {
        matched.push(record);
        matchedWeight += weight;
      } else {
        missing.push(record);
      }
    });

    var score = totalWeight === 0 ? 0 : Math.round((matchedWeight / totalWeight) * 100);
    var suggestions = buildSuggestions(score, missing, cvText, jobText);

    return {
      score: score,
      matched: matched,
      missing: missing,
      totalTerms: jdTerms.length,
      matchedCount: matched.length,
      missingCount: missing.length,
      suggestions: suggestions
    };
  }

  function buildSuggestions(score, missing, cvText, jobText) {
    var suggestions = [];

    if (!String(jobText || "").trim()) {
      return ["Paste a job description to see which terms your CV already covers."];
    }
    if (!String(cvText || "").trim()) {
      return ["Paste your CV text to compare it with this job description."];
    }

    if (score >= 75) {
      suggestions.push("Strong keyword coverage. Check that every matched term is backed by a real example, result, or responsibility.");
    } else if (score >= 50) {
      suggestions.push("Reasonable coverage. Add evidence for the highest-value missing terms only where you genuinely have that experience.");
    } else {
      suggestions.push("Low coverage. Re-read the advert and mirror its exact language for skills you can honestly evidence; do not copy requirements you cannot prove.");
    }

    if (missing.length) {
      var top = missing.slice(0, 5).map(function (item) { return item.term; }).join(", ");
      suggestions.push("Prioritise these missing terms if they are true for you: " + top + ".");
    }

    if (!/\d/.test(cvText)) {
      suggestions.push("Add measurable outcomes where possible, such as patient numbers, caseload, savings, response times, or team size.");
    }
    if (cvText.trim().split(/\s+/).length < 120) {
      suggestions.push("Your CV text is quite short. A concise profile, key skills section, and achievement bullets usually give recruiters and ATS software more to match.");
    }
    suggestions.push("Keep the wording human and specific. Keyword stuffing can look dishonest and may hurt you at interview.");
    return suggestions;
  }

  function formatReport(result) {
    function list(items) {
      return items.length ? items.map(function (item) { return "- " + item.term; }).join("\n") : "- None";
    }
    return [
      "Resume Match Analyzer report",
      "Match score: " + result.score + "%",
      "Matched terms: " + result.matchedCount + " of " + result.totalTerms,
      "",
      "Matched terms",
      list(result.matched),
      "",
      "Missing terms",
      list(result.missing),
      "",
      "Suggestions",
      result.suggestions.map(function (s) { return "- " + s; }).join("\n"),
      "",
      "Note: This is a keyword-coverage estimate, not a hiring decision. Only add terms you can honestly evidence."
    ].join("\n");
  }

  var api = {
    analyse: analyse,
    analyze: analyse,
    extractTerms: extractTerms,
    formatReport: formatReport,
    normalizeText: normalizeText
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.ResumeAnalyzer = api;
})(typeof window !== "undefined" ? window : globalThis);
