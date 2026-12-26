export function formatMoney(amount, currency = '$') {
  const value = Number.isFinite(Number(amount)) ? Number(amount) : 0
  return `${currency}${value.toFixed(2)}`
}

export function normalizePhone(phone) {
  return String(phone || '').replace(/[^\d+]/g, '')
}

export function digitsOnly(phone) {
  return String(phone || '').replace(/\D/g, '')
}

export function getLoyaltyTier(visitCount, tiers) {
  const sorted = [...tiers].sort((a, b) => b.minVisits - a.minVisits)
  return sorted.find((t) => visitCount >= t.minVisits) || tiers[0]
}

export function getNextTier(visitCount, tiers) {
  const sorted = [...tiers].sort((a, b) => a.minVisits - b.minVisits)
  return sorted.find((t) => t.minVisits > visitCount) || null
}

export function buildWaMeUrl(phone, message) {
  const cleanPhone = digitsOnly(phone)
  const encoded = encodeURIComponent(message)
  return `https://wa.me/${cleanPhone}?text=${encoded}`
}

export function buildOrderReceiptMessage(order, settings) {
  const lines = [
    `Hi ${order.customerName || 'Guest'}! ☕ Thank you for visiting ${settings.cafeName}.`,
    `Order: ${order.id} (${order.orderType})`,
    `Items: ${order.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}`,
    `Subtotal: ${formatMoney(order.subtotal, settings.currency)}`,
  ]
  if (order.discountPercent > 0) {
    lines.push(
      `🎉 ${order.loyaltyTierName} Loyalty (${order.discountPercent}% off): -${formatMoney(order.discountAmount, settings.currency)}`
    )
  }
  if (order.taxAmount > 0) {
    lines.push(`Tax: ${formatMoney(order.taxAmount, settings.currency)}`)
  }
  lines.push(`Total Paid (${order.paymentMethod}): ${formatMoney(order.total, settings.currency)}`)
  lines.push(`Status: ${order.status}. We'll notify you as soon as it's ready!`)
  return lines.join('\n')
}

export function buildOrderReadyMessage(order, settings) {
  return `Hi ${order.customerName || 'Guest'}! 🎉 Your order ${order.id} is READY for pickup at the ${settings.cafeName} counter. Enjoy!`
}

export function interpolateTemplate(template, customer, tier, settings) {
  return template
    .replaceAll('{name}', customer.name.split(' ')[0] || customer.name)
    .replaceAll('{full_name}', customer.name)
    .replaceAll('{tier}', tier.name)
    .replaceAll('{discount}', String(tier.discountPercent))
    .replaceAll('{visits}', String(customer.visitCount))
    .replaceAll('{cafe}', settings.cafeName)
}

export function timeAgo(isoString) {
  const diffMs = Date.now() - new Date(isoString).getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export function daysSince(isoString) {
  if (!isoString) return 999
  return Math.floor((Date.now() - new Date(isoString).getTime()) / 86400000)
}

export function exportCustomersToCsv(customers, tiers) {
  const headers = ['Name', 'Phone', 'WhatsApp Opt-In', 'Visits', 'Loyalty Tier', 'Discount %', 'Total Spent', 'Last Visit', 'Notes']
  const rows = customers.map((c) => {
    const tier = getLoyaltyTier(c.visitCount, tiers)
    return [
      c.name,
      c.phone,
      c.whatsappOptIn ? 'Yes' : 'No',
      c.visitCount,
      tier.name,
      tier.discountPercent,
      c.totalSpent.toFixed(2),
      new Date(c.lastVisitAt).toLocaleDateString(),
      (c.notes || '').replaceAll('"', '""'),
    ]
      .map((val) => `"${val}"`)
      .join(',')
  })
  const csv = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `brewloop-customers-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
