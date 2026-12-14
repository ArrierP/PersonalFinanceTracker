import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Menu,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  UserRound,
  Wallet,
  X,
} from 'lucide-react'

import {
  api,
  clearTokens,
  hasSession,
  saveTokens,
} from './lib/api'
import {
  formatCurrency,
  formatDate,
  getPeriodRange,
  initials,
  localDateValue,
} from './lib/format'

const PAGE_SIZE = 12
const RENDER_DATE = new Date()

const navigation = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'transactions', label: 'Giao dịch', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Ngân sách', icon: Wallet },
  { id: 'categories', label: 'Danh mục', icon: Tag },
]

const inputClass =
  'w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-ink focus:ring-2 focus:ring-ink/10'

function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const variants = {
    primary: 'bg-ink text-paper hover:bg-black disabled:bg-muted',
    secondary: 'border border-line bg-paper text-ink hover:bg-soft',
    quiet: 'text-muted hover:bg-soft hover:text-ink',
    outline: 'border border-ink bg-paper text-ink hover:bg-ink hover:text-paper',
  }
  const sizes = {
    sm: 'min-h-9 px-3 text-xs',
    md: 'min-h-10 px-4 text-sm',
    lg: 'min-h-11 px-5 text-sm',
  }

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      type={type}
      {...props}
    >
      {children}
    </button>
  )
}

function IconButton({ label, className = '', children, ...props }) {
  return (
    <button
      aria-label={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-40 ${className}`}
      title={label}
      type="button"
      {...props}
    >
      {children}
    </button>
  )
}

function Brand({ inverse = false }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-2xl ${inverse ? 'bg-paper text-ink' : 'bg-ink text-paper'}`}
      >
        <Wallet size={19} strokeWidth={2.2} />
      </div>
      <div className={inverse ? 'text-paper' : 'text-ink'}>
        <p className="text-sm font-bold leading-tight tracking-tight">Sổ Tài Chính</p>
        <p className={`mt-1 text-[10px] font-medium uppercase tracking-[0.18em] ${inverse ? 'text-paper/60' : 'text-muted'}`}>
          Personal finance
        </p>
      </div>
    </div>
  )
}

