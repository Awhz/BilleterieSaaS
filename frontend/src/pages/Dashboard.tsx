import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  TrendingUp,
  ShoppingBag,
  CreditCard,
  Layers,
  Sparkles,
  Calendar,
  DollarSign
} from 'lucide-react';
import { Family } from './Families';

interface Product {
  id: string;
  isActive: boolean;
}

interface SaleLine {
  id: string;
  quantity: number;
  unitPrice: number;
  totalTtc: number;
  product: {
    code: string;
    label: string;
  };
  session?: {
    label: string;
    date: string;
    room?: {
      label: string;
    } | null;
  } | null;
}

interface Sale {
  id: string;
  saleNumber: string;
  date: string;
  totalTtc: number;
  totalHt: number;
  user: {
    name: string;
  };
  paymentMode: {
    code: string;
    label: string;
  };
  saleLines: SaleLine[];
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [productCount, setProductCount] = useState(0);
  const [familyCount, setFamilyCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [salesData, productsData, familiesData] = await Promise.all([
          api.get<Sale[]>('/sales'),
          api.get<Product[]>('/products'),
          api.get<Family[]>('/families'),
        ]);

        setSales(salesData);
        setProductCount(productsData.filter(p => p.isActive).length);
        setFamilyCount(familiesData.filter(f => f.isActive).length);
      } catch (err: any) {
        setError(err.message || 'Impossible de charger les données du tableau de bord');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const totalSalesRevenue = sales.reduce((sum, s) => sum + s.totalTtc, 0);
  const totalSalesTransactions = sales.length;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getSaleSummaryText = (saleLines: SaleLine[]) => {
    if (saleLines.length === 0) return 'Aucun article';
    const totalQty = saleLines.reduce((sum, l) => sum + l.quantity, 0);
    const names = saleLines.map(l => {
      let term = `${l.product.code} x${l.quantity}`;
      if (l.session) {
        const roomInfo = l.session.room ? ` - ${l.session.room.label}` : '';
        term += ` (Séance: ${l.session.label}${roomInfo})`;
      }
      return term;
    }).join(', ');
    return `${totalQty} article${totalQty > 1 ? 's' : ''} (${names})`;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-8 animate-fade-in bg-slate-50/30">
      {/* Welcome banner */}
      <div className="pb-6 border-b border-slate-200 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-600" />
            <span>Bonjour, {user?.name} !</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Voici les indicateurs clés de votre organisation
            <span className="text-brand-600 font-mono font-bold"> {user?.tenantId}</span> pour aujourd'hui.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 shadow-sm rounded-xl text-xs text-slate-500 font-semibold">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span>{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-xl text-sm font-medium">
          <TrendingUp className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Chiffre Affaires Card */}
            <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 h-full w-[3px] bg-brand-500"></div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chiffre d'Affaires</p>
                  <h3 className="text-2xl font-extrabold text-slate-800 font-mono mt-2">
                    {totalSalesRevenue.toFixed(2)} €
                  </h3>
                </div>
                <div className="p-3 bg-brand-50 text-brand-600 rounded-xl border border-brand-100 shadow-sm">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Transactions Card */}
            <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 h-full w-[3px] bg-purple-500"></div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ventes réalisées</p>
                  <h3 className="text-2xl font-extrabold text-slate-800 font-mono mt-2">
                    {totalSalesTransactions}
                  </h3>
                </div>
                <div className="p-3 bg-purple-50 text-purple-600 rounded-xl border border-purple-100 shadow-sm">
                  <CreditCard className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Produits Card */}
            <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 h-full w-[3px] bg-blue-500"></div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Produits Actifs</p>
                  <h3 className="text-2xl font-extrabold text-slate-800 font-mono mt-2">
                    {productCount}
                  </h3>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100 shadow-sm">
                  <ShoppingBag className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Familles Card */}
            <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 h-full w-[3px] bg-emerald-500"></div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Familles Actives</p>
                  <h3 className="text-2xl font-extrabold text-slate-800 font-mono mt-2">
                    {familyCount}
                  </h3>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 shadow-sm">
                  <Layers className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>

          {/* Transactions Log Section */}
          <div className="flex-1 flex flex-col min-h-0">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span>Historique des ventes</span>
              <span className="text-xs font-bold px-2 py-0.5 bg-white border border-slate-200 text-slate-500 rounded-full font-mono shadow-sm">
                {sales.length}
              </span>
            </h3>

            <div className="flex-1 overflow-y-auto">
              {sales.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-2xl p-8 bg-white shadow-sm">
                  <CreditCard className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="text-slate-500 text-sm font-semibold">Aucune transaction enregistrée</p>
                  <p className="text-xs text-slate-400 mt-1">Effectuez des ventes depuis l'écran de caisse.</p>
                </div>
              ) : (
                <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-150 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-4">N° Vente</th>
                        <th className="px-6 py-4">Date & Heure</th>
                        <th className="px-6 py-4">Opérateur</th>
                        <th className="px-6 py-4">Règlement</th>
                        <th className="px-6 py-4">Détails des articles</th>
                        <th className="px-6 py-4 text-right">Montant HT</th>
                        <th className="px-6 py-4 text-right">Montant TTC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                      {sales.map((sale) => (
                        <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors bg-white/40">
                          <td className="px-6 py-4 font-mono font-bold text-brand-600">{sale.saleNumber}</td>
                          <td className="px-6 py-4 text-slate-400">{formatDate(sale.date)}</td>
                          <td className="px-6 py-4 font-bold text-slate-700">{sale.user.name}</td>
                          <td className="px-6 py-4">
                            <span className="inline-block px-2 py-0.5 bg-brand-50 border border-brand-100 text-[10px] font-bold font-mono rounded text-brand-700" title={sale.paymentMode?.label}>
                              {sale.paymentMode?.code || 'N/A'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-600 truncate max-w-xs" title={getSaleSummaryText(sale.saleLines)}>
                            {getSaleSummaryText(sale.saleLines)}
                          </td>
                          <td className="px-6 py-4 text-right font-mono text-slate-400">
                            {sale.totalHt.toFixed(2)} €
                          </td>
                          <td className="px-6 py-4 text-right font-mono font-bold text-slate-800 text-sm">
                            {sale.totalTtc.toFixed(2)} €
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
