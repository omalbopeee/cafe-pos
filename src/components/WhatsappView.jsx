import { useMemo, useState } from 'react'
import {
  MessageCircle,
  Send,
  Users,
  Sparkles,
  CheckCheck,
  ExternalLink,
  Clock,
} from 'lucide-react'
import { PROMO_TEMPLATES } from '../data/seedData'
import {
  getLoyaltyTier,
  daysSince,
  interpolateTemplate,
  buildWaMeUrl,
  timeAgo,
} from '../utils/helpers'

const SEGMENTS = [
  { id: 'opted_in', label: 'All Opted-In Customers' },
  { id: 'vip_plus', label: 'VIP & Legend Members (10%+)' },
  { id: 'regulars', label: 'All Repeat Customers (2+ visits)' },
  { id: 'inactive', label: 'Inactive 14+ Days (Win-back)' },
]

export default function WhatsappView({
  customers,
  tiers,
  settings,
  logs,
  onLogWhatsApp,
}) {
  const [segment, setSegment] = useState('opted_in')
  const [messageText, setMessageText] = useState(PROMO_TEMPLATES[0].text)
  const [campaignNotice, setCampaignNotice] = useState('')

  const audience = useMemo(() => {
    return customers.filter((c) => {
      if (!c.whatsappOptIn) return false
      const tier = getLoyaltyTier(c.visitCount, tiers)
      if (segment === 'vip_plus') return tier.discountPercent >= 10
      if (segment === 'regulars') return c.visitCount >= 2
      if (segment === 'inactive') return daysSince(c.lastVisitAt) >= 14
      return true
    })
  }, [customers, segment, tiers])

  const previewCustomer = audience[0] || customers[0]
  const previewTier = previewCustomer ? getLoyaltyTier(previewCustomer.visitCount, tiers) : tiers[0]
  const previewMessage = previewCustomer
    ? interpolateTemplate(messageText, previewCustomer, previewTier, settings)
    : messageText

  function applyTemplate(tpl) {
    setSegment(tpl.segment)
    setMessageText(tpl.text)
  }

  function handleSimulateBroadcast() {
    if (audience.length === 0) return
    audience.forEach((cust) => {
      const tier = getLoyaltyTier(cust.visitCount, tiers)
      onLogWhatsApp({
        customerId: cust.id,
        customerName: cust.name,
        phone: cust.phone,
        type: 'Promo Offer',
        channel: 'Simulated Broadcast',
        message: interpolateTemplate(messageText, cust, tier, settings),
        status: 'Delivered',
      })
    })
    setCampaignNotice(`Simulated WhatsApp broadcast logged for ${audience.length} customer(s)!`)
    setTimeout(() => setCampaignNotice(''), 4000)
  }

  function handleIndividualSend(cust) {
    const tier = getLoyaltyTier(cust.visitCount, tiers)
    onLogWhatsApp({
      customerId: cust.id,
      customerName: cust.name,
      phone: cust.phone,
      type: 'Promo Offer',
      channel: 'wa.me Link',
      message: interpolateTemplate(messageText, cust, tier, settings),
      status: 'Opened in WhatsApp',
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-[#2a1c14]">WhatsApp Offers & Message Log</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Send free click-to-chat promos (<code className="bg-stone-200/70 px-1 rounded">wa.me</code>) today — no paid API keys required. Upgrade to Meta Cloud API later for automatic bulk sending.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* Composer */}
        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-[#ebe2d5] p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap gap-2">
              {PROMO_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => applyTemplate(tpl)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#f4eee5] hover:bg-amber-100 text-[#3b261b] transition-colors cursor-pointer"
                >
                  {tpl.title}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1.5">
                Target Customer Segment
              </label>
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] bg-[#faf7f2] text-sm font-medium"
              >
                {SEGMENTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <div className="mt-2 text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                {audience.length} opted-in customer{audience.length === 1 ? '' : 's'} matched
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-stone-600">Offer Message</label>
                <span className="text-[11px] text-stone-400">
                  Tags: {'{name}'} {'{tier}'} {'{discount}'} {'{cafe}'}
                </span>
              </div>
              <textarea
                rows={4}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-[#dfd5c7] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>

            {campaignNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                {campaignNotice}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={handleSimulateBroadcast}
                disabled={audience.length === 0}
                className="flex-1 py-3 px-4 rounded-xl bg-[#3b261b] hover:bg-[#281911] disabled:bg-stone-300 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Simulate Auto-Broadcast ({audience.length})
              </button>
            </div>
          </div>

          {/* Matched Recipients for Free 1-Click Sending */}
          <div className="bg-white rounded-2xl border border-[#ebe2d5] p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#2a1c14] mb-3">
              Free 1-Click Send List (`wa.me`)
            </h3>
            {audience.length === 0 ? (
              <p className="text-xs text-stone-400">No opted-in customers match this segment.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {audience.map((cust) => {
                  const tier = getLoyaltyTier(cust.visitCount, tiers)
                  const personalized = interpolateTemplate(messageText, cust, tier, settings)
                  return (
                    <div
                      key={cust.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#faf7f2] border border-[#efe7dc]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#2a1c14] truncate">{cust.name}</div>
                        <div className="text-xs text-stone-500">
                          {cust.phone} · {tier.name} ({tier.discountPercent}%)
                        </div>
                      </div>
                      <a
                        href={buildWaMeUrl(cust.phone, personalized)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleIndividualSend(cust)}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5a] text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        Send
                        <ExternalLink className="w-3 h-3 opacity-80" />
                      </a>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Phone Preview */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-[#e5ddd5] rounded-3xl border-[6px] border-[#2a1c14] overflow-hidden shadow-lg max-w-sm mx-auto w-full">
            <div className="bg-[#075e54] text-white px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-100 text-[#3b261b] font-extrabold text-sm flex items-center justify-center">
                ☕
              </div>
              <div>
                <div className="font-bold text-sm leading-tight">{settings.cafeName}</div>
                <div className="text-[11px] text-emerald-100">Business Account · Preview</div>
              </div>
            </div>
            <div className="p-4 min-h-[220px] flex flex-col justify-end">
              <div className="bg-[#dcf8c6] text-[#111b21] rounded-2xl rounded-tr-sm px-3.5 py-2.5 shadow-xs text-[13px] leading-relaxed whitespace-pre-wrap">
                {previewMessage}
                <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-stone-500">
                  <span>Now</span>
                  <CheckCheck className="w-3.5 h-3.5 text-sky-500" />
                </div>
              </div>
              {previewCustomer && (
                <div className="text-center text-[10px] text-stone-600 mt-3 bg-white/70 rounded-full py-1 px-3 mx-auto">
                  Previewing for {previewCustomer.name}
                </div>
              )}
            </div>
          </div>

          {/* Delivery Log */}
          <div className="bg-white rounded-2xl border border-[#ebe2d5] p-4 shadow-xs">
            <h3 className="text-sm font-bold text-[#2a1c14] mb-3 flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              Recent WhatsApp Log ({logs.length})
            </h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {logs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-[#faf7f2] border border-[#efe7dc]">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#2a1c14]">{log.customerName}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {log.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 line-clamp-2">{log.message}</p>
                  <div className="flex items-center justify-between text-[10px] text-stone-400 mt-1.5">
                    <span>{log.channel} · {log.status}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" /> {timeAgo(log.sentAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
