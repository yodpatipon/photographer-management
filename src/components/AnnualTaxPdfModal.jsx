import { useMemo } from 'react'
import { Printer, X, FileSpreadsheet } from 'lucide-react'
import { THAI_MONTHS } from '../lib/constants'
import {
  formatBaht,
  formatThaiDate,
  getPreVatAmount,
  round2,
} from '../lib/finance'

export default function AnnualTaxPdfModal({
  isOpen,
  year,
  bookings = [],
  customers = [],
  installments = [],
  settings,
  onClose,
  onExportCsv,
}) {
  const report = useMemo(() => {
    const bookingMap = Object.fromEntries(bookings.map((b) => [b.id, b]))
    const customerMap = Object.fromEntries(customers.map((c) => [c.id, c]))

    const paidInYear = installments
      .filter((i) => i.is_paid && i.paid_date && i.paid_date.startsWith(`${year}-`))
      .sort((a, b) => a.paid_date.localeCompare(b.paid_date))

    let totalGross = 0
    let totalPreVat = 0
    const byMonth = {}

    const rows = paidInYear.map((inst, idx) => {
      const b = bookingMap[inst.booking_id]
      const cust = customerMap[b?.customer_id]
      const gross = round2(Number(inst.amount || 0))
      const preVat = round2(getPreVatAmount(inst.amount, b?.vat_mode || 'none'))
      totalGross = round2(totalGross + gross)
      totalPreVat = round2(totalPreVat + preVat)

      const mIdx = Number(inst.paid_date.slice(5, 7)) - 1
      const mLabel = THAI_MONTHS[mIdx] || '-'
      byMonth[mIdx] = round2((byMonth[mIdx] || 0) + preVat)

      return {
        id: inst.id,
        no: idx + 1,
        paidDate: inst.paid_date,
        monthLabel: mLabel,
        bookingCode: b?.booking_code || '-',
        title: b?.title || 'ไม่ระบุชื่องาน',
        customerName: cust?.name || '-',
        installmentLabel: inst.label || '-',
        paymentMethod: inst.payment_method || '-',
        gross,
        preVat,
        hasWht: Boolean(b?.has_wht_3),
        whtReceived: Boolean(inst.wht_50tawi_received),
      }
    })

    const monthlySummary = THAI_MONTHS.map((name, idx) => ({
      name,
      total: byMonth[idx] || 0,
    })).filter((m) => m.total > 0)

    return {
      rows,
      totalGross,
      totalPreVat,
      monthlySummary,
    }
  }, [year, bookings, customers, installments])

  if (!isOpen) return null

  const printedAt = new Date().toISOString().slice(0, 10)

  return (
    <div className="print-only-container fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
      <div className="print-only-container bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[95vh] overflow-hidden">
        {/* Toolbar (hidden when printing) */}
        <div className="no-print px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-sm text-slate-900">
              รายงานสรุปรายได้เพื่อยื่นภาษี ปีภาษี พ.ศ. {year + 543} ({year})
            </h3>
            <p className="text-[11px] text-slate-500">
              กด &ldquo;พิมพ์ / บันทึก PDF (A4)&rdquo; แล้วเลือกปลายทางเป็น Save as PDF เพื่อบันทึกไฟล์
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onExportCsv && (
              <button
                type="button"
                onClick={onExportCsv}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>พิมพ์ / บันทึก PDF (A4)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <div className="p-6 sm:p-10 overflow-y-auto bg-white text-slate-900 text-sm space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b-2 border-slate-900 pb-4">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-xl text-slate-900">
                รายงานสรุปรายได้ประจำปีภาษี พ.ศ. {year + 543} ({year})
              </h2>
              <p className="text-xs text-slate-600">
                เกณฑ์เงินสด (Cash Basis) — นับเฉพาะงวดที่ได้รับเงินโอนจริงในปีภาษี
              </p>
              <p className="text-xs text-slate-700 font-medium pt-1">
                {settings?.studio_name || 'Photo Booking Pro Studio'}
                {settings?.owner_name ? ` • โดย ${settings.owner_name}` : ''}
                {settings?.tax_id ? ` • เลขผู้เสียภาษี: ${settings.tax_id}` : ''}
              </p>
            </div>
            <div className="sm:text-right text-xs text-slate-500 space-y-1 shrink-0">
              <p className="font-bold text-slate-800">
                จำนวนรายการโอน: {report.rows.length} รายการ
              </p>
              <p>วันที่ออกรายงาน: {formatThaiDate(printedAt)}</p>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500">ยอดเงินรับโอนรวมทั้งปี</p>
              <p className="font-display font-bold text-lg text-slate-900 tabular-nums mt-0.5">
                {formatBaht(report.totalGross)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-[11px] text-emerald-700">
                รายได้สุทธิก่อน VAT (ฐานยื่นภาษี)
              </p>
              <p className="font-display font-bold text-lg text-emerald-800 tabular-nums mt-0.5">
                {formatBaht(report.totalPreVat)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <p className="text-[11px] text-amber-800">
                VAT 7% โดยประมาณ (ถ้าจด VAT)
              </p>
              <p className="font-display font-bold text-lg text-amber-900 tabular-nums mt-0.5">
                {formatBaht(Math.max(0, report.totalGross - report.totalPreVat))}
              </p>
            </div>
          </div>

          {/* Main Transactions Table */}
          <div>
            <h3 className="font-display font-bold text-sm text-slate-800 mb-2">
              รายละเอียดการรับเงินแต่ละครั้ง (เรียงตามวันที่โอน)
            </h3>
            {report.rows.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-10 border border-dashed border-slate-200 rounded-xl">
                ไม่มีรายการรับเงินที่ระบุวันที่โอนในปีภาษี พ.ศ. {year + 543}
              </p>
            ) : (
              <table className="w-full text-xs border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-2 text-center w-10">#</th>
                    <th className="py-2 px-2 text-left whitespace-nowrap">
                      วันที่โอน
                    </th>
                    <th className="py-2 px-2 text-left">ชื่องาน / รายการงวด</th>
                    <th className="py-2 px-2 text-left">ลูกค้า</th>
                    <th className="py-2 px-2 text-center">ช่องทาง</th>
                    <th className="py-2 px-2 text-center">50 ทวิ</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">
                      ยอดโอน (บาท)
                    </th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">
                      ก่อน VAT (บาท)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.rows.map((r) => (
                    <tr key={r.id}>
                      <td className="py-1.5 px-2 text-center text-slate-500 tabular-nums">
                        {r.no}
                      </td>
                      <td className="py-1.5 px-2 whitespace-nowrap tabular-nums">
                        {formatThaiDate(r.paidDate, false)}
                      </td>
                      <td className="py-1.5 px-2">
                        <span className="font-semibold text-slate-900">
                          {r.title}
                        </span>
                        <span className="text-slate-500 ml-1">
                          ({r.installmentLabel})
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-slate-700">
                        {r.customerName}
                      </td>
                      <td className="py-1.5 px-2 text-center text-slate-600">
                        {r.paymentMethod}
                      </td>
                      <td className="py-1.5 px-2 text-center">
                        {r.hasWht ? (
                          <span
                            className={`text-[10px] font-semibold ${
                              r.whtReceived
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {r.whtReceived ? 'ได้รับแล้ว' : 'รอ'}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-1.5 px-2 text-right tabular-nums text-slate-700">
                        {formatBaht(r.gross)}
                      </td>
                      <td className="py-1.5 px-2 text-right tabular-nums font-semibold text-slate-900">
                        {formatBaht(r.preVat)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-300">
                  <tr>
                    <td colSpan={6} className="py-2.5 px-2 text-right">
                      รวมรายได้ทั้งปีภาษี พ.ศ. {year + 543} ({report.rows.length}{' '}
                      รายการ)
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {formatBaht(report.totalGross)}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-emerald-700">
                      {formatBaht(report.totalPreVat)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>

          {/* Monthly Mini Summary */}
          {report.monthlySummary.length > 0 && (
            <div className="pt-2">
              <h3 className="font-display font-bold text-xs text-slate-700 mb-2">
                สรุปยอดรายได้สุทธิ (ก่อน VAT) รายเดือน
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {report.monthlySummary.map((m) => (
                  <div
                    key={m.name}
                    className="px-3 py-2 rounded-lg border border-slate-200 flex items-center justify-between"
                  >
                    <span className="text-slate-600">{m.name}</span>
                    <span className="font-semibold tabular-nums">
                      {formatBaht(m.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