function Sidebar({ activePage, user, onNavigate, onLogout, open, onClose }) {
  return (
    <>
      {open && (
        <button
          aria-label="Đóng menu"
          className="fixed inset-0 z-30 bg-ink/40 md:hidden"
          onClick={onClose}
          type="button"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-ink px-5 py-6 text-paper transition-transform duration-200 md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="px-1">
          <Brand inverse />
        </div>

        <div className="mt-10">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-paper/45">
            Không gian của bạn
          </p>
          <nav aria-label="Điều hướng chính" className="space-y-1">
            {navigation.map(({ id, label, icon: Icon }) => {
              const isActive = activePage === id
              return (
                <button
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition ${isActive ? 'bg-paper text-ink' : 'text-paper/70 hover:bg-paper/10 hover:text-paper'}`}
                  key={id}
                  onClick={() => {
                    onNavigate(id)
                    onClose()
                  }}
                  type="button"
                >
                  <Icon size={18} strokeWidth={1.9} />
                  <span>{label}</span>
                  {id === 'overview' && isActive && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-ink" />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="mt-auto rounded-2xl border border-paper/15 bg-paper/[0.06] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-bold text-ink">
              {initials(user?.full_name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user?.full_name}</p>
              <p className="mt-0.5 truncate text-xs text-paper/55">{user?.email}</p>
            </div>
            <IconButton
              className="text-paper/65 hover:bg-paper/10 hover:text-paper"
              label="Đăng xuất"
              onClick={onLogout}
            >
              <LogOut size={17} />
            </IconButton>
          </div>
        </div>
        <p className="mt-4 px-2 text-[10px] text-paper/35">Bảo mật • Riêng tư • Cá nhân</p>
      </aside>
    </>
  )
}

function PageTitle({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
          {eyebrow}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]">
          {title}
        </h1>
        {description && <p className="mt-2 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

function StatCard({ label, value, note, icon: Icon, featured = false }) {
  return (
    <article
      className={`rounded-2xl border p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${featured ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={`text-xs font-medium ${featured ? 'text-paper/65' : 'text-muted'}`}>
          {label}
        </p>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${featured ? 'bg-paper/10 text-paper' : 'bg-soft text-ink'}`}
        >
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-5 break-words text-[clamp(1.35rem,2vw,1.8rem)] font-bold leading-none tracking-tight">
        {value}
      </p>
      <p className={`mt-3 text-xs ${featured ? 'text-paper/60' : 'text-muted'}`}>
        {note}
      </p>
    </article>
  )
}

function TrendChart({ points = [] }) {
  const chart = useMemo(() => {
    if (!points.length) return null
    const width = 620
    const height = 220
    const left = 10
    const right = 10
    const top = 14
    const bottom = 22
    const maxValue = Math.max(
      1,
      ...points.flatMap((point) => [
        Number(point.total_income) || 0,
        Number(point.total_expense) || 0,
      ]),
    )
    const coords = (value, index) => ({
      x:
        points.length === 1
          ? width / 2
          : left + (index * (width - left - right)) / (points.length - 1),
      y: height - bottom - ((Number(value) || 0) / maxValue) * (height - top - bottom),
    })
    const makePath = (key) =>
      points
        .map((point, index) => {
          const { x, y } = coords(point[key], index)
          return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
        })
        .join(' ')

    const isSinglePoint = points.length === 1
    const singleIncomeY = isSinglePoint ? coords(points[0].total_income, 0).y : 0
    const singleExpenseY = isSinglePoint ? coords(points[0].total_expense, 0).y : 0
    const labels =
      points.length === 1
        ? [points[0]?.period_label]
        : points.length === 2
          ? [points[0]?.period_label, points[1]?.period_label]
          : [
              points[0]?.period_label,
              points[Math.floor((points.length - 1) / 2)]?.period_label,
              points.at(-1)?.period_label,
            ]

    return {
      width,
      height,
      bottom,
      isSinglePoint,
      singleIncomeY,
      singleExpenseY,
      incomePath: makePath('total_income'),
      expensePath: makePath('total_expense'),
      labels,
    }
  }, [points])

  if (!chart) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted">
        Chưa có dữ liệu trong khoảng thời gian này.
      </div>
    )
  }

  return (
    <div className="mt-4">
      <div className="flex items-center gap-5 text-xs text-muted">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-ink" /> Thu nhập
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-muted" /> Chi tiêu
        </span>
      </div>
      <svg
        aria-label="Biểu đồ xu hướng thu nhập và chi tiêu"
        className="mt-4 h-56 w-full overflow-visible"
        preserveAspectRatio="none"
        role="img"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
      >
        {[0, 1, 2, 3].map((line) => {
          const y = 18 + line * 56
          return (
            <line
              key={line}
              stroke="var(--color-line)"
              strokeDasharray="3 5"
              x1="0"
              x2={chart.width}
              y1={y}
              y2={y}
            />
          )
        })}
        {chart.isSinglePoint ? (
          <>
            <rect
              fill="var(--color-ink)"
              height={Math.max(4, chart.height - chart.bottom - chart.singleIncomeY)}
              rx="4"
              width="32"
              x={chart.width / 2 - 40}
              y={chart.singleIncomeY}
            />
            <rect
              fill="var(--color-muted)"
              height={Math.max(4, chart.height - chart.bottom - chart.singleExpenseY)}
              rx="4"
              width="32"
              x={chart.width / 2 + 8}
              y={chart.singleExpenseY}
            />
          </>
        ) : (
          <>
            <path
              d={chart.incomePath}
              fill="none"
              stroke="var(--color-ink)"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3"
            />
            <path
              d={chart.expensePath}
              fill="none"
              stroke="var(--color-muted)"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
      <div className={`flex text-[10px] text-muted ${chart.labels.length === 1 ? 'justify-center' : 'justify-between'}`}>
        {chart.labels.map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </div>
    </div>
  )
}

function CategoryBreakdown({ data }) {
  const items = data?.items || []
  return (
    <div className="mt-5 space-y-4">
      {items.length ? (
        items.slice(0, 5).map((item) => (
          <div key={`${item.category_id}-${item.category_name}`}>
            <div className="mb-2 flex items-center justify-between gap-3 text-xs">
              <span className="min-w-0 truncate font-medium text-ink">
                {item.category_name}
              </span>
              <span className="shrink-0 text-muted">
                {formatCurrency(item.total_amount)}
              </span>
            </div>
            <div
              aria-label={`${item.category_name}: ${Math.round(item.percentage)}%`}
              className="h-1.5 overflow-hidden rounded-full bg-soft"
              role="progressbar"
              aria-valuenow={Math.round(item.percentage)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-ink"
                style={{ width: `${Math.min(100, Math.max(0, item.percentage))}%` }}
              />
            </div>
          </div>
        ))
      ) : (
        <p className="py-8 text-center text-sm text-muted">
          Chưa có giao dịch để phân tích.
        </p>
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const labels = {
    OK: 'Trong hạn mức',
    WARNING: 'Gần chạm hạn mức',
    EXCEEDED: 'Đã vượt hạn mức',
  }
  return (
    <span className="inline-flex rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold text-ink">
      {labels[status] || status || 'Chưa có dữ liệu'}
    </span>
  )
}

function EmptyState({ icon: Icon = ReceiptText, title, description, action }) {
  return (
    <div className="flex min-h-60 flex-col items-center justify-center px-6 py-12 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-ink">
        <Icon size={22} />
      </span>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-5 text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

function LoadingPanel() {
  return (
    <div className="flex min-h-56 items-center justify-center">
      <LoaderCircle className="animate-spin text-muted" size={24} />
      <span className="sr-only">Đang tải dữ liệu</span>
    </div>
  )
}

function Modal({ title, description, onClose, children }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="fade-in max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-paper p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:p-7"
        role="dialog"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink" id="modal-title">
              {title}
            </h2>
            {description && <p className="mt-1 text-xs text-muted">{description}</p>}
          </div>
          <IconButton label="Đóng" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>
        {children}
      </section>
    </div>
  )
}

function FormField({ label, children, className = '' }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-xs font-semibold text-ink">{label}</span>
      {children}
    </label>
  )
}

function FormActions({ onCancel, saving, submitLabel }) {
  return (
    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
      <Button onClick={onCancel} variant="secondary">
        Hủy
      </Button>
      <Button disabled={saving} type="submit">
        {saving && <LoaderCircle className="animate-spin" size={15} />}
        {submitLabel}
      </Button>
    </div>
  )
}

function TransactionForm({ categories, onCancel, onSave }) {
  const [form, setForm] = useState({
    amount: '',
    transaction_date: localDateValue(),
    transaction_type: 'EXPENSE',
    category_id: '',
    wallet: 'BANK_TRANSFER',
    note: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const availableCategories = categories.filter(
    (category) => category.type === form.transaction_type,
  )

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave({
        amount: Number(form.amount),
        transaction_date: `${form.transaction_date}T12:00:00`,
        transaction_type: form.transaction_type.toLowerCase(),
        category_id: Number(form.category_id),
        wallet: form.wallet,
        note: form.note.trim() || null,
      })
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField className="sm:col-span-2" label="Loại giao dịch">
          <div className="grid grid-cols-2 rounded-xl bg-soft p-1">
            {[
              ['EXPENSE', 'Chi tiêu'],
              ['INCOME', 'Thu nhập'],
            ].map(([value, label]) => (
              <button
                aria-pressed={form.transaction_type === value}
                className={`min-h-10 rounded-lg text-sm font-semibold transition ${form.transaction_type === value ? 'bg-paper text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
                key={value}
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    transaction_type: value,
                    category_id: '',
                  }))
                }
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </FormField>
        <FormField label="Số tiền (₫)">
          <input
            autoFocus
            className={inputClass}
            min="1"
            onChange={(event) =>
              setForm((current) => ({ ...current, amount: event.target.value }))
            }
            placeholder="0"
            required
            type="number"
            value={form.amount}
          />
        </FormField>
        <FormField label="Ngày giao dịch">
          <input
            className={inputClass}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                transaction_date: event.target.value,
              }))
            }
            required
            type="date"
            value={form.transaction_date}
          />
        </FormField>
        <FormField className="sm:col-span-2" label="Danh mục">
          <select
            className={inputClass}
            onChange={(event) =>
              setForm((current) => ({ ...current, category_id: event.target.value }))
            }
            required
            value={form.category_id}
          >
            <option value="">Chọn danh mục</option>
            {availableCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}{category.is_default ? ' · Mặc định' : ''}
              </option>
            ))}
          </select>
          {!availableCategories.length && (
            <p className="mt-1 text-xs text-muted">
              Chưa có danh mục cho loại giao dịch này.
            </p>
          )}
        </FormField>
        <FormField className="sm:col-span-2" label="Phương thức thanh toán">
          <select
            className={inputClass}
            onChange={(event) =>
              setForm((current) => ({ ...current, wallet: event.target.value }))
            }
            value={form.wallet}
          >
            <option value="BANK_TRANSFER">Chuyển khoản</option>
            <option value="CASH">Tiền mặt</option>
            <option value="CARD">Thẻ</option>
            <option value="E_WALLET">Ví điện tử</option>
          </select>
        </FormField>
        <FormField className="sm:col-span-2" label="Ghi chú">
          <textarea
            className={`${inputClass} min-h-20 resize-y`}
            onChange={(event) =>
              setForm((current) => ({ ...current, note: event.target.value }))
            }
            placeholder="Ví dụ: Ăn trưa cùng đồng nghiệp"
            rows={3}
            value={form.note}
          />
        </FormField>
      </div>
      {error && <p className="mt-4 text-xs font-medium text-ink">{error}</p>}
      <FormActions onCancel={onCancel} saving={saving} submitLabel="Lưu giao dịch" />
    </form>
  )
}

