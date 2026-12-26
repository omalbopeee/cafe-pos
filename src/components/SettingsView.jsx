import { useState } from 'react'
import { RotateCcw, Plus, Award, Store } from 'lucide-react'
import { MENU_CATEGORIES } from '../data/seedData'

export default function SettingsView({
  settings,
  tiers,
  onUpdateSettings,
  onUpdateTier,
  onAddMenuItem,
  onResetDemo,
}) {
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Hot Coffee',
    price: '',
    emoji: '☕',
  })

  function handleAddMenu(e) {
    e.preventDefault()
    const price = parseFloat(newItem.price)
    if (!newItem.name.trim() || !Number.isFinite(price) || price <= 0) return
    onAddMenuItem({
      name: newItem.name.trim(),
      category: newItem.category,
      price,
      emoji: newItem.emoji || '☕',
    })
    setNewItem({ name: '', category: 'Hot Coffee', price: '', emoji: '☕' })
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#2a1c14]">Café Settings & Loyalty Rules</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Customize the demo live for your customer — all changes save instantly in browser storage.
          </p>
        </div>
        <button
          onClick={onResetDemo}
          className="px-3.5 py-2 rounded-xl bg-white border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo Data
        </button>
      </div>

      {/* Store Settings */}
      <div className="bg-white rounded-2xl border border-[#ebe2d5] p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#2a1c14] flex items-center gap-2">
          <Store className="w-4 h-4 text-amber-700" />
          Café Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Café Name</label>
            <input
              type="text"
              value={settings.cafeName}
              onChange={(e) => onUpdateSettings({ cafeName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Currency Symbol</label>
            <div className="flex gap-1.5">
              {['$', '₹', 'Rs.', '€', '£'].map((sym) => (
                <button
                  key={sym}
                  onClick={() => onUpdateSettings({ currency: sym })}
                  className={`flex-1 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    settings.currency === sym
                      ? 'bg-[#3b261b] text-white border-[#3b261b]'
                      : 'bg-[#faf7f2] text-stone-700 border-[#dfd5c7]'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Default Country Code (WhatsApp)</label>
            <input
              type="text"
              value={settings.whatsappCountryCode}
              onChange={(e) => onUpdateSettings({ whatsappCountryCode: e.target.value })}
              placeholder="+1 or +91 or +94"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Tax %</label>
            <input
              type="number"
              min="0"
              max="30"
              step="0.5"
              value={settings.taxPercent}
              onChange={(e) => onUpdateSettings({ taxPercent: Number(e.target.value) || 0 })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfd5c7] text-sm"
            />
          </div>
        </div>
        <label className="flex items-center gap-2.5 pt-2 text-xs text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.autoDiscountEnabled}
            onChange={(e) => onUpdateSettings({ autoDiscountEnabled: e.target.checked })}
            className="accent-emerald-600 w-4 h-4"
          />
          Automatically apply loyalty % discount when a repeat customer is selected in POS
        </label>
      </div>

      {/* Loyalty Tiers */}
      <div className="bg-white rounded-2xl border border-[#ebe2d5] p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#2a1c14] flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-700" />
          Loyalty Discount Tiers (Editable)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tiers.map((tier) => (
            <div key={tier.id} className={`p-4 rounded-xl border ${tier.badgeBg} ${tier.border} space-y-2.5`}>
              <div className={`text-xs font-extrabold uppercase ${tier.badgeText}`}>{tier.name}</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">Min Visits</label>
                  <input
                    type="number"
                    min="0"
                    value={tier.minVisits}
                    onChange={(e) =>
                      onUpdateTier(tier.id, { minVisits: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-black/10 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={tier.discountPercent}
                    onChange={(e) =>
                      onUpdateTier(tier.id, {
                        discountPercent: Math.min(50, Math.max(0, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-black/10 text-sm font-bold text-emerald-700"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Menu Item */}
      <div className="bg-white rounded-2xl border border-[#ebe2d5] p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#2a1c14] flex items-center gap-2">
          <Plus className="w-4 h-4 text-amber-700" />
          Add Quick Menu Item
        </h3>
        <form onSubmit={handleAddMenu} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-stone-500 mb-1">Emoji</label>
            <input
              type="text"
              value={newItem.emoji}
              onChange={(e) => setNewItem({ ...newItem, emoji: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#dfd5c7] text-center text-base"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-stone-500 mb-1">Item Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Vanilla Latte"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#dfd5c7] text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-stone-500 mb-1">Category</label>
            <select
              value={newItem.category}
              onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#dfd5c7] text-sm bg-white"
            >
              {MENU_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-stone-500 mb-1">Price</label>
            <input
              type="number"
              required
              min="0.1"
              step="0.01"
              placeholder="4.95"
              value={newItem.price}
              onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#dfd5c7] text-sm"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#3b261b] hover:bg-[#281911] text-white text-xs font-bold cursor-pointer h-[38px]"
            >
              Add
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
