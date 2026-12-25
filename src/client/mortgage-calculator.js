import { amortizationToCsv, calculateMortgage } from "../lib/calculators.js";
import { formatCurrency, triggerDownload } from "../lib/format.js";

let latestResult = null;

function render() {
  const res = calculateMortgage({
    homePrice: document.getElementById("home-price")?.value,
    downPayment: document.getElementById("down-payment")?.value,
    downPaymentType: document.getElementById("down-type")?.value || "percent",
    annualRate: document.getElementById("interest-rate")?.value,
    termYears: document.getElementById("loan-term")?.value,
    annualPropertyTax: document.getElementById("property-tax")?.value,
    annualInsurance: document.getElementById("home-insurance")?.value,
    monthlyHoa: document.getElementById("monthly-hoa")?.value,
  });
  latestResult = res;

  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  set("out-monthly-total", formatCurrency(res.totalMonthlyPayment));
  set("out-monthly-pi", formatCurrency(res.monthlyPrincipalAndInterest));
  set("out-monthly-pi-leg", formatCurrency(res.monthlyPrincipalAndInterest) + "/mo");
  set("out-monthly-tax", formatCurrency(res.monthlyTax));
  set("out-monthly-ins", formatCurrency(res.monthlyInsurance));
  set("out-monthly-hoa", formatCurrency(res.monthlyHoa));
  set("out-loan-amount", formatCurrency(res.loanAmount, 0));
  set("out-down-amount", `${formatCurrency(res.downAmount, 0)} (${res.downPercent.toFixed(1)}%)`);
  set("out-total-interest", formatCurrency(res.totalInterest, 0));
  set("out-total-cost", formatCurrency(res.totalLoanCost, 0));

  // Breakdown bar
  const bar = document.getElementById("payment-bar");
  if (bar && res.totalMonthlyPayment > 0) {
    const pct = (v) => `${((v / res.totalMonthlyPayment) * 100).toFixed(2)}%`;
    bar.innerHTML = `
      <span class="seg-pi" style="width:${pct(res.monthlyPrincipalAndInterest)}" title="Principal & Interest"></span>
      <span class="seg-tax" style="width:${pct(res.monthlyTax)}" title="Property Tax"></span>
      <span class="seg-ins" style="width:${pct(res.monthlyInsurance)}" title="Insurance"></span>
      <span class="seg-hoa" style="width:${pct(res.monthlyHoa)}" title="HOA"></span>
    `;
  }

  // Amortization table (yearly summary or monthly)
  const viewMode = document.getElementById("schedule-view")?.value || "yearly";
  const tbody = document.getElementById("amort-tbody");
  if (!tbody) return;

  if (viewMode === "monthly") {
    tbody.innerHTML = res.schedule
      .map(
        (r) => `
        <tr>
          <td>Month ${r.month}</td>
          <td>${formatCurrency(r.payment)}</td>
          <td>${formatCurrency(r.principal)}</td>
          <td>${formatCurrency(r.interest)}</td>
          <td>${formatCurrency(r.balance)}</td>
        </tr>`
      )
      .join("");
  } else {
    const rows = [];
    for (let y = 0; y < res.termYears; y++) {
      const slice = res.schedule.slice(y * 12, (y + 1) * 12);
      if (slice.length === 0) break;
      const payment = slice.reduce((s, r) => s + r.payment, 0);
      const principal = slice.reduce((s, r) => s + r.principal, 0);
      const interest = slice.reduce((s, r) => s + r.interest, 0);
      const balance = slice[slice.length - 1].balance;
      rows.push(`
        <tr>
          <td>Year ${y + 1}</td>
          <td>${formatCurrency(payment)}</td>
          <td>${formatCurrency(principal)}</td>
          <td>${formatCurrency(interest)}</td>
          <td>${formatCurrency(balance)}</td>
        </tr>`);
    }
    tbody.innerHTML = rows.join("");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const ids = [
    "home-price",
    "down-payment",
    "down-type",
    "interest-rate",
    "loan-term",
    "property-tax",
    "home-insurance",
    "monthly-hoa",
    "schedule-view",
  ];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    el?.addEventListener("input", render);
    el?.addEventListener("change", render);
  });

  document.getElementById("export-csv-btn")?.addEventListener("click", () => {
    if (!latestResult) return;
    const csv = amortizationToCsv(latestResult.schedule);
    triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8" }), "mortgage-amortization.csv");
  });

  render();
});
