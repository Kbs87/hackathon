'use client';

import React, { useState } from 'react';
import { 
  Store, 
  Plus, 
  Package, 
  CheckCircle2, 
  Clock, 
  Coins, 
  ShieldCheck, 
  TrendingUp, 
  Warehouse, 
  Truck, 
  Lock, 
  Edit3, 
  Trash2,
  X,
  Building2,
  AlertCircle
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ProductCategory, ProductItem } from '@/lib/types';
import { formatETB } from '@/lib/utils';

export default function SupplierDashboardPage() {
  const { 
    products, 
    orders, 
    activeOrder, 
    currentUser, 
    addNewProduct, 
    updateProduct 
  } = useBuildLinkStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductAmharic, setNewProductAmharic] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('CEMENT');
  const [newSpec, setNewSpec] = useState('');
  const [newUom, setNewUom] = useState('Quintal (50kg Bag)');
  const [newPrice, setNewPrice] = useState<number>(1180);
  const [newDelalaPrice, setNewDelalaPrice] = useState<number>(1350);
  const [newMinOrder, setNewMinOrder] = useState<number>(50);
  const [newStock, setNewStock] = useState<number>(2000);
  const [newOrigin, setNewOrigin] = useState('Gotera Depot');

  const supplierOrders = orders; // Current supplier's active orders
  const totalSettledEarnings = supplierOrders
    .filter((o) => o.status === 'DELIVERED_AND_VERIFIED' || o.status === 'COMPLETED')
    .reduce((sum, o) => sum + o.breakdown.supplierPayout, 0);

  const totalEscrowLockedEarnings = supplierOrders
    .filter((o) => o.status !== 'DELIVERED_AND_VERIFIED' && o.status !== 'COMPLETED')
    .reduce((sum, o) => sum + o.breakdown.supplierPayout, 0);

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName || !newPrice) return;

    addNewProduct({
      name: newProductName,
      amharicName: newProductAmharic || undefined,
      category: newCategory,
      gradeOrSpec: newSpec || 'Standard Construction Grade',
      unitOfMeasure: newUom,
      pricePerUnit: Number(newPrice),
      delalaAvgPrice: Number(newDelalaPrice || newPrice * 1.15),
      minOrderQty: Number(newMinOrder || 1),
      inStockQty: Number(newStock || 1000),
      originLocation: newOrigin || 'Central Depot, Addis Ababa'
    });

    setIsAddModalOpen(false);
    setNewProductName('');
    setNewProductAmharic('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header Profile Strip */}
      <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-extrabold text-2xl shadow-lg">
            <Store className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">
                {currentUser.companyName || 'Dangote & National Cement Central Depot'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-escrow-500/20 text-escrow-400 border border-escrow-500/40">
                VERIFIED SUPPLIER
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Depot Location: Gotera Sub-City Wholesale Center &bull; Lead Contact: {currentUser.name} ({currentUser.phone})
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Material to Catalog</span>
        </button>
      </div>

      {/* Supplier Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Locked in Escrow</span>
            <Lock className="w-4 h-4 text-safety-400" />
          </div>
          <div className="text-2xl font-black text-safety-400 font-mono">
            {formatETB(totalEscrowLockedEarnings || activeOrder.breakdown.supplierPayout)}
          </div>
          <p className="text-[11px] text-slate-500">Guaranteed upon 4-digit site OTP verification</p>
        </div>

        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Settled Escrow Payouts</span>
            <CheckCircle2 className="w-4 h-4 text-escrow-400" />
          </div>
          <div className="text-2xl font-black text-escrow-400 font-mono">
            {formatETB(totalSettledEarnings || 248000)}
          </div>
          <p className="text-[11px] text-slate-500">Net 95% transferred to Telebirr/Bank</p>
        </div>

        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Active Catalog Items</span>
            <Package className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {products.length} Materials
          </div>
          <p className="text-[11px] text-slate-500">Direct factory pricing with stock tiers</p>
        </div>

        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Dispatched Orders</span>
            <Truck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">
            {supplierOrders.length} Dispatches
          </div>
          <p className="text-[11px] text-slate-500">Addis Ababa site delivery corridors</p>
        </div>

      </div>

      {/* Main Content Split: Order Dispatch Queue & Active Catalog Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left: Orders & Escrow Payout Ledger */}
        <div className="lg:col-span-6 space-y-6">
          
          <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Clock className="w-4 h-4 text-blue-400" />
                <span>Active Orders & Escrow Release Queue</span>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {supplierOrders.length} Orders
              </span>
            </div>

            <div className="space-y-3">
              {supplierOrders.map((order) => {
                const isPaid = order.status === 'DELIVERED_AND_VERIFIED';

                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl bg-charcoal-950 border border-slate-800 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-white text-sm">
                          {order.orderNumber}
                        </span>
                        <div className="text-slate-400 text-[11px]">
                          Buyer: {order.buyer.companyName || order.buyer.name}
                        </div>
                      </div>

                      <span className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-bold ${
                        isPaid
                          ? 'bg-escrow-500/10 text-escrow-400 border border-escrow-500/30'
                          : 'bg-safety-500/10 text-safety-400 border border-safety-500/30'
                      }`}>
                        {isPaid ? 'PAID OUT (95%)' : 'ESCROW LOCKED'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80 space-y-1 font-mono">
                      <div className="flex justify-between text-slate-300">
                        <span>Material Base Value:</span>
                        <span>{formatETB(order.breakdown.materialCost)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400 text-[11px]">
                        <span>BuildLink 5% Platform Fee:</span>
                        <span>-{formatETB(order.breakdown.supplierFee)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-white text-xs border-t border-slate-800 pt-1">
                        <span>Net Supplier Payout (95%):</span>
                        <span className="text-blue-400">{formatETB(order.breakdown.supplierPayout)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Destination: {order.deliverySiteAddress}</span>
                      <span className="text-slate-300 font-mono">
                        Truck: {order.truck?.plateNumber || 'Assigned'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right: Product Catalog & Stock Modifiers */}
        <div className="lg:col-span-6 space-y-6">
          
          <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Package className="w-4 h-4 text-safety-400" />
                <span>Live Material Catalog & Inventory Control</span>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {products.length} Products
              </span>
            </div>

            <div className="space-y-3">
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="p-4 rounded-2xl bg-charcoal-950 border border-slate-800 text-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-white text-sm">{prod.name}</div>
                      {prod.amharicName && (
                        <div className="text-[11px] text-slate-400">{prod.amharicName}</div>
                      )}
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{prod.gradeOrSpec}</div>
                    </div>

                    <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                      {prod.category}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase">Direct Price</span>
                      <div className="font-mono font-bold text-white text-sm">
                        {formatETB(prod.pricePerUnit)} <span className="text-xs font-normal text-slate-400">/ {prod.unitOfMeasure}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase">In-Stock Inventory</span>
                      <div className="font-mono font-bold text-emerald-400 text-sm">
                        {prod.inStockQty.toLocaleString()} units
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* Add New Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-charcoal-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative text-slate-100 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Store className="w-5 h-5 text-blue-400" />
                Add New Construction Material
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-bold block mb-1">Product Title (English):</label>
                <input
                  type="text"
                  required
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="e.g. National 42.5N Ordinary Portland Cement"
                  className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Amharic Name (የአማርኛ ስም):</label>
                <input
                  type="text"
                  value={newProductAmharic}
                  onChange={(e) => setNewProductAmharic(e.target.value)}
                  placeholder="e.g. ናሽናል 42.5N ሲሚንቶ"
                  className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Category:</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="CEMENT">Cement (ሲሚንቶ)</option>
                    <option value="SAND">Sand (አሸዋ)</option>
                    <option value="STEEL_REBAR">Steel Rebar (ባለጥርስ ብረት)</option>
                    <option value="BLOCKS">Blockets (ብሎኬት)</option>
                    <option value="AGGREGATE">Aggregates (ኮረት)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Unit of Measure:</label>
                  <input
                    type="text"
                    value={newUom}
                    onChange={(e) => setNewUom(e.target.value)}
                    placeholder="Quintal, m³, Ton, Piece"
                    className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Direct Price (ETB):</label>
                  <input
                    type="number"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Market Delala Price (ETB):</label>
                  <input
                    type="number"
                    value={newDelalaPrice}
                    onChange={(e) => setNewDelalaPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">In-Stock Inventory:</label>
                  <input
                    type="number"
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Depot Origin Location:</label>
                  <input
                    type="text"
                    value={newOrigin}
                    onChange={(e) => setNewOrigin(e.target.value)}
                    placeholder="e.g. Gotera Central Depot"
                    className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs shadow-lg shadow-blue-500/20 transition-all mt-4"
              >
                Publish to BuildLink Marketplace
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
