let currentScanType = null;
let lastScannedContent = "";
let lastScanResult = "";

// === URL Scan ===
document.getElementById("scanUrlBtn").addEventListener("click", async () => {
  const url = document.getElementById("urlInput").value.trim();
  if (!url) return showResult("Please enter a URL.");
  currentScanType = "url";
  lastScannedContent = url;

  try {
    const res = await fetch("http://127.0.0.1:5000/scan-url-v1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url })
    });
    const data = await res.json();
    lastScanResult = data.result;
    showResult(data.result);
  } catch (err) {
    showResult("Error scanning URL.");
    console.error("Scan URL error:", err);
  }
});

// === Email Scan ===
document.getElementById("scanEmailBtn").addEventListener("click", async () => {
  const emailText = document.getElementById("emailInput").value.trim();
  if (!emailText) return showResult("Please paste email content.");
  currentScanType = "email";
  lastScannedContent = emailText;

  try {
    const res = await fetch("http://127.0.0.1:5000/scan-email-v1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailText })
    });
    const data = await res.json();
    lastScanResult = data.result;
    showResult(data.result);
  } catch (err) {
    showResult("Error scanning email.");
    console.error("Scan Email error:", err);
  }
});

// === Display Result & Show Feedback Buttons ===
function showResult(message) {
  const resultBox = document.getElementById("resultBox");
  resultBox.style.display = "block";
  resultBox.style.opacity = "1";
  resultBox.innerText = message;

  const feedbackBox = document.getElementById("feedbackBox");
  feedbackBox.style.display = "block";
}

// === Send Feedback to Flask Server ===
function storeFeedback(result) {
  const log = {
    timestamp: new Date().toISOString(),
    type: currentScanType,
    content: lastScannedContent,
    prediction: lastScanResult,
    feedback: result
  };

  fetch("http://127.0.0.1:5000/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(log)
  })
  .then(res => res.json())
  .then(response => console.log("[Feedback Sync]", response))
  .catch(error => console.error("[Feedback Error]", error));

  document.getElementById("feedbackBox").style.display = "none";
}

// === Feedback Button Handlers ===
document.getElementById("feedback-yes").onclick = () => storeFeedback("correct");
document.getElementById("feedback-no").onclick = () => storeFeedback("incorrect");

// === Auto-Scan Toggle Persistence ===
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("autoScanToggle");
  chrome.storage.sync.get(["autoScanEnabled"], (result) => {
    toggle.checked = result.autoScanEnabled || false;
  });

  toggle.addEventListener("change", () => {
    chrome.storage.sync.set({ autoScanEnabled: toggle.checked });
  });
});

// === Manual Scan Button Handler ===
document.getElementById("scanPageBtn").addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      function: () => window.dispatchEvent(new CustomEvent("manual-scan"))
    });
  });
});
