'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  ShoppingCart, 
  Search, 
  Filter, 
  TrendingDown, 
  ShieldCheck, 
  Truck, 
  Check, 
  Plus, 
  Minus, 
  MapPin, 
  Layers, 
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ProductCategory, ProductItem } from '@/lib/types';
import { formatETB } from '@/lib/utils';

export default function BuyerMarketplacePage() {
  const { products, cart, addToCart, removeFromCart, updateCartQuantity } = useBuildLinkStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [addedItemNotify, setAddedItemNotify] = useState<string | null>(null);

  const categories: { id: string; label: string; amharic: string; icon: string }[] = [
    { id: 'ALL', label: 'All Materials', amharic: 'ሁሉም ግብዓቶች', icon: '🏗️' },
    { id: 'CEMENT', label: 'Cement', amharic: 'ሲሚንቶ', icon: '🧱' },
    { id: 'SAND', label: 'River & Red Sand', amharic: 'አሸዋ', icon: '🏖️' },
    { id: 'STEEL_REBAR', label: 'Reinforced Steel', amharic: 'ባለጥርስ ብረት', icon: '🔩' },
    { id: 'BLOCKS', label: 'Concrete Blockets', amharic: 'ብሎኬት', icon: '◽' },
    { id: 'AGGREGATE', label: 'Basalt Aggregates', amharic: 'ኮረት ድንጋይ', icon: '🪨' },
  ];

  const filteredProducts = products.filter((p) => {
    const matchCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.amharicName && p.amharicName.includes(searchQuery)) ||
      p.originLocation.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const getItemCartQty = (productId: string) => {
    const item = cart.find((i) => i.product.id === productId);
    return item ? item.quantity : 0;
  };

  const handleAdd = (product: ProductItem) => {
    addToCart(product, product.minOrderQty || 1);
    setAddedItemNotify(product.id);
    setTimeout(() => setAddedItemNotify(null), 2000);
  };

  const cartTotalAmount = cart.reduce((sum, i) => sum + i.product.pricePerUnit * i.quantity, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Hero Banner: Transparent Direct Sourcing */}
      <div className="bg-gradient-to-br from-charcoal-900 via-charcoal-950 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-12 -bottom-12 w-96 h-96 bg-safety-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-3xl relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-safety-500/10 border border-safety-500/30 text-safety-400 text-xs font-mono font-bold">
            <TrendingDown className="w-3.5 h-3.5" />
            DIRECT FACTORY DEPOT PRICING &bull; NO DELALA (ደላላ) MARKUPS
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
            Addis Ababa Construction Material Sourcing
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Order certified cement, sand, rebar, and blockets directly from registered depots. Combine with nearby Isuzu freight trucks and daily offloading crews in one unified escrow checkout.
          </p>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <span className="text-[10px] uppercase font-mono text-slate-400">Avg Delala Savings</span>
            <div className="text-lg font-black text-emerald-400">14% - 22%</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <span className="text-[10px] uppercase font-mono text-slate-400">Escrow Security</span>
            <div className="text-lg font-black text-safety-400">20% Locked Deposit</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <span className="text-[10px] uppercase font-mono text-slate-400">Virtual Tara Fleet</span>
            <div className="text-lg font-black text-blue-400">Isuzu NPR & FSR</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <span className="text-[10px] uppercase font-mono text-slate-400">Verification</span>
            <div className="text-lg font-black text-amber-400">4-Digit Site OTP</div>
          </div>
        </div>
      </div>

      {/* Category Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 border ${
                selectedCategory === cat.id
                  ? 'bg-safety-500 text-charcoal-950 border-safety-400 shadow-lg shadow-safety-500/20'
                  : 'bg-charcoal-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
              <span className="text-[10px] opacity-75 hidden sm:inline">({cat.amharic})</span>
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search cement, 16mm rebar, Mojo sand..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-charcoal-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-safety-500"
          />
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product) => {
          const cartQty = getItemCartQty(product.id);
          const savingsPerUnit = product.delalaAvgPrice - product.pricePerUnit;
          const savingsPercent = Math.round((savingsPerUnit / product.delalaAvgPrice) * 100);

          return (
            <div
              key={product.id}
              className="bg-charcoal-900 border border-slate-800 hover:border-slate-700 rounded-3xl p-5 shadow-xl transition-all flex flex-col justify-between group relative overflow-hidden"
            >
              {/* Top Savings Badge */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                  {product.category.replace('_', ' ')}
                </span>
                
                <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <TrendingDown className="w-3 h-3" />
                  Save {savingsPercent}% vs Middleman
                </span>
              </div>

              {/* Product Info */}
              <div className="space-y-2">
                <h3 className="font-extrabold text-base text-white group-hover:text-safety-400 transition-colors leading-snug">
                  {product.name}
                </h3>
                
                {product.amharicName && (
                  <p className="text-xs text-slate-400 font-medium">{product.amharicName}</p>
                )}

                <p className="text-xs text-slate-400 bg-charcoal-950 p-2.5 rounded-xl border border-slate-800/80 font-mono">
                  {product.gradeOrSpec}
                </p>

                {/* Origin Depot */}
                <div className="flex items-center gap-1.5 text-xs text-slate-400 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{product.originLocation}</span>
                </div>
              </div>

              {/* Price Comparison Card */}
              <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400 block">Direct BuildLink Price</span>
                    <div className="text-xl font-black text-white font-mono">
                      {formatETB(product.pricePerUnit)}{' '}
                      <span className="text-xs font-normal text-slate-400">/ {product.unitOfMeasure}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-mono uppercase text-slate-500 block">Market Delala Price</span>
                    <span className="text-xs font-mono text-slate-400 line-through">
                      {formatETB(product.delalaAvgPrice)}
                    </span>
                  </div>
                </div>

                {/* Stock & Minimum Order info */}
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Min Order: {product.minOrderQty} {product.unitOfMeasure}</span>
                  <span className="text-emerald-400 font-medium">In Stock: {product.inStockQty.toLocaleString()} units</span>
                </div>

                {/* Cart Action Buttons */}
                {cartQty === 0 ? (
                  <button
                    onClick={() => handleAdd(product)}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-safety-500 text-slate-200 hover:text-charcoal-950 font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 hover:border-safety-400 transition-all shadow-md"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add {product.minOrderQty} {product.unitOfMeasure} to Order</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between bg-slate-800 border border-slate-700 rounded-xl p-1.5">
                    <button
                      onClick={() => updateCartQuantity(product.id, cartQty - (product.minOrderQty || 1))}
                      className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="text-center font-mono text-xs font-bold text-safety-400">
                      {cartQty} {product.unitOfMeasure}
                    </div>
                    <button
                      onClick={() => updateCartQuantity(product.id, cartQty + (product.minOrderQty || 1))}
                      className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Checkout Drawer on Mobile & Sticky Footer when Cart has items */}
      {cart.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 max-w-3xl mx-auto z-40 bg-charcoal-900/95 backdrop-blur-md border border-safety-500/50 rounded-3xl p-4 shadow-2xl flex items-center justify-between gap-4 animate-in slide-in-from-bottom-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-safety-500 text-charcoal-950 flex items-center justify-center font-extrabold shadow-lg">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {cart.length} item{cart.length > 1 ? 's' : ''} in cart &bull; Direct Depot Pricing
              </div>
              <div className="text-lg font-black text-white font-mono">
                {formatETB(cartTotalAmount)}
              </div>
            </div>
          </div>

          <Link
            href="/buyer/checkout"
            className="py-2.5 px-5 rounded-2xl bg-gradient-to-r from-safety-500 to-amber-600 hover:from-safety-600 hover:to-amber-700 text-charcoal-950 font-black text-xs flex items-center gap-2 shadow-xl shadow-safety-500/20 transition-all hover:scale-105"
          >
            <span>Proceed to Isuzu & Labor Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

    </div>
  );
}
