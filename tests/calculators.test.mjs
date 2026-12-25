import test from "node:test";
import assert from "node:assert/strict";
import {
  amortizationToCsv,
  calculateCompoundInterest,
  calculateMortgage,
  calculatePercentage,
} from "../src/lib/calculators.js";

test("Mortgage calculator matches standard 30-year fixed amortization", () => {
  // $400,000 home, 20% down => $320,000 loan at 6% for 30 years => P&I = $1,918.56
  const res = calculateMortgage({
    homePrice: 400000,
    downPayment: 20,
    downPaymentType: "percent",
    annualRate: 6,
    termYears: 30,
    annualPropertyTax: 3600,
    annualInsurance: 1200,
    monthlyHoa: 100,
  });

  assert.equal(res.loanAmount, 320000);
  assert.equal(res.downAmount, 80000);
  assert.ok(Math.abs(res.monthlyPrincipalAndInterest - 1918.56) < 0.02);
  assert.ok(Math.abs(res.totalMonthlyPayment - (1918.56 + 300 + 100 + 100)) < 0.02);
  assert.equal(res.schedule.length, 360);
  assert.ok(res.schedule[359].balance < 0.01);

  const csv = amortizationToCsv(res.schedule);
  assert.equal(csv.split("\r\n").length, 361);
});

test("Mortgage calculator handles 0% rate and dollar down payment", () => {
  const res = calculateMortgage({
    homePrice: 120000,
    downPayment: 20000,
    downPaymentType: "dollar",
    annualRate: 0,
    termYears: 10,
  });
  assert.equal(res.loanAmount, 100000);
  assert.ok(Math.abs(res.monthlyPrincipalAndInterest - 100000 / 120) < 0.01);
  assert.equal(res.totalInterest, 0);
});

test("Compound interest calculator matches exact compounding formula", () => {
  // $10,000 principal, $0/mo, 10% annual compounded annually for 10 years => 10000 * 1.1^10 = 25937.42
  const annual = calculateCompoundInterest({
    principal: 10000,
    monthlyContribution: 0,
    annualRate: 10,
    compoundsPerYear: 1,
    years: 10,
  });
  assert.ok(Math.abs(annual.finalBalance - 25937.4246) < 0.05);
  assert.equal(annual.totalContributions, 10000);
  assert.equal(annual.yearly.length, 10);

  // With monthly contributions
  const monthly = calculateCompoundInterest({
    principal: 5000,
    monthlyContribution: 200,
    annualRate: 6,
    compoundsPerYear: 12,
    years: 5,
  });
  assert.equal(monthly.totalContributions, 5000 + 200 * 60);
  assert.ok(monthly.totalInterest > 0);
  assert.ok(Math.abs(monthly.finalBalance - (monthly.totalContributions + monthly.totalInterest)) < 0.01);
});

test("Percentage calculator covers all 4 modes and zero guards", () => {
  assert.equal(calculatePercentage.percentOf(15, 240), 36);
  assert.equal(calculatePercentage.whatPercent(45, 180), 25);
  assert.equal(calculatePercentage.whatPercent(10, 0), null);

  const up = calculatePercentage.percentChange(80, 100);
  assert.equal(up.percent, 25);
  assert.equal(up.direction, "increase");

  const down = calculatePercentage.percentChange(200, 150);
  assert.equal(down.percent, -25);
  assert.equal(down.direction, "decrease");
  assert.equal(calculatePercentage.percentChange(0, 10), null);

  assert.equal(calculatePercentage.reversePercent(120, 20, "of"), 600);
  assert.equal(calculatePercentage.reversePercent(120, 20, "after_increase"), 100);
  assert.equal(calculatePercentage.reversePercent(80, 20, "after_decrease"), 100);
  assert.equal(calculatePercentage.reversePercent(100, 0, "of"), null);
});
