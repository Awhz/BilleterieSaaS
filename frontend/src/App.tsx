import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Caisse } from './pages/Caisse';
import { Families } from './pages/Families';
import { Products } from './pages/Products';
import { PaymentModes } from './pages/PaymentModes';
import { Rooms } from './pages/Rooms';
import { Sessions } from './pages/Sessions';
import { Contacts } from './pages/Contacts';
import { ReservationFolders } from './pages/ReservationFolders';
import { ReservationFolderDetail } from './pages/ReservationFolderDetail';

import { Users } from './pages/Users';
import { useAuth } from './contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactElement;
  permission?: 'accessCaisse' | 'accessParametrage' | 'accessReservations';
  adminOnly?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, permission, adminOnly }) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Tenant Admin bypasses all checks (Super User of the tenant)
  if (user.role === 'ADMIN') {
    return children;
  }

  if (adminOnly) {
    return <Navigate to="/" replace />;
  }

  if (permission) {
    if (permission === 'accessCaisse' && !user.accessCaisse) return <Navigate to="/" replace />;
    if (permission === 'accessParametrage' && !user.accessParametrage) return <Navigate to="/" replace />;
    if (permission === 'accessReservations' && !user.accessReservations) return <Navigate to="/" replace />;
  }

  return children;
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public authentication route */}
          <Route path="/login" element={<Login />} />

          {/* Secure Layout routes */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="caisse" element={<ProtectedRoute permission="accessCaisse"><Caisse /></ProtectedRoute>} />
            <Route path="reservations" element={<ProtectedRoute permission="accessReservations"><ReservationFolders /></ProtectedRoute>} />
            <Route path="reservations/:id" element={<ProtectedRoute permission="accessReservations"><ReservationFolderDetail /></ProtectedRoute>} />
            <Route path="contacts" element={<ProtectedRoute permission="accessReservations"><Contacts /></ProtectedRoute>} />
            <Route path="users" element={<ProtectedRoute adminOnly><Users /></ProtectedRoute>} />
            
            {/* Paramétrage routes protected by accessParametrage */}
            <Route path="param/families" element={<ProtectedRoute permission="accessParametrage"><Families /></ProtectedRoute>} />
            <Route path="param/products" element={<ProtectedRoute permission="accessParametrage"><Products /></ProtectedRoute>} />
            <Route path="param/payment-modes" element={<ProtectedRoute permission="accessParametrage"><PaymentModes /></ProtectedRoute>} />
            <Route path="param/rooms" element={<ProtectedRoute permission="accessParametrage"><Rooms /></ProtectedRoute>} />
            <Route path="param/sessions" element={<ProtectedRoute permission="accessParametrage"><Sessions /></ProtectedRoute>} />
          </Route>

          {/* Redirection fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
