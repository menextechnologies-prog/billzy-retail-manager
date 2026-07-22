import fs from 'fs';

const posCode = `
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import { Search, ShoppingCart, Trash2, Camera, Plus, Check, Printer, Share2, X, Wallet, CreditCard } from 'lucide-react';
import { BarcodeScanner } from '../components/BarcodeScanner.tsx';
import { useNavigate } from 'react-router-dom';

interface Product {
  id: number;
  name: string;
  sku: string;
  basePrice: string;
  taxRate: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export function POS() {
  const { dbUser } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showScanner, setShowScanner] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  
  const [scanSku, setScanSku] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [shopId, setShopId] = useState<string>('');
  const [shops, setShops] = useState<any[]>([]);
  const [processing, setProcessing] = useState(false);

  // Checkout Modal States
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');

  // Success Modal States
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [prodData, shopData, custData] = await Promise.all([
        apiFetch('/api/products'),
        apiFetch('/api/shops'),
        apiFetch('/api/customers'),
      ]);
      setProducts(prodData);
      setShops(shopData);
      setCustomers(custData);
      
      if (dbUser?.shopId) {
        setShopId(String(dbUser.shopId));
      } else if (shopData.length === 1) {
        setShopId(String(shopData[0].id));
      }
    } catch (e) {
      console.error('Failed to load data', e);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = (e?: React.FormEvent, sku?: string) => {
    if (e) e.preventDefault();
    const targetSku = sku || scanSku;
    if (!targetSku) return;

    const product = products.find(p => p.sku === targetSku);
    if (product) {
      addToCart(product);
      setScanSku('');
    } else {
      alert('Product not found');
    }
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    setCart(prev => prev.map(item => 
      item.product.id === productId ? { ...item, quantity: newQuantity } : item
    ));
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const getSubtotal = () => {
    return cart.reduce((total, item) => total + (Number(item.product.basePrice) * item.quantity), 0);
  };

  const getTaxTotal = () => {
    return cart.reduce((total, item) => {
      const price = Number(item.product.basePrice) * item.quantity;
      const taxRate = Number(item.product.taxRate);
      return total + (price * (taxRate / 100));
    }, 0);
  };

  const getTotal = () => {
    return getSubtotal() + getTaxTotal();
  };

  const initiateCheckout = () => {
    if (!shopId) {
      alert("Please select a shop first");
      return;
    }
    if (cart.length === 0) return;
    setShowCheckoutModal(true);
  };

  const confirmCheckout = async () => {
    setProcessing(true);
    try {
      let finalCustomerId = selectedCustomerId;

      // Quick create customer
      if (!finalCustomerId && newCustomerName) {
        const newCust = await apiFetch('/api/customers', {
          method: 'POST',
          body: JSON.stringify({ name: newCustomerName, phone: newCustomerPhone })
        });
        finalCustomerId = newCust.id;
      }

      const invoiceRes = await apiFetch('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({
          shopId,
          customerId: finalCustomerId,
          paymentMethod,
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
          }))
        })
      });

      setCompletedInvoice({
        invoiceNumber: invoiceRes.invoiceNumber,
        totalAmount: getTotal().toFixed(2),
        subtotal: getSubtotal().toFixed(2),
        taxTotal: getTaxTotal().toFixed(2),
        items: [...cart],
        paymentMethod,
        date: new Date().toLocaleString()
      });

      setCart([]);
      setShowCheckoutModal(false);
      setShowSuccessModal(true);
      
      // Refresh customers in case we added one
      if (newCustomerName) {
        const custData = await apiFetch('/api/customers');
        setCustomers(custData);
      }
      
      setNewCustomerName('');
      setNewCustomerPhone('');
      setSelectedCustomerId(null);
      setPaymentMethod('CASH');

    } catch (e: any) {
      console.error(e);
      alert('Checkout failed: ' + e.message);
    } finally {
      setProcessing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (navigator.share && completedInvoice) {
      try {
        await navigator.share({
          title: \`Invoice \${completedInvoice.invoiceNumber}\`,
          text: \`Thank you for shopping! Your total is $\${completedInvoice.totalAmount}. Invoice Ref: \${completedInvoice.invoiceNumber}\`,
        });
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else {
      alert("Sharing is not supported on this device/browser.");
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(scanSku.toLowerCase()) || 
    p.sku.toLowerCase().includes(scanSku.toLowerCase())
  );

  if (loading) return <div className="p-8 flex justify-center text-gray-500">Loading POS...</div>;

  return (
    <div className="flex flex-col md:flex-row h-full overflow-hidden bg-gray-50">
      {/* Main scanning and product area */}
      <div className="flex-1 flex flex-col p-6 overflow-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Point of Sale</h1>
          <p className="text-gray-500">Scan items to start billing</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-8">
          <form onSubmit={handleScan} className="w-full flex-1 flex items-center gap-2 max-w-lg">
            <div className="relative flex-1 min-w-0">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                autoFocus
                placeholder="Scan or type barcode (SKU)..."
                value={scanSku}
                onChange={(e) => setScanSku(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
              />
            </div>
            <button type="submit" className="bg-gray-900 text-white px-6 py-3 rounded-xl hover:bg-gray-800 transition-colors font-medium shrink-0">
              Find
            </button>
          </form>
          <button 
            onClick={() => setShowScanner(true)}
            className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-sm font-medium shrink-0"
          >
            <Camera className="w-5 h-5" />
            Camera Scanner
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
          {filteredProducts.slice(0, 16).map(p => (
            <div key={p.id} onClick={() => addToCart(p)} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:border-blue-500 transition-colors">
              <p className="font-semibold text-gray-900 truncate">{p.name}</p>
              <p className="text-sm text-gray-500 mb-2">SKU: {p.sku}</p>
              <p className="font-bold text-blue-600">\${Number(p.basePrice).toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Cart Sidebar */}
      <div className="w-full md:w-96 bg-white border-l border-gray-200 flex flex-col h-full shadow-lg z-10">
        <div className="p-4 border-b border-gray-200 flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-gray-700" />
          <h2 className="text-lg font-semibold text-gray-900">Current Order</h2>
        </div>

        {!dbUser?.shopId && shops.length > 1 && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <label className="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wider">Select Shop</label>
            <select
              value={shopId}
              onChange={(e) => setShopId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
            >
              <option value="">-- Choose a shop --</option>
              {shops.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex-1 overflow-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <ShoppingCart className="w-12 h-12 mb-2 opacity-20" />
              <p>Cart is empty</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product.id} className="flex gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 text-sm truncate">{item.product.name}</p>
                  <p className="text-xs text-gray-500">\${Number(item.product.basePrice).toFixed(2)} x {item.quantity}</p>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <p className="font-semibold text-gray-900 text-sm">
                    \${(Number(item.product.basePrice) * item.quantity).toFixed(2)}
                  </p>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="w-6 h-6 flex items-center justify-center bg-white border border-gray-300 rounded text-gray-600 hover:bg-gray-100">-</button>
                    <span className="text-sm font-medium w-4 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="w-6 h-6 flex items-center justify-center bg-white border border-gray-300 rounded text-gray-600 hover:bg-gray-100">+</button>
                    <button onClick={() => removeFromCart(item.product.id)} className="w-6 h-6 flex items-center justify-center text-red-500 hover:bg-red-50 rounded ml-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="space-y-2 mb-4">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>\${getSubtotal().toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Tax</span>
              <span>\${getTaxTotal().toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t border-gray-200">
              <span>Total</span>
              <span>\${getTotal().toFixed(2)}</span>
            </div>
          </div>

          <button 
            onClick={initiateCheckout}
            disabled={cart.length === 0}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex justify-center items-center gap-2"
          >
            Checkout \${getTotal().toFixed(2)}
          </button>
        </div>
      </div>

      {showScanner && (
        <BarcodeScanner 
          onScan={(sku) => handleScan(undefined, sku)} 
          onClose={() => setShowScanner(false)} 
        />
      )}

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
              <h2 className="text-xl font-bold text-gray-900">Checkout</h2>
              <button onClick={() => setShowCheckoutModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Payment Method */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wider">1. Payment Method</h3>
                <div className="grid grid-cols-3 gap-3">
                  {['CASH', 'UPI', 'CARD'].map(method => (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={\`py-3 px-4 rounded-lg border-2 flex flex-col items-center justify-center gap-2 transition-colors \${
                        paymentMethod === method 
                          ? 'border-blue-600 bg-blue-50 text-blue-700' 
                          : 'border-gray-200 hover:border-gray-300 text-gray-600'
                      }\`}
                    >
                      {method === 'CASH' && <Wallet className="w-5 h-5" />}
                      {method === 'CARD' && <CreditCard className="w-5 h-5" />}
                      {method === 'UPI' && <Search className="w-5 h-5" />}
                      <span className="font-medium">{method}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Details */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wider">2. Customer Details</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Select Existing Customer (Optional)</label>
                    <select
                      value={selectedCustomerId || ''}
                      onChange={(e) => {
                        setSelectedCustomerId(e.target.value ? Number(e.target.value) : null);
                        setNewCustomerName('');
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Walk-in Customer --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.phone || c.email || 'No contact'})</option>
                      ))}
                    </select>
                  </div>

                  {!selectedCustomerId && (
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
                      <p className="text-sm font-medium text-gray-700">Or Quick Add New Customer</p>
                      <input
                        type="text"
                        placeholder="Customer Name"
                        value={newCustomerName}
                        onChange={e => setNewCustomerName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="tel"
                        placeholder="Phone Number (Optional)"
                        value={newCustomerPhone}
                        onChange={e => setNewCustomerPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50 space-y-4">
               <div className="flex justify-between items-center mb-2">
                 <span className="text-gray-600 font-medium">Total to Pay</span>
                 <span className="text-2xl font-bold text-gray-900">\${getTotal().toFixed(2)}</span>
               </div>
               <div className="flex gap-3">
                 <button 
                   onClick={() => setShowCheckoutModal(false)}
                   className="flex-1 bg-white border border-gray-300 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={confirmCheckout}
                   disabled={processing}
                   className="flex-[2] bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors flex justify-center items-center gap-2"
                 >
                   {processing ? 'Processing...' : 'Confirm Payment'}
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Success / Invoice Modal */}
      {showSuccessModal && completedInvoice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-200 flex flex-col items-center bg-green-50 text-green-800">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold">Payment Successful!</h2>
              <p className="opacity-80">Invoice #{completedInvoice.invoiceNumber}</p>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {/* Invisible printable area that will be shown on print */}
              <div id="printable-invoice" className="bg-white p-8">
                <div className="text-center mb-6 border-b pb-4">
                  <h1 className="text-2xl font-bold text-gray-900">RetailManager</h1>
                  <p className="text-gray-500 text-sm">Invoice: {completedInvoice.invoiceNumber}</p>
                  <p className="text-gray-500 text-sm">Date: {completedInvoice.date}</p>
                  <p className="text-gray-500 text-sm">Payment Method: {completedInvoice.paymentMethod}</p>
                </div>
                
                <div className="space-y-2 mb-6">
                  {completedInvoice.items.map((item: any, i: number) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span>{item.quantity}x {item.product.name}</span>
                      <span>\${(Number(item.product.basePrice) * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                
                <div className="border-t pt-4 space-y-1 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>\${completedInvoice.subtotal}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Tax</span>
                    <span>\${completedInvoice.taxTotal}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg mt-2">
                    <span>Total</span>
                    <span>\${completedInvoice.totalAmount}</span>
                  </div>
                </div>
                
                <div className="text-center mt-12 text-sm text-gray-500">
                  <p>Thank you for shopping with us!</p>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50 flex gap-3">
               <button 
                 onClick={handleShare}
                 className="flex-1 bg-white border border-gray-300 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
               >
                 <Share2 className="w-4 h-4" />
                 Share
               </button>
               <button 
                 onClick={handlePrint}
                 className="flex-1 bg-white border border-gray-300 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
               >
                 <Printer className="w-4 h-4" />
                 Print
               </button>
               <button 
                 onClick={() => {
                   setShowSuccessModal(false);
                   setCompletedInvoice(null);
                 }}
                 className="flex-[1.5] bg-gray-900 text-white py-3 rounded-xl font-medium hover:bg-gray-800 transition-colors flex items-center justify-center"
               >
                 New Order
               </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
`;

fs.writeFileSync('src/pages/POS.tsx', posCode);
