import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import { Package, Plus, Camera } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { BarcodeScanner } from '../components/BarcodeScanner.tsx';

interface InventoryItem {
  id: number;
  productId: number;
  shopId: number;
  quantity: number;
  batchNumber: string | null;
  expiryDate: string | null;
}

interface Product {
  id: number;
  name: string;
  sku: string;
}

interface Shop {
  id: number;
  name: string;
}

export function Inventory() {
  const { dbUser } = useAuth();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanSku, setScanSku] = useState('');
  const [formData, setFormData] = useState({
    productId: '',
    shopId: '',
    quantity: '',
    batchNumber: '',
    expiryDate: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [invData, prodData, shopData] = await Promise.all([
        apiFetch('/api/inventory'),
        apiFetch('/api/products'),
        apiFetch('/api/shops'),
      ]);
      setInventory(invData);
      setProducts(prodData);
      setShops(shopData);
      
      // Auto-set shop if user has a designated shop or there's only 1 shop
      if (dbUser?.shopId) {
        setFormData(prev => ({ ...prev, shopId: String(dbUser.shopId) }));
      } else if (shopData.length === 1) {
        setFormData(prev => ({ ...prev, shopId: String(shopData[0].id) }));
      }
    } catch (e) {
      console.error('Failed to load data', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.shopId) {
      alert("Please select a shop first. If you don't have any shops, please create one.");
      return;
    }
    if (!formData.productId) {
      alert("Please select a product.");
      return;
    }
    try {
      await apiFetch('/api/inventory', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      setShowForm(false);
      setFormData(prev => ({ 
        ...prev,
        productId: '', 
        quantity: '', 
        batchNumber: '', 
        expiryDate: '' 
      })); // Keep the shopId intact
      loadData();
    } catch (e) {
      console.error('Failed to add stock', e);
      alert('Failed to add stock');
    }
  };

  const handleScan = async (e?: React.FormEvent, sku?: string) => {
    if (e) e.preventDefault();
    const barcode = sku || scanSku;
    if (!barcode) return;

    let product = products.find(p => p.sku.toLowerCase() === barcode.toLowerCase());
    if (!product) {
      product = products.find(p => p.name.toLowerCase() === barcode.toLowerCase());
    }

    if (product) {
      setFormData(prev => ({ ...prev, productId: String(product.id), quantity: '1' }));
      setShowForm(true);
      setShowScanner(false);
      setScanSku('');
    } else {
      const matches = products.filter(p => 
        p.name.toLowerCase().includes(barcode.toLowerCase()) || 
        p.sku.toLowerCase().includes(barcode.toLowerCase())
      );
      if (matches.length === 1) {
        setFormData(prev => ({ ...prev, productId: String(matches[0].id), quantity: '1' }));
        setShowForm(true);
        setShowScanner(false);
        setScanSku('');
      } else {
        alert(`Product "${barcode}" not found. Please create it in the Products page first.`);
        setShowScanner(false);
        setScanSku('');
      }
    }
  };

  const getProductName = (id: number) => products.find(p => p.id === id)?.name || id;
  const getShopName = (id: number) => shops.find(s => s.id === id)?.name || id;

  const shouldShowShopSelect = !dbUser?.shopId && shops.length > 1;

  if (loading) return <div className="p-8 flex justify-center text-gray-500">Loading inventory...</div>;

  return (
    <div className="p-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="text-gray-500">Manage your product stock</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4 w-full lg:w-auto">
          <form onSubmit={handleScan} className="flex items-center gap-2 flex-1 sm:flex-none">
            <input
              type="text"
              autoFocus
              placeholder="Scan Barcode (SKU)..."
              value={scanSku}
              onChange={(e) => setScanSku(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-full sm:w-64 min-w-0"
            />
            <button type="submit" className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 transition-colors border border-gray-300 shrink-0">
              Find
            </button>
          </form>
          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={() => setShowScanner(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors"
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
            <button 
              onClick={() => setShowForm(!showForm)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Manual Add
            </button>
          </div>
        </div>
      </div>

      {showScanner && (
        <BarcodeScanner 
          onScan={(sku) => handleScan(undefined, sku)} 
          onClose={() => setShowScanner(false)} 
        />
      )}

      {showForm && (
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Add Stock</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
              <select
                required
                value={formData.productId}
                onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Select Product</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            {shouldShowShopSelect && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shop</label>
                <select
                  required
                  value={formData.shopId}
                  onChange={(e) => setFormData({ ...formData, shopId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Select Shop</option>
                  {shops.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
              <input
                required
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number (Optional)</label>
              <input
                type="text"
                value={formData.batchNumber}
                onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date (Optional)</label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="md:col-span-2 flex gap-3 mt-2">
              <button type="submit" className="bg-gray-900 text-white px-4 py-2 rounded-md hover:bg-gray-800">
                Save Stock
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-600 hover:text-gray-900 bg-gray-100 rounded-md">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shop</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {inventory.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                  No inventory items found.
                </td>
              </tr>
            ) : (
              inventory.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{getProductName(item.productId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{getShopName(item.shopId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.batchNumber || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.expiryDate || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
