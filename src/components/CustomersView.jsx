import { useMemo, useState } from 'react'
import {
  Search,
  UserPlus,
  Download,
  MessageCircle,
  Award,
  X,
  Check,
  Clock,
} from 'lucide-react'
import {
  formatMoney,
  getLoyaltyTier,
  buildWaMeUrl,
  timeAgo,
  exportCustomersToCsv,
} from '../utils/helpers'

export default function CustomersView({
  customers,
  orders,
  tiers,
  settings,
  onAddCustomer,
  onToggleOptIn,
  onLogWhatsApp,
}) {
  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState('All')
  const [showAdd, setShowAdd] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [form, setForm] = useState({ name: '', phone: '', whatsappOptIn: true, notes: '' })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customers
      .filter((c) => {
        const tier = getLoyaltyTier(c.visitCount, tiers)
        const tierOk = tierFilter === 'All' || tier.name === tierFilter
        const searchOk = !q || c.name.toLowerCase().includes(q) || c.phone.includes(q)
        return tierOk && searchOk
      })
      .sort((a, b) => b.visitCount - a.visitCount)
  }, [customers, search, tierFilter, tiers])

  const stats = useMemo(() => {
    const optedIn = customers.filter((c) => c.whatsappOptIn).length
    const regulars = customers.filter((c) => getLoyaltyTier(c.visitCount, tiers).discountPercent > 0).length
    const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0)
    return { total: customers.length, optedIn, regulars, totalRevenue }
  }, [customers, tiers])

  function handleAdd(e) {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) return
    onAddCustomer({
      name: form.name.trim(),
      phone: form.phone.trim(),
      whatsappOptIn: form.whatsappOptIn,
      notes: form.notes.trim(),
    })
    setForm({ name: '', phone: '', whatsappOptIn: true, notes: '' })
    setShowAdd(false)
  }

  function handleQuickWa(customer) {
    const tier = getLoyaltyTier(customer.visitCount, tiers)
    const msg = `Hi ${customer.name.split(' ')[0]}! ☕ Just a hello from ${settings.cafeName}. As a ${tier.name}, you enjoy ${tier.discountPercent}% off your next visit!`
    onLogWhatsApp({
      customerId: customer.id,
      customerName: customer.name,
      phone: customer.phone,
      type: 'Direct Greeting',
      channel: 'wa.me Link',
      message: msg,
      status: 'Opened in WhatsApp',
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#2a1c14]">Customer Database & Loyalty</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Track repeat customers, phone numbers, opt-ins, and lifetime spend.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportCustomersToCsv(customers, tiers)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#dfd5c7] text-stone-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="px-3.5 py-2 rounded-xl bg-[#3b261b] hover:bg-[#281911] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Customer
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Customers', value: stats.total, sub: 'Stored phone numbers' },
          { label: 'Repeat / Loyal', value: stats.regulars, sub: 'Eligible for % discount' },
          { label: 'WhatsApp Opt-In', value: stats.optedIn, sub: `${Math.round((stats.optedIn / Math.max(1, stats.total)) * 100)}% reachable` },
          { label: 'Lifetime Spend', value: formatMoney(stats.totalRevenue, settings.currency), sub: 'Tracked revenue' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl border border-[#ebe2d5] p-4 shadow-xs">
            <div className="text-xs font-semibold text-stone-500">{card.label}</div>
            <div className="text-2xl font-extrabold text-[#2a1c14] mt-1">{card.value}</div>
            <div className="text-[11px] text-stone-400 mt-0.5">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Search + Filter */}
      <div className="bg-white rounded-2xl border border-[#ebe2d5] p-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name or phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#faf7f2] border border-[#e6dccd] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['All', ...tiers.map((t) => t.name)].map((name) => (
            <button
              key={name}
              onClick={() => setTierFilter(name)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                tierFilter === name ? 'bg-[#3b261b] text-white' : 'bg-[#f4eee5] text-stone-600 hover:bg-[#e9dfd1]'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#ebe2d5] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-[#fcfaf7] border-b border-[#ebe2d5] text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Loyalty Tier</th>
                <th className="py-3 px-4 text-center">Visits</th>
                <th className="py-3 px-4 text-right">Total Spent</th>
                <th className="py-3 px-4 text-center">WhatsApp</th>
                <th className="py-3 px-4">Last Visit</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2ece2] text-sm">
              {filtered.map((customer) => {
                const tier = getLoyaltyTier(customer.visitCount, tiers)
                const msg = `Hi ${customer.name.split(' ')[0]}! ☕ Just a hello from ${settings.cafeName}. As a ${tier.name}, you enjoy ${tier.discountPercent}% off your next visit!`
                return (
                  <tr
                    key={customer.id}
                    className="hover:bg-[#faf7f2] transition-colors cursor-pointer"
                    onClick={() => setSelectedCustomer(customer)}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#2a1c14]">{customer.name}</div>
                      <div className="text-xs text-stone-500">{customer.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${tier.badgeBg} ${tier.badgeText} ${tier.border}`}
                      >
                        <Award className="w-3 h-3" />
                        {tier.name} · {tier.discountPercent}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#3b261b]">
                      {customer.visitCount}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#2a1c14]">
                      {formatMoney(customer.totalSpent, settings.currency)}
                    </td>
                    <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onToggleOptIn(customer.id)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer ${
                          customer.whatsappOptIn
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-stone-100 text-stone-500 border-stone-200'
                        }`}
                      >
                        {customer.whatsappOptIn ? 'Opted In' : 'Opted Out'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-500">
                      {timeAgo(customer.lastVisitAt)}
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={buildWaMeUrl(customer.phone, msg)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleQuickWa(customer)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-bold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Chat
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-[#ebe2d5] overflow-hidden">
            <div className="px-5 py-4 bg-[#fcfaf7] border-b border-[#ebe2d5] flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2a1c14]">Add New Customer</h3>
              <button onClick={() => setShowAdd(false)} className="p-1 rounded-lg hover:bg-stone-200/70 cursor-pointer">
                <X className="w-5 h-5 text-stone-500" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Arjun Silva"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Phone Number *</label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder={`${settings.whatsappCountryCode}5551234567`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.whatsappOptIn}
                  onChange={(e) => setForm({ ...form, whatsappOptIn: e.target.checked })}
                  className="accent-emerald-600 w-4 h-4"
                />
                WhatsApp Opt-In (order updates & promos)
              </label>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Notes</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Drink preferences..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#dfd5c7] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#3b261b] text-white text-xs font-bold cursor-pointer"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Detail Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] flex justify-end z-50" onClick={() => setSelectedCustomer(null)}>
          <div
            className="bg-white w-full max-w-md h-full shadow-2xl border-l border-[#ebe2d5] p-5 overflow-y-auto flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const tier = getLoyaltyTier(selectedCustomer.visitCount, tiers)
              const history = orders.filter((o) => o.customerId === selectedCustomer.id)
              return (
                <>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-[#2a1c14]">{selectedCustomer.name}</h3>
                      <p className="text-xs text-stone-500">{selectedCustomer.phone}</p>
                    </div>
                    <button onClick={() => setSelectedCustomer(null)} className="p-1.5 rounded-lg hover:bg-stone-100 cursor-pointer">
                      <X className="w-5 h-5 text-stone-500" />
                    </button>
                  </div>

                  <div className={`p-4 rounded-2xl border mb-4 ${tier.badgeBg} ${tier.border}`}>
                    <div className={`text-xs font-bold uppercase ${tier.badgeText}`}>{tier.name}</div>
                    <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">
                      {tier.discountPercent}% Automatic Discount
                    </div>
                    <div className="text-xs text-stone-600 mt-1">
                      {selectedCustomer.visitCount} visits · {formatMoney(selectedCustomer.totalSpent, settings.currency)} total spent
                    </div>
                  </div>

                  {selectedCustomer.notes && (
                    <div className="mb-4 p-3 rounded-xl bg-[#faf7f2] border border-[#efe7dc] text-xs text-stone-700">
                      <strong className="text-stone-500 uppercase text-[10px] block mb-1">Staff Notes</strong>
                      {selectedCustomer.notes}
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs mb-5">
                    <span className={`px-2.5 py-1 rounded-full font-semibold flex items-center gap-1 ${selectedCustomer.whatsappOptIn ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                      <Check className="w-3.5 h-3.5" />
                      {selectedCustomer.whatsappOptIn ? 'Opted in to WhatsApp' : 'Opted out of WhatsApp'}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Recent Orders</h4>
                  <div className="space-y-2">
                    {history.length === 0 ? (
                      <p className="text-xs text-stone-400">No orders recorded in this demo session yet.</p>
                    ) : (
                      history.map((o) => (
                        <div key={o.id} className="p-3 rounded-xl border border-[#ebe2d5] bg-[#fcfaf7]">
                          <div className="flex justify-between text-xs font-bold text-[#2a1c14]">
                            <span>{o.id}</span>
                            <span>{formatMoney(o.total, settings.currency)}</span>
                          </div>
                          <div className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {timeAgo(o.createdAt)} · {o.status}
                            {o.discountPercent > 0 && <span className="text-emerald-700 font-semibold">· -{o.discountPercent}%</span>}
                          </div>
                          <div className="text-xs text-stone-600 mt-1.5">
                            {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
