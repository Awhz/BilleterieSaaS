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
            <Route path="caisse" element={<Caisse />} />
            <Route path="reservations" element={<ReservationFolders />} />
            <Route path="reservations/:id" element={<ReservationFolderDetail />} />
            <Route path="contacts" element={<Contacts />} />
            <Route path="param/families" element={<Families />} />
            <Route path="param/products" element={<Products />} />
            <Route path="param/payment-modes" element={<PaymentModes />} />
            <Route path="param/rooms" element={<Rooms />} />
            <Route path="param/sessions" element={<Sessions />} />
          </Route>

          {/* Redirection fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
