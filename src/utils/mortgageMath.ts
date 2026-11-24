export function calculateMonthlyPayment(
  loanAmount: number,
  annualRatePct: number,
  termYears: number = 30
): number {
  if (loanAmount <= 0) return 0;
  if (annualRatePct <= 0) return loanAmount / (termYears * 12);
  const monthlyRate = annualRatePct / 100 / 12;
  const totalMonths = termYears * 12;
  return (
    (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths))) /
    (Math.pow(1 + monthlyRate, totalMonths) - 1)
  );
}

export interface BuydownResults {
  loanAmount: number;
  noteRate: number;
  noteMonthlyPI: number;
  year1Rate: number;
  year1MonthlyPI: number;
  year1MonthlySavings: number;
  year1TotalSavings: number;
  year2Rate: number;
  year2MonthlyPI: number;
  year2MonthlySavings: number;
  year2TotalSavings: number;
  totalConcessionCost: number;
  permanentPointsRate: number;
  permanentPointsMonthlyPI: number;
  permanentPointsMonthlySavings: number;
  permanentPointsCost: number;
  permanentBreakEvenMonths: number;
}

export function calculateBuydown(
  homePrice: number,
  downPaymentPct: number,
  noteRate: number
): BuydownResults {
  const downPayment = (homePrice * downPaymentPct) / 100;
  const loanAmount = Math.max(0, homePrice - downPayment);

  const noteMonthlyPI = calculateMonthlyPayment(loanAmount, noteRate, 30);
  const year1Rate = Math.max(0.5, noteRate - 2.0);
  const year1MonthlyPI = calculateMonthlyPayment(loanAmount, year1Rate, 30);
  const year1MonthlySavings = noteMonthlyPI - year1MonthlyPI;
  const year1TotalSavings = year1MonthlySavings * 12;

  const year2Rate = Math.max(0.5, noteRate - 1.0);
  const year2MonthlyPI = calculateMonthlyPayment(loanAmount, year2Rate, 30);
  const year2MonthlySavings = noteMonthlyPI - year2MonthlyPI;
  const year2TotalSavings = year2MonthlySavings * 12;

  const totalConcessionCost = year1TotalSavings + year2TotalSavings;

  // Comparison: Permanent buydown using same concession dollar amount as discount points (approx 1% fee = 0.25% permanent rate reduction)
  const discountPoints = loanAmount > 0 ? (totalConcessionCost / loanAmount) : 0;
  const permanentRateReduction = discountPoints * 0.25;
  const permanentPointsRate = Math.max(1, noteRate - permanentRateReduction);
  const permanentPointsMonthlyPI = calculateMonthlyPayment(loanAmount, permanentPointsRate, 30);
  const permanentPointsMonthlySavings = noteMonthlyPI - permanentPointsMonthlyPI;
  const permanentBreakEvenMonths =
    permanentPointsMonthlySavings > 0
      ? Math.ceil(totalConcessionCost / permanentPointsMonthlySavings)
      : 999;

  return {
    loanAmount,
    noteRate,
    noteMonthlyPI,
    year1Rate,
    year1MonthlyPI,
    year1MonthlySavings,
    year1TotalSavings,
    year2Rate,
    year2MonthlyPI,
    year2MonthlySavings,
    year2TotalSavings,
    totalConcessionCost,
    permanentPointsRate,
    permanentPointsMonthlyPI,
    permanentPointsMonthlySavings,
    permanentPointsCost: totalConcessionCost,
    permanentBreakEvenMonths,
  };
}

