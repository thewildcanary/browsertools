import { calculateCompoundInterest } from "../lib/calculators.js";
import { formatCurrency, triggerDownload } from "../lib/format.js";

let latestData = null;

function renderChart(res) {
  const container = document.getElementById("growth-chart");
  if (!container) return;

  const W = 720;
  const H = 260;
  const padL = 68;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxVal = Math.max(1, res.finalBalance);
  const count = res.yearly.length;
  const gap = count > 25 ? 2 : 5;
  const barW = Math.max(4, (plotW - gap * (count - 1)) / count);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const v = maxVal * t;
    const y = padT + plotH - t * plotH;
    const label = v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${Math.round(v)}`;
    return `
      <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#64748b">${label}</text>
    `;
  });

  const bars = res.yearly.map((row, idx) => {
    const x = padL + idx * (barW + gap);
    const totalH = (row.endBalance / maxVal) * plotH;
    const contribH = (row.cumulativeContributions / maxVal) * plotH;
    const interestH = Math.max(0, totalH - contribH);

    const yContrib = padT + plotH - contribH;
    const yInterest = yContrib - interestH;

    const showLabel = count <= 15 || idx === 0 || idx === count - 1 || (idx + 1) % 5 === 0;
    const xLabel = showLabel
      ? `<text x="${x + barW / 2}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#64748b">Y${row.year}</text>`
      : "";

    return `
      <g>
        <title>Year ${row.year}: Balance ${formatCurrency(row.endBalance, 0)} (Contributions: ${formatCurrency(row.cumulativeContributions, 0)}, Interest: ${formatCurrency(row.cumulativeInterest, 0)})</title>
        <rect x="${x}" y="${yContrib}" width="${barW}" height="${contribH}" fill="#2563eb" rx="2" />
        <rect x="${x}" y="${yInterest}" width="${barW}" height="${interestH}" fill="#10b981" rx="2" />
        ${xLabel}
      </g>
    `;
  });

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Compound interest growth chart">
      ${yTicks.join("")}
      ${bars.join("")}
    </svg>
  `;
}

function render() {
  const res = calculateCompoundInterest({
    principal: document.getElementById("ci-principal")?.value,
    monthlyContribution: document.getElementById("ci-monthly")?.value,
    annualRate: document.getElementById("ci-rate")?.value,
    compoundsPerYear: document.getElementById("ci-freq")?.value,
    years: document.getElementById("ci-years")?.value,
  });
  latestData = res;

  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  set("out-final-balance", formatCurrency(res.finalBalance, 0));
  set("out-total-contrib", formatCurrency(res.totalContributions, 0));
  set("out-total-interest", formatCurrency(res.totalInterest, 0));
  const mult = res.totalContributions > 0 ? res.finalBalance / res.totalContributions : 0;
  set("out-growth-mult", `${mult.toFixed(2)}×`);

  renderChart(res);

  const tbody = document.getElementById("ci-tbody");
  if (tbody) {
    tbody.innerHTML = res.yearly
      .map(
        (r) => `
        <tr>
          <td>Year ${r.year}</td>
          <td>${formatCurrency(r.startBalance, 0)}</td>
          <td>${formatCurrency(r.contributions, 0)}</td>
          <td>${formatCurrency(r.interest, 0)}</td>
          <td><strong>${formatCurrency(r.endBalance, 0)}</strong></td>
        </tr>`
      )
      .join("");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  ["ci-principal", "ci-monthly", "ci-rate", "ci-freq", "ci-years"].forEach((id) => {
    const el = document.getElementById(id);
    el?.addEventListener("input", render);
    el?.addEventListener("change", render);
  });

  document.getElementById("export-ci-csv")?.addEventListener("click", () => {
    if (!latestData) return;
    const lines = ["Year,Start Balance,Yearly Contributions,Yearly Interest,End Balance"];
    for (const r of latestData.yearly) {
      lines.push([r.year, r.startBalance.toFixed(2), r.contributions.toFixed(2), r.interest.toFixed(2), r.endBalance.toFixed(2)].join(","));
    }
    triggerDownload(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), "compound-interest.csv");
  });

  render();
});
