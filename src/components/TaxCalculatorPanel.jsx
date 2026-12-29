import { useEffect, useMemo, useState } from 'react'
import {
  Calculator,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Info,
  RotateCcw,
} from 'lucide-react'
import { formatBaht, round2 } from '../lib/finance'
import { calculateThaiPersonalTax, VAT_THRESHOLD } from '../lib/taxCalculator'

export default function TaxCalculatorPanel({
  selectedYear,
  systemRevenue = 0,
  systemExpenses = 0,
  systemWht3 = 0,
  systemOutputVat = 0,
}) {
  const [incomeType, setIncomeType] = useState('40_8') // '40_8' | '40_2'
  const [expenseMode, setExpenseMode] = useState('standard') // 'standard' | 'actual'
  const [extraIncome, setExtraIncome] = useState(0)
  const [extraExpenses, setExtraExpenses] = useState(0)

  // Standard Thai deductions
  const [deductions, setDeductions] = useState({
    personal: 60000,
    spouse: 0,
    children: 0,
    parents: 0,
    socialSecurity: 0,
    lifeHealthInsurance: 0,
    rmfSsfThaiEsg: 0,
    homeLoanInterest: 0,
    easyEReceiptOther: 0,
  })

  // Auto-select the cheaper expense mode tip
  const totalIncome = round2(Number(systemRevenue) + Number(extraIncome || 0))
  const totalActualExp = round2(
    Number(systemExpenses) + Number(extraExpenses || 0)
  )
  const totalDeductionSum = useMemo(
    () =>
      Object.values(deductions).reduce((s, v) => s + (Number(v) || 0), 0),
    [deductions]
  )

  const taxResult = useMemo(
    () =>
      calculateThaiPersonalTax({
        grossIncome: totalIncome,
        incomeType,
        expenseMode,
        actualExpenses: totalActualExp,
        totalDeductions: totalDeductionSum,
        withholdingTaxPaid: systemWht3,
      }),
    [
      totalIncome,
      incomeType,
      expenseMode,
      totalActualExp,
      totalDeductionSum,
      systemWht3,
    ]
  )

  // Compare standard vs actual to show recommendation
  const altExpenseMode = expenseMode === 'standard' ? 'actual' : 'standard'
  const altTaxResult = useMemo(
    () =>
      calculateThaiPersonalTax({
        grossIncome: totalIncome,
        incomeType,
        expenseMode: altExpenseMode,
        actualExpenses: totalActualExp,
        totalDeductions: totalDeductionSum,
        withholdingTaxPaid: systemWht3,
      }),
    [
      totalIncome,
      incomeType,
      altExpenseMode,
      totalActualExp,
      totalDeductionSum,
      systemWht3,
    ]
  )

  const betterMode =
    taxResult.totalTax <= altTaxResult.totalTax ? expenseMode : altExpenseMode
  const taxSaving = Math.abs(
    round2(taxResult.totalTax - altTaxResult.totalTax)
  )

  // VAT 1.8M Threshold Progress
  const vatProgressPct = Math.min(
    100,
    round2((totalIncome / VAT_THRESHOLD) * 100)
  )
  const isNearVat = totalIncome >= VAT_THRESHOLD * 0.8 && totalIncome < VAT_THRESHOLD
  const isOverVat = totalIncome >= VAT_THRESHOLD

  useEffect(() => {
    // Reset extra fields when year changes? Keep user's deductions, just let system values update.
  }, [selectedYear])

  const handleReset = () => {
    setExtraIncome(0)
    setExtraExpenses(0)
    setDeductions({
      personal: 60000,
      spouse: 0,
      children: 0,
      parents: 0,
      socialSecurity: 0,
      lifeHealthInsurance: 0,
      rmfSsfThaiEsg: 0,
      homeLoanInterest: 0,
      easyEReceiptOther: 0,
    })
  }

  return (
    <div className="space-y-6">
      {/* Top Banner: VAT 1.8M Threshold Monitor & Output VAT */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-amber-500" />
              ติดตามเกณฑ์จดทะเบียน VAT (1.8 ล้านบาท/ปี) — ปี พ.ศ. {selectedYear + 543}
            </h2>
            <p className="text-xs text-slate-500">
              หากรายได้จากการให้บริการถ่ายภาพเกิน 1,800,000 บาท/ปี ต้องยื่นจดทะเบียนภาษีมูลค่าเพิ่ม (ภ.พ. 30) ภายใน 30 วัน
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] text-slate-500">VAT ขายสะสมในระบบ (Output VAT 7%)</p>
            <p className="font-display font-bold text-base text-sky-700 tabular-nums">
              {formatBaht(systemOutputVat)}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 tabular-nums">
              รายได้รวมทั้งปี: {formatBaht(totalIncome)} / {formatBaht(VAT_THRESHOLD)}
            </span>
            <span
              className={`font-bold tabular-nums ${
                isOverVat
                  ? 'text-rose-600'
                  : isNearVat
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
            >
              {vatProgressPct.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isOverVat
                  ? 'bg-rose-500'
                  : isNearVat
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${vatProgressPct}%` }}
            />
          </div>
          {isOverVat && (
            <p className="text-xs text-rose-600 font-semibold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              รายได้เกิน 1.8 ล้านบาทแล้ว กรุณาตรวจสอบการจดทะเบียน VAT 7%
            </p>
          )}
          {isNearVat && (
            <p className="text-xs text-amber-700 font-medium flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              รายได้เข้าใกล้เกณฑ์ 1.8 ล้านบาท (เกิน 80%) ควรวางแผนเรื่อง VAT ล่วงหน้า
            </p>
          )}
        </div>
      </div>

      {/* Main Grid: Inputs (Left) & Results (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Income, Expense Mode & Deductions */}
        <div className="lg:col-span-7 space-y-5">
          {/* Income & Expense Mode */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-slate-900">
                1. เงินได้พึงประเมิน &amp; วิธีหักค่าใช้จ่าย (ภ.ง.ด. 90)
              </h3>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                รีเซ็ตตัวเลขจำลอง
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <p className="text-sky-700 font-medium">รายได้ Cash Basis จากระบบ</p>
                <p className="font-display font-bold text-base text-sky-900 tabular-nums mt-0.5">
                  {formatBaht(systemRevenue)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <p className="text-rose-700 font-medium">ต้นทุน/ค่าทีมงานจากระบบ</p>
                <p className="font-display font-bold text-base text-rose-900 tabular-nums mt-0.5">
                  {formatBaht(systemExpenses)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  รายได้เสริม/งานนอกระบบเพิ่มเติม (บาท)
                </label>
                <input
                  type="number"
                  min="0"
                  value={extraIncome}
                  onChange={(e) => setExtraIncome(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ต้นทุน/ค่าเสื่อมอุปกรณ์เพิ่มเติม (บาท)
                </label>
                <input
                  type="number"
                  min="0"
                  value={extraExpenses}
                  onChange={(e) => setExtraExpenses(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ประเภทเงินได้
                </label>
                <select
                  value={incomeType}
                  onChange={(e) => setIncomeType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                >
                  <option value="40_8">มาตรา 40(8) ธุรกิจบริการถ่ายภาพ (เหมา 60%)</option>
                  <option value="40_2">มาตรา 40(2) รับจ้างอิสระ (เหมา 50% สูงสุด 1 แสน)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  วิธีหักค่าใช้จ่าย
                </label>
                <select
                  value={expenseMode}
                  onChange={(e) => setExpenseMode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                >
                  <option value="standard">
                    หักค่าใช้จ่ายแบบเหมา ({formatBaht(taxResult.standardExpense)})
                  </option>
                  <option value="actual">
                    หักตามจริงที่มีบิล ({formatBaht(totalActualExp)})
                  </option>
                </select>
              </div>
            </div>

            {/* Smart Tax Tip comparing standard vs actual */}
            {taxSaving > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>คำแนะนำประหยัดภาษี:</strong>{' '}
                  {betterMode === 'standard'
                    ? `การเลือก "หักค่าใช้จ่ายแบบเหมา" ประหยัดภาษีกว่าหักตามจริงอยู่ ${formatBaht(taxSaving)}`
                    : `การเลือก "หักค่าใช้จ่ายตามจริง" ประหยัดภาษีกว่าหักเหมาอยู่ ${formatBaht(taxSaving)} (อย่าลืมเก็บใบเสร็จ/บิลค่าตัวทีมงานให้ครบ)`}
                </div>
              </div>
            )}
          </div>

          {/* Deductions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-slate-900">
                2. ค่าลดหย่อนภาษีประจำปี
              </h3>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 tabular-nums">
                รวม {formatBaht(totalDeductionSum)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <DeductionInput
                label="ค่าลดหย่อนส่วนตัว (60,000)"
                value={deductions.personal}
                onChange={(v) => setDeductions({ ...deductions, personal: v })}
              />
              <DeductionInput
                label="คู่สมรสไม่มีเงินได้ (สูงสุด 60,000)"
                value={deductions.spouse}
                max={60000}
                onChange={(v) => setDeductions({ ...deductions, spouse: v })}
              />
              <DeductionInput
                label="ลดหย่อนบุตร (30,000/คน)"
                value={deductions.children}
                onChange={(v) => setDeductions({ ...deductions, children: v })}
              />
              <DeductionInput
                label="อุปการะบิดา-มารดา (30,000/คน)"
                value={deductions.parents}
                max={120000}
                onChange={(v) => setDeductions({ ...deductions, parents: v })}
              />
              <DeductionInput
                label="ประกันสังคม (สูงสุด 9,000)"
                value={deductions.socialSecurity}
                max={9000}
                onChange={(v) =>
                  setDeductions({ ...deductions, socialSecurity: v })
                }
              />
              <DeductionInput
                label="ประกันชีวิต / ประกันสุขภาพ (สูงสุด 100,000)"
                value={deductions.lifeHealthInsurance}
                max={100000}
                onChange={(v) =>
                  setDeductions({ ...deductions, lifeHealthInsurance: v })
                }
              />
              <DeductionInput
                label="กองทุน RMF / SSF / Thai ESG"
                value={deductions.rmfSsfThaiEsg}
                onChange={(v) =>
                  setDeductions({ ...deductions, rmfSsfThaiEsg: v })
                }
              />
              <DeductionInput
                label="ดอกเบี้ยที่อยู่อาศัย (สูงสุด 100,000)"
                value={deductions.homeLoanInterest}
                max={100000}
                onChange={(v) =>
                  setDeductions({ ...deductions, homeLoanInterest: v })
                }
              />
              <div className="sm:col-span-2">
                <DeductionInput
                  label="Easy E-Receipt / เงินบริจาค / ลดหย่อนอื่นๆ"
                  value={deductions.easyEReceiptOther}
                  onChange={(v) =>
                    setDeductions({ ...deductions, easyEReceiptOther: v })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Tax Summary & Brackets */}
        <div className="lg:col-span-5 space-y-5">
          {/* Result Card */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide">
                สรุปประมาณการภาษี (ภ.ง.ด. 90)
              </p>
              <span className="text-xs bg-white/10 px-2.5 py-0.5 rounded-full">
                อัตราภาษีเฉลี่ย {taxResult.effectiveRate}%
              </span>
            </div>

            <div className="space-y-2 text-xs sm:text-sm border-b border-slate-800 pb-4">
              <SummaryRow
                label="เงินได้พึงประเมินรวม"
                value={formatBaht(taxResult.income)}
              />
              <SummaryRow
                label="หักค่าใช้จ่าย"
                value={`-${formatBaht(taxResult.usedExpense)}`}
                muted
              />
              <SummaryRow
                label="หักค่าลดหย่อนรวม"
                value={`-${formatBaht(taxResult.deductions)}`}
                muted
              />
              <SummaryRow
                label="เงินได้สุทธิที่ต้องเสียภาษี"
                value={formatBaht(taxResult.taxableIncome)}
                bold
              />
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <SummaryRow
                label="ภาษีที่คำนวณได้ตามขั้นบันได"
                value={formatBaht(taxResult.totalTax)}
              />
              <SummaryRow
                label="หัก ภาษี ณ ที่จ่าย 3% (50 ทวิ) ที่จ่ายแล้ว"
                value={`-${formatBaht(taxResult.wht)}`}
                highlight="text-emerald-400"
              />
            </div>

            <div
              className={`p-4 rounded-xl border ${
                taxResult.netTaxPayable > 0
                  ? 'bg-amber-500/15 border-amber-500/40'
                  : 'bg-emerald-500/15 border-emerald-500/40'
              }`}
            >
              <p className="text-xs text-slate-300">
                {taxResult.netTaxPayable > 0
                  ? 'ยอดภาษีที่ต้องชำระเพิ่มสิ้นปี'
                  : 'ยอดภาษีที่มีสิทธิ์ขอคืนจากกรมสรรพากร'}
              </p>
              <p
                className={`font-display font-bold text-2xl tabular-nums mt-1 ${
                  taxResult.netTaxPayable > 0
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {formatBaht(Math.abs(taxResult.netTaxPayable))}
              </p>
            </div>

            <div className="text-[11px] text-slate-400 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                เตือนกำหนดยื่นภาษี: ภ.ง.ด. 94 (ครึ่งปี) ภายใน 30 ก.ย. และ ภ.ง.ด. 90 (ทั้งปี) ภายใน 31 มี.ค. ของปีถัดไป
              </span>
            </div>
          </div>

          {/* Progressive Tax Brackets Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-display font-bold text-sm text-slate-900">
              ตารางคำนวณภาษีแบบขั้นบันได (0% – 35%)
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {taxResult.bracketBreakdown.map((b) => (
                <div
                  key={b.label}
                  className={`py-2 flex items-center justify-between gap-2 ${
                    b.taxableInBracket > 0
                      ? 'text-slate-900 font-medium'
                      : 'text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {b.taxableInBracket > 0 && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                    {b.label}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {formatBaht(b.taxInBracket)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function DeductionInput({ label, value, onChange, max }) {
  return (
    <div>
      <label className="block text-slate-600 mb-1">{label}</label>
      <input
        type="number"
        min="0"
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm tabular-nums outline-none focus:border-amber-500"
      />
    </div>
  )
}

function SummaryRow({ label, value, muted, bold, highlight }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={muted ? 'text-slate-400' : 'text-slate-200'}>
        {label}
      </span>
      <span
        className={`tabular-nums ${
          highlight
            ? highlight
            : bold
            ? 'font-bold text-white'
            : muted
            ? 'text-slate-300'
            : 'font-semibold text-white'
        }`}
      >
        {value}
      </span>
    </div>
  )
}