export interface FhaVsConvResults {
  homePrice: number;
  fha: {
    baseLoan: number;
    upfrontMip: number;
    totalLoan: number;
    monthlyPI: number;
    monthlyMIP: number;
    monthlyTaxes: number;
    monthlyInsurance: number;
    totalMonthlyPayment: number;
    downPaymentAmount: number;
    cashToCloseApprox: number;
    minCreditScore: number;
    maxDti: string;
    miDuration: string;
    totalMiPaid10Years: number;
  };
  conv: {
    baseLoan: number;
    monthlyPI: number;
    monthlyPMI: number;
    monthlyTaxes: number;
    monthlyInsurance: number;
    totalMonthlyPayment: number;
    downPaymentAmount: number;
    cashToCloseApprox: number;
    minCreditScore: number;
    maxDti: string;
    pmiCancellationMonth: number;
    pmiCancellationBalance: number;
    totalMiPaid10Years: number;
  };
}

export function calculateFhaVsConv(
  homePrice: number,
  fhaDownPct: number = 3.5,
  convDownPct: number = 5.0,
  rate: number = 6.84,
  creditScore: number = 700,
  taxRateAnnual: number = 0.014,
  insuranceAnnual: number = 1500
): FhaVsConvResults {
  const monthlyTaxes = (homePrice * taxRateAnnual) / 12;
  const monthlyInsurance = insuranceAnnual / 12;

  // FHA calculations
  const fhaDown = (homePrice * fhaDownPct) / 100;
  const fhaBaseLoan = homePrice - fhaDown;
  const fhaUpfrontMip = fhaBaseLoan * 0.0175; // 1.75% upfront
  const fhaTotalLoan = fhaBaseLoan + fhaUpfrontMip;
  const fhaRate = rate - 0.25; // FHA rates are typically ~25 bps lower than conventional note rates
  const fhaMonthlyPI = calculateMonthlyPayment(fhaTotalLoan, fhaRate, 30);
  const fhaMonthlyMIP = (fhaBaseLoan * 0.0055) / 12; // 0.55% annual MIP
  const fhaTotalMonthly = fhaMonthlyPI + fhaMonthlyMIP + monthlyTaxes + monthlyInsurance;
  const fhaMiPaid10Years = fhaMonthlyMIP * 120; // Paid for life if down < 10%

  // Conventional calculations
  const convDown = (homePrice * convDownPct) / 100;
  const convLoan = homePrice - convDown;
  const convMonthlyPI = calculateMonthlyPayment(convLoan, rate, 30);

  // PMI factor based on credit score
  let pmiFactor = 0.0055; // default 0.55%
  if (creditScore >= 760) pmiFactor = 0.0032;
  else if (creditScore >= 720) pmiFactor = 0.0045;
  else if (creditScore >= 680) pmiFactor = 0.0068;
  else if (creditScore >= 640) pmiFactor = 0.0098;
  else pmiFactor = 0.0135;

  const convMonthlyPMI = (convLoan * pmiFactor) / 12;
  const convTotalMonthly = convMonthlyPI + convMonthlyPMI + monthlyTaxes + monthlyInsurance;

  // Calculate when loan reaches 78% of original home purchase price
  const target78Balance = homePrice * 0.78;
  let currentBalance = convLoan;
  let pmiMonths = 0;
  const monthlyRate = rate / 100 / 12;

  for (let m = 1; m <= 360; m++) {
    const interest = currentBalance * monthlyRate;
    const principal = convMonthlyPI - interest;
    currentBalance -= principal;
    if (currentBalance <= target78Balance && pmiMonths === 0) {
      pmiMonths = m;
    }
  }
  if (pmiMonths === 0) pmiMonths = 84; // ~7 years typical fallback

  const convMiPaid10Years = Math.min(120, pmiMonths) * convMonthlyPMI;

  return {
    homePrice,
    fha: {
      baseLoan: fhaBaseLoan,
      upfrontMip: fhaUpfrontMip,
      totalLoan: fhaTotalLoan,
      monthlyPI: fhaMonthlyPI,
      monthlyMIP: fhaMonthlyMIP,
      monthlyTaxes,
      monthlyInsurance,
      totalMonthlyPayment: fhaTotalMonthly,
      downPaymentAmount: fhaDown,
      cashToCloseApprox: fhaDown + (homePrice * 0.025), // approx 2.5% closing
      minCreditScore: 580,
      maxDti: 'Up to 50% - 56.9%',
      miDuration: 'Life of Loan (when <10% down)',
      totalMiPaid10Years: fhaMiPaid10Years,
    },
    conv: {
      baseLoan: convLoan,
      monthlyPI: convMonthlyPI,
      monthlyPMI: convMonthlyPMI,
      monthlyTaxes,
      monthlyInsurance,
      totalMonthlyPayment: convTotalMonthly,
      downPaymentAmount: convDown,
      cashToCloseApprox: convDown + (homePrice * 0.025),
      minCreditScore: 620,
      maxDti: 'Up to 45% - 50%',
      pmiCancellationMonth: pmiMonths,
      pmiCancellationBalance: target78Balance,
      totalMiPaid10Years: convMiPaid10Years,
    },
  };
}

