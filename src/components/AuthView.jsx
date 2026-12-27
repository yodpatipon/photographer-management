import { useState } from 'react'
import { Camera, Mail, Lock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AuthView() {
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (err) throw err
      } else if (mode === 'signup') {
        const { error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + window.location.pathname,
          },
        })
        if (err) throw err
        setMessage('สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี หรือเข้าสู่ระบบได้ทันที')
      } else if (mode === 'forgot') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin + window.location.pathname,
        })
        if (err) throw err
        setMessage('ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว กรุณาตรวจสอบกล่องจดหมาย')
      }
    } catch (err) {
      setError(err?.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-1/2 p-8 lg:p-16 flex flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-950 to-amber-950/30 text-white">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <p className="font-display font-bold text-lg tracking-tight">
              ปฏิทินคิวงานช่างภาพ Pro
            </p>
            <p className="text-xs text-slate-400">Booking, Crew &amp; Finance</p>
          </div>
        </div>

        <div className="my-12 lg:my-0 space-y-6 max-w-lg">
          <h1 className="font-display text-3xl lg:text-4xl font-bold leading-snug">
            จัดการคิวถ่ายภาพ ทีมงาน และบัญชีสตูดิโอในที่เดียว
          </h1>
          <p className="text-slate-300 text-sm lg:text-base leading-relaxed">
            ระบบครบวงจรสำหรับช่างภาพมืออาชีพ ป้องกันคิวชนอัตโนมัติ ติดตามสถานะงาน 7 ขั้นตอน
            คำนวณภาษี VAT/หัก ณ ที่จ่าย 3% แบบ Cash Basis พร้อมออกใบยืนยันคิวและใบเสนอราคา
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-300">
            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
              <p className="font-semibold text-amber-400 mb-1">ป้องกันคิวชน Real-time</p>
              <p className="text-slate-400">แจ้งเตือนงานทับซ้อนและเผื่อเวลาเดินทาง</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
              <p className="font-semibold text-amber-400 mb-1">การเงิน &amp; 50 ทวิ</p>
              <p className="text-slate-400">สรุปรายได้-กำไรสุทธิ 12 เดือนแม่นยำ</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          ข้อมูลแยกปลอดภัยด้วย Supabase Auth &amp; Row Level Security
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200 p-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login' && 'เข้าสู่ระบบ'}
              {mode === 'signup' && 'สมัครสมาชิกสตูดิโอ'}
              {mode === 'forgot' && 'ลืมรหัสผ่าน'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {mode === 'login' && 'เข้าสู่ระบบเพื่อจัดการคิวงานและการเงินของคุณ'}
              {mode === 'signup' && 'สร้างบัญชีใหม่เพื่อเริ่มใช้งานฟรี'}
              {mode === 'forgot' && 'กรอกอีเมลที่ใช้สมัครเพื่อรับลิงก์ตั้งรหัสผ่านใหม่'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                อีเมล
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="studio@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none text-sm"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  รหัสผ่าน
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="อย่างน้อย 6 ตัวอักษร"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              <span>
                {loading
                  ? 'กำลังดำเนินการ...'
                  : mode === 'login'
                  ? 'เข้าสู่ระบบ'
                  : mode === 'signup'
                  ? 'สร้างบัญชี'
                  : 'ส่งลิงก์รีเซ็ตรหัสผ่าน'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup')
                    setError('')
                    setMessage('')
                  }}
                  className="font-medium text-amber-700 hover:text-amber-800 cursor-pointer"
                >
                  ยังไม่มีบัญชี? สมัครสมาชิก
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot')
                    setError('')
                    setMessage('')
                  }}
                  className="hover:text-slate-900 cursor-pointer"
                >
                  ลืมรหัสผ่าน?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setError('')
                  setMessage('')
                }}
                className="font-medium text-amber-700 hover:text-amber-800 cursor-pointer"
              >
                ← กลับไปหน้าเข้าสู่ระบบ
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