function CategoryForm({ category, onCancel, onSave }) {
  const [form, setForm] = useState({
    name: category?.name || '',
    type: category?.type || 'EXPENSE',
    icon: category?.icon || 'tag',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave({
        name: form.name.trim(),
        type: form.type,
        icon: form.icon.trim() || 'tag',
      })
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="space-y-4">
        <FormField label="Tên danh mục">
          <input
            autoFocus
            className={inputClass}
            maxLength={100}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="Ví dụ: Ăn uống"
            required
            value={form.name}
          />
        </FormField>
        <FormField label="Phân loại">
          <select
            className={inputClass}
            onChange={(event) =>
              setForm((current) => ({ ...current, type: event.target.value }))
            }
            value={form.type}
          >
            <option value="EXPENSE">Chi tiêu</option>
            <option value="INCOME">Thu nhập</option>
          </select>
        </FormField>
      </div>
      {error && <p className="mt-4 text-xs font-medium text-ink">{error}</p>}
      <FormActions
        onCancel={onCancel}
        saving={saving}
        submitLabel={category ? 'Lưu thay đổi' : 'Tạo danh mục'}
      />
    </form>
  )
}

function BudgetForm({ budget, categories, onCancel, onSave }) {
  const today = RENDER_DATE
  const [form, setForm] = useState({
    category_id:
      budget?.category_id === null || budget?.category_id === undefined
        ? ''
        : String(budget.category_id),
    amount_limit: budget?.amount_limit ?? '',
    month: budget?.month ?? today.getMonth() + 1,
    year: budget?.year ?? today.getFullYear(),
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const expenseCategories = categories.filter(
    (category) => category.type === 'EXPENSE',
  )

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave({
        category_id: form.category_id ? Number(form.category_id) : null,
        amount_limit: Number(form.amount_limit),
        month: Number(form.month),
        year: Number(form.year),
      })
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField className="sm:col-span-2" label="Danh mục áp dụng">
          <select
            className={inputClass}
            onChange={(event) =>
              setForm((current) => ({ ...current, category_id: event.target.value }))
            }
            value={form.category_id}
          >
            <option value="">Tất cả chi tiêu</option>
            {expenseCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Hạn mức (₫)">
          <input
            autoFocus
            className={inputClass}
            min="1"
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                amount_limit: event.target.value,
              }))
            }
            required
            type="number"
            value={form.amount_limit}
          />
        </FormField>
        <FormField label="Tháng">
          <select
            className={inputClass}
            onChange={(event) =>
              setForm((current) => ({ ...current, month: event.target.value }))
            }
            value={form.month}
          >
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
              <option key={month} value={month}>
                Tháng {month}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Năm">
          <input
            className={inputClass}
            max="2100"
            min="2000"
            onChange={(event) =>
              setForm((current) => ({ ...current, year: event.target.value }))
            }
            required
            type="number"
            value={form.year}
          />
        </FormField>
      </div>
      {error && <p className="mt-4 text-xs font-medium text-ink">{error}</p>}
      <FormActions
        onCancel={onCancel}
        saving={saving}
        submitLabel={budget ? 'Lưu ngân sách' : 'Tạo ngân sách'}
      />
    </form>
  )
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ email: '', password: '', full_name: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (mode === 'register') {
        await api.auth.register({
          email: form.email.trim(),
          password: form.password,
          full_name: form.full_name.trim(),
        })
      }
      const tokens = await api.auth.login({
        email: form.email.trim(),
        password: form.password,
      })
      saveTokens(tokens)
      const user = await api.auth.me()
      onAuthenticated(user)
    } catch (submitError) {
      clearTokens()
      setError(submitError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-line bg-paper shadow-[0_24px_70px_rgba(0,0,0,0.08)] md:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden min-h-[600px] flex-col justify-between overflow-hidden bg-ink p-10 text-paper md:flex">
          <Brand inverse />
          <div className="relative z-10 max-w-md">
            <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-paper/20">
              <BarChart3 size={21} />
            </span>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">
              Tiền bạc rõ ràng.
              <br />
              Tâm trí nhẹ nhàng.
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-6 text-paper/65">
              Theo dõi thu chi, đặt ngân sách và hiểu thói quen tài chính của bạn
              trong một không gian riêng tư, dễ dùng.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-paper/45">
            <LockKeyhole size={14} />
            Dữ liệu tài chính của bạn, do bạn kiểm soát.
          </div>
          <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full border border-paper/10" />
          <div className="pointer-events-none absolute -bottom-16 -right-8 h-56 w-56 rounded-full border border-paper/10" />
        </section>

        <section className="flex min-h-[600px] flex-col justify-center px-6 py-10 sm:px-12">
          <div className="mb-9 md:hidden">
            <Brand />
          </div>
          <div className="mb-8">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
              Chào mừng bạn
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-ink">
              {mode === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản mới'}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {mode === 'login'
                ? 'Tiếp tục quản lý tài chính cá nhân của bạn.'
                : 'Bắt đầu xây dựng thói quen tài chính tốt hơn.'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-xl bg-soft p-1">
            {[
              ['login', 'Đăng nhập'],
              ['register', 'Đăng ký'],
            ].map(([value, label]) => (
              <button
                aria-pressed={mode === value}
                className={`min-h-10 rounded-lg text-sm font-semibold transition ${mode === value ? 'bg-paper text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
                key={value}
                onClick={() => {
                  setMode(value)
                  setError('')
                }}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>

          <form className="space-y-4" onSubmit={submit}>
            {mode === 'register' && (
              <FormField label="Họ và tên">
                <div className="relative">
                  <UserRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17} />
                  <input
                    autoComplete="name"
                    className={`${inputClass} pl-10`}
                    maxLength={100}
                    minLength={2}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, full_name: event.target.value }))
                    }
                    placeholder="Nguyễn Minh Anh"
                    required
                    value={form.full_name}
                  />
                </div>
              </FormField>
            )}
            <FormField label="Email">
              <input
                autoComplete="email"
                className={inputClass}
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="ban@email.com"
                required
                type="email"
                value={form.email}
              />
            </FormField>
            <FormField label="Mật khẩu">
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className={inputClass}
                maxLength={72}
                minLength={mode === 'register' ? 6 : undefined}
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
                placeholder="Nhập mật khẩu"
                required
                type="password"
                value={form.password}
              />
            </FormField>
            {error && (
              <p className="rounded-xl border border-ink/15 bg-soft px-3.5 py-3 text-xs leading-5 text-ink">
                {error}
              </p>
            )}
            <Button className="mt-2 w-full" disabled={loading} size="lg" type="submit">
              {loading ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <>
                  {mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
                  <ArrowRight size={16} />
                </>
              )}
            </Button>
          </form>
          <p className="mt-7 text-center text-[11px] leading-5 text-muted">
            Bằng việc tiếp tục, bạn đồng ý sử dụng ứng dụng một cách có trách nhiệm.
          </p>
        </section>
      </div>
    </main>
  )
}

function OverviewPage({ data, loading, period, setPeriod, onAddTransaction, onNavigate }) {
  const summary = data.summary
  const firstName = data.user?.full_name?.trim().split(/\s+/).at(-1) || 'bạn'
  const today = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(RENDER_DATE)

  return (
    <>
      <PageTitle
        actions={
          <>
            <select
              aria-label="Chọn kỳ tổng quan"
              className="min-h-10 rounded-xl border border-line bg-paper px-3 text-sm font-medium text-ink outline-none focus:border-ink"
              onChange={(event) => setPeriod(event.target.value)}
              value={period}
            >
              <option value="day">Hôm nay</option>
              <option value="month">Tháng này</option>
              <option value="year">Năm nay</option>
            </select>
            <Button onClick={onAddTransaction}>
              <Plus size={16} />
              Thêm giao dịch
            </Button>
          </>
        }
        description={`Hôm nay là ${today}. Đây là bức tranh tài chính của bạn.`}
        eyebrow="Tổng quan"
        title={`Xin chào, ${firstName}`}
      />

      {loading ? (
        <LoadingPanel />
      ) : (
        <>
          <section aria-label="Tóm tắt tài chính" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={ArrowDownLeft}
              label="Tổng thu nhập"
              note={`${summary?.transaction_count ?? 0} giao dịch trong kỳ`}
              value={formatCurrency(summary?.total_income)}
            />
            <StatCard
              icon={ArrowUpRight}
              label="Tổng chi tiêu"
              note="Tổng các khoản đã ghi nhận"
              value={formatCurrency(summary?.total_expense)}
            />
            <StatCard
              featured
              icon={Wallet}
              label="Số dư ròng"
              note="Thu nhập trừ chi tiêu"
              value={formatCurrency(summary?.net_balance)}
            />
            <StatCard
              icon={TrendingUp}
              label="Tỷ lệ tiết kiệm"
              note="Trên tổng thu nhập"
              value={`${Number(summary?.savings_rate || 0).toLocaleString('vi-VN')}%`}
            />
          </section>

          <section className="mt-5 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
            <article className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-ink">Dòng tiền của bạn</h2>
                  <p className="mt-1 text-xs text-muted">Thu nhập và chi tiêu theo thời gian</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-soft text-ink">
                  <BarChart3 size={17} />
                </span>
              </div>
              <TrendChart points={data.trends?.points} />
            </article>

            <article className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-ink">
                    {data.breakdown?.type === 'income' ? 'Cơ cấu thu nhập' : 'Chi tiêu theo danh mục'}
                  </h2>
                  <p className="mt-1 text-xs text-muted">Các khoản lớn nhất trong kỳ</p>
                </div>
                <button
                  aria-label="Xem giao dịch"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-soft hover:text-ink"
                  onClick={() => onNavigate('transactions')}
                  type="button"
                >
                  <ArrowRight size={17} />
                </button>
              </div>
              <CategoryBreakdown data={data.breakdown} />
            </article>
          </section>

          <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-paper">
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-sm font-bold text-ink">Giao dịch gần đây</h2>
                <p className="mt-1 text-xs text-muted">Những hoạt động mới nhất của bạn</p>
              </div>
              <Button onClick={() => onNavigate('transactions')} variant="quiet">
                Xem tất cả <ArrowRight size={15} />
              </Button>
            </div>
            {data.transactions?.length ? (
              <TransactionTable
                categories={data.categories || []}
                onDelete={() => {}}
                rows={data.transactions}
                showActions={false}
              />
            ) : (
              <EmptyState
                description="Thêm giao dịch đầu tiên để bắt đầu theo dõi dòng tiền."
                title="Chưa có giao dịch"
                action={
                  <Button onClick={onAddTransaction} size="sm">
                    <Plus size={14} /> Thêm giao dịch
                  </Button>
                }
              />
            )}
          </section>
        </>
      )}
    </>
  )
}

function TransactionTable({ rows, categories, onDelete, showActions = true }) {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[700px] border-collapse text-left">
        <thead>
          <tr className="border-b border-line text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            <th className="px-5 py-3 font-semibold sm:px-6">Giao dịch</th>
            <th className="px-4 py-3 font-semibold">Danh mục</th>
            <th className="px-4 py-3 font-semibold">Phương thức</th>
            <th className="px-4 py-3 text-right font-semibold">Số tiền</th>
            {showActions && <th className="w-14 px-4 py-3" />}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const income = row.type === 'INCOME'
            const walletLabels = {
              BANK_TRANSFER: 'Chuyển khoản',
              CASH: 'Tiền mặt',
              CARD: 'Thẻ',
              E_WALLET: 'Ví điện tử',
            }
            return (
              <tr className="border-b border-line last:border-0 hover:bg-soft/50" key={row.id}>
                <td className="px-5 py-3.5 sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft text-ink">
                      {income ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                    </span>
                    <div className="min-w-0">
                      <p className="max-w-[240px] truncate text-xs font-semibold text-ink">
                        {row.note || (income ? 'Khoản thu' : 'Khoản chi')}
                      </p>
                      <p className="mt-1 text-[10px] text-muted">{formatDate(row.transaction_date)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex rounded-full bg-soft px-2.5 py-1 text-[10px] font-medium text-ink">
                    {row.category_name || categoryNames.get(row.category_id) || 'Chưa phân loại'}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-muted">
                  {walletLabels[row.payment_method] || row.payment_method || '—'}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs font-bold text-ink">
                  <span className="mr-1 text-muted">{income ? '+' : '−'}</span>
                  {formatCurrency(row.amount)}
                </td>
                {showActions && (
                  <td className="px-4 py-3.5 text-right">
                    <IconButton label="Xóa giao dịch" onClick={() => onDelete(row)}>
                      <Trash2 size={15} />
                    </IconButton>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function TransactionsPage({
  rows,
  categories,
  loading,
  query,
  setQuery,
  onAdd,
  onDelete,
  onImport,
  onExport,
  importing,
  exporting,
}) {
  const [keyword, setKeyword] = useState(query.keyword || '')
  const [startDate, setStartDate] = useState(query.start_date || '')
  const [endDate, setEndDate] = useState(query.end_date || '')
  const [exportFormat, setExportFormat] = useState('csv')
  const type = query.tx_type || 'ALL'
  const filteredRows = rows
  const canGoBack = query.skip > 0
  const canGoForward = rows.length === PAGE_SIZE

  function applyFilters(event) {
    event.preventDefault()
    setQuery((current) => ({
      ...current,
      skip: 0,
      keyword: keyword.trim() || undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
    }))
  }

  return (
    <>
      <PageTitle
        actions={
          <>
            <label className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-paper px-3 text-sm font-semibold text-ink transition hover:bg-soft ${importing ? 'pointer-events-none opacity-50' : ''}`}>
              <Upload size={15} />
              <span>{importing ? 'Đang nhập…' : 'Nhập file'}</span>
              <input
                accept=".csv,.xlsx,.xls"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) onImport(file)
                  event.target.value = ''
                }}
                type="file"
                disabled={importing}
              />
            </label>
            <div className="flex items-center gap-1">
              <select
                aria-label="Định dạng tải xuống"
                className="min-h-10 rounded-xl border border-line bg-paper px-2 text-xs font-medium text-ink outline-none focus:border-ink"
                onChange={(event) => setExportFormat(event.target.value)}
                value={exportFormat}
              >
                <option value="csv">CSV</option>
                <option value="xlsx">Excel</option>
              </select>
              <Button disabled={exporting} onClick={() => onExport(exportFormat)} variant="secondary">
                {exportFormat === 'xlsx' ? <FileSpreadsheet size={15} /> : <Download size={15} />}
                {exporting ? 'Đang tải…' : 'Tải file'}
              </Button>
            </div>
            <Button onClick={onAdd}>
              <Plus size={16} />
              Thêm giao dịch
            </Button>
          </>
        }
        description="Theo dõi, tìm kiếm và quản lý các khoản thu chi."
        eyebrow="Sổ thu chi"
        title="Giao dịch"
      />

      <section className="overflow-hidden rounded-2xl border border-line bg-paper">
        <form
          className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[minmax(210px,1.5fr)_1fr_1fr_1fr_auto]"
          onSubmit={applyFilters}
        >
          <label className="relative">
            <span className="sr-only">Tìm giao dịch</span>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
            <input
              className={`${inputClass} pl-9`}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm theo ghi chú"
              value={keyword}
            />
          </label>
          <label>
            <span className="sr-only">Từ ngày</span>
            <input
              className={inputClass}
              name="start_date"
              onChange={(event) => setStartDate(event.target.value)}
              type="date"
              value={startDate}
            />
          </label>
          <label>
            <span className="sr-only">Đến ngày</span>
            <input
              className={inputClass}
              name="end_date"
              onChange={(event) => setEndDate(event.target.value)}
              type="date"
              value={endDate}
            />
          </label>
          <select
            aria-label="Lọc loại giao dịch"
            className={inputClass}
            onChange={(event) => {
              const nextType = event.target.value
              setQuery((current) => ({
                ...current,
                skip: 0,
                tx_type: nextType === 'ALL' ? undefined : nextType,
              }))
            }}
            value={type}
          >
            <option value="ALL">Tất cả giao dịch</option>
            <option value="INCOME">Thu nhập</option>
            <option value="EXPENSE">Chi tiêu</option>
          </select>
          <Button type="submit" variant="secondary">
            <Search size={15} /> Lọc
          </Button>
        </form>

        {loading ? (
          <LoadingPanel />
        ) : filteredRows.length ? (
          <>
            <TransactionTable
              categories={categories}
              onDelete={onDelete}
              rows={filteredRows}
            />
            <div className="flex items-center justify-between border-t border-line px-5 py-3">
              <span className="text-xs text-muted">
                {filteredRows.length} giao dịch trên trang
              </span>
              <div className="flex items-center gap-1">
                <IconButton
                  disabled={!canGoBack}
                  label="Trang trước"
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      skip: Math.max(0, current.skip - PAGE_SIZE),
                    }))
                  }
                >
                  <ChevronLeft size={17} />
                </IconButton>
                <span className="min-w-8 text-center text-xs font-medium text-ink">
                  {Math.floor(query.skip / PAGE_SIZE) + 1}
                </span>
                <IconButton
                  disabled={!canGoForward}
                  label="Trang sau"
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      skip: current.skip + PAGE_SIZE,
                    }))
                  }
                >
                  <ChevronRight size={17} />
                </IconButton>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            description={
              query.keyword || query.start_date || query.end_date
                ? 'Thử thay đổi từ khóa hoặc khoảng ngày tìm kiếm.'
                : 'Các khoản thu chi của bạn sẽ xuất hiện ở đây.'
            }
            title="Không tìm thấy giao dịch"
            action={
              <Button onClick={onAdd} size="sm">
                <Plus size={14} /> Thêm giao dịch
              </Button>
            }
          />
        )}
      </section>
      <p className="mt-3 text-[11px] text-muted">
        Có thể nhập dữ liệu từ CSV hoặc Excel, hoặc tải giao dịch về máy để lưu trữ.
      </p>
    </>
  )
}

