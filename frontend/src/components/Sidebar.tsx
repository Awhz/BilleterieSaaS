import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Calculator,
  Layers,
  ShoppingBag,
  LogOut,
  User as UserIcon,
  Shield,
  Briefcase,
  CreditCard,
  DoorOpen,
  Calendar,
  Archive,
  ContactRound
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();

  const menuItems = [
    {
      to: '/',
      label: 'Tableau de bord',
      icon: LayoutDashboard,
      visible: true
    },
    {
      to: '/caisse',
      label: 'Caisse POS',
      icon: Calculator,
      visible: !user || user.role === 'ADMIN' || user.accessCaisse
    },
    {
      to: '/reservations',
      label: 'Réservations',
      icon: Archive,
      visible: !user || user.role === 'ADMIN' || user.accessReservations
    },
    {
      to: '/contacts',
      label: 'Contacts',
      icon: ContactRound,
      visible: !user || user.role === 'ADMIN' || user.accessReservations
    },
    {
      to: '/users',
      label: 'Utilisateurs & Droits',
      icon: UserIcon,
      visible: !user || user.role === 'ADMIN'
    }
  ];

  const paramItems = [
    {
      to: '/param/families',
      label: 'Familles de produits',
      icon: Layers
    },
    {
      to: '/param/products',
      label: 'Produits',
      icon: ShoppingBag
    },
    {
      to: '/param/payment-modes',
      label: 'Modes de règlement',
      icon: CreditCard
    },
    {
      to: '/param/rooms',
      label: 'Salles',
      icon: DoorOpen
    },
    {
      to: '/param/sessions',
      label: 'Séances',
      icon: Calendar
    }
  ];

  const filteredMenu = menuItems.filter(item => item.visible);
  const filteredParams = (!user || user.role === 'ADMIN' || user.accessParametrage) ? paramItems : [];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
      isActive
        ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20 font-medium'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    }`;

  return (
    <aside className="w-72 bg-white border-r border-slate-200 flex flex-col h-full z-20 shadow-sm">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-150">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-brand-600 to-purple-500 flex items-center justify-center shadow-lg shadow-brand-500/10">
            <span className="text-white font-extrabold text-xl tracking-tight">GV</span>
          </div>
          <div>
            <h1 className="font-bold text-lg text-slate-800 tracking-tight flex items-center gap-1.5">
              GTS.VISION
              <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-brand-600 border border-slate-200 font-mono font-bold">SaaS</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Solution Billetterie</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-7 overflow-y-auto">
        <div className="space-y-1">
          <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Ventes & Suivi</p>
          {filteredMenu.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        {filteredParams.length > 0 && (
          <div className="space-y-1">
            <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Paramétrage</p>
            {filteredParams.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} className={linkClass}>
                  <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        )}
      </nav>

      {/* User Session profile & Footer */}
      <div className="p-4 border-t border-slate-150 bg-slate-50/50">
        <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-slate-200/80 mb-3 shadow-sm">
          <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 text-brand-600">
            <UserIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-slate-700 truncate">{user?.name}</h4>
            <div className="flex items-center gap-1 mt-0.5">
              <Shield className="w-3 h-3 text-brand-600" />
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">{user?.role}</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <Briefcase className="w-3 h-3 text-slate-400" />
              <span className="text-[9px] font-mono text-slate-400 truncate" title={user?.tenantId}>
                {user?.tenantId}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:text-rose-500 bg-rose-50 hover:bg-rose-100/60 rounded-xl border border-rose-100 transition-all duration-200"
        >
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
};
