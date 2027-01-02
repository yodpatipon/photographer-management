import { useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Clock,
  FileCheck2,
  CheckCircle2,
  Circle,
  Filter,
  Calculator,
  BarChart3,
  PieChart as PieChartIcon,
  Download,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
} from 'lucide-react'
import TaxCalculatorPanel from './TaxCalculatorPanel'
import AnnualTaxPdfModal from './AnnualTaxPdfModal'
import {
  THAI_MONTHS,
  THAI_MONTHS_SHORT,
  EXPENSE_CATEGORY_MAP,
  STATUS_MAP,
} from '../lib/constants'
import {
  calculateBookingTax,
  formatBaht,
  formatThaiDate,
  getPreVatAmount,
  round2,
} from '../lib/finance'
import { downloadAnnualTaxCsv } from '../lib/exportUtils'

const PIE_COLORS = [
  '#f59e0b',
  '#0ea5e9',
  '#10b981',
  '#8b5cf6',
  '#f43f5e',
  '#14b8a6',
  '#6366f1',
  '#ec4899',
  '#64748b',
]

function buildMonthlySeries(year, installments, expenses, bookingMap) {
  return THAI_MONTHS_SHORT.map((shortName, mIdx) => {
    const monthStr = `${year}-${String(mIdx + 1).padStart(2, '0')}`

    const monthInstallments = installments.filter(
      (i) => i.is_paid && i.paid_date && i.paid_date.startsWith(monthStr)
    )

    const revenuePreVat = round2(
      monthInstallments.reduce((sum, inst) => {
        const b = bookingMap[inst.booking_id]
        return sum + getPreVatAmount(inst.amount, b?.vat_mode || 'none')
      }, 0)
    )

    const revenueGross = round2(
      monthInstallments.reduce((sum, inst) => sum + Number(inst.amount || 0), 0)
    )

    const monthExpenses = expenses.filter(
      (e) => e.expense_date && e.expense_date.startsWith(monthStr)
    )
    const expenseSum = round2(
      monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
    )

    const netProfit = round2(revenuePreVat - expenseSum)

    return {
      monthIndex: mIdx,
      monthName: THAI_MONTHS[mIdx],
      name: shortName,
      รายได้สุทธิ: revenuePreVat,
      กำไรสุทธิ: netProfit,
      ต้นทุน: expenseSum,
      ยอดรับรวมVAT: revenueGross,
      txCount: monthInstallments.length,
      expCount: monthExpenses.length,
    }
  })
}

