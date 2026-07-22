import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import { Plus, PackageSearch, Printer, X } from 'lucide-react';
import Barcode from 'react-barcode';

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string | null;
  basePrice: string;
  taxRate: string;
  reorderPoint: number | null;
}

export function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [printProduct, setPrintProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    basePrice: '',
    taxRate: '0',
    reorderPoint: '10',
  });

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await apiFetch('/api/products');
      setProducts(data);
    } catch (e) {
      console.error('Failed to load products', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newProduct = await apiFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          basePrice: Number(formData.basePrice),
          taxRate: Number(formData.taxRate),
          reorderPoint: Number(formData.reorderPoint)
        }),
      });
      setProducts([...products, newProduct]);
      setShowForm(false);
      setFormData({ name: '', sku: '', category: '', basePrice: '', taxRate: '0', reorderPoint: '10' });
    } catch (e) {
      console.error('Failed to create product', e);
      alert('Failed to create product');
    }
  };

  if (loading) return <div className="p-8 flex justify-center text-gray-500">Loading products...</div>;

  return (
    <>
      <div className={`p-8 ${printProduct ? 'print:hidden' : ''}`}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Products</h1>
            <p className="text-gray-500">Manage your product catalog and barcodes</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>

        {showForm && (
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Create New Product</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">SKU (Barcode)</label>
                <input
                  required
                  type="text"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  placeholder="e.g. TSH-XL-BLK"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Base Price</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.basePrice}
                  onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tax Rate (%)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.taxRate}
                  onChange={(e) => setFormData({ ...formData, taxRate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reorder Point</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={formData.reorderPoint}
                  onChange={(e) => setFormData({ ...formData, reorderPoint: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="md:col-span-2 flex gap-3 mt-2">
                <button type="submit" className="bg-gray-900 text-white px-4 py-2 rounded-md hover:bg-gray-800">
                  Save Product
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    No products found. Create one to get started.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{product.sku}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center gap-2">
                        <PackageSearch className="w-4 h-4 text-gray-400" />
                        {product.name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{product.category || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${product.basePrice}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button 
                        onClick={() => setPrintProduct(product)}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        <Printer className="w-4 h-4" />
                        Print Barcode
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {printProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print:bg-white print:p-0 print:block">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden print:shadow-none print:w-full print:h-full">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 print:hidden">
              <h3 className="font-semibold text-gray-900">Print Barcode</h3>
              <button 
                onClick={() => setPrintProduct(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 flex flex-col items-center justify-center bg-white">
              <div className="border-2 border-dashed border-gray-200 p-8 rounded-xl print:border-none print:p-0 text-center flex flex-col items-center">
                <Barcode 
                  value={printProduct.sku} 
                  width={2} 
                  height={60} 
                  fontSize={14} 
                  displayValue={true} 
                />
                <p className="mt-2 text-sm font-medium text-gray-900">{printProduct.name}</p>
                <p className="text-xs text-gray-500">${printProduct.basePrice}</p>
              </div>
              <p className="mt-6 text-sm text-gray-500 print:hidden text-center">
                You can print this label and stick it to your products.
              </p>
            </div>

            <div className="p-4 bg-gray-50 flex justify-end gap-3 print:hidden">
              <button 
                onClick={() => setPrintProduct(null)} 
                className="px-4 py-2 text-gray-600 hover:text-gray-900 bg-white border border-gray-300 rounded-md"
              >
                Cancel
              </button>
              <button 
                onClick={() => window.print()} 
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                <Printer className="w-4 h-4" />
                Print Now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
