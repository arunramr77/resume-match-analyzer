# Resume Match Analyzer

A privacy-first browser tool that compares CV/resume text with a job description and shows:

- a keyword-coverage match score;
- matched terms already present in the CV;
- missing terms from the job description;
- practical, honest suggestions for improving the application;
- a copyable/downloadable plain-text report.

**No server. No upload. No account. No analytics. No tracking.** The analysis runs entirely in the user's browser, which matters because CVs contain personal information.

## Why this exists

Job seekers are often told to “tailor your CV”, but that advice is vague. Many online checkers also require uploading a CV to an unknown service. Resume Match Analyzer gives a transparent first check that anyone can inspect, run offline after downloading, and use without handing over personal data.

It is deliberately honest about its limits: the score estimates keyword coverage only. It does not predict shortlisting, judge experience quality, or encourage keyword stuffing. Users are reminded to add only terms they can genuinely evidence.

## Features

- Paste CV and job-description text, or open local `.txt` files.
- Recognises common multi-word skills such as `customer service`, `patient education`, `data protection`, and `project management`.
- Handles a small set of common synonyms, for example `JS` → `JavaScript` and `SEO` → `search engine optimisation`.
- Weights repeated job-description terms and multi-word phrases slightly more heavily.
- Removes common job-advert filler so the score focuses on meaningful vocabulary.
- Accessible labels, keyboard shortcut (`Ctrl/⌘ + Enter`), responsive layout, and reduced-motion support.
- Copy or download a plain-text report.
- No dependencies and no build step.

## Run locally

Clone or download the repository, then either:

1. Open `index.html` directly in a browser; or
2. Serve the folder with any static file server, for example:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Run tests

The core logic in `analyzer.js` is dependency-free and can be tested with Node.js:

```bash
node tests/analyzer.test.js
```

## How the score works

1. Important single terms and recognised phrases are extracted from the job description.
2. Stop words and common advert filler are removed.
3. Repeated terms receive diminishing additional weight; multi-word phrases receive a modest bonus.
4. The CV is checked for each term and selected synonyms.
5. The score is matched keyword weight divided by total keyword weight, rounded to a whole percentage.

## Project structure

```text
.
├── index.html          # Page structure and accessible labels
├── styles.css          # Responsive styling
├── analyzer.js         # Pure, testable matching logic
├── app.js              # Browser UI wiring
├── tests/
│   └── analyzer.test.js
├── LICENSE
└── README.md
```

## Limitations and responsible use

- This is not an ATS simulator and does not know any employer's ranking system.
- Keyword presence is not proof of competence.
- Do not add qualifications, tools, registrations, or experience you do not have.
- Review the final CV yourself for accuracy, clarity, and human readability.

## Contributing

Issues and pull requests are welcome, especially for:

- additional recognised skill phrases;
- synonym and spelling-variant handling;
- accessibility improvements;
- translations;
- tests using realistic, anonymised job descriptions.

Please do not include real CVs or personal data in issues, tests, or pull requests.

## Licence

MIT — see [LICENSE](LICENSE).