export default function FinanceModule({
  bookings = [],
  customers = [],
  installments = [],
  expenses = [],
  settings,
  onToggle50Tawi,
  onSelectBooking,
}) {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth()
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [selectedMonth, setSelectedMonth] = useState(null) // null = all 12 months, 0..11 = specific month
  const [financeSubTab, setFinanceSubTab] = useState('overview') // 'overview' | 'analytics' | 'unpaid' | 'tax'

  // Comparison state (Year A vs Year B, Month A vs Month B)
  const [compareYearA, setCompareYearA] = useState(currentYear)
  const [compareYearB, setCompareYearB] = useState(currentYear - 1)
  const [compareMonthA, setCompareMonthA] = useState(currentMonth)
  const [compareMonthB, setCompareMonthB] = useState(currentMonth)
  const [exportNotice, setExportNotice] = useState('')
  const [showTaxPdfModal, setShowTaxPdfModal] = useState(false)

  const bookingMap = useMemo(
    () => Object.fromEntries(bookings.map((b) => [b.id, b])),
    [bookings]
  )
  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  )

  // O(N) pre-aggregation: paid amount per booking_id
  const paidByBooking = useMemo(() => {
    const map = {}
    installments.forEach((i) => {
      if (i.is_paid) {
        map[i.booking_id] = round2(
          (map[i.booking_id] || 0) + Number(i.amount || 0)
        )
      }
    })
    return map
  }, [installments])

  // Available years from data + current year
  const availableYears = useMemo(() => {
    const yrs = new Set([currentYear - 1, currentYear, currentYear + 1])
    installments.forEach((i) => {
      if (i.paid_date) yrs.add(Number(i.paid_date.slice(0, 4)))
    })
    expenses.forEach((e) => {
      if (e.expense_date) yrs.add(Number(e.expense_date.slice(0, 4)))
    })
    bookings.forEach((b) => {
      if (b.start_date) yrs.add(Number(b.start_date.slice(0, 4)))
    })
    return Array.from(yrs)
      .filter((y) => !Number.isNaN(y) && y > 2000)
      .sort((a, b) => b - a)
  }, [bookings, installments, expenses, currentYear])

  // Monthly 12-month aggregation (Cash Basis) for selectedYear
  const monthlyData = useMemo(
    () => buildMonthlySeries(selectedYear, installments, expenses, bookingMap),
    [selectedYear, installments, expenses, bookingMap]
  )

  // Comparison series for Year A & Year B
  const compareSeriesA = useMemo(
    () => buildMonthlySeries(compareYearA, installments, expenses, bookingMap),
    [compareYearA, installments, expenses, bookingMap]
  )
  const compareSeriesB = useMemo(
    () => buildMonthlySeries(compareYearB, installments, expenses, bookingMap),
    [compareYearB, installments, expenses, bookingMap]
  )

  const yearCompareChartData = useMemo(() => {
    return THAI_MONTHS_SHORT.map((shortName, idx) => ({
      name: shortName,
      monthName: THAI_MONTHS[idx],
      [`ปี ${compareYearA + 543}`]: compareSeriesA[idx]?.รายได้สุทธิ || 0,
      [`ปี ${compareYearB + 543}`]: compareSeriesB[idx]?.รายได้สุทธิ || 0,
    }))
  }, [compareSeriesA, compareSeriesB, compareYearA, compareYearB])

  const compareSummary = useMemo(() => {
    const revYearA = round2(
      compareSeriesA.reduce((s, m) => s + m.รายได้สุทธิ, 0)
    )
    const revYearB = round2(
      compareSeriesB.reduce((s, m) => s + m.รายได้สุทธิ, 0)
    )
    const diffYear = round2(revYearA - revYearB)
    const pctYear = revYearB > 0 ? ((diffYear / revYearB) * 100).toFixed(1) : null

    const revMonthA = compareSeriesA[compareMonthA]?.รายได้สุทธิ || 0
    const revMonthB = compareSeriesB[compareMonthB]?.รายได้สุทธิ || 0
    const diffMonth = round2(revMonthA - revMonthB)
    const pctMonth =
      revMonthB > 0 ? ((diffMonth / revMonthB) * 100).toFixed(1) : null

    return {
      revYearA,
      revYearB,
      diffYear,
      pctYear,
      revMonthA,
      revMonthB,
      diffMonth,
      pctMonth,
    }
  }, [compareSeriesA, compareSeriesB, compareMonthA, compareMonthB])

  // Job Type Ratio & Revenue breakdown for selectedYear (and optional month)
  const jobTypeStats = useMemo(() => {
    const map = {}
    bookings.forEach((b) => {
      if (!b.start_date) return
      const y = Number(b.start_date.slice(0, 4))
      const m = Number(b.start_date.slice(5, 7)) - 1
      if (y !== selectedYear) return
      if (selectedMonth !== null && m !== selectedMonth) return

      const typeKey = b.job_type || 'อื่นๆ'
      if (!map[typeKey]) {
        map[typeKey] = { name: typeKey, count: 0, revenue: 0 }
      }
      const tax = calculateBookingTax(b)
      map[typeKey].count += 1
      map[typeKey].revenue = round2(map[typeKey].revenue + tax.base)
    })

    const list = Object.values(map).sort((a, b) => b.revenue - a.revenue)
    const totalCount = list.reduce((s, item) => s + item.count, 0)
    const totalRev = round2(list.reduce((s, item) => s + item.revenue, 0))

    return {
      list: list.map((item, idx) => ({
        ...item,
        color: PIE_COLORS[idx % PIE_COLORS.length],
        revenuePct: totalRev > 0 ? (item.revenue / totalRev) * 100 : 0,
        countPct: totalCount > 0 ? (item.count / totalCount) * 100 : 0,
      })),
      totalCount,
      totalRev,
      topByCount: [...list].sort((a, b) => b.count - a.count)[0] || null,
      topByRevenue: list[0] || null,
    }
  }, [bookings, selectedYear, selectedMonth])

  // Outstanding / unpaid bookings list
  const outstandingBookings = useMemo(() => {
    return bookings
      .map((b) => {
        const tax = calculateBookingTax(b)
        const paid = paidByBooking[b.id] || 0
        const remaining = round2(Math.max(0, tax.netReceivable - paid))
        return {
          booking: b,
          customer: customerMap[b.customer_id],
          netReceivable: tax.netReceivable,
          paid,
          remaining,
        }
      })
      .filter((item) => item.remaining > 0)
      .sort((a, b) => b.remaining - a.remaining)
  }, [bookings, paidByBooking, customerMap])

  // Annual / Filtered KPIs
  const kpis = useMemo(() => {
    const targetMonths =
      selectedMonth !== null ? [monthlyData[selectedMonth]] : monthlyData

    const totalRevenue = round2(
      targetMonths.reduce((s, m) => s + m.รายได้สุทธิ, 0)
    )
    const totalExpense = round2(targetMonths.reduce((s, m) => s + m.ต้นทุน, 0))
    const totalProfit = round2(totalRevenue - totalExpense)
    const totalOutstanding = round2(
      outstandingBookings.reduce((s, item) => s + item.remaining, 0)
    )

    let totalWht3 = 0
    bookings.forEach((b) => {
      const bYear = b.start_date ? Number(b.start_date.slice(0, 4)) : null
      const bMonth = b.start_date ? Number(b.start_date.slice(5, 7)) - 1 : null
      if (
        bYear === selectedYear &&
        (selectedMonth === null || bMonth === selectedMonth) &&
        b.has_wht_3
      ) {
        totalWht3 = round2(totalWht3 + calculateBookingTax(b).wht)
      }
    })

    return {
      totalRevenue,
      totalExpense,
      totalProfit,
      totalOutstanding,
      totalWht3,
    }
  }, [monthlyData, selectedMonth, selectedYear, bookings, outstandingBookings])

  // Filtered cash-in & expense items for the selected year/month
  const filteredTransactions = useMemo(() => {
    const prefix =
      selectedMonth !== null
        ? `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`
        : `${selectedYear}-`

    const paidItems = installments
      .filter((i) => i.is_paid && i.paid_date && i.paid_date.startsWith(prefix))
      .map((i) => {
        const b = bookingMap[i.booking_id]
        return {
          id: `in-${i.id}`,
          type: 'in',
          date: i.paid_date,
          title: `${b?.title || 'คิวงาน'} — ${i.label}`,
          sub: customerMap[b?.customer_id]?.name || i.payment_method,
          amount: getPreVatAmount(i.amount, b?.vat_mode || 'none'),
          grossAmount: Number(i.amount || 0),
          booking: b,
        }
      })

    const expItems = expenses
      .filter((e) => e.expense_date && e.expense_date.startsWith(prefix))
      .map((e) => {
        const b = bookingMap[e.booking_id]
        return {
          id: `exp-${e.id}`,
          type: 'out',
          date: e.expense_date,
          title: e.title,
          sub: `${EXPENSE_CATEGORY_MAP[e.category] || e.category}${
            e.crew_role ? ` (${e.crew_role})` : ''
          } • ${b?.title || ''}`,
          amount: Number(e.amount || 0),
          booking: b,
        }
      })

    return [...paidItems, ...expItems].sort((a, b) =>
      b.date.localeCompare(a.date)
    )
  }, [selectedYear, selectedMonth, installments, expenses, bookingMap, customerMap])

  // 50 Tawi checklist items
  const whtInstallments = useMemo(() => {
    return installments.filter((i) => {
      const b = bookingMap[i.booking_id]
      if (!b || !b.has_wht_3) return false
      if (selectedMonth !== null && i.paid_date) {
        const prefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`
        return i.paid_date.startsWith(prefix)
      }
      if (i.paid_date) {
        return i.paid_date.startsWith(`${selectedYear}-`)
      }
      return b.start_date?.startsWith(`${selectedYear}-`)
    })
  }, [installments, bookingMap, selectedYear, selectedMonth])

  const annualTaxTotals = useMemo(() => {
    const annualRevenue = round2(
      monthlyData.reduce((s, m) => s + m.รายได้สุทธิ, 0)
    )
    const annualExpenses = round2(monthlyData.reduce((s, m) => s + m.ต้นทุน, 0))
    const annualGross = round2(
      monthlyData.reduce((s, m) => s + m.ยอดรับรวมVAT, 0)
    )
    const annualOutputVat = round2(Math.max(0, annualGross - annualRevenue))
    let annualWht3 = 0
    bookings.forEach((b) => {
      if (b.start_date?.startsWith(`${selectedYear}-`) && b.has_wht_3) {
        annualWht3 = round2(annualWht3 + calculateBookingTax(b).wht)
      }
    })
    return {
      annualRevenue,
      annualExpenses,
      annualOutputVat,
      annualWht3,
    }
  }, [monthlyData, bookings, selectedYear])

  const handleExportTaxCsv = () => {
    const count = downloadAnnualTaxCsv({
      year: selectedYear,
      bookings,
      customers,
      installments,
    })
    setExportNotice(
      count > 0
        ? `ส่งออกรายการโอนเงินปี พ.ศ. ${selectedYear + 543} สำเร็จ (${count} รายการ)`
        : `ไม่มีรายการรับเงินที่ระบุวันที่โอนในปี พ.ศ. ${selectedYear + 543}`
    )
    setTimeout(() => setExportNotice(''), 4000)
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              การเงิน รายได้ และภาษี (Cash Basis)
            </h1>
            <p className="text-xs text-slate-500">
              คำนวณรายได้จากงวดที่รับเงินจริงตามวันที่โอน (ไม่รวม VAT) หักต้นทุนและค่าตัวทีมงาน
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Filter className="w-3.5 h-3.5" />
              <span>ปีภาษี:</span>
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 outline-none focus:border-amber-500"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  พ.ศ. {y + 543} ({y})
                </option>
              ))}
            </select>

            {(financeSubTab === 'overview' || financeSubTab === 'analytics') && (
              <select
                value={selectedMonth === null ? 'all' : selectedMonth}
                onChange={(e) =>
                  setSelectedMonth(
                    e.target.value === 'all' ? null : Number(e.target.value)
                  )
                }
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 outline-none focus:border-amber-500"
              >
                <option value="all">ทุกเดือน (ทั้งปี)</option>
                {THAI_MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setShowTaxPdfModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="เปิดรายงาน A4 สำหรับพิมพ์หรือบันทึกเป็น PDF เพื่อยื่นภาษีประจำปี"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF ภาษี {selectedYear + 543}</span>
            </button>

            <button
              type="button"
              onClick={handleExportTaxCsv}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="ดาวน์โหลด CSV สำหรับยื่นภาษี (ชื่องาน, ยอดเงิน, วันที่โอนแต่ละครั้ง)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV {selectedYear + 543}</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
            {exportNotice}
          </div>
        )}

        {/* Sub-tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
          {[
            { key: 'overview', label: 'ภาพรวม & 50 ทวิ', icon: BarChart3 },
            {
              key: 'analytics',
              label: 'เปรียบเทียบ & ประเภทงาน',
              icon: PieChartIcon,
            },
            {
              key: 'unpaid',
              label: `ยอดค้างชำระ (${outstandingBookings.length})`,
              icon: AlertCircle,
            },
            {
              key: 'tax',
              label: 'คำนวณภาษี ภ.ง.ด.90 / VAT',
              icon: Calculator,
            },
          ].map((tab) => {
            const Icon = tab.icon
            const active = financeSubTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFinanceSubTab(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* TAB: TAX CALCULATOR */}
      {financeSubTab === 'tax' && (
        <TaxCalculatorPanel
          selectedYear={selectedYear}
          systemRevenue={annualTaxTotals.annualRevenue}
          systemExpenses={annualTaxTotals.annualExpenses}
          systemWht3={annualTaxTotals.annualWht3}
          systemOutputVat={annualTaxTotals.annualOutputVat}
        />
      )}

      {/* TAB: UNPAID / OUTSTANDING RECEIVABLES */}
      {financeSubTab === 'unpaid' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 bg-amber-50/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                รายการยอดค้างชำระทั้งหมด ({outstandingBookings.length} งาน)
              </h2>
              <p className="text-xs text-slate-600">
                คลิกที่รายการเพื่อเปิดคิวงานและบันทึกงวดรับเงินได้ทันที
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500">รวมยอดค้างรับทั้งหมด</p>
              <p className="font-display font-bold text-lg text-amber-700 tabular-nums">
                {formatBaht(kpis.totalOutstanding)}
              </p>
            </div>
          </div>

          {outstandingBookings.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              ไม่มีคิวงานที่มียอดค้างชำระในขณะนี้
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">ชื่องาน / ลูกค้า</th>
                    <th className="py-2.5 px-4">วันที่ถ่าย</th>
                    <th className="py-2.5 px-4">สถานะ</th>
                    <th className="py-2.5 px-4 text-right">ยอดสุทธิ</th>
                    <th className="py-2.5 px-4 text-right">ชำระแล้ว</th>
                    <th className="py-2.5 px-4 text-right">ค้างชำระ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {outstandingBookings.map(
                    ({ booking: b, customer, netReceivable, paid, remaining }) => {
                      const st = STATUS_MAP[b.status]
                      return (
                        <tr
                          key={b.id}
                          onClick={() => onSelectBooking(b)}
                          className="hover:bg-amber-50/40 cursor-pointer transition"
                        >
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">
                              {b.booking_code ? `${b.booking_code} • ` : ''}
                              {b.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {customer?.name || 'ไม่ระบุลูกค้า'}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {formatThaiDate(b.start_date)}
                          </td>
                          <td className="py-3 px-4">
                            {st && (
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${st.bg} ${st.text} ${st.border}`}
                              >
                                {st.label}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {formatBaht(netReceivable)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-emerald-600">
                            {formatBaht(paid)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-bold text-amber-600">
                            {formatBaht(remaining)}
                          </td>
                        </tr>
                      )
                    }
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: ANALYTICS (JOB TYPE RATIO + YEAR/MONTH COMPARISON) */}
      {financeSubTab === 'analytics' && (
        <div className="space-y-6">
          {/* Job Type Ratio & Revenue */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">
                  สัดส่วนประเภทงานและรายได้ (พ.ศ. {selectedYear + 543}
                  {selectedMonth !== null ? ` • ${THAI_MONTHS[selectedMonth]}` : ''})
                </h2>
                <p className="text-xs text-slate-500">
                  ดูว่าทำงานประเภทไหนเยอะที่สุด และสร้างรายได้สุทธิ (ก่อน VAT) เท่าไร
                </p>
              </div>
              {jobTypeStats.topByRevenue && (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                    งานเยอะสุด: {jobTypeStats.topByCount?.name} (
                    {jobTypeStats.topByCount?.count} งาน)
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                    รายได้สูงสุด: {jobTypeStats.topByRevenue.name} (
                    {formatBaht(jobTypeStats.topByRevenue.revenue)})
                  </span>
                </div>
              )}
            </div>

            {jobTypeStats.list.length === 0 ? (
              <p className="text-sm text-slate-400 py-10 text-center">
                ยังไม่มีข้อมูลคิวงานในช่วงเวลาที่เลือก
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={jobTypeStats.list}
                        dataKey="revenue"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={95}
                        paddingAngle={2}
                      >
                        {jobTypeStats.list.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, _name, props) => [
                          `${formatBaht(value)} (${props.payload.count} งาน)`,
                          props.payload.name,
                        ]}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {jobTypeStats.list.map((item) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                          <span className="text-slate-400 font-normal">
                            ({item.count} งาน • {item.countPct.toFixed(0)}%)
                          </span>
                        </span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatBaht(item.revenue)}{' '}
                          <span className="text-slate-400 font-normal">
                            ({item.revenuePct.toFixed(1)}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(2, item.revenuePct)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>รวมทั้งหมด {jobTypeStats.totalCount} งาน</span>
                    <span className="tabular-nums">
                      {formatBaht(jobTypeStats.totalRev)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Revenue Comparison: Year A vs Year B & Month A vs Month B */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">
                  เปรียบเทียบรายได้ระหว่างเดือน / ปี (Cash Basis)
                </h2>
                <p className="text-xs text-slate-500">
                  เลือกปีและเดือนที่ต้องการเพื่อเทียบยอดรายได้สุทธิ (ไม่รวม VAT)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={compareYearA}
                  onChange={(e) => setCompareYearA(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-xl border border-sky-300 bg-sky-50 font-semibold text-sky-900"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      ปีหลัก {y + 543}
                    </option>
                  ))}
                </select>
                <span className="text-slate-400 font-bold">VS</span>
                <select
                  value={compareYearB}
                  onChange={(e) => setCompareYearB(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 font-semibold text-slate-800"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      ปีเทียบ {y + 543}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Summary Delta Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <p className="text-xs font-semibold text-slate-500">
                  เทียบรายได้ทั้งปี {compareYearA + 543} vs {compareYearB + 543}
                </p>
                <div className="flex items-end justify-between gap-2 flex-wrap">
                  <div>
                    <p className="text-lg font-display font-bold text-slate-900 tabular-nums">
                      {formatBaht(compareSummary.revYearA)}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      ปีเทียบ: {formatBaht(compareSummary.revYearB)}
                    </p>
                  </div>
                  <DeltaBadge
                    diff={compareSummary.diffYear}
                    pct={compareSummary.pctYear}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs font-semibold text-slate-500">
                    เทียบรายเดือนเฉพาะเดือน
                  </p>
                  <div className="flex items-center gap-1.5 text-xs">
                    <select
                      value={compareMonthA}
                      onChange={(e) => setCompareMonthA(Number(e.target.value))}
                      className="px-2 py-1 rounded-lg border border-sky-300 bg-white text-sky-900 font-medium"
                    >
                      {THAI_MONTHS.map((m, idx) => (
                        <option key={m} value={idx}>
                          {m} ({compareYearA + 543})
                        </option>
                      ))}
                    </select>
                    <span className="text-slate-400">vs</span>
                    <select
                      value={compareMonthB}
                      onChange={(e) => setCompareMonthB(Number(e.target.value))}
                      className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-800 font-medium"
                    >
                      {THAI_MONTHS.map((m, idx) => (
                        <option key={m} value={idx}>
                          {m} ({compareYearB + 543})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex items-end justify-between gap-2 flex-wrap">
                  <div>
                    <p className="text-lg font-display font-bold text-slate-900 tabular-nums">
                      {formatBaht(compareSummary.revMonthA)}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      เดือนเทียบ: {formatBaht(compareSummary.revMonthB)}
                    </p>
                  </div>
                  <DeltaBadge
                    diff={compareSummary.diffMonth}
                    pct={compareSummary.pctMonth}
                  />
                </div>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearCompareChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value) => formatBaht(value)}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey={`ปี ${compareYearA + 543}`}
                    fill="#0ea5e9"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey={`ปี ${compareYearB + 543}`}
                    fill="#94a3b8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {financeSubTab === 'overview' && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <KpiCard
              title="รายได้รวม (ไม่รวม VAT)"
              value={formatBaht(kpis.totalRevenue)}
              icon={Wallet}
              color="text-sky-600 bg-sky-50 border-sky-200"
            />
            <KpiCard
              title="ต้นทุนและค่าตัวทีม"
              value={formatBaht(kpis.totalExpense)}
              icon={TrendingDown}
              color="text-rose-600 bg-rose-50 border-rose-200"
            />
            <KpiCard
              title="กำไรสุทธิ"
              value={formatBaht(kpis.totalProfit)}
              icon={TrendingUp}
              color="text-emerald-600 bg-emerald-50 border-emerald-200"
            />
            <KpiCard
              title={`ยอดค้างรับ (${outstandingBookings.length} งาน)`}
              value={formatBaht(kpis.totalOutstanding)}
              icon={Clock}
              color="text-amber-600 bg-amber-50 border-amber-200"
              onClick={() => setFinanceSubTab('unpaid')}
              hint="คลิกดูรายการ"
            />
            <KpiCard
              title="หัก ณ ที่จ่าย 3% สะสม"
              value={formatBaht(kpis.totalWht3)}
              icon={FileCheck2}
              color="text-violet-600 bg-violet-50 border-violet-200"
            />
          </div>

          {/* 12-Month Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">
                  กราฟเปรียบเทียบ รายได้ vs กำไรสุทธิ 12 เดือน (พ.ศ.{' '}
                  {selectedYear + 543})
                </h2>
                <p className="text-xs text-slate-500">
                  คลิกที่แท่งกราฟหรือแถวในตารางด้านล่างเพื่อกรองดูรายการรับ-จ่ายเฉพาะเดือนนั้น
                </p>
              </div>
              {selectedMonth !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(null)}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 cursor-pointer"
                >
                  แสดงทั้ง 12 เดือน (ล้างตัวกรอง {THAI_MONTHS[selectedMonth]})
                </button>
              )}
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyData}
                  onClick={(state) => {
                    if (state && state.activeTooltipIndex != null) {
                      const idx = state.activeTooltipIndex
                      setSelectedMonth((prev) => (prev === idx ? null : idx))
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value) => formatBaht(value)}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="รายได้สุทธิ"
                    fill="#0ea5e9"
                    radius={[6, 6, 0, 0]}
                    className="cursor-pointer"
                  />
                  <Bar
                    dataKey="กำไรสุทธิ"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 12-Month Summary Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-slate-800">
                ตารางสรุปรายเดือน 12 เดือน (คลิกแถวเพื่อกรอง)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50/70 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">เดือน</th>
                    <th className="py-2.5 px-4 text-right">รายได้ (ไม่รวม VAT)</th>
                    <th className="py-2.5 px-4 text-right">ต้นทุนรวม</th>
                    <th className="py-2.5 px-4 text-right">กำไรสุทธิ</th>
                    <th className="py-2.5 px-4 text-center">รายการรับ/จ่าย</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlyData.map((row) => {
                    const isSelected = selectedMonth === row.monthIndex
                    return (
                      <tr
                        key={row.name}
                        onClick={() =>
                          setSelectedMonth((prev) =>
                            prev === row.monthIndex ? null : row.monthIndex
                          )
                        }
                        className={`cursor-pointer transition ${
                          isSelected
                            ? 'bg-amber-50/90 font-semibold'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 text-slate-800">
                          {row.monthName}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-sky-700">
                          {formatBaht(row.รายได้สุทธิ)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-rose-600">
                          {formatBaht(row.ต้นทุน)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right tabular-nums font-semibold ${
                            row.กำไรสุทธิ >= 0
                              ? 'text-emerald-600'
                              : 'text-rose-600'
                          }`}
                        >
                          {formatBaht(row.กำไรสุทธิ)}
                        </td>
                        <td className="py-2.5 px-4 text-center text-xs text-slate-500 tabular-nums">
                          {row.txCount} / {row.expCount}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom 2-column: Transactions & 50 Tawi Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cash-in & Expense List */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">
                รายการรับ-จ่ายจริง{' '}
                {selectedMonth !== null
                  ? `(${THAI_MONTHS[selectedMonth]} ${selectedYear + 543})`
                  : `(ทั้งปี ${selectedYear + 543})`}
              </h3>
              {filteredTransactions.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">
                  ยังไม่มีรายการรับ-จ่ายในช่วงเวลาที่เลือก
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
                  {filteredTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      onClick={() => tx.booking && onSelectBooking(tx.booking)}
                      className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">
                          {tx.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {formatThaiDate(tx.date)} • {tx.sub}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-bold tabular-nums shrink-0 ${
                          tx.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.type === 'in' ? '+' : '-'}
                        {formatBaht(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 50 Tawi Checklist */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  เช็กลิสต์ติดตามใบ 50 ทวิ (หัก ณ ที่จ่าย 3%)
                </h3>
                <p className="text-xs text-slate-500">
                  รายการงวดของงานที่มีการหัก ณ ที่จ่าย 3% — คลิกเพื่อติ๊กว่าได้รับเอกสารแล้ว
                </p>
              </div>
              {whtInstallments.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">
                  ไม่มีรายการที่หัก ณ ที่จ่าย 3% ในช่วงเวลาที่เลือก
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
                  {whtInstallments.map((inst) => {
                    const b = bookingMap[inst.booking_id]
                    const cust = customerMap[b?.customer_id]
                    return (
                      <div
                        key={inst.id}
                        className="py-2.5 flex items-center justify-between gap-3 px-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {b?.title || '-'} ({inst.label})
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {cust?.name || 'ไม่ระบุลูกค้า'} • ยอดงวด{' '}
                            {formatBaht(inst.amount)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onToggle50Tawi(inst.id, !inst.wht_50tawi_received)
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition shrink-0 cursor-pointer ${
                            inst.wht_50tawi_received
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {inst.wht_50tawi_received ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>ได้รับแล้ว</span>
                            </>
                          ) : (
                            <>
                              <Circle className="w-3.5 h-3.5" />
                              <span>รอ 50 ทวิ</span>
                            </>
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <AnnualTaxPdfModal
        isOpen={showTaxPdfModal}
        year={selectedYear}
        bookings={bookings}
        customers={customers}
        installments={installments}
        settings={settings}
        onClose={() => setShowTaxPdfModal(false)}
        onExportCsv={handleExportTaxCsv}
      />
    </div>
  )
}

function KpiCard({ title, value, icon: Icon, color, onClick, hint }) {
  const interactive = typeof onClick === 'function'
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-start justify-between gap-3 ${
        interactive
          ? 'cursor-pointer hover:border-amber-300 hover:shadow-sm transition'
          : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
        <p className="font-display font-bold text-lg text-slate-900 mt-1 tabular-nums truncate">
          {value}
        </p>
        {hint && (
          <p className="text-[11px] font-semibold text-amber-600 mt-0.5">
            {hint} →
          </p>
        )}
      </div>
      <div className={`p-2.5 rounded-xl border shrink-0 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  )
}

function DeltaBadge({ diff, pct }) {
  const isUp = diff >= 0
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums ${
        isUp
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-rose-100 text-rose-800'
      }`}
    >
      {isUp ? (
        <ArrowUpRight className="w-3.5 h-3.5" />
      ) : (
        <ArrowDownRight className="w-3.5 h-3.5" />
      )}
      {isUp ? '+' : ''}
      {formatBaht(diff)}
      {pct !== null ? ` (${isUp ? '+' : ''}${pct}%)` : ''}
    </span>
  )
}
