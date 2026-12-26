import { useState } from 'react'
import {
  Clock,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  Coffee,
  Tag,
} from 'lucide-react'
import {
  formatMoney,
  timeAgo,
  buildWaMeUrl,
  buildOrderReadyMessage,
} from '../utils/helpers'

const STATUS_STYLES = {
  Preparing: 'bg-amber-50 text-amber-800 border-amber-200',
  Ready: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Completed: 'bg-stone-100 text-stone-600 border-stone-200',
}

export default function OrdersView({ orders, settings, onUpdateOrderStatus, onLogWhatsApp }) {
  const [filter, setFilter] = useState('Active')

  const filtered = orders.filter((order) => {
    if (filter === 'Active') return order.status !== 'Completed'
    if (filter === 'All') return true
    return order.status === filter
  })

  function handleNotifyReady(order, channel) {
    const msg = buildOrderReadyMessage(order, settings)
    onLogWhatsApp({
      customerId: order.customerId,
      customerName: order.customerName,
      phone: order.customerPhone,
      type: 'Order Ready',
      channel,
      message: msg,
      status: channel === 'wa.me Link' ? 'Opened in WhatsApp' : 'Delivered',
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#2a1c14]">Order Queue & Updates</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Track orders and send 1-tap WhatsApp &ldquo;Ready for Pickup&rdquo; alerts for free.
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#ebe2d5] self-start">
          {['Active', 'Preparing', 'Ready', 'Completed', 'All'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab ? 'bg-[#3b261b] text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#ebe2d5] p-12 text-center text-stone-400">
          <Coffee className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p className="font-semibold text-stone-600">No orders in this view</p>
          <p className="text-xs mt-1">Place a new order on the POS screen to see it here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-[#ebe2d5] p-4 shadow-xs flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-base text-[#2a1c14]">{order.id}</span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                          STATUS_STYLES[order.status] || STATUS_STYLES.Completed
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 mt-1 flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      {timeAgo(order.createdAt)} · {order.orderType}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-base text-[#3b261b]">
                      {formatMoney(order.total, settings.currency)}
                    </div>
                    <div className="text-[11px] text-stone-400">{order.paymentMethod}</div>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="flex items-center justify-between bg-[#faf7f2] rounded-xl px-3 py-2 mb-3 border border-[#efe7dc]">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#2a1c14] truncate">
                      {order.customerName}
                    </div>
                    <div className="text-xs text-stone-500">
                      {order.customerPhone || 'Walk-in Guest'}
                    </div>
                  </div>
                  {order.discountPercent > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                      <Tag className="w-3 h-3" />-{order.discountPercent}%
                    </span>
                  )}
                </div>

                {/* Items */}
                <div className="space-y-1.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs text-stone-700">
                      <span>
                        <strong className="text-[#3b261b]">{item.qty}×</strong> {item.emoji} {item.name}
                      </span>
                      <span className="text-stone-500">
                        {formatMoney(item.price * item.qty, settings.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-[#f0e9df] space-y-2">
                {order.status === 'Preparing' && (
                  <button
                    onClick={() => onUpdateOrderStatus(order.id, 'Ready')}
                    className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark Ready for Pickup
                  </button>
                )}

                {order.status === 'Ready' && (
                  <>
                    {order.customerPhone && (
                      <div className="flex gap-1.5">
                        <a
                          href={buildWaMeUrl(
                            order.customerPhone,
                            buildOrderReadyMessage(order, settings)
                          )}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => handleNotifyReady(order, 'wa.me Link')}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp Ready
                        </a>
                        <button
                          onClick={() => handleNotifyReady(order, 'Simulated Auto')}
                          title="Simulate auto-send for demo"
                          className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Sim
                        </button>
                      </div>
                    )}
                    <button
                      onClick={() => onUpdateOrderStatus(order.id, 'Completed')}
                      className="w-full py-2 rounded-xl bg-[#3b261b] hover:bg-[#281911] text-white text-xs font-bold cursor-pointer"
                    >
                      Complete Order
                    </button>
                  </>
                )}

                {order.status === 'Completed' && (
                  <div className="text-center text-xs text-stone-400 font-medium py-1">
                    Order handed over ✓
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
