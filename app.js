(function () {
  "use strict";

  var cvText = document.getElementById("cvText");
  var jobText = document.getElementById("jobText");
  var results = document.getElementById("results");
  var lastReport = "";

  var SAMPLE_CV = [
    "Dental professional with practice management and patient education experience.",
    "Explained treatment options, costs, and aftercare clearly so patients felt informed and relaxed.",
    "Managed appointments, patient records, stock control, infection control, and front of house enquiries.",
    "Used Microsoft Excel and Microsoft Outlook for rotas, reports, and follow-up messages.",
    "Supported a team caring for more than 100 active patients and coordinated complex treatment planning."
  ].join("\n");

  var SAMPLE_JOB = [
    "We are looking for a patient coordinator with excellent customer service and patient education skills.",
    "You will manage appointments, patient records, treatment planning follow-up, and front of house enquiries.",
    "Experience with Microsoft Excel, Microsoft Outlook, infection control, stock control, and record keeping is required.",
    "Knowledge of data protection, health and safety, and quality assurance would be an advantage."
  ].join("\n");

  function wordCount(text) {
    var trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  function updateCounts() {
    document.getElementById("cvCount").textContent = wordCount(cvText.value) + " words";
    document.getElementById("jobCount").textContent = wordCount(jobText.value) + " words";
  }

  function renderChips(id, items, emptyText) {
    var list = document.getElementById(id);
    list.textContent = "";
    if (!items.length) {
      var empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = emptyText;
      list.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item.term;
      li.title = "Appears " + item.jobCount + " time(s) in the job description";
      list.appendChild(li);
    });
  }

  function analyse() {
    var result = window.ResumeAnalyzer.analyse(cvText.value, jobText.value);
    lastReport = window.ResumeAnalyzer.formatReport(result);

    document.getElementById("scoreValue").textContent = result.score;
    document.getElementById("meterFill").style.width = result.score + "%";
    document.getElementById("scoreSummary").textContent =
      result.matchedCount + " of " + result.totalTerms + " important job-description terms found in your CV.";
    document.getElementById("matchedCount").textContent = result.matchedCount;
    document.getElementById("missingCount").textContent = result.missingCount;
    renderChips("matchedList", result.matched, "No matched terms yet.");
    renderChips("missingList", result.missing, "No missing terms found.");

    var suggestions = document.getElementById("suggestions");
    suggestions.textContent = "";
    result.suggestions.forEach(function (text) {
      var li = document.createElement("li");
      li.textContent = text;
      suggestions.appendChild(li);
    });

    document.getElementById("reportStatus").textContent = "";
    results.hidden = false;
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function readLocalTextFile(input, target) {
    var file = input.files && input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      target.value = String(reader.result || "");
      updateCounts();
    };
    reader.readAsText(file);
  }

  document.getElementById("analyse").addEventListener("click", analyse);
  document.getElementById("loadSample").addEventListener("click", function () {
    cvText.value = SAMPLE_CV;
    jobText.value = SAMPLE_JOB;
    updateCounts();
    analyse();
  });
  document.getElementById("clearAll").addEventListener("click", function () {
    cvText.value = "";
    jobText.value = "";
    document.getElementById("cvFile").value = "";
    document.getElementById("jobFile").value = "";
    results.hidden = true;
    lastReport = "";
    updateCounts();
    cvText.focus();
  });

  [cvText, jobText].forEach(function (element) {
    element.addEventListener("input", updateCounts);
    element.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") analyse();
    });
  });

  document.getElementById("cvFile").addEventListener("change", function (event) {
    readLocalTextFile(event.target, cvText);
  });
  document.getElementById("jobFile").addEventListener("change", function (event) {
    readLocalTextFile(event.target, jobText);
  });

  document.getElementById("copyReport").addEventListener("click", function () {
    var status = document.getElementById("reportStatus");
    if (!lastReport) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastReport).then(function () {
        status.textContent = "Report copied.";
      }, function () {
        status.textContent = "Copy failed in this browser; use Download instead.";
      });
    } else {
      status.textContent = "Clipboard is unavailable; use Download instead.";
    }
  });

  document.getElementById("downloadReport").addEventListener("click", function () {
    if (!lastReport) return;
    var blob = new Blob([lastReport], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "resume-match-report.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    document.getElementById("reportStatus").textContent = "Report downloaded.";
  });

  updateCounts();
})();
