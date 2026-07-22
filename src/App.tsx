import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { Store, Loader2, LogIn } from 'lucide-react';
import { Layout } from './components/Layout.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { Inventory } from './pages/Inventory.tsx';
import { POS } from './pages/POS.tsx';
import { Products } from './pages/Products.tsx';
import { Invoices } from './pages/Invoices.tsx';
import { Customers } from './pages/Customers.tsx';
import { Expenses } from './pages/Expenses.tsx';
import { Reports } from './pages/Reports.tsx';

function ProtectedRoute({ children, roles }: { children: React.ReactNode, roles?: string[] }) {
  const { user, dbUser, loading } = useAuth();
  if (loading) return <div className="h-screen w-screen flex items-center justify-center"><Loader2 className="animate-spin w-8 h-8 text-blue-600" /></div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && dbUser && !roles.includes(dbUser.role)) return <Navigate to="/" />;
  return <>{children}</>;
}

function Login() {
  const { signIn, user } = useAuth();
  if (user) return <Navigate to="/" />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center space-y-6">
        <div className="flex justify-center">
          <div className="p-3 bg-blue-50 rounded-full">
            <Store className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">RetailManager</h2>
          <p className="text-gray-500 mt-2">Sign in to manage your inventory, sales, and analytics.</p>
        </div>
        <button
          onClick={signIn}
          className="w-full flex items-center justify-center gap-2 bg-gray-900 text-white py-2.5 px-4 rounded-lg hover:bg-gray-800 transition-colors font-medium"
        >
          <LogIn className="w-4 h-4" />
          Continue with Google
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="pos" element={<POS />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="products" element={<Products />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="customers" element={<Customers />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="reports" element={<Reports />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

