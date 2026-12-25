/**
 * Pure financial & everyday math calculators for BrowserTools.
 */

export function calculateMortgage({
  homePrice,
  downPayment = 0,
  downPaymentType = "percent", // "percent" | "dollar"
  annualRate = 6.5,
  termYears = 30,
  annualPropertyTax = 0,
  annualInsurance = 0,
  monthlyHoa = 0,
}) {
  const price = Math.max(0, Number(homePrice) || 0);
  const rawDown = Math.max(0, Number(downPayment) || 0);
  const downAmount =
    downPaymentType === "percent" ? Math.min(price, (price * rawDown) / 100) : Math.min(price, rawDown);
  const downPercent = price > 0 ? (downAmount / price) * 100 : 0;
  const loanAmount = Math.max(0, price - downAmount);
  const years = Math.max(1, Math.round(Number(termYears) || 30));
  const totalMonths = years * 12;
  const rate = Math.max(0, Number(annualRate) || 0);
  const monthlyRate = rate / 100 / 12;

  let monthlyPrincipalAndInterest = 0;
  if (loanAmount > 0) {
    if (monthlyRate === 0) {
      monthlyPrincipalAndInterest = loanAmount / totalMonths;
    } else {
      const factor = Math.pow(1 + monthlyRate, totalMonths);
      monthlyPrincipalAndInterest = (loanAmount * (monthlyRate * factor)) / (factor - 1);
    }
  }

  const monthlyTax = Math.max(0, Number(annualPropertyTax) || 0) / 12;
  const monthlyInsurance = Math.max(0, Number(annualInsurance) || 0) / 12;
  const hoa = Math.max(0, Number(monthlyHoa) || 0);
  const totalMonthlyPayment = monthlyPrincipalAndInterest + monthlyTax + monthlyInsurance + hoa;

  const schedule = [];
  let balance = loanAmount;
  let totalInterest = 0;

  for (let month = 1; month <= totalMonths; month++) {
    const interest = balance * monthlyRate;
    let principal = monthlyPrincipalAndInterest - interest;
    if (month === totalMonths || principal > balance) {
      principal = balance;
    }
    const payment = principal + interest;
    balance = Math.max(0, balance - principal);
    totalInterest += interest;

    schedule.push({
      month,
      payment,
      principal,
      interest,
      balance,
    });
  }

  return {
    homePrice: price,
    downAmount,
    downPercent,
    loanAmount,
    termYears: years,
    totalMonths,
    annualRate: rate,
    monthlyPrincipalAndInterest,
    monthlyTax,
    monthlyInsurance,
    monthlyHoa: hoa,
    totalMonthlyPayment,
    totalInterest,
    totalLoanCost: loanAmount + totalInterest,
    schedule,
  };
}

export function amortizationToCsv(schedule) {
  const lines = ["Month,Payment,Principal,Interest,Remaining Balance"];
  for (const row of schedule) {
    lines.push(
      [
        row.month,
        row.payment.toFixed(2),
        row.principal.toFixed(2),
        row.interest.toFixed(2),
        row.balance.toFixed(2),
      ].join(",")
    );
  }
  return lines.join("\r\n");
}

export function calculateCompoundInterest({
  principal = 0,
  monthlyContribution = 0,
  annualRate = 7,
  compoundsPerYear = 12,
  years = 10,
}) {
  const P = Math.max(0, Number(principal) || 0);
  const contrib = Math.max(0, Number(monthlyContribution) || 0);
  const r = Math.max(0, Number(annualRate) || 0) / 100;
  const n = Math.max(1, Math.round(Number(compoundsPerYear) || 12));
  const totalYears = Math.max(1, Math.min(100, Math.round(Number(years) || 1)));

  // Monthly simulation with exact effective monthly rate matching compounding frequency n:
  // (1 + r/n)^(n/12) - 1
  const effectiveMonthlyRate = r === 0 ? 0 : Math.pow(1 + r / n, n / 12) - 1;

  let balance = P;
  let totalContributions = P;
  let totalInterest = 0;
  const yearly = [];

  for (let year = 1; year <= totalYears; year++) {
    const startBalance = balance;
    let yearContributions = 0;
    let yearInterest = 0;

    for (let m = 0; m < 12; m++) {
      const interest = balance * effectiveMonthlyRate;
      balance += interest + contrib;
      yearInterest += interest;
      yearContributions += contrib;
    }

    totalContributions += yearContributions;
    totalInterest += yearInterest;

    yearly.push({
      year,
      startBalance,
      contributions: yearContributions,
      cumulativeContributions: totalContributions,
      interest: yearInterest,
      cumulativeInterest: totalInterest,
      endBalance: balance,
    });
  }

  return {
    principal: P,
    monthlyContribution: contrib,
    annualRate: r * 100,
    compoundsPerYear: n,
    years: totalYears,
    finalBalance: balance,
    totalContributions,
    totalInterest,
    yearly,
  };
}

export const calculatePercentage = {
  // Mode 1: What is X% of Y?
  percentOf(percent, base) {
    const x = Number(percent);
    const y = Number(base);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return (x / 100) * y;
  },

  // Mode 2: X is what % of Y?
  whatPercent(part, whole) {
    const x = Number(part);
    const y = Number(whole);
    if (!Number.isFinite(x) || !Number.isFinite(y) || y === 0) return null;
    return (x / y) * 100;
  },

  // Mode 3: Percentage increase / decrease from A to B
  percentChange(fromVal, toVal) {
    const a = Number(fromVal);
    const b = Number(toVal);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0) return null;
    const diff = b - a;
    return {
      diff,
      percent: (diff / Math.abs(a)) * 100,
      direction: diff > 0 ? "increase" : diff < 0 ? "decrease" : "none",
    };
  },

  // Mode 4: Reverse percentage — Y is X% of what? OR Final after +/- X% change -> original
  reversePercent(finalVal, percent, mode = "of") {
    const y = Number(finalVal);
    const x = Number(percent);
    if (!Number.isFinite(y) || !Number.isFinite(x)) return null;
    if (mode === "of") {
      if (x === 0) return null;
      return y / (x / 100);
    }
    if (mode === "after_increase") {
      const denom = 1 + x / 100;
      if (denom === 0) return null;
      return y / denom;
    }
    if (mode === "after_decrease") {
      const denom = 1 - x / 100;
      if (denom === 0) return null;
      return y / denom;
    }
    return null;
  },
};