function BudgetsPage({
  budgets,
  categories,
  loading,
  month,
  yearOptions,
  year,
  onPeriodChange,
  onAdd,
  onEdit,
  onDelete,
}) {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  return (
    <>
      <PageTitle
        actions={
          <>
            <select
              aria-label="Chọn tháng ngân sách"
              className="min-h-10 rounded-xl border border-line bg-paper px-3 text-sm font-medium text-ink outline-none focus:border-ink"
              onChange={(event) => onPeriodChange(Number(event.target.value), year)}
              value={month}
            >
              {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>Tháng {value}</option>
              ))}
            </select>
            <select
              aria-label="Chọn năm ngân sách"
              className="min-h-10 rounded-xl border border-line bg-paper px-3 text-sm font-medium text-ink outline-none focus:border-ink"
              onChange={(event) => onPeriodChange(month, Number(event.target.value))}
              value={year}
            >
              {yearOptions.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
            <Button onClick={onAdd}>
              <Plus size={16} />
              Tạo ngân sách
            </Button>
          </>
        }
        description="Đặt hạn mức chi tiêu và theo dõi tiến độ từng danh mục."
        eyebrow="Kế hoạch"
        title="Ngân sách"
      />

      {loading ? (
        <LoadingPanel />
      ) : budgets.length ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {budgets.map((budget) => {
            const progress = budget.progress
            const percent = Math.max(0, Number(progress?.percent_used) || 0)
            return (
              <article
                className="rounded-2xl border border-line bg-paper p-5 sm:p-6"
                key={budget.id}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink">
                      <Wallet size={18} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-ink">
                        {budget.category_id
                          ? categoryNames.get(budget.category_id) || 'Danh mục'
                          : 'Tất cả chi tiêu'}
                      </h2>
                      <p className="mt-1 text-xs text-muted">
                        Tháng {budget.month}, {budget.year}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <IconButton label="Sửa ngân sách" onClick={() => onEdit(budget)}>
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton label="Xóa ngân sách" onClick={() => onDelete(budget)}>
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                </div>

                <div className="mt-6 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Đã sử dụng
                    </p>
                    <p className="mt-1.5 text-lg font-bold tracking-tight text-ink">
                      {formatCurrency(progress?.spent)}
                    </p>
                  </div>
                  <p className="text-right text-xs text-muted">
                    Hạn mức <span className="font-semibold text-ink">{formatCurrency(budget.amount_limit)}</span>
                  </p>
                </div>

                <div
                  aria-label={`Đã sử dụng ${Math.round(percent)} phần trăm hạn mức`}
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={Math.min(100, Math.round(percent))}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-soft"
                  role="progressbar"
                >
                  <div
                    className="h-full rounded-full bg-ink transition-all"
                    style={{ width: `${Math.min(100, percent)}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <StatusBadge status={progress?.status} />
                  <span className="text-xs text-muted">
                    {percent.toLocaleString('vi-VN')}% đã dùng
                  </span>
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="rounded-2xl border border-line bg-paper">
          <EmptyState
            description="Tạo hạn mức cho danh mục hoặc cho toàn bộ chi tiêu trong tháng."
            icon={Wallet}
            title="Chưa có ngân sách"
            action={
              <Button onClick={onAdd} size="sm">
                <Plus size={14} /> Tạo ngân sách
              </Button>
            }
          />
        </section>
      )}
    </>
  )
}

function CategoriesPage({ categories, loading, onAdd, onEdit, onDelete }) {
  return (
    <>
      <PageTitle
        actions={
          <Button onClick={onAdd}>
            <Plus size={16} />
            Tạo danh mục
          </Button>
        }
        description="Sắp xếp các khoản thu và chi theo cách phù hợp với bạn."
        eyebrow="Tùy chỉnh"
        title="Danh mục"
      />
      {loading ? (
        <LoadingPanel />
      ) : categories.length ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <article
              className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-4"
              key={category.id}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink">
                <Tag size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{category.name}</p>
                <p className="mt-1 text-[10px] text-muted">
                  {category.type === 'INCOME' ? 'Thu nhập' : 'Chi tiêu'}
                  {category.is_default ? ' · Mặc định' : ''}
                </p>
              </div>
              {!category.is_default && (
                <div className="flex shrink-0">
                  <IconButton label="Sửa danh mục" onClick={() => onEdit(category)}>
                    <Pencil size={15} />
                  </IconButton>
                  <IconButton label="Xóa danh mục" onClick={() => onDelete(category)}>
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              )}
            </article>
          ))}
        </section>
      ) : (
        <section className="rounded-2xl border border-line bg-paper">
          <EmptyState
            description="Tạo danh mục riêng để giao dịch được phân loại phù hợp hơn."
            icon={Tag}
            title="Chưa có danh mục"
            action={
              <Button onClick={onAdd} size="sm">
                <Plus size={14} /> Tạo danh mục
              </Button>
            }
          />
        </section>
      )}
    </>
  )
}

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(onClose, 4500)
    return () => window.clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null
  return (
    <div
      aria-live="polite"
      className="fade-in fixed bottom-5 right-5 z-[70] flex max-w-[calc(100vw-2.5rem)] items-start gap-3 rounded-2xl border border-line bg-paper px-4 py-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.15)]"
      role="status"
    >
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
        {toast.kind === 'error' ? <X size={12} /> : <Check size={12} />}
      </span>
      <p className="text-xs font-medium leading-5 text-ink">{toast.message}</p>
      <IconButton className="-mr-2 -mt-2" label="Đóng thông báo" onClick={onClose}>
        <X size={15} />
      </IconButton>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(hasSession)
  const [activePage, setActivePage] = useState('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [period, setPeriod] = useState('month')
  const [transactionQuery, setTransactionQuery] = useState({
    skip: 0,
    limit: PAGE_SIZE,
  })
  const [budgetPeriod, setBudgetPeriod] = useState(() => {
    const now = new Date()
    return { month: now.getMonth() + 1, year: now.getFullYear() }
  })
  const [budgetYears, setBudgetYears] = useState(() => {
    const currentYear = new Date().getFullYear()
    return [currentYear + 1, currentYear, currentYear - 1]
  })
  const budgetPeriodResolvedFor = useRef(null)
  const [overview, setOverview] = useState({})
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [budgets, setBudgets] = useState([])
  const [pageResult, setPageResult] = useState({ key: '', error: '' })
  const [reloadKey, setReloadKey] = useState(0)
  const [dialog, setDialog] = useState(null)
  const [toast, setToast] = useState(null)
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const requestKey = JSON.stringify({
    userId: user?.id,
    activePage,
    period,
    transactionQuery,
    budgetPeriod,
    reloadKey,
  })
  const pageLoading = Boolean(user) && pageResult.key !== requestKey
  const pageError = pageResult.key === requestKey ? pageResult.error : ''

  useEffect(() => {
    if (!hasSession()) return undefined

    let active = true
    api.auth
      .me()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch(() => {
        clearTokens()
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const expire = () => {
      clearTokens()
      setUser(null)
      setToast({ kind: 'error', message: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.' })
    }
    window.addEventListener('pft:session-expired', expire)
    return () => window.removeEventListener('pft:session-expired', expire)
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let active = true
    let errorMessage = ''

    async function loadPage() {
      try {
        if (activePage === 'overview') {
          const range = getPeriodRange(period)
          const trendGranularity = period === 'year' ? 'month' : 'day'
          const [summary, breakdown, trends, recent, categoryRows] = await Promise.all([
            api.analytics.summary({ period }),
            api.analytics.categoryBreakdown(range),
            api.analytics.spendingTrends({ granularity: trendGranularity, ...range }),
            api.transactions.list({ skip: 0, limit: 6 }),
            api.categories.list(),
          ])
          if (!active) return
          setOverview({
            user,
            summary,
            breakdown,
            trends,
            transactions: recent,
            categories: categoryRows,
          })
        } else if (activePage === 'transactions') {
          const [rows, categoryRows] = await Promise.all([
            api.transactions.list(transactionQuery),
            api.categories.list(),
          ])
          if (!active) return
          setTransactions(rows)
          setCategories(categoryRows)
        } else if (activePage === 'budgets') {
          const [allBudgets, categoryRows] = await Promise.all([
            api.budgets.list(),
            api.categories.list(),
          ])
          const currentYear = new Date().getFullYear()
          const years = [...new Set([
            currentYear - 1,
            currentYear,
            currentYear + 1,
            ...allBudgets.map((budget) => Number(budget.year)),
          ])].sort((left, right) => right - left)
          setBudgetYears(years)

          let selectedPeriod = budgetPeriod
          const isFirstLoadForUser = budgetPeriodResolvedFor.current !== user.id
          if (isFirstLoadForUser) {
            selectedPeriod = {
              month: new Date().getMonth() + 1,
              year: currentYear,
            }
            if (!allBudgets.some(
              (budget) =>
                Number(budget.month) === selectedPeriod.month &&
                Number(budget.year) === selectedPeriod.year,
            ) && allBudgets.length) {
              const latestBudget = allBudgets.reduce((latest, budget) => (
                Number(budget.year) > Number(latest.year) ||
                (Number(budget.year) === Number(latest.year) &&
                  Number(budget.month) > Number(latest.month))
                  ? budget
                  : latest
              ))
              selectedPeriod = {
                month: Number(latestBudget.month),
                year: Number(latestBudget.year),
              }
            }
            budgetPeriodResolvedFor.current = user.id
            if (
              selectedPeriod.month !== budgetPeriod.month ||
              selectedPeriod.year !== budgetPeriod.year
            ) {
              setBudgetPeriod(selectedPeriod)
            }
          }

          const rows = allBudgets.filter(
            (budget) =>
              Number(budget.month) === selectedPeriod.month &&
              Number(budget.year) === selectedPeriod.year,
          )
          const withProgress = await Promise.all(
            rows.map(async (budget) => ({
              ...budget,
              progress: await api.budgets.progress(budget.id),
            })),
          )
          if (!active) return
          setBudgets(withProgress)
          setCategories(categoryRows)
        } else if (activePage === 'categories') {
          const rows = await api.categories.list()
          if (!active) return
          setCategories(rows)
        }
      } catch (error) {
        errorMessage = error.message
      } finally {
        if (active) setPageResult({ key: requestKey, error: errorMessage })
      }
    }

    loadPage()
    return () => {
      active = false
    }
  }, [user, activePage, period, transactionQuery, budgetPeriod, reloadKey, requestKey])

  const closeToast = useCallback(() => setToast(null), [])

  async function logout() {
    try {
      await api.auth.logout()
    } catch (error) {
      setToast({ kind: 'error', message: error.message })
    } finally {
      clearTokens()
      setUser(null)
      setActivePage('overview')
    }
  }

  function afterMutation(message) {
    setDialog(null)
    setToast({ kind: 'success', message })
    setReloadKey((current) => current + 1)
  }

  async function saveTransaction(payload) {
    await api.transactions.create(payload)
    afterMutation('Đã lưu giao dịch mới.')
  }

  async function saveCategory(payload) {
    if (dialog.category) {
      await api.categories.update(dialog.category.id, payload)
      afterMutation('Đã cập nhật danh mục.')
    } else {
      await api.categories.create(payload)
      afterMutation('Đã tạo danh mục mới.')
    }
  }

  async function saveBudget(payload) {
    if (dialog.budget) {
      await api.budgets.update(dialog.budget.id, payload)
      afterMutation('Đã cập nhật ngân sách.')
    } else {
      await api.budgets.create(payload)
      afterMutation('Đã tạo ngân sách mới.')
    }
  }

  async function deleteTransaction(transaction) {
    if (!window.confirm(`Xóa giao dịch "${transaction.note || 'không có ghi chú'}"?`)) return
    try {
      await api.transactions.remove(transaction.id)
      setToast({ kind: 'success', message: 'Đã xóa giao dịch.' })
      setReloadKey((current) => current + 1)
    } catch (error) {
      setToast({ kind: 'error', message: error.message })
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Xóa danh mục "${category.name}"?`)) return
    try {
      await api.categories.remove(category.id)
      setToast({ kind: 'success', message: 'Đã xóa danh mục.' })
      setReloadKey((current) => current + 1)
    } catch (error) {
      setToast({ kind: 'error', message: error.message })
    }
  }

  async function deleteBudget(budget) {
    if (!window.confirm('Xóa ngân sách này?')) return
    try {
      await api.budgets.remove(budget.id)
      setToast({ kind: 'success', message: 'Đã xóa ngân sách.' })
      setReloadKey((current) => current + 1)
    } catch (error) {
      setToast({ kind: 'error', message: error.message })
    }
  }

  async function importTransactions(file) {
    setImporting(true)
    try {
      const result = await api.transactions.importFile(file)
      const baseMessage = `Đã nhập ${result.imported_count} giao dịch; bỏ qua ${result.skipped_count}.`
      const hasErrors = Boolean(result.skipped_count || result.errors?.length)
      setToast({
        kind: hasErrors ? 'error' : 'success',
        message: result.errors?.length
          ? `${baseMessage} Mở lại file để kiểm tra các dòng lỗi.`
          : baseMessage,
      })
      setReloadKey((current) => current + 1)
    } catch (error) {
      setToast({ kind: 'error', message: error.message })
    } finally {
      setImporting(false)
    }
  }

  async function exportTransactions(format = 'csv') {
    setExporting(true)
    try {
      const blob = await api.transactions.exportFile({ format })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `giao-dich.${format}`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      setToast({ kind: 'success', message: 'Đã tải file giao dịch.' })
    } catch (error) {
      setToast({ kind: 'error', message: error.message })
    } finally {
      setExporting(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <LoaderCircle className="animate-spin text-muted" size={25} />
      </div>
    )
  }

  if (!user) {
    return (
      <>
        <AuthScreen onAuthenticated={setUser} />
        <Toast onClose={closeToast} toast={toast} />
      </>
    )
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      <Sidebar
        activePage={activePage}
        onClose={() => setMobileMenuOpen(false)}
        onLogout={logout}
        onNavigate={setActivePage}
        open={mobileMenuOpen}
        user={user}
      />

      <div className="min-h-screen md:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-line bg-paper/95 px-4 backdrop-blur sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <IconButton
              className="md:hidden"
              label="Mở menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={20} />
            </IconButton>
            <div className="md:hidden">
              <Brand />
            </div>
            <div className="hidden items-center gap-2 text-xs text-muted md:flex">
              <span>Không gian cá nhân</span>
              <ChevronRight size={13} />
              <span className="font-semibold text-ink">
                {navigation.find((item) => item.id === activePage)?.label}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted sm:inline">
              {new Intl.DateTimeFormat('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              }).format(RENDER_DATE)}
            </span>
            <span className="hidden h-5 w-px bg-line sm:block" />
            <button
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-paper"
              onClick={logout}
              title={`Đăng xuất · ${user.full_name}`}
              type="button"
            >
              {initials(user.full_name)}
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-9">
          {pageError && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/15 bg-paper px-4 py-3">
              <p className="text-xs font-medium text-ink">{pageError}</p>
              <Button onClick={() => setReloadKey((current) => current + 1)} size="sm" variant="secondary">
                Thử lại
              </Button>
            </div>
          )}

          {activePage === 'overview' && (
            <OverviewPage
              data={overview}
              loading={pageLoading}
              onAddTransaction={() => setDialog({ kind: 'transaction' })}
              onNavigate={setActivePage}
              period={period}
              setPeriod={setPeriod}
            />
          )}
          {activePage === 'transactions' && (
            <TransactionsPage
              categories={categories}
              loading={pageLoading}
              onAdd={() => setDialog({ kind: 'transaction' })}
              onDelete={deleteTransaction}
              onImport={importTransactions}
              query={transactionQuery}
              rows={transactions}
              setQuery={setTransactionQuery}
              importing={importing}
              exporting={exporting}
              onExport={exportTransactions}
            />
          )}
          {activePage === 'budgets' && (
            <BudgetsPage
              budgets={budgets}
              categories={categories}
              loading={pageLoading}
              month={budgetPeriod.month}
              onAdd={() => setDialog({ kind: 'budget' })}
              onDelete={deleteBudget}
              onEdit={(budget) => setDialog({ kind: 'budget', budget })}
              onPeriodChange={(month, year) => setBudgetPeriod({ month, year })}
              yearOptions={budgetYears}
              year={budgetPeriod.year}
            />
          )}
          {activePage === 'categories' && (
            <CategoriesPage
              categories={categories}
              loading={pageLoading}
              onAdd={() => setDialog({ kind: 'category' })}
              onDelete={deleteCategory}
              onEdit={(category) => setDialog({ kind: 'category', category })}
            />
          )}
        </main>
      </div>

      {dialog?.kind === 'transaction' && (
        <Modal
          description="Nhập thông tin giao dịch để cập nhật sổ thu chi."
          onClose={() => setDialog(null)}
          title="Thêm giao dịch"
        >
          <TransactionForm
            categories={categories.length ? categories : overview.categories || []}
            onCancel={() => setDialog(null)}
            onSave={saveTransaction}
          />
        </Modal>
      )}
      {dialog?.kind === 'category' && (
        <Modal
          description="Danh mục riêng chỉ hiển thị trong tài khoản của bạn."
          onClose={() => setDialog(null)}
          title={dialog.category ? 'Sửa danh mục' : 'Tạo danh mục'}
        >
          <CategoryForm
            category={dialog.category}
            onCancel={() => setDialog(null)}
            onSave={saveCategory}
          />
        </Modal>
      )}
      {dialog?.kind === 'budget' && (
        <Modal
          description="Thiết lập hạn mức chi tiêu cho một tháng."
          onClose={() => setDialog(null)}
          title={dialog.budget ? 'Sửa ngân sách' : 'Tạo ngân sách'}
        >
          <BudgetForm
            budget={dialog.budget}
            categories={categories.length ? categories : overview.categories || []}
            onCancel={() => setDialog(null)}
            onSave={saveBudget}
          />
        </Modal>
      )}
      <Toast onClose={closeToast} toast={toast} />
    </div>
  )
}

export default App
