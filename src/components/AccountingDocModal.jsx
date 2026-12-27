import { useState } from 'react'
import { Printer, X } from 'lucide-react'
import { calculateBookingTax, formatBaht, formatThaiDate } from '../lib/finance'

const DOC_TYPES = [
  { key: 'quotation', titleTh: 'ใบเสนอราคา', titleEn: 'QUOTATION' },
  { key: 'invoice', titleTh: 'ใบแจ้งหนี้', titleEn: 'INVOICE' },
  { key: 'receipt', titleTh: 'ใบเสร็จรับเงิน', titleEn: 'RECEIPT' },
]

export default function AccountingDocModal({
  booking,
  customer,
  installments = [],
  settings,
  onClose,
}) {
  const [docType, setDocType] = useState('quotation')

  if (!booking) return null

  const docMeta = DOC_TYPES.find((d) => d.key === docType) || DOC_TYPES[0]
  const tax = calculateBookingTax(booking)
  const bInstallments = installments.filter((i) => i.booking_id === booking.id)
  const paidSum = bInstallments
    .filter((i) => i.is_paid)
    .reduce((s, i) => s + Number(i.amount || 0), 0)
  const todayStr = new Date().toISOString().slice(0, 10)

  return (
    <div className="print-only-container fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
      <div className="print-only-container bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[95vh] overflow-hidden">
        {/* Top Toolbar (Hidden when printing) */}
        <div className="no-print px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {DOC_TYPES.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setDocType(d.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  docType === d.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {d.titleTh}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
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

        {/* A4 Printable Sheet */}
        <div className="p-6 sm:p-10 overflow-y-auto bg-white text-slate-900 text-sm space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b-2 border-slate-900 pb-5">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-xl text-slate-900">
                {settings?.studio_name || 'Photo Booking Pro Studio'}
              </h2>
              {settings?.owner_name && (
                <p className="text-xs text-slate-600">
                  โดย {settings.owner_name}
                </p>
              )}
              {settings?.address && (
                <p className="text-xs text-slate-600 max-w-md">
                  {settings.address}
                </p>
              )}
              <p className="text-xs text-slate-600">
                {settings?.phone ? `โทร: ${settings.phone}` : ''}{' '}
                {settings?.tax_id ? `• เลขผู้เสียภาษี: ${settings.tax_id}` : ''}
              </p>
            </div>

            <div className="sm:text-right">
              <p className="font-display font-bold text-2xl text-amber-600">
                {docMeta.titleTh}
              </p>
              <p className="text-xs font-semibold tracking-widest text-slate-400">
                {docMeta.titleEn}
              </p>
              <p className="text-xs text-slate-600 mt-2">
                เลขที่อ้างอิง: <strong>{booking.booking_code || booking.id.slice(0, 8)}</strong>
              </p>
              <p className="text-xs text-slate-600">
                วันที่ออกเอกสาร: {formatThaiDate(todayStr)}
              </p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-500 uppercase">ลูกค้า / ผู้ว่าจ้าง</p>
              <p className="font-bold text-slate-900">
                {customer?.name || 'ไม่ระบุชื่อลูกค้า'}
              </p>
              {customer?.address && (
                <p className="text-xs text-slate-600">{customer.address}</p>
              )}
              <p className="text-xs text-slate-600">
                {customer?.phone ? `โทร: ${customer.phone}` : ''}{' '}
                {customer?.tax_id ? `• เลขผู้เสียภาษี: ${customer.tax_id}` : ''}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-500 uppercase">รายละเอียดคิวงาน</p>
              <p className="font-semibold text-slate-900">{booking.title}</p>
              <p className="text-xs text-slate-600">
                วันที่ถ่ายทำ: {formatThaiDate(booking.start_date)}
                {booking.end_date !== booking.start_date &&
                  ` - ${formatThaiDate(booking.end_date)}`}
              </p>
              {booking.location_name && (
                <p className="text-xs text-slate-600">
                  สถานที่: {booking.location_name}
                </p>
              )}
            </div>
          </div>

          {/* Line Item Table */}
          <table className="w-full border-collapse border border-slate-300 text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="py-2.5 px-3 text-left">ลำดับ</th>
                <th className="py-2.5 px-3 text-left">รายการบริการ</th>
                <th className="py-2.5 px-3 text-right">จำนวนเงิน (บาท)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="py-3 px-3">1</td>
                <td className="py-3 px-3">
                  <p className="font-semibold">{booking.title}</p>
                  <p className="text-xs text-slate-500">
                    ประเภทงาน: {booking.job_type}
                  </p>
                </td>
                <td className="py-3 px-3 text-right tabular-nums font-medium">
                  {formatBaht(tax.base)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Totals & Installments */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">ตารางงวดการชำระเงิน</p>
              {bInstallments.length === 0 ? (
                <p className="text-xs text-slate-400">ชำระเต็มจำนวนตามตกลง</p>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                  {bInstallments.map((inst) => (
                    <div
                      key={inst.id}
                      className="px-3 py-2 flex items-center justify-between"
                    >
                      <span>
                        {inst.label}{' '}
                        <span
                          className={
                            inst.is_paid ? 'text-emerald-600' : 'text-amber-600'
                          }
                        >
                          ({inst.is_paid ? 'ชำระแล้ว' : 'รอชำระ'})
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatBaht(inst.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {(settings?.bank_name || settings?.bank_account_no) && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                  <p className="font-bold text-amber-800">ข้อมูลบัญชีรับโอน</p>
                  <p>
                    {settings.bank_name} {settings.bank_account_no}
                  </p>
                  {settings.bank_account_name && (
                    <p>ชื่อบัญชี: {settings.bank_account_name}</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs sm:text-sm border border-slate-200 rounded-xl p-4 bg-slate-50">
              <div className="flex justify-between">
                <span className="text-slate-600">รวมเป็นเงิน (ก่อน VAT)</span>
                <span className="tabular-nums font-medium">
                  {formatBaht(tax.base)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">ภาษีมูลค่าเพิ่ม 7%</span>
                <span className="tabular-nums font-medium">
                  {formatBaht(tax.vat)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>ยอดรวมทั้งสิ้น</span>
                <span className="tabular-nums">{formatBaht(tax.gross)}</span>
              </div>
              {booking.has_wht_3 && (
                <div className="flex justify-between text-violet-700">
                  <span>หักภาษี ณ ที่จ่าย 3%</span>
                  <span className="tabular-nums">-{formatBaht(tax.wht)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-emerald-700 pt-2 border-t border-slate-300">
                <span>ยอดสุทธิที่ต้องชำระ</span>
                <span className="tabular-nums">{formatBaht(tax.netReceivable)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 pt-1">
                <span>รับชำระแล้ว</span>
                <span className="tabular-nums">{formatBaht(paidSum)}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 pt-10 text-center text-xs text-slate-600">
            <div className="space-y-8">
              <div className="border-b border-slate-400 w-48 mx-auto" />
              <p>ผู้รับบริการ / ผู้อนุมัติ</p>
            </div>
            <div className="space-y-8">
              <div className="border-b border-slate-400 w-48 mx-auto" />
              <p>ผู้ให้บริการ ({settings?.owner_name || settings?.studio_name || 'Studio'})</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
