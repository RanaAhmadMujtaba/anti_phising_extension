chrome.storage.sync.get(['autoScanEnabled'], function (result) {
  if (!result.autoScanEnabled) return;
  if (!location.href.includes("mail.google.com")) return;

  console.log("[PhishingPlugin] Gmail page detected. Waiting for email content...");

  const observer = new MutationObserver(() => {
    const subjectNode = document.querySelector("h2.hP");
    const bodyNode = document.querySelector("div.a3s");

    if (subjectNode && bodyNode && bodyNode.innerText.trim().length > 20) {
      const subject = subjectNode.innerText.trim();
      const body = bodyNode.innerText.trim();
      const fullEmail = `${subject}\n\n${body}`;

      observer.disconnect();

      fetch("http://127.0.0.1:5000/scan-email-v1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fullEmail })
      })
      .then(res => res.json())
      .then(data => {
        console.log("[PhishingPlugin] Scan result:", data);
        if (data.result) {
          showResultIcon(subjectNode, data.result);
          if (data.result.toLowerCase().includes("phishing")) {
            showGmailBanner(data.result, subject, body);
          }
        }
      })
      .catch(err => console.error("Error scanning email:", err));
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  function showResultIcon(subjectNode, resultText) {
    if (document.getElementById("phishing-status-label")) return;

    const label = document.createElement("span");
    label.id = "phishing-status-label";
    label.style.marginLeft = "12px";
    label.style.padding = "4px 8px";
    label.style.borderRadius = "5px";
    label.style.fontSize = "12px";
    label.style.fontWeight = "bold";
    label.style.verticalAlign = "middle";

    if (resultText.toLowerCase().includes("phishing")) {
      label.style.backgroundColor = "#ff4d4d";
      label.style.color = "#fff";
      label.innerText = "🚨 Phishing Detected";
    } else {
      label.style.backgroundColor = "#00cc66";
      label.style.color = "#fff";
      label.innerText = "✅ Safe Email";
    }

    subjectNode.parentNode.appendChild(label);
  }

  function showGmailBanner(message, subject, body) {
    const banner = document.createElement("div");
    banner.style.position = "fixed";
    banner.style.top = "0";
    banner.style.left = "0";
    banner.style.width = "100%";
    banner.style.backgroundColor = "#ff4d4d";
    banner.style.color = "#fff";
    banner.style.padding = "12px 16px";
    banner.style.fontSize = "14px";
    banner.style.zIndex = "999999";
    banner.style.boxShadow = "0 2px 8px rgba(0,0,0,0.2)";
    banner.style.display = "flex";
    banner.style.flexDirection = "column";
    banner.style.alignItems = "center";

    const text = document.createElement("div");
    text.innerHTML = `🚨 <strong>${message}</strong>`;
    banner.appendChild(text);

    const feedbackRow = document.createElement("div");
    feedbackRow.style.marginTop = "8px";

    const yesBtn = document.createElement("button");
    yesBtn.textContent = "Yes";
    yesBtn.dataset.fb = "correct";

    const noBtn = document.createElement("button");
    noBtn.textContent = "No";
    noBtn.dataset.fb = "incorrect";

    [yesBtn, noBtn].forEach(btn => {
      btn.style.margin = "6px";
      btn.style.padding = "6px 16px";
      btn.style.borderRadius = "50px";
      btn.style.background = "#1a301a";
      btn.style.border = "2px solid #00cc66";
      btn.style.color = "#caffca";
      btn.style.cursor = "pointer";

      btn.onclick = () => {
        const log = {
          timestamp: new Date().toISOString(),
          type: "email-auto",
          content: subject + "\n" + body,
          prediction: message,
          feedback: btn.dataset.fb
        };

        fetch("http://127.0.0.1:5000/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(log)
        }).then(res => res.json()).then(console.log).catch(console.error);

        banner.remove();
      };

      feedbackRow.appendChild(btn);
    });

    const closeBtn = document.createElement("span");
    closeBtn.innerText = "✖";
    closeBtn.style.cursor = "pointer";
    closeBtn.style.position = "absolute";
    closeBtn.style.top = "10px";
    closeBtn.style.right = "16px";
    closeBtn.style.fontSize = "18px";
    closeBtn.onclick = () => banner.remove();

    banner.appendChild(feedbackRow);
    banner.appendChild(closeBtn);
    document.body.prepend(banner);

    setTimeout(() => {
      banner.style.opacity = "0";
      setTimeout(() => banner.remove(), 500);
    }, 10000);
  }
});
