import { useEffect, useRef, useState } from 'react'
import {
  Save,
  Plus,
  Trash2,
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react'
import { DEFAULT_STUDIO_GEAR, JOB_TYPES } from '../lib/constants'
import { downloadAccountingCsv, downloadJsonBackup } from '../lib/exportUtils'
import { formatBaht } from '../lib/finance'

export default function SettingsModule({
  settings,
  customers,
  bookings,
  installments,
  expenses,
  onSaveSettings,
  onImportJsonBackup,
}) {
  const [form, setForm] = useState({
    studio_name: '',
    owner_name: '',
    phone: '',
    line_id: '',
    ig_handle: '',
    tax_id: '',
    address: '',
    bank_name: '',
    bank_account_no: '',
    bank_account_name: '',
    logo_url: '',
    default_gear_list: DEFAULT_STUDIO_GEAR,
    service_packages: [],
  })
  const [newGear, setNewGear] = useState('')
  const [newPkg, setNewPkg] = useState({
    name: '',
    job_type: 'Portrait',
    price: '',
    start_time: '09:00',
    end_time: '12:00',
  })
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (settings) {
      setForm({
        studio_name: settings.studio_name || '',
        owner_name: settings.owner_name || '',
        phone: settings.phone || '',
        line_id: settings.line_id || '',
        ig_handle: settings.ig_handle || '',
        tax_id: settings.tax_id || '',
        address: settings.address || '',
        bank_name: settings.bank_name || '',
        bank_account_no: settings.bank_account_no || '',
        bank_account_name: settings.bank_account_name || '',
        logo_url: settings.logo_url || '',
        default_gear_list:
          Array.isArray(settings.default_gear_list) &&
          settings.default_gear_list.length > 0
            ? settings.default_gear_list
            : DEFAULT_STUDIO_GEAR,
        service_packages: Array.isArray(settings.service_packages)
          ? settings.service_packages
          : [],
      })
    }
  }, [settings])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSavedMsg('')
    try {
      await onSaveSettings(form)
      setSavedMsg('บันทึกข้อมูลสตูดิโอเรียบร้อยแล้ว')
    } finally {
      setSaving(false)
    }
  }

  const handleAddGear = () => {
    if (!newGear.trim()) return
    setForm((f) => ({
      ...f,
      default_gear_list: [...f.default_gear_list, newGear.trim()],
    }))
    setNewGear('')
  }

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const json = JSON.parse(text)
      await onImportJsonBackup(json)
      setSavedMsg('นำเข้าข้อมูลสำรอง (JSON) สำเร็จแล้ว!')
    } catch (err) {
      alert('ไฟล์ JSON ไม่ถูกต้อง หรือนำเข้าไม่สำเร็จ: ' + err.message)
    } finally {
      e.target.value = ''
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900">
          ตั้งค่าสตูดิโอ อุปกรณ์มาตรฐาน &amp; สำรองข้อมูล
        </h1>
        <p className="text-xs text-slate-500">
          ข้อมูลนี้จะถูกนำไปแสดงในใบยืนยันคิวงาน (JPEG), เอกสารบัญชี (A4) และชุดอุปกรณ์มาตรฐาน
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5"
      >
        <h2 className="font-display font-bold text-base text-slate-900">
          ข้อมูลสตูดิโอและบัญชีรับเงิน
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="ชื่อสตูดิโอ / แบรนด์"
            value={form.studio_name}
            onChange={(v) => setForm({ ...form, studio_name: v })}
            placeholder="เช่น Lumina Studio"
          />
          <Field
            label="ชื่อเจ้าของ / ช่างภาพหลัก"
            value={form.owner_name}
            onChange={(v) => setForm({ ...form, owner_name: v })}
          />
          <Field
            label="เบอร์โทรศัพท์"
            value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })}
          />
          <Field
            label="Line ID"
            value={form.line_id}
            onChange={(v) => setForm({ ...form, line_id: v })}
          />
          <Field
            label="Instagram Handle"
            value={form.ig_handle}
            onChange={(v) => setForm({ ...form, ig_handle: v })}
          />
          <Field
            label="เลขประจำตัวผู้เสียภาษี"
            value={form.tax_id}
            onChange={(v) => setForm({ ...form, tax_id: v })}
          />
          <div className="sm:col-span-2">
            <Field
              label="ที่อยู่สตูดิโอ (สำหรับใบเสนอราคา/ใบเสร็จ)"
              value={form.address}
              onChange={(v) => setForm({ ...form, address: v })}
            />
          </div>
          <Field
            label="ธนาคาร"
            value={form.bank_name}
            onChange={(v) => setForm({ ...form, bank_name: v })}
            placeholder="เช่น กสิกรไทย (KBANK)"
          />
          <Field
            label="เลขที่บัญชี"
            value={form.bank_account_no}
            onChange={(v) => setForm({ ...form, bank_account_no: v })}
          />
          <Field
            label="ชื่อบัญชี"
            value={form.bank_account_name}
            onChange={(v) => setForm({ ...form, bank_account_name: v })}
          />
          <Field
            label="Logo URL (ถ้ามี)"
            value={form.logo_url}
            onChange={(v) => setForm({ ...form, logo_url: v })}
            placeholder="https://..."
          />
        </div>

        {/* Default Gear List */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <h3 className="font-display font-bold text-sm text-slate-800">
            รายการอุปกรณ์มาตรฐาน (สำหรับกดปุ่ม &quot;+ เพิ่มชุดอุปกรณ์มาตรฐาน&quot; ในคิวงาน)
          </h3>

          <div className="flex gap-2">
            <input
              type="text"
              value={newGear}
              onChange={(e) => setNewGear(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddGear()
                }
              }}
              placeholder="เพิ่มรายการอุปกรณ์ เช่น เลนส์ 70-200mm f/2.8"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={handleAddGear}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              เพิ่ม
            </button>
          </div>

          <div className="space-y-1.5">
            {form.default_gear_list.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      default_gear_list: f.default_gear_list.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Quick Packages */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              แพ็กเกจด่วนส่วนตัว (Quick Packages)
            </h2>
            <p className="text-xs text-slate-500">
              สร้างแพ็กเกจที่ใช้บ่อยเพื่อให้เลือกกรอกอัตโนมัติได้ทันทีในหน้าลงคิวงาน
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
            <input
              type="text"
              value={newPkg.name}
              onChange={(e) => setNewPkg((p) => ({ ...p, name: e.target.value }))}
              placeholder="ชื่อแพ็กเกจ เช่น รับปริญญาครึ่งวัน"
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
            />
            <select
              value={newPkg.job_type}
              onChange={(e) =>
                setNewPkg((p) => ({ ...p, job_type: e.target.value }))
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              value={newPkg.price}
              onChange={(e) =>
                setNewPkg((p) => ({ ...p, price: e.target.value }))
              }
              placeholder="ราคา (บาท)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex items-center gap-1">
              <input
                type="time"
                value={newPkg.start_time}
                onChange={(e) =>
                  setNewPkg((p) => ({ ...p, start_time: e.target.value }))
                }
                className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="time"
                value={newPkg.end_time}
                onChange={(e) =>
                  setNewPkg((p) => ({ ...p, end_time: e.target.value }))
                }
                className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newPkg.name.trim()) return
                const pkgItem = {
                  id: `custom-${Date.now()}`,
                  name: newPkg.name.trim(),
                  job_type: newPkg.job_type,
                  price: Number(newPkg.price || 0),
                  start_time: newPkg.start_time || '09:00',
                  end_time: newPkg.end_time || '12:00',
                }
                setForm((f) => ({
                  ...f,
                  service_packages: [...(f.service_packages || []), pkgItem],
                }))
                setNewPkg({
                  name: '',
                  job_type: 'Portrait',
                  price: '',
                  start_time: '09:00',
                  end_time: '12:00',
                })
              }}
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              เพิ่มแพ็กเกจ
            </button>
          </div>

          {form.service_packages.length > 0 && (
            <div className="space-y-1.5">
              {form.service_packages.map((pkg, idx) => (
                <div
                  key={pkg.id || idx}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50/50 border border-amber-200 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {pkg.name}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      {pkg.job_type}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {pkg.start_time} - {pkg.end_time}
                    </span>
                    <span className="text-xs font-bold text-amber-700 tabular-nums">
                      {formatBaht(pkg.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        service_packages: f.service_packages.filter(
                          (_, i) => i !== idx
                        ),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
          </button>
        </div>
      </form>

      {/* Backup & Export Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div>
          <h2 className="font-display font-bold text-base text-slate-900">
            สำรองข้อมูล นำเข้าข้อมูล และส่งออกบัญชี (Backup &amp; Migration)
          </h2>
          <p className="text-xs text-slate-500">
            Export JSON รวม 5 ตาราง, Import JSON กลับเข้า Supabase หรือ Export CSV (UTF-8 BOM) สำหรับเปิดใน Excel
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              downloadJsonBackup({
                user_settings: settings ? [settings] : [],
                customers,
                bookings,
                installments,
                booking_expenses: expenses,
              })
            }
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON (สำรองข้อมูลทั้งหมด)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON (นำเข้าข้อมูลสำรอง)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() =>
              downloadAccountingCsv({
                bookings,
                customers,
                installments,
                expenses,
              })
            }
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV สำหรับทำบัญชี (UTF-8 BOM)</span>
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, placeholder = '' }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
      />
    </div>
  )
}
