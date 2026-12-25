import { calculatePercentage } from "../lib/calculators.js";
import { formatNumber } from "../lib/format.js";

function updateAll() {
  // Mode 1: X% of Y
  const m1 = calculatePercentage.percentOf(
    document.getElementById("m1-x")?.value,
    document.getElementById("m1-y")?.value
  );
  const m1Out = document.getElementById("m1-out");
  if (m1Out) m1Out.textContent = m1 === null ? "—" : formatNumber(m1, 4);

  // Mode 2: X is what % of Y
  const m2 = calculatePercentage.whatPercent(
    document.getElementById("m2-x")?.value,
    document.getElementById("m2-y")?.value
  );
  const m2Out = document.getElementById("m2-out");
  if (m2Out) m2Out.textContent = m2 === null ? "—" : `${formatNumber(m2, 4)}%`;

  // Mode 3: % increase / decrease from A to B
  const m3 = calculatePercentage.percentChange(
    document.getElementById("m3-a")?.value,
    document.getElementById("m3-b")?.value
  );
  const m3Out = document.getElementById("m3-out");
  if (m3Out) {
    if (!m3) m3Out.textContent = "—";
    else {
      const sign = m3.percent > 0 ? "+" : "";
      m3Out.textContent = `${sign}${formatNumber(m3.percent, 4)}% (${m3.direction})`;
    }
  }

  // Mode 4: Reverse percentage
  const m4 = calculatePercentage.reversePercent(
    document.getElementById("m4-val")?.value,
    document.getElementById("m4-pct")?.value,
    document.getElementById("m4-mode")?.value || "of"
  );
  const m4Out = document.getElementById("m4-out");
  if (m4Out) m4Out.textContent = m4 === null ? "—" : formatNumber(m4, 4);
}

document.addEventListener("DOMContentLoaded", () => {
  ["m1-x", "m1-y", "m2-x", "m2-y", "m3-a", "m3-b", "m4-val", "m4-pct", "m4-mode"].forEach((id) => {
    const el = document.getElementById(id);
    el?.addEventListener("input", updateAll);
    el?.addEventListener("change", updateAll);
  });
  updateAll();
});
