export const BOOKING_STATUSES = [
  {
    key: 'waiting_deposit',
    label: 'รอมัดจำ',
    shortLabel: 'รอมัดจำ',
    bg: 'bg-amber-100',
    text: 'text-amber-800',
    border: 'border-amber-300',
    dot: 'bg-amber-500',
    bar: '#f59e0b',
  },
  {
    key: 'confirmed',
    label: 'คอนเฟิร์มแล้ว',
    shortLabel: 'คอนเฟิร์ม',
    bg: 'bg-sky-100',
    text: 'text-sky-800',
    border: 'border-sky-300',
    dot: 'bg-sky-500',
    bar: '#0ea5e9',
  },
  {
    key: 'shot_done',
    label: 'ถ่ายเสร็จแล้ว',
    shortLabel: 'ถ่ายเสร็จ',
    bg: 'bg-indigo-100',
    text: 'text-indigo-800',
    border: 'border-indigo-300',
    dot: 'bg-indigo-500',
    bar: '#6366f1',
  },
  {
    key: 'culling',
    label: 'คัดรูป',
    shortLabel: 'คัดรูป',
    bg: 'bg-violet-100',
    text: 'text-violet-800',
    border: 'border-violet-300',
    dot: 'bg-violet-500',
    bar: '#8b5cf6',
  },
  {
    key: 'editing',
    label: 'แต่งภาพ',
    shortLabel: 'แต่งภาพ',
    bg: 'bg-fuchsia-100',
    text: 'text-fuchsia-800',
    border: 'border-fuchsia-300',
    dot: 'bg-fuchsia-500',
    bar: '#d946ef',
  },
  {
    key: 'preview_sent',
    label: 'ส่งพรีวิว',
    shortLabel: 'พรีวิว',
    bg: 'bg-teal-100',
    text: 'text-teal-800',
    border: 'border-teal-300',
    dot: 'bg-teal-500',
    bar: '#14b8a6',
  },
  {
    key: 'delivered',
    label: 'ส่งไฟล์เต็ม',
    shortLabel: 'ส่งครบ',
    bg: 'bg-emerald-100',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    dot: 'bg-emerald-500',
    bar: '#10b981',
  },
]

export const STATUS_MAP = Object.fromEntries(
  BOOKING_STATUSES.map((s) => [s.key, s])
)

export const JOB_TYPES = [
  'Wedding',
  'Pre-wedding',
  'Portrait',
  'Event',
  'Commercial',
  'Graduation',
  'Assistance',
  'Product',
  'Other',
]

export const CONTACT_CHANNELS = ['Line', 'IG', 'FB', 'Phone', 'Email', 'Other']

export const EXPENSE_CATEGORIES = [
  { key: 'crew', label: 'ค่าตัวทีมงาน / ผู้ช่วย' },
  { key: 'travel', label: 'ค่าเดินทาง / น้ำมัน' },
  { key: 'lodging', label: 'ค่าที่พัก' },
  { key: 'gear_rental', label: 'ค่าเช่าอุปกรณ์' },
  { key: 'other', label: 'ค่าใช้จ่ายอื่นๆ' },
]

export const EXPENSE_CATEGORY_MAP = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.key, c.label])
)

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
]

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
]

export const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']

export const DEFAULT_STUDIO_GEAR = [
  'กล้องหลัก + เลนส์ 24-70mm f/2.8',
  'กล้องสำรอง + เลนส์ 50mm / 85mm',
  'แฟลชหัวกล้อง + ทริกเกอร์',
  'แบตเตอรี่สำรอง & การ์ดความจำ',
  'ขาตั้งกล้อง / ขาตั้งไฟ',
]

export const DEFAULT_SERVICE_PACKAGES = [
  {
    id: 'pkg-wedding-full',
    name: 'Wedding เต็มวัน (เช้า-เย็น)',
    job_type: 'Wedding',
    price: 25000,
    start_time: '06:30',
    end_time: '21:30',
  },
  {
    id: 'pkg-wedding-half',
    name: 'Wedding ครึ่งวัน (เช้า-เที่ยง)',
    job_type: 'Wedding',
    price: 16000,
    start_time: '06:30',
    end_time: '13:00',
  },
  {
    id: 'pkg-prewedding',
    name: 'Pre-wedding เต็มวัน',
    job_type: 'Pre-wedding',
    price: 15000,
    start_time: '08:00',
    end_time: '17:00',
  },
  {
    id: 'pkg-portrait',
    name: 'Portrait / รับปริญญา (ครึ่งวัน)',
    job_type: 'Graduation',
    price: 4500,
    start_time: '08:00',
    end_time: '12:00',
  },
  {
    id: 'pkg-event',
    name: 'Event / งานองค์กร (4 ชม.)',
    job_type: 'Event',
    price: 12000,
    start_time: '09:00',
    end_time: '13:00',
  },
]
