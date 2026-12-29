import { round2 } from './finance'

/**
 * Thai Personal Income Tax Brackets (ภ.ง.ด. 90)
 */
export const THAI_TAX_BRACKETS = [
  { min: 0, max: 150000, rate: 0, label: '0 - 150,000 บาท (ยกเว้น 0%)' },
  { min: 150000, max: 300000, rate: 0.05, label: '150,001 - 300,000 บาท (5%)' },
  { min: 300000, max: 500000, rate: 0.1, label: '300,001 - 500,000 บาท (10%)' },
  { min: 500000, max: 750000, rate: 0.15, label: '500,001 - 750,000 บาท (15%)' },
  { min: 750000, max: 1000000, rate: 0.2, label: '750,001 - 1,000,000 บาท (20%)' },
  { min: 1000000, max: 2000000, rate: 0.25, label: '1,000,001 - 2,000,000 บาท (25%)' },
  { min: 2000000, max: 5000000, rate: 0.3, label: '2,000,001 - 5,000,000 บาท (30%)' },
  { min: 5000000, max: Infinity, rate: 0.35, label: 'มากกว่า 5,000,000 บาท (35%)' },
]

export const VAT_THRESHOLD = 1800000

/**
 * Calculate Thai Personal Income Tax (ภ.ง.ด. 90)
 * @param {Object} params
 * @param {number} params.grossIncome - เงินได้พึงประเมินรวมทั้งปี (ไม่รวม VAT)
 * @param {'40_8'|'40_2'} params.incomeType - ประเภทเงินได้ (40(8) หักเหมา 60%, 40(2) หักเหมา 50% สูงสุด 100,000)
 * @param {'standard'|'actual'} params.expenseMode - วิธีหักค่าใช้จ่าย (เหมา หรือ ตามจริง)
 * @param {number} params.actualExpenses - ค่าใช้จ่ายตามจริงจากระบบ + เพิ่มเติม
 * @param {number} params.totalDeductions - ค่าลดหย่อนรวมทั้งหมด (ส่วนตัว + ครอบครัว + ประกัน + กองทุน ฯลฯ)
 * @param {number} params.withholdingTaxPaid - ภาษีหัก ณ ที่จ่าย 3% ที่ถูกหักไว้แล้วทั้งปี
 */
export function calculateThaiPersonalTax({
  grossIncome = 0,
  incomeType = '40_8',
  expenseMode = 'standard',
  actualExpenses = 0,
  totalDeductions = 60000,
  withholdingTaxPaid = 0,
}) {
  const income = Math.max(0, Number(grossIncome) || 0)

  // Standard lump-sum expense deduction
  const standardExpense =
    incomeType === '40_8'
      ? round2(income * 0.6) // 40(8) photography/service business: 60%
      : round2(Math.min(income * 0.5, 100000)) // 40(2) freelance/labor: 50% max 100k

  const actualExp = Math.max(0, Number(actualExpenses) || 0)
  const usedExpense = expenseMode === 'actual' ? actualExp : standardExpense

  const netIncomeAfterExpense = Math.max(0, round2(income - usedExpense))
  const deductions = Math.max(0, Number(totalDeductions) || 0)
  const taxableIncome = Math.max(0, round2(netIncomeAfterExpense - deductions))

  let totalTax = 0
  const bracketBreakdown = THAI_TAX_BRACKETS.map((b) => {
    const taxableInBracket = Math.max(
      0,
      Math.min(taxableIncome, b.max) - b.min
    )
    const taxInBracket = round2(taxableInBracket * b.rate)
    totalTax = round2(totalTax + taxInBracket)
    return {
      ...b,
      taxableInBracket,
      taxInBracket,
    }
  })

  const wht = Math.max(0, Number(withholdingTaxPaid) || 0)
  const netTaxPayable = round2(totalTax - wht) // positive = pay more, negative = refund

  return {
    income,
    standardExpense,
    actualExp,
    usedExpense,
    netIncomeAfterExpense,
    deductions,
    taxableIncome,
    totalTax,
    wht,
    netTaxPayable,
    effectiveRate: income > 0 ? round2((totalTax / income) * 100) : 0,
    bracketBreakdown,
  }
}
