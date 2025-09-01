
document.addEventListener("DOMContentLoaded", () => {
  const binaryContainer = document.createElement("div");
  binaryContainer.className = "binary-bg";

  const createBit = () => {
    const span = document.createElement("span");
    span.style.left = `${Math.random() * 100}vw`;
    span.style.animationDuration = `${4 + Math.random() * 4}s`;
    span.style.fontSize = `${12 + Math.random() * 8}px`;
    span.textContent = Math.random() > 0.5 ? "0" : "1";
    span.style.animationDelay = `${Math.random() * 5}s`;
    binaryContainer.appendChild(span);

    setTimeout(() => {
      binaryContainer.removeChild(span);
      createBit();  // Loop to keep generating bits
    }, (parseFloat(span.style.animationDuration) + 1) * 1000);
  };

  for (let i = 0; i < 60; i++) createBit();

  document.body.appendChild(binaryContainer);
});
