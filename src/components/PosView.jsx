import { useMemo, useState } from 'react'
import {
  Search,
  Plus,
  Minus,
  Trash2,
  UserPlus,
  Phone,
  Sparkles,
  CheckCircle2,
  MessageCircle,
  Printer,
  X,
  ShoppingBag,
  CreditCard,
  Banknote,
  QrCode,
  Tag,
  ArrowRight,
  UserCheck,
  Award,
} from 'lucide-react'
import { MENU_CATEGORIES } from '../data/seedData'
import {
  formatMoney,
  getLoyaltyTier,
  getNextTier,
  digitsOnly,
  buildWaMeUrl,
  buildOrderReceiptMessage,
} from '../utils/helpers'

export default function PosView({
  menu,
  customers,
  tiers,
  settings,
  onPlaceOrder,
  onAddCustomer,
  onLogWhatsApp,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [cart, setCart] = useState([])
  const [phoneInput, setPhoneInput] = useState('')
  const [selectedCustomerId, setSelectedCustomerId] = useState(null)
  const [orderType, setOrderType] = useState('Takeaway')
  const [paymentMethod, setPaymentMethod] = useState('Card')
  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    phone: '',
    whatsappOptIn: true,
    notes: '',
  })
  const [completedOrder, setCompletedOrder] = useState(null)
  const [simulatedReceiptSent, setSimulatedReceiptSent] = useState(false)

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  )

  const matchedCustomers = useMemo(() => {
    const q = phoneInput.trim().toLowerCase()
    if (!q || selectedCustomer) return []
    const qDigits = digitsOnly(q)
    return customers
      .filter((c) => {
        const nameMatch = c.name.toLowerCase().includes(q)
        const phoneMatch = qDigits.length >= 2 && digitsOnly(c.phone).includes(qDigits)
        return nameMatch || phoneMatch
      })
      .slice(0, 4)
  }, [customers, phoneInput, selectedCustomer])

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory
      const searchMatch =
        !searchQuery.trim() || item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
      return catMatch && searchMatch
    })
  }, [menu, selectedCategory, searchQuery])

  const activeTier = useMemo(() => {
    if (!selectedCustomer) return null
    return getLoyaltyTier(selectedCustomer.visitCount, tiers)
  }, [selectedCustomer, tiers])

  const nextTier = useMemo(() => {
    if (!selectedCustomer) return null
    return getNextTier(selectedCustomer.visitCount, tiers)
  }, [selectedCustomer, tiers])

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  )

  const discountPercent =
    selectedCustomer && activeTier && settings.autoDiscountEnabled
      ? activeTier.discountPercent
      : 0
  const discountAmount = Number(((subtotal * discountPercent) / 100).toFixed(2))
  const afterDiscount = Math.max(0, subtotal - discountAmount)
  const taxAmount = Number(((afterDiscount * (Number(settings.taxPercent) || 0)) / 100).toFixed(2))
  const total = Number((afterDiscount + taxAmount).toFixed(2))

  function addToCart(item) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id)
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i))
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, emoji: item.emoji, qty: 1 }]
    })
  }

  function updateQty(itemId, delta) {
    setCart((prev) =>
      prev
        .map((i) => (i.id === itemId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    )
  }

  function selectCustomer(customer) {
    setSelectedCustomerId(customer.id)
    setPhoneInput(customer.phone)
  }

  function clearCustomer() {
    setSelectedCustomerId(null)
    setPhoneInput('')
  }

  function openQuickRegister() {
    setNewCustomerForm({
      name: '',
      phone: phoneInput.trim().startsWith('+')
        ? phoneInput.trim()
        : phoneInput.trim()
        ? `${settings.whatsappCountryCode}${digitsOnly(phoneInput)}`
        : `${settings.whatsappCountryCode}`,
      whatsappOptIn: true,
      notes: '',
    })
    setShowRegisterModal(true)
  }

  function handleRegisterSubmit(e) {
    e.preventDefault()
    if (!newCustomerForm.name.trim() || !newCustomerForm.phone.trim()) return
    const created = onAddCustomer({
      name: newCustomerForm.name.trim(),
      phone: newCustomerForm.phone.trim(),
      whatsappOptIn: newCustomerForm.whatsappOptIn,
      notes: newCustomerForm.notes.trim(),
    })
    setSelectedCustomerId(created.id)
    setPhoneInput(created.phone)
    setShowRegisterModal(false)
  }

  function handleCheckout() {
    if (cart.length === 0) return
    const order = onPlaceOrder({
      customerId: selectedCustomer?.id || null,
      customerName: selectedCustomer?.name || 'Walk-in Guest',
      customerPhone: selectedCustomer?.phone || '',
      loyaltyTierName: activeTier?.name || 'New Guest',
      orderType,
      paymentMethod,
      items: cart,
      subtotal,
      discountPercent,
      discountAmount,
      taxAmount,
      total,
    })
    setCompletedOrder(order)
    setSimulatedReceiptSent(false)
    setCart([])
    clearCustomer()
  }

  function handleSimulateWhatsApp(order) {
    const message = buildOrderReceiptMessage(order, settings)
    onLogWhatsApp({
      customerId: order.customerId,
      customerName: order.customerName,
      phone: order.customerPhone || 'Walk-in',
      type: 'Order Receipt',
      channel: 'Simulated Auto',
      message,
      status: 'Delivered',
    })
    setSimulatedReceiptSent(true)
  }

  function handleOpenWaMe(order) {
    const message = buildOrderReceiptMessage(order, settings)
    onLogWhatsApp({
      customerId: order.customerId,
      customerName: order.customerName,
      phone: order.customerPhone,
      type: 'Order Receipt',
      channel: 'wa.me Link',
      message,
      status: 'Opened in WhatsApp',
    })
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full min-h-[calc(100vh-5rem)]">
      {/* LEFT: Menu Browser */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Search + Categories */}
        <div className="bg-white rounded-2xl border border-[#ebe2d5] p-3 mb-4 shadow-xs">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coffee, tea, pastry..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#faf7f2] border border-[#e6dccd] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
              {MENU_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#3b261b] text-white shadow-xs'
                      : 'bg-[#f4eee5] text-stone-700 hover:bg-[#e9dfd1]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Item Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 overflow-y-auto pr-0.5 pb-4">
          {filteredMenu.map((item) => {
            const inCart = cart.find((c) => c.id === item.id)
            return (
              <button
                key={item.id}
                onClick={() => addToCart(item)}
                className={`group relative text-left bg-white rounded-2xl border p-3.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs hover:shadow-md ${
                  inCart
                    ? 'border-amber-500 ring-1 ring-amber-400/50'
                    : 'border-[#ebe2d5] hover:border-amber-300'
                }`}
              >
                {inCart && (
                  <span className="absolute -top-2 -right-2 min-w-6 h-6 px-1.5 rounded-full bg-amber-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                    {inCart.qty}
                  </span>
                )}
                {item.popular && !inCart && (
                  <span className="absolute top-2.5 right-2.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/70">
                    Popular
                  </span>
                )}
                <div
                  className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center text-2xl mb-3 group-hover:scale-105 transition-transform`}
                >
                  {item.emoji}
                </div>
                <div className="font-semibold text-sm text-[#2a1c14] leading-snug line-clamp-2 min-h-[2.4rem]">
                  {item.name}
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-bold text-base text-[#3b261b]">
                    {formatMoney(item.price, settings.currency)}
                  </span>
                  <span className="w-7 h-7 rounded-lg bg-[#f4eee5] group-hover:bg-[#3b261b] group-hover:text-white flex items-center justify-center transition-colors">
                    <Plus className="w-4 h-4" />
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* RIGHT: Cart & Customer Loyalty Panel */}
      <div className="w-full lg:w-[390px] xl:w-[415px] shrink-0 flex flex-col bg-white rounded-2xl border border-[#ebe2d5] shadow-sm overflow-hidden lg:max-h-[calc(100vh-5rem)]">
        {/* Customer Lookup Header */}
        <div className="p-4 bg-[#fcfaf7] border-b border-[#ebe2d5]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-amber-700" />
              Customer & Loyalty
            </span>
            {selectedCustomer ? (
              <button
                onClick={clearCustomer}
                className="text-xs font-medium text-stone-500 hover:text-red-600 cursor-pointer"
              >
                Change
              </button>
            ) : (
              <button
                onClick={openQuickRegister}
                className="text-xs font-semibold text-amber-700 hover:text-amber-900 flex items-center gap-1 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                New Guest
              </button>
            )}
          </div>

          {!selectedCustomer ? (
            <div className="relative">
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Enter phone number or name..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#dfd5c7] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
              {/* Dropdown matches */}
              {matchedCustomers.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-[#dfd5c7] shadow-lg z-20 overflow-hidden">
                  {matchedCustomers.map((cust) => {
                    const tier = getLoyaltyTier(cust.visitCount, tiers)
                    return (
                      <button
                        key={cust.id}
                        onClick={() => selectCustomer(cust)}
                        className="w-full text-left px-3 py-2.5 hover:bg-amber-50/70 flex items-center justify-between border-b last:border-b-0 border-stone-100 cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#2a1c14]">{cust.name}</div>
                          <div className="text-xs text-stone-500">
                            {cust.phone} · {cust.visitCount} visits
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${tier.badgeBg} ${tier.badgeText} ${tier.border}`}
                        >
                          {tier.discountPercent > 0 ? `${tier.discountPercent}% OFF` : 'New'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Quick Demo Chips */}
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-stone-400">Quick demo:</span>
                {customers.slice(0, 3).map((cust) => {
                  const tier = getLoyaltyTier(cust.visitCount, tiers)
                  return (
                    <button
                      key={cust.id}
                      onClick={() => selectCustomer(cust)}
                      className="text-[11px] font-medium px-2 py-1 rounded-lg bg-[#f2ebe0] hover:bg-amber-100 text-[#3b261b] transition-colors cursor-pointer"
                    >
                      {cust.name.split(' ')[0]} ({tier.discountPercent}%)
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className={`rounded-xl border p-3 ${activeTier.badgeBg} ${activeTier.border}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <UserCheck className={`w-4 h-4 ${activeTier.badgeText}`} />
                    <span className="font-bold text-sm text-[#2a1c14]">{selectedCustomer.name}</span>
                  </div>
                  <div className="text-xs text-stone-600 mt-0.5">
                    {selectedCustomer.phone} · {selectedCustomer.visitCount} visits
                    {selectedCustomer.whatsappOptIn && (
                      <span className="ml-1.5 inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                        <MessageCircle className="w-3 h-3" /> WA Opt-in
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-[11px] font-bold uppercase tracking-wide ${activeTier.badgeText} flex items-center gap-1 justify-end`}>
                    <Award className="w-3.5 h-3.5" />
                    {activeTier.name}
                  </div>
                  <div className="text-base font-extrabold text-emerald-700 leading-tight mt-0.5">
                    {discountPercent > 0 ? `${discountPercent}% OFF` : '0% (1st Visit)'}
                  </div>
                </div>
              </div>
              {nextTier && (
                <div className="mt-2 pt-2 border-t border-black/5 text-[11px] text-stone-600 flex items-center justify-between">
                  <span>
                    {nextTier.minVisits - selectedCustomer.visitCount} more visit
                    {nextTier.minVisits - selectedCustomer.visitCount === 1 ? '' : 's'} to unlock{' '}
                    <strong>{nextTier.name} ({nextTier.discountPercent}% off)</strong>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Order Type Tabs */}
        <div className="px-4 py-2.5 border-b border-[#f0e9df] flex items-center gap-1.5">
          {['Takeaway', 'Dine-in · Table 2', 'Dine-in · Table 5'].map((type) => (
            <button
              key={type}
              onClick={() => setOrderType(type)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer truncate ${
                orderType === type
                  ? 'bg-[#3b261b] text-white'
                  : 'bg-[#f4eee5] text-stone-600 hover:bg-[#eae0d2]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[160px]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 text-stone-400">
              <div className="w-14 h-14 rounded-2xl bg-[#f4eee5] flex items-center justify-center mb-3">
                <ShoppingBag className="w-7 h-7 text-stone-400" />
              </div>
              <p className="text-sm font-medium text-stone-500">Order cart is empty</p>
              <p className="text-xs mt-1">Tap items on the left to add them</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#faf7f2] border border-[#efe7dc]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl shrink-0">{item.emoji}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#2a1c14] truncate">{item.name}</div>
                    <div className="text-xs text-stone-500">
                      {formatMoney(item.price, settings.currency)} each
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center bg-white rounded-lg border border-[#e3d9cb]">
                    <button
                      onClick={() => updateQty(item.id, -1)}
                      className="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-stone-100 rounded-l-lg cursor-pointer"
                    >
                      {item.qty === 1 ? <Trash2 className="w-3.5 h-3.5 text-red-500" /> : <Minus className="w-3.5 h-3.5" />}
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{item.qty}</span>
                    <button
                      onClick={() => updateQty(item.id, 1)}
                      className="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-stone-100 rounded-r-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="w-14 text-right text-sm font-bold text-[#2a1c14]">
                    {formatMoney(item.price * item.qty, settings.currency)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout */}
        <div className="p-4 bg-[#fcfaf7] border-t border-[#ebe2d5] space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="font-medium">{formatMoney(subtotal, settings.currency)}</span>
            </div>

            {discountPercent > 0 ? (
              <div className="flex justify-between items-center text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg font-semibold">
                <span className="flex items-center gap-1.5 text-xs">
                  <Tag className="w-3.5 h-3.5" />
                  {activeTier.name} Loyalty ({discountPercent}% off)
                </span>
                <span>-{formatMoney(discountAmount, settings.currency)}</span>
              </div>
            ) : (
              selectedCustomer && (
                <div className="flex justify-between text-xs text-stone-500">
                  <span>Loyalty discount (eligible next visit)</span>
                  <span>{formatMoney(0, settings.currency)}</span>
                </div>
              )
            )}

            {Number(settings.taxPercent) > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Tax ({settings.taxPercent}%)</span>
                <span className="font-medium">{formatMoney(taxAmount, settings.currency)}</span>
              </div>
            )}

            <div className="flex justify-between items-baseline pt-2 border-t border-[#e5dacb]">
              <span className="font-bold text-base text-[#2a1c14]">Total</span>
              <span className="font-extrabold text-2xl text-[#3b261b]">
                {formatMoney(total, settings.currency)}
              </span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'Card', icon: CreditCard },
              { id: 'Cash', icon: Banknote },
              { id: 'QR / UPI', icon: QrCode },
            ].map(({ id, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setPaymentMethod(id)}
                className={`py-2 px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  paymentMethod === id
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-stone-700 border-[#e2d8c9] hover:bg-stone-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {id}
              </button>
            ))}
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0}
            className="w-full py-3.5 px-4 rounded-xl bg-[#3b261b] hover:bg-[#281911] disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer"
          >
            <span>Charge {formatMoney(total, settings.currency)}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Register New Customer Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-[#ebe2d5] overflow-hidden">
            <div className="px-5 py-4 bg-[#fcfaf7] border-b border-[#ebe2d5] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-700" />
                <h3 className="font-bold text-base text-[#2a1c14]">Register New Customer</h3>
              </div>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="p-1 rounded-lg hover:bg-stone-200/70 text-stone-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRegisterSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newCustomerForm.name}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })}
                  placeholder="e.g., Maya Fernando"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  WhatsApp Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={newCustomerForm.phone}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })}
                  placeholder="+15551234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
              </div>
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCustomerForm.whatsappOptIn}
                  onChange={(e) =>
                    setNewCustomerForm({ ...newCustomerForm, whatsappOptIn: e.target.checked })
                  }
                  className="mt-0.5 accent-emerald-600 w-4 h-4"
                />
                <span className="text-xs text-emerald-900 leading-relaxed">
                  <strong>WhatsApp Opt-In:</strong> Customer agrees to receive order updates & promotional offers on WhatsApp.
                </span>
              </label>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Preferences / Notes</label>
                <input
                  type="text"
                  value={newCustomerForm.notes}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, notes: e.target.value })}
                  placeholder="e.g., Oat milk, less sugar..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#dfd5c7] text-sm font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#3b261b] hover:bg-[#281911] text-white text-sm font-bold cursor-pointer"
                >
                  Save & Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Complete / Receipt & WhatsApp Modal */}
      {completedOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-[#ebe2d5] overflow-hidden max-h-[92vh] flex flex-col">
            <div className="p-5 bg-emerald-600 text-white text-center relative">
              <button
                onClick={() => setCompletedOrder(null)}
                className="absolute top-3.5 right-3.5 p-1 rounded-lg hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <CheckCircle2 className="w-11 h-11 mx-auto mb-2" />
              <h3 className="text-xl font-extrabold">Order {completedOrder.id} Placed!</h3>
              <p className="text-emerald-100 text-xs mt-0.5">
                {completedOrder.paymentMethod} · {completedOrder.orderType}
              </p>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Printable Receipt */}
              <div
                id="printable-receipt"
                className="bg-[#faf7f2] rounded-xl border border-dashed border-[#d4c8b8] p-4 text-sm space-y-2"
              >
                <div className="text-center border-b border-dashed border-[#d4c8b8] pb-2 mb-2">
                  <div className="font-extrabold text-base text-[#2a1c14]">{settings.cafeName}</div>
                  <div className="text-xs text-stone-500">
                    {completedOrder.id} · {completedOrder.customerName}
                  </div>
                </div>
                {completedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span>
                      {item.qty}× {item.name}
                    </span>
                    <span className="font-semibold">
                      {formatMoney(item.price * item.qty, settings.currency)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-dashed border-[#d4c8b8] pt-2 mt-2 space-y-1 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span>{formatMoney(completedOrder.subtotal, settings.currency)}</span>
                  </div>
                  {completedOrder.discountPercent > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>
                        {completedOrder.loyaltyTierName} ({completedOrder.discountPercent}% off)
                      </span>
                      <span>-{formatMoney(completedOrder.discountAmount, settings.currency)}</span>
                    </div>
                  )}
                  {completedOrder.taxAmount > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Tax</span>
                      <span>{formatMoney(completedOrder.taxAmount, settings.currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-[#2a1c14] pt-1">
                    <span>Total Paid</span>
                    <span>{formatMoney(completedOrder.total, settings.currency)}</span>
                  </div>
                </div>
              </div>

              {/* WhatsApp Actions */}
              {completedOrder.customerPhone ? (
                <div className="space-y-2">
                  <a
                    href={buildWaMeUrl(
                      completedOrder.customerPhone,
                      buildOrderReceiptMessage(completedOrder, settings)
                    )}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => handleOpenWaMe(completedOrder)}
                    className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send Receipt via WhatsApp (Free)
                  </a>
                  <button
                    onClick={() => handleSimulateWhatsApp(completedOrder)}
                    disabled={simulatedReceiptSent}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-75"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {simulatedReceiptSent
                      ? 'Logged as Simulated Auto-Send ✓'
                      : 'Simulate Automatic WhatsApp Send (Demo)'}
                  </button>
                </div>
              ) : (
                <div className="text-xs text-center text-stone-500 bg-stone-50 rounded-xl p-3 border border-stone-200">
                  Walk-in order (no phone number attached). Next time, add a phone number to unlock loyalty discounts & WhatsApp receipts!
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 rounded-xl border border-[#dfd5c7] text-stone-700 font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-stone-50 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Receipt
                </button>
                <button
                  onClick={() => setCompletedOrder(null)}
                  className="flex-1 py-2.5 rounded-xl bg-[#3b261b] hover:bg-[#281911] text-white font-bold text-xs cursor-pointer"
                >
                  New Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
