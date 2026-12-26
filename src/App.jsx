import { useEffect, useState } from 'react'
import {
  Coffee,
  ClipboardList,
  Users,
  MessageCircle,
  Settings,
  Sparkles,
} from 'lucide-react'
import {
  DEFAULT_SETTINGS,
  DEFAULT_LOYALTY_TIERS,
  SEED_MENU,
  SEED_CUSTOMERS,
  SEED_ORDERS,
  SEED_WHATSAPP_LOGS,
} from './data/seedData'
import PosView from './components/PosView'
import OrdersView from './components/OrdersView'
import CustomersView from './components/CustomersView'
import WhatsappView from './components/WhatsappView'
import SettingsView from './components/SettingsView'

const STORAGE_KEY = 'brewloop_cafe_pos_demo_v1'

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export default function App() {
  const initial = loadState()
  const [activeTab, setActiveTab] = useState('pos')
  const [settings, setSettings] = useState(initial?.settings || DEFAULT_SETTINGS)
  const [tiers, setTiers] = useState(initial?.tiers || DEFAULT_LOYALTY_TIERS)
  const [menu, setMenu] = useState(initial?.menu || SEED_MENU)
  const [customers, setCustomers] = useState(initial?.customers || SEED_CUSTOMERS)
  const [orders, setOrders] = useState(initial?.orders || SEED_ORDERS)
  const [whatsappLogs, setWhatsappLogs] = useState(initial?.whatsappLogs || SEED_WHATSAPP_LOGS)
  const [toast, setToast] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ settings, tiers, menu, customers, orders, whatsappLogs })
      )
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [settings, tiers, menu, customers, orders, whatsappLogs])

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 2800)
  }

  function handleAddCustomer(data) {
    const created = {
      id: `c-${Date.now()}`,
      name: data.name,
      phone: data.phone,
      whatsappOptIn: Boolean(data.whatsappOptIn),
      visitCount: 0,
      totalSpent: 0,
      createdAt: new Date().toISOString(),
      lastVisitAt: new Date().toISOString(),
      notes: data.notes || '',
    }
    setCustomers((prev) => [created, ...prev])
    showToast(`Saved ${created.name} to customer database`)
    return created
  }

  function handleToggleOptIn(customerId) {
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, whatsappOptIn: !c.whatsappOptIn } : c))
    )
  }

  function handlePlaceOrder(payload) {
    const nextNum = 1042 + orders.length - SEED_ORDERS.length
    const order = {
      id: `ORD-${nextNum}`,
      ...payload,
      status: 'Preparing',
      whatsappNotified: false,
      createdAt: new Date().toISOString(),
    }
    setOrders((prev) => [order, ...prev])

    if (payload.customerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === payload.customerId
            ? {
                ...c,
                visitCount: c.visitCount + 1,
                totalSpent: Number((c.totalSpent + payload.total).toFixed(2)),
                lastVisitAt: new Date().toISOString(),
              }
            : c
        )
      )
    }
    showToast(`Order ${order.id} placed`)
    return order
  }

  function handleUpdateOrderStatus(orderId, newStatus) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    )
    showToast(`${orderId} marked ${newStatus}`)
  }

  function handleLogWhatsApp(entry) {
    const log = {
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...entry,
      sentAt: new Date().toISOString(),
    }
    setWhatsappLogs((prev) => [log, ...prev])
    showToast(`WhatsApp log updated (${entry.type})`)
  }

  function handleUpdateSettings(patch) {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  function handleUpdateTier(tierId, patch) {
    setTiers((prev) => prev.map((t) => (t.id === tierId ? { ...t, ...patch } : t)))
  }

  function handleAddMenuItem(item) {
    setMenu((prev) => [
      {
        id: `m-${Date.now()}`,
        ...item,
        color: 'bg-amber-100/80',
        popular: false,
      },
      ...prev,
    ])
    showToast(`Added "${item.name}" to menu`)
  }

  function handleResetDemo() {
    localStorage.removeItem(STORAGE_KEY)
    setSettings(DEFAULT_SETTINGS)
    setTiers(DEFAULT_LOYALTY_TIERS)
    setMenu(SEED_MENU)
    setCustomers(SEED_CUSTOMERS)
    setOrders(SEED_ORDERS)
    setWhatsappLogs(SEED_WHATSAPP_LOGS)
    showToast('Demo data restored to defaults')
  }

  const activeOrdersCount = orders.filter((o) => o.status !== 'Completed').length

  const navItems = [
    { id: 'pos', label: 'POS', icon: Coffee },
    { id: 'orders', label: 'Orders', icon: ClipboardList, badge: activeOrdersCount },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { id: 'settings', label: 'Rules', icon: Settings },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-[#faf7f2]">
      {/* Top Bar — Tablet Friendly */}
      <header className="sticky top-0 z-30 bg-[#3b261b] text-white shadow-md">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-[#2a1c14] flex items-center justify-center font-extrabold text-lg shadow-xs">
              ☕
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-sm sm:text-base tracking-tight">
                {settings.cafeName}
              </div>
              <div className="text-[10px] text-amber-200/90 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" /> Free Demo Mode · Local Storage
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto">
            {navItems.map(({ id, label, icon: Icon, badge }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`relative px-3 sm:px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === id
                    ? 'bg-amber-500 text-[#2a1c14] shadow-xs'
                    : 'text-amber-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{label}</span>
                {badge > 0 && (
                  <span
                    className={`min-w-4 h-4 px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                      activeTab === id
                        ? 'bg-[#2a1c14] text-amber-300'
                        : 'bg-emerald-500 text-white'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-5">
        {activeTab === 'pos' && (
          <PosView
            menu={menu}
            customers={customers}
            tiers={tiers}
            settings={settings}
            onPlaceOrder={handlePlaceOrder}
            onAddCustomer={handleAddCustomer}
            onLogWhatsApp={handleLogWhatsApp}
          />
        )}
        {activeTab === 'orders' && (
          <OrdersView
            orders={orders}
            settings={settings}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onLogWhatsApp={handleLogWhatsApp}
          />
        )}
        {activeTab === 'customers' && (
          <CustomersView
            customers={customers}
            orders={orders}
            tiers={tiers}
            settings={settings}
            onAddCustomer={handleAddCustomer}
            onToggleOptIn={handleToggleOptIn}
            onLogWhatsApp={handleLogWhatsApp}
          />
        )}
        {activeTab === 'whatsapp' && (
          <WhatsappView
            customers={customers}
            tiers={tiers}
            settings={settings}
            logs={whatsappLogs}
            onLogWhatsApp={handleLogWhatsApp}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            tiers={tiers}
            onUpdateSettings={handleUpdateSettings}
            onUpdateTier={handleUpdateTier}
            onAddMenuItem={handleAddMenuItem}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#2a1c14] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-xl border border-amber-500/30">
          {toast}
        </div>
      )}
    </div>
  )
}