export interface RentVsOwnProjection {
  year: number;
  rentAnnualCost: number;
  rentCumulativeCost: number;
  ownAnnualCost: number;
  ownCumulativeCost: number;
  remainingLoanBalance: number;
  homeValue: number;
  homeEquity: number;
  netWealthAdvantageOwning: number;
}

export function calculateRentVsOwn(
  homePrice: number,
  downPaymentPct: number = 10,
  mortgageRate: number = 6.84,
  startingMonthlyRent: number = 2200,
  homeAppreciationAnnualPct: number = 3.5,
  rentInflationAnnualPct: number = 3.5,
  propertyTaxRate: number = 0.013,
  insuranceAnnual: number = 1500,
  annualMaintenanceRate: number = 0.01
): {
  projections: RentVsOwnProjection[];
  oneYearAdvantage: number;
  fiveYearAdvantage: number;
  tenYearAdvantage: number;
  initialMonthlyOwnPITI: number;
  initialMonthlyRent: number;
} {
  const downPayment = (homePrice * downPaymentPct) / 100;
  const loanAmount = homePrice - downPayment;
  const monthlyPI = calculateMonthlyPayment(loanAmount, mortgageRate, 30);
  const monthlyTax = (homePrice * propertyTaxRate) / 12;
  const monthlyInsurance = insuranceAnnual / 12;
  const initialMonthlyOwnPITI = monthlyPI + monthlyTax + monthlyInsurance;

  const projections: RentVsOwnProjection[] = [];
  let currentBalance = loanAmount;
  let currentHomeValue = homePrice;
  let currentMonthlyRent = startingMonthlyRent;
  let rentCumulative = 0;
  let ownCumulative = downPayment; // includes down payment invested initially

  const monthlyRate = mortgageRate / 100 / 12;

  for (let y = 1; y <= 10; y++) {
    // Annual rent
    const rentAnnual = currentMonthlyRent * 12;
    rentCumulative += rentAnnual;
    currentMonthlyRent *= 1 + rentInflationAnnualPct / 100;

    // Amortize 12 months
    let principalPaidYear = 0;
    let interestPaidYear = 0;
    for (let m = 1; m <= 12; m++) {
      const interest = currentBalance * monthlyRate;
      const principal = monthlyPI - interest;
      interestPaidYear += interest;
      principalPaidYear += principal;
      currentBalance = Math.max(0, currentBalance - principal);
    }

    // Taxes + Insurance + Maintenance for this year
    const taxesYear = currentHomeValue * propertyTaxRate;
    const maintenanceYear = currentHomeValue * annualMaintenanceRate;
    const ownAnnual = (monthlyPI * 12) + taxesYear + insuranceAnnual + maintenanceYear;
    ownCumulative += ownAnnual;

    // Appreciate home value
    currentHomeValue *= 1 + homeAppreciationAnnualPct / 100;
    const homeEquity = Math.max(0, currentHomeValue - currentBalance);

    // Net wealth comparison:
    // If renting: you kept downPayment and theoretically invested, minus all rent thrown away
    // If owning: you spent ownCumulative, but you hold homeEquity asset!
    // Net wealth position of owning vs renting:
    // Net Position Owning = Home Equity - (Own Cumulative - Rent Cumulative)
    const netWealthAdvantageOwning = homeEquity - (ownCumulative - rentCumulative);

    projections.push({
      year: y,
      rentAnnualCost: rentAnnual,
      rentCumulativeCost: rentCumulative,
      ownAnnualCost: ownAnnual,
      ownCumulativeCost: ownCumulative,
      remainingLoanBalance: currentBalance,
      homeValue: currentHomeValue,
      homeEquity,
      netWealthAdvantageOwning,
    });
  }

  return {
    projections,
    oneYearAdvantage: projections[0]?.netWealthAdvantageOwning ?? 0,
    fiveYearAdvantage: projections[4]?.netWealthAdvantageOwning ?? 0,
    tenYearAdvantage: projections[9]?.netWealthAdvantageOwning ?? 0,
    initialMonthlyOwnPITI,
    initialMonthlyRent: startingMonthlyRent,
  };
}

