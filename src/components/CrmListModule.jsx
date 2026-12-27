import { useMemo, useState } from 'react'
import {
  Search,
  Users,
  ListChecks,
  Plus,
  FileText,
  Image as ImageIcon,
  Phone,
  MapPin,
  Calendar,
} from 'lucide-react'
import { STATUS_MAP, BOOKING_STATUSES } from '../lib/constants'
import { calculateBookingTax, formatBaht, formatThaiDate } from '../lib/finance'

export default function CrmListModule({
  bookings = [],
  customers = [],
  installments = [],
  expenses = [],
  onSelectBooking,
  onNewBookingForCustomer,
  onOpenConfirmationCard,
  onOpenAccountingDoc,
  onSaveCustomer,
}) {
  const [subTab, setSubTab] = useState('bookings') // 'bookings' | 'customers'
  const [query, setQuery] = useState('')
  const [showCustomerForm, setShowCustomerForm] = useState(false)
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    contact_channel: 'Line',
    phone: '',
    email: '',
    tax_id: '',
    address: '',
    notes: '',
  })

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  )

  // Real-time search across booking title, customer name, location, or crew name
  const filteredBookings = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return bookings
    return bookings.filter((b) => {
      const custName = (customerMap[b.customer_id]?.name || '').toLowerCase()
      const title = (b.title || '').toLowerCase()
      const loc = (b.location_name || '').toLowerCase()
      const code = (b.booking_code || '').toLowerCase()
      const crewMatch = expenses.some(
        (e) =>
          e.booking_id === b.id &&
          (e.title || '').toLowerCase().includes(q)
      )
      return (
        title.includes(q) ||
        custName.includes(q) ||
        loc.includes(q) ||
        code.includes(q) ||
        crewMatch
      )
    })
  }, [bookings, customerMap, expenses, query])

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.contact_channel || '').toLowerCase().includes(q)
    )
  }, [customers, query])

  const handleCreateCustomer = async (e) => {
    e.preventDefault()
    if (!newCustomer.name.trim()) return
    await onSaveCustomer(newCustomer)
    setNewCustomer({
      name: '',
      contact_channel: 'Line',
      phone: '',
      email: '',
      tax_id: '',
      address: '',
      notes: '',
    })
    setShowCustomerForm(false)
  }

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setSubTab('bookings')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              subTab === 'bookings'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>รายการคิวงานทั้งหมด ({bookings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('customers')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              subTab === 'customers'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>ฐานข้อมูลลูกค้า ({customers.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-1 md:max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่องาน, ลูกค้า, สถานที่, ชื่อทีมงาน..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
            />
          </div>
          {subTab === 'customers' && (
            <button
              type="button"
              onClick={() => setShowCustomerForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มลูกค้า</span>
            </button>
          )}
        </div>
      </div>

      {/* Add Customer Inline Form */}
      {subTab === 'customers' && showCustomerForm && (
        <form
          onSubmit={handleCreateCustomer}
          className="bg-white rounded-2xl border border-amber-200 p-5 shadow-xs space-y-4"
        >
          <h3 className="font-display font-bold text-sm text-slate-900">
            เพิ่มลูกค้าใหม่เข้าฐานข้อมูล
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="ชื่อลูกค้า / บริษัท *"
              value={newCustomer.name}
              onChange={(e) =>
                setNewCustomer({ ...newCustomer, name: e.target.value })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={newCustomer.contact_channel}
              onChange={(e) =>
                setNewCustomer({
                  ...newCustomer,
                  contact_channel: e.target.value,
                })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="Line">Line</option>
              <option value="IG">IG</option>
              <option value="FB">FB</option>
              <option value="Phone">Phone</option>
              <option value="Email">Email</option>
            </select>
            <input
              placeholder="เบอร์โทรศัพท์"
              value={newCustomer.phone}
              onChange={(e) =>
                setNewCustomer({ ...newCustomer, phone: e.target.value })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="อีเมล"
              value={newCustomer.email}
              onChange={(e) =>
                setNewCustomer({ ...newCustomer, email: e.target.value })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="เลขผู้เสียภาษี (สำหรับออกเอกสาร)"
              value={newCustomer.tax_id}
              onChange={(e) =>
                setNewCustomer({ ...newCustomer, tax_id: e.target.value })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              placeholder="ที่อยู่"
              value={newCustomer.address}
              onChange={(e) =>
                setNewCustomer({ ...newCustomer, address: e.target.value })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomerForm(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              บันทึกลูกค้า
            </button>
          </div>
        </form>
      )}

      {/* BOOKINGS LIST TAB */}
      {subTab === 'bookings' && (
        <div className="space-y-3">
          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              ไม่พบคิวงานที่ตรงกับคำค้นหา
            </div>
          ) : (
            filteredBookings.map((b) => {
              const st = STATUS_MAP[b.status] || BOOKING_STATUSES[0]
              const cust = customerMap[b.customer_id]
              const tax = calculateBookingTax(b)
              const paid = installments
                .filter((i) => i.booking_id === b.id && i.is_paid)
                .reduce((s, i) => s + Number(i.amount || 0), 0)
              const remaining = Math.max(0, tax.netReceivable - paid)

              return (
                <div
                  key={b.id}
                  onClick={() => onSelectBooking(b)}
                  className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-amber-300 hover:shadow-sm transition cursor-pointer flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {b.booking_code || 'BK'}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${st.bg} ${st.text} ${st.border}`}
                      >
                        {st.label}
                      </span>
                      <span className="text-xs text-slate-500">{b.job_type}</span>
                    </div>

                    <h3 className="font-display font-bold text-base text-slate-900 truncate">
                      {b.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {cust?.name || 'ไม่ระบุลูกค้า'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatThaiDate(b.start_date)}
                        {b.end_date !== b.start_date &&
                          ` - ${formatThaiDate(b.end_date)}`}
                      </span>
                      {b.location_name && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {b.location_name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-3 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-right mr-2">
                      <p className="text-[11px] text-slate-500">
                        ยอดสุทธิ {formatBaht(tax.netReceivable)}
                      </p>
                      <p
                        className={`text-sm font-bold tabular-nums ${
                          remaining > 0 ? 'text-amber-600' : 'text-emerald-600'
                        }`}
                      >
                        {remaining > 0
                          ? `ค้าง ${formatBaht(remaining)}`
                          : 'ชำระครบแล้ว'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenConfirmationCard(b)}
                      className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>ใบยืนยันคิว</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenAccountingDoc(b)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>เอกสารบัญชี</span>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* CUSTOMERS CRM TAB */}
      {subTab === 'customers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustomers.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              ยังไม่มีข้อมูลลูกค้า
            </div>
          ) : (
            filteredCustomers.map((c) => {
              const custBookings = bookings.filter((b) => b.customer_id === c.id)
              const ltv = custBookings.reduce(
                (s, b) => s + calculateBookingTax(b).netReceivable,
                0
              )

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-base text-slate-900">
                        {c.name}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {c.contact_channel}
                        </span>
                        {c.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {c.phone}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">ยอดจ้างสะสม (LTV)</p>
                      <p className="font-display font-bold text-sm text-emerald-600 tabular-nums">
                        {formatBaht(ltv)}
                      </p>
                    </div>
                  </div>

                  {/* Job history */}
                  <div className="bg-slate-50 rounded-xl p-3 space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500">
                      ประวัติการจ้างงาน ({custBookings.length} งาน)
                    </p>
                    {custBookings.length === 0 ? (
                      <p className="text-xs text-slate-400">ยังไม่มีประวัติคิวงาน</p>
                    ) : (
                      custBookings.slice(0, 4).map((b) => (
                        <div
                          key={b.id}
                          onClick={() => onSelectBooking(b)}
                          className="flex items-center justify-between text-xs text-slate-700 hover:text-amber-700 cursor-pointer"
                        >
                          <span className="truncate">{b.title}</span>
                          <span className="text-slate-400 shrink-0 ml-2">
                            {formatThaiDate(b.start_date)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNewBookingForCustomer(c.id)}
                    className="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>ลงคิวใหม่ให้ลูกค้ารายนี้</span>
                  </button>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
