// Unemployment benefit: Employment Law 74/2025/QH15, Article 39 (in force 01/01/2026)
import { getRegionalMinimumWages, type RegionType } from './taxCalculator';

export const BENEFIT_RATE = 0.6; // Article 39.1: share of the average salary of the last 6 contributed months
export const CAP_MULTIPLE = 5; // times the regional minimum wage of the last contributed month
// No cap on the contribution salary here (20 times the minimum wage, Article 34.2):
// 60% of 20 is 12 times, so the 5 times benefit cap always bites first.

/** Article 39.2: 12 to 36 paid months give 3 months, each further full 12 give 1 more, at most 12 */
export function benefitMonths(paidMonths: number): number {
  return paidMonths >= 12 ? Math.min(12, 3 + Math.floor(Math.max(0, paidMonths - 36) / 12)) : 0;
}

export interface BenefitInput {
  averageSalary: number;
  paidMonths: number;
  region: RegionType;
  lastMonth: Date; // any day in the last contributed month
}

export function unemploymentBenefit({ averageSalary, paidMonths, region, lastMonth }: BenefitInput) {
  const cap = CAP_MULTIPLE * getRegionalMinimumWages(lastMonth)[region].wage;
  const uncapped = Math.round(averageSalary * BENEFIT_RATE);
  const monthly = Math.min(uncapped, cap);
  const months = benefitMonths(paidMonths);
  return { cap, uncapped, monthly, months, total: monthly * months, capped: uncapped > cap };
}

/** The same case with the last contributed month in 2026 and from 01/2027, whatever today is */
export function benefitByCapYear(input: Omit<BenefitInput, 'lastMonth'>) {
  return {
    in2026: unemploymentBenefit({ ...input, lastMonth: new Date(2026, 11, 15) }),
    from2027: unemploymentBenefit({ ...input, lastMonth: new Date(2027, 0, 15) }),
  };
}