export interface LoanProgramSnapshot {
  id: 'conventional' | 'fha' | 'va' | 'buydown';
  label: string;
  badge: string;
  downPaymentPct: number;
  downPaymentAmount: number;
  baseLoan: number;
  financedFee: number;
  totalLoan: number;
  noteRate: number;
  effectiveYear1Rate: number;
  monthlyPI: number;
  monthlyMI: number;
  monthlyTaxes: number;
  monthlyInsurance: number;
  monthlyHOA: number;
  totalMonthlyPayment: number;
  estimatedClosingCosts: number;
  cashToClose: number;
  miRule: string;
}

export function calculateSideBySideLoans(
  homePrice: number,
  rate30Y: number,
  creditScore: number = 700,
  taxRateAnnual: number = 0.012,
  insuranceAnnual: number = 1500,
  monthlyHOA: number = 0,
  convDownPct: number = 5,
  fhaDownPct: number = 3.5,
  vaDownPct: number = 0,
  vaExemptFundingFee: boolean = false
): LoanProgramSnapshot[] {
  const monthlyTaxes = (homePrice * taxRateAnnual) / 12;
  const monthlyInsurance = insuranceAnnual / 12;
  const estClosing = homePrice * 0.025;

  // 1. Conventional
  const convDown = (homePrice * convDownPct) / 100;
  const convLoan = Math.max(0, homePrice - convDown);
  const convPI = calculateMonthlyPayment(convLoan, rate30Y, 30);
  let pmiFactor = 0.0055;
  if (convDownPct >= 20) pmiFactor = 0;
  else if (creditScore >= 760) pmiFactor = 0.0032;
  else if (creditScore >= 720) pmiFactor = 0.0045;
  else if (creditScore >= 680) pmiFactor = 0.0068;
  else if (creditScore >= 640) pmiFactor = 0.0098;
  else pmiFactor = 0.0135;
  const convPMI = (convLoan * pmiFactor) / 12;

  // 2. FHA
  const fhaDown = (homePrice * fhaDownPct) / 100;
  const fhaBase = Math.max(0, homePrice - fhaDown);
  const fhaUfmip = fhaBase * 0.0175;
  const fhaTotal = fhaBase + fhaUfmip;
  const fhaRate = Math.max(2.0, rate30Y - 0.25);
  const fhaPI = calculateMonthlyPayment(fhaTotal, fhaRate, 30);
  const fhaMIP = (fhaBase * 0.0055) / 12;

  // 3. VA (0% down, 2.15% first-time funding fee financed unless exempt, 0 monthly MI)
  const vaDown = (homePrice * vaDownPct) / 100;
  const vaBase = Math.max(0, homePrice - vaDown);
  const vaFeeRate = vaExemptFundingFee ? 0 : vaDownPct >= 10 ? 0.0125 : vaDownPct >= 5 ? 0.015 : 0.0215;
  const vaFundingFee = vaBase * vaFeeRate;
  const vaTotal = vaBase + vaFundingFee;
  const vaRate = Math.max(2.0, rate30Y - 0.35);
  const vaPI = calculateMonthlyPayment(vaTotal, vaRate, 30);

  // 4. Conventional w/ 2-1 Temporary Buydown (Seller Concession funded)
  const buydownYear1Rate = Math.max(1.5, rate30Y - 2.0);
  const buydownYear1PI = calculateMonthlyPayment(convLoan, buydownYear1Rate, 30);

  return [
    {
      id: 'conventional',
      label: 'Conventional',
      badge: `${convDownPct}% Down`,
      downPaymentPct: convDownPct,
      downPaymentAmount: convDown,
      baseLoan: convLoan,
      financedFee: 0,
      totalLoan: convLoan,
      noteRate: rate30Y,
      effectiveYear1Rate: rate30Y,
      monthlyPI: convPI,
      monthlyMI: convPMI,
      monthlyTaxes,
      monthlyInsurance,
      monthlyHOA,
      totalMonthlyPayment: convPI + convPMI + monthlyTaxes + monthlyInsurance + monthlyHOA,
      estimatedClosingCosts: estClosing,
      cashToClose: convDown + estClosing,
      miRule: convDownPct >= 20 ? 'No PMI required (≤80% LTV)' : 'PMI auto-drops at 78% LTV',
    },
    {
      id: 'fha',
      label: 'FHA Insured',
      badge: `${fhaDownPct}% Down`,
      downPaymentPct: fhaDownPct,
      downPaymentAmount: fhaDown,
      baseLoan: fhaBase,
      financedFee: fhaUfmip,
      totalLoan: fhaTotal,
      noteRate: fhaRate,
      effectiveYear1Rate: fhaRate,
      monthlyPI: fhaPI,
      monthlyMI: fhaMIP,
      monthlyTaxes,
      monthlyInsurance,
      monthlyHOA,
      totalMonthlyPayment: fhaPI + fhaMIP + monthlyTaxes + monthlyInsurance + monthlyHOA,
      estimatedClosingCosts: estClosing,
      cashToClose: fhaDown + estClosing,
      miRule: fhaDownPct >= 10 ? 'MIP drops after 11 years' : 'MIP stays for life of loan',
    },
    {
      id: 'va',
      label: 'VA Eligible',
      badge: `${vaDownPct}% Down`,
      downPaymentPct: vaDownPct,
      downPaymentAmount: vaDown,
      baseLoan: vaBase,
      financedFee: vaFundingFee,
      totalLoan: vaTotal,
      noteRate: vaRate,
      effectiveYear1Rate: vaRate,
      monthlyPI: vaPI,
      monthlyMI: 0,
      monthlyTaxes,
      monthlyInsurance,
      monthlyHOA,
      totalMonthlyPayment: vaPI + monthlyTaxes + monthlyInsurance + monthlyHOA,
      estimatedClosingCosts: estClosing * 0.85,
      cashToClose: vaDown + estClosing * 0.85,
      miRule: 'Zero monthly mortgage insurance',
    },
    {
      id: 'buydown',
      label: 'Conv + 2-1 Buydown',
      badge: 'Seller Funded',
      downPaymentPct: convDownPct,
      downPaymentAmount: convDown,
      baseLoan: convLoan,
      financedFee: 0,
      totalLoan: convLoan,
      noteRate: rate30Y,
      effectiveYear1Rate: buydownYear1Rate,
      monthlyPI: buydownYear1PI,
      monthlyMI: convPMI,
      monthlyTaxes,
      monthlyInsurance,
      monthlyHOA,
      totalMonthlyPayment: buydownYear1PI + convPMI + monthlyTaxes + monthlyInsurance + monthlyHOA,
      estimatedClosingCosts: estClosing,
      cashToClose: convDown + estClosing,
      miRule: 'Year 1 -2.0%, Year 2 -1.0% via concession',
    },
  ];
}
