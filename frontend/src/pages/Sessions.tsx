import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Plus, Edit2, Trash2, ShieldAlert, Check, X, Search, Calendar, Home, ShoppingBag } from 'lucide-react';
import { Room } from './Rooms';

interface Product {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
}

interface Session {
  id: string;
  label: string;
  date: string;
  gauge: number;
  soldTickets: number;
  productId: string;
  roomId: string;
  isActive: boolean;
  room: {
    code: string;
    label: string;
  };
  product: {
    code: string;
    label: string;
  };
}

export const Sessions: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [label, setLabel] = useState('');
  const [date, setDate] = useState('');
  const [gauge, setGauge] = useState<number | ''>('');
  const [productId, setProductId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sessionsData, roomsData, productsData] = await Promise.all([
        api.get<Session[]>('/sessions'),
        api.get<Room[]>('/rooms'),
        api.get<Product[]>('/products'),
      ]);

      setSessions(sessionsData);
      setRooms(roomsData.filter(r => r.isActive));
      // Display all active products for linking
      setProducts(productsData.filter(p => p.isActive));
    } catch (err: any) {
      setError(err.message || 'Impossible de charger les séances');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingSession(null);
    setLabel('');
    // Default to current date and time rounded
    const now = new Date();
    now.setMinutes(0, 0, 0);
    const tzOffset = now.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(now.getTime() - tzOffset)).toISOString().substring(0, 16);
    setDate(localISOTime);
    setGauge('');
    setProductId(products[0]?.id || '');
    setRoomId(rooms[0]?.id || '');
    setIsActive(true);
    setFormError(null);
    setIsOpen(true);
  };

  const openEditModal = (session: Session) => {
    setEditingSession(session);
    setLabel(session.label);
    const dateObj = new Date(session.date);
    const tzOffset = dateObj.getTimezoneOffset() * 60000;
    const localTime = (new Date(dateObj.getTime() - tzOffset)).toISOString().substring(0, 16);
    setDate(localTime);
    setGauge(session.gauge);
    setProductId(session.productId);
    setRoomId(session.roomId);
    setIsActive(session.isActive);
    setFormError(null);
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!label || label.length < 2) {
      setFormError('Le libellé de la séance doit faire au moins 2 caractères');
      return;
    }
    if (!date) {
      setFormError('Veuillez renseigner une date et heure valides');
      return;
    }
    if (gauge === '' || Number(gauge) <= 0) {
      setFormError('La jauge de capacité doit être supérieure à 0');
      return;
    }
    if (!productId) {
      setFormError('Veuillez sélectionner un produit associé');
      return;
    }
    if (!roomId) {
      setFormError('Veuillez sélectionner une salle');
      return;
    }

    try {
      const payload = {
        label,
        date: new Date(date).toISOString(),
        gauge: Number(gauge),
        productId,
        roomId,
        isActive
      };

      if (editingSession) {
        await api.put(`/sessions/${editingSession.id}`, payload);
      } else {
        await api.post('/sessions', payload);
      }
      setIsOpen(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'Erreur lors de la sauvegarde');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette séance ?')) {
      return;
    }
    setError(null);
    try {
      await api.delete(`/sessions/${id}`);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la suppression');
    }
  };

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

  const filteredSessions = sessions.filter(
    (s) =>
      s.label.toLowerCase().includes(search.toLowerCase()) ||
      s.room.label.toLowerCase().includes(search.toLowerCase()) ||
      s.product.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-8 animate-fade-in bg-slate-50/30">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-850">Séances</h2>
          <p className="text-xs text-slate-500 mt-1">Créez des séances de vente programmées et gérez leurs jauges.</p>
        </div>
        <button
          onClick={openCreateModal}
          disabled={rooms.length === 0 || products.length === 0}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl shadow-lg shadow-brand-600/10 hover:shadow-brand-500/25 font-semibold text-sm transition-all duration-200"
          title={rooms.length === 0 ? "Créez d'abord une salle" : products.length === 0 ? "Créez d'abord un produit" : ""}
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle séance</span>
        </button>
      </div>

      {(rooms.length === 0 || products.length === 0) && !isLoading && (
        <div className="mt-6 flex items-center gap-3 p-4 bg-amber-50 border border-amber-250 text-amber-800 rounded-xl text-sm font-medium">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>
            Attention : Vous devez avoir au moins une **salle active** et un **produit actif** configurés pour pouvoir créer une séance.
          </span>
        </div>
      )}

      {error && (
        <div className="mt-6 flex items-center gap-3 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-xl text-sm font-medium">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="my-6 flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par séance, produit, salle..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none rounded-xl text-sm shadow-sm transition-all"
          />
        </div>
      </div>

      {/* Grid List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="h-48 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-2xl p-8 bg-white shadow-sm">
            <Calendar className="w-12 h-12 text-slate-350 mb-3" />
            <p className="text-slate-500 text-sm font-semibold">Aucune séance programmée</p>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/85 border-b border-slate-150 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4">Séance</th>
                  <th className="px-6 py-4">Date & Heure</th>
                  <th className="px-6 py-4">Salle</th>
                  <th className="px-6 py-4">Produit lié</th>
                  <th className="px-6 py-4">Jauge</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-650">
                {filteredSessions.map((session) => {
                  const isFull = session.soldTickets >= session.gauge;
                  const remaining = session.gauge - session.soldTickets;

                  return (
                    <tr key={session.id} className="hover:bg-slate-50/50 transition-colors bg-white/40">
                      <td className="px-6 py-4 font-bold text-slate-800">{session.label}</td>
                      <td className="px-6 py-4 font-semibold text-brand-600 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-brand-500" />
                        <span>{formatDate(session.date)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600">
                          <Home className="w-3.5 h-3.5 text-slate-400" />
                          <span>{session.room.label}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600">
                          <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                          <span>{session.product.label}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold">
                        <div className="flex flex-col">
                          <span className={isFull ? 'text-rose-600' : remaining <= 2 ? 'text-amber-600' : 'text-slate-700'}>
                            {session.soldTickets} / {session.gauge}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium font-sans">
                            {isFull ? 'Complet' : `${remaining} libre${remaining > 1 ? 's' : ''}`}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {session.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <X className="w-3.5 h-3.5" />
                            <span>Inactive</span>
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() => openEditModal(session)}
                            className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition-colors shadow-sm"
                            title="Modifier"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(session.id)}
                            disabled={session.soldTickets > 0}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100/60 disabled:opacity-30 disabled:cursor-not-allowed text-rose-600 rounded-lg border border-rose-100 transition-colors"
                            title={session.soldTickets > 0 ? "Impossible de supprimer une séance avec des billets vendus" : "Supprimer"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CRUD Dialog Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-2xl relative overflow-hidden animate-fade-in">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-brand-500 to-transparent"></div>
            
            <div className="p-6 border-b border-slate-150">
              <h3 className="text-lg font-bold text-slate-800">
                {editingSession ? 'Modifier la séance' : 'Créer une séance'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Libellé de la séance
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="EX: Séance 14:00 - Salle Molière"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700 font-semibold"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Date & Heure
                  </label>
                  <input
                    type="datetime-local"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Jauge (capacité)
                  </label>
                  <input
                    type="number"
                    min={editingSession ? editingSession.soldTickets : 1}
                    value={gauge}
                    onChange={(e) => setGauge(e.target.value !== '' ? Number(e.target.value) : '')}
                    placeholder="EX: 50"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Produit associé
                  </label>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-750"
                    required
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.code}] {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Salle
                  </label>
                  <select
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-750"
                    required
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        [{r.code}] {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 py-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4.5 h-4.5 text-brand-600 bg-white border-slate-300 rounded focus:ring-brand-500 focus:ring-opacity-25"
                />
                <label htmlFor="isActive" className="text-sm font-semibold text-slate-650 select-none">
                  Séance active (visible en caisse)
                </label>
              </div>

              {formError && (
                <div className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-xl text-xs font-medium">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-sm font-semibold transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-brand-600/10"
                >
                  Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
