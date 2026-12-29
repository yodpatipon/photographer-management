import { useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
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
} from 'lucide-react'
import TaxCalculatorPanel from './TaxCalculatorPanel'
import { THAI_MONTHS, THAI_MONTHS_SHORT, EXPENSE_CATEGORY_MAP } from '../lib/constants'
import {
  calculateBookingTax,
  formatBaht,
  formatThaiDate,
  getPreVatAmount,
  round2,
} from '../lib/finance'

export default function FinanceModule({
  bookings = [],
  customers = [],
  installments = [],
  expenses = [],
  onToggle50Tawi,
  onSelectBooking,
}) {
  const currentYear = new Date().getFullYear()
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [selectedMonth, setSelectedMonth] = useState(null) // null = all 12 months, 0..11 = specific month
  const [financeSubTab, setFinanceSubTab] = useState('overview') // 'overview' | 'tax'

  const bookingMap = useMemo(
    () => Object.fromEntries(bookings.map((b) => [b.id, b])),
    [bookings]
  )
  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  )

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

  // Monthly 12-month aggregation (Cash Basis)
  const monthlyData = useMemo(() => {
    return THAI_MONTHS_SHORT.map((shortName, mIdx) => {
      const monthStr = `${selectedYear}-${String(mIdx + 1).padStart(2, '0')}`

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
  }, [selectedYear, installments, expenses, bookingMap])

  // Annual / Filtered KPIs
  const kpis = useMemo(() => {
    const targetMonths =
      selectedMonth !== null ? [monthlyData[selectedMonth]] : monthlyData

    const totalRevenue = round2(
      targetMonths.reduce((s, m) => s + m.รายได้สุทธิ, 0)
    )
    const totalExpense = round2(targetMonths.reduce((s, m) => s + m.ต้นทุน, 0))
    const totalProfit = round2(totalRevenue - totalExpense)

    // Total outstanding receivable across bookings in selectedYear (or all active bookings)
    let totalOutstanding = 0
    let totalWht3 = 0

    bookings.forEach((b) => {
      const tax = calculateBookingTax(b)
      const bYear = b.start_date ? Number(b.start_date.slice(0, 4)) : null
      const bMonth = b.start_date ? Number(b.start_date.slice(5, 7)) - 1 : null
      const matchesFilter =
        bYear === selectedYear &&
        (selectedMonth === null || bMonth === selectedMonth)

      if (matchesFilter && b.has_wht_3) {
        totalWht3 = round2(totalWht3 + tax.wht)
      }

      const paid = installments
        .filter((i) => i.booking_id === b.id && i.is_paid)
        .reduce((s, i) => s + Number(i.amount || 0), 0)
      const rem = Math.max(0, tax.netReceivable - paid)
      totalOutstanding = round2(totalOutstanding + rem)
    })

    return {
      totalRevenue,
      totalExpense,
      totalProfit,
      totalOutstanding,
      totalWht3,
    }
  }, [monthlyData, selectedMonth, selectedYear, bookings, installments])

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

  // 50 Tawi checklist items (bookings with has_wht_3 = true)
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

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-xs">
        <div className="space-y-2">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              การเงิน รายได้ และภาษี (Cash Basis)
            </h1>
            <p className="text-xs text-slate-500">
              คำนวณรายได้จากงวดที่รับเงินจริงตามวันที่ชำระ (ไม่รวม VAT) หักต้นทุนและค่าตัวทีมงาน
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setFinanceSubTab('overview')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                financeSubTab === 'overview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>ภาพรวม &amp; 50 ทวิ</span>
            </button>
            <button
              type="button"
              onClick={() => setFinanceSubTab('tax')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                financeSubTab === 'tax'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>คำนวณภาษี ภ.ง.ด.90 / VAT</span>
            </button>
          </div>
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

          {financeSubTab === 'overview' && (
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
        </div>
      </div>

      {financeSubTab === 'tax' ? (
        <TaxCalculatorPanel
          selectedYear={selectedYear}
          systemRevenue={annualTaxTotals.annualRevenue}
          systemExpenses={annualTaxTotals.annualExpenses}
          systemWht3={annualTaxTotals.annualWht3}
          systemOutputVat={annualTaxTotals.annualOutputVat}
        />
      ) : (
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
          title="ยอดค้างรับทั้งหมด"
          value={formatBaht(kpis.totalOutstanding)}
          icon={Clock}
          color="text-amber-600 bg-amber-50 border-amber-200"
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
              กราฟเปรียบเทียบ รายได้ vs กำไรสุทธิ 12 เดือน (พ.ศ. {selectedYear + 543})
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
                        row.กำไรสุทธิ >= 0 ? 'text-emerald-600' : 'text-rose-600'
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
    </div>
  )
}

function KpiCard({ title, value, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
        <p className="font-display font-bold text-lg text-slate-900 mt-1 tabular-nums truncate">
          {value}
        </p>
      </div>
      <div className={`p-2.5 rounded-xl border shrink-0 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  )
}
