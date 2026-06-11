import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Plus, Edit2, Trash2, ShieldAlert, Check, X, Search, Layers } from 'lucide-react';

export interface Family {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
}

export const Families: React.FC = () => {
  const [families, setFamilies] = useState<Family[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [editingFamily, setEditingFamily] = useState<Family | null>(null);
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchFamilies = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<Family[]>('/families');
      setFamilies(data);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger les familles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFamilies();
  }, []);

  const openCreateModal = () => {
    setEditingFamily(null);
    setCode('');
    setLabel('');
    setIsActive(true);
    setFormError(null);
    setIsOpen(true);
  };

  const openEditModal = (family: Family) => {
    setEditingFamily(family);
    setCode(family.code);
    setLabel(family.label);
    setIsActive(family.isActive);
    setFormError(null);
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!code || code.length < 2 || code.length > 10) {
      setFormError('Le code doit contenir entre 2 et 10 caractères');
      return;
    }
    if (!label || label.length < 2) {
      setFormError('Le libellé doit faire au moins 2 caractères');
      return;
    }

    try {
      const payload = { code: code.toUpperCase(), label, isActive };
      if (editingFamily) {
        await api.put(`/families/${editingFamily.id}`, payload);
      } else {
        await api.post('/families', payload);
      }
      setIsOpen(false);
      fetchFamilies();
    } catch (err: any) {
      setFormError(err.message || 'Erreur lors de la sauvegarde');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette famille ?')) {
      return;
    }
    setError(null);
    try {
      await api.delete(`/families/${id}`);
      fetchFamilies();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la suppression');
    }
  };

  const filteredFamilies = families.filter(
    (f) =>
      f.code.toLowerCase().includes(search.toLowerCase()) ||
      f.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-8 animate-fade-in bg-slate-50/30">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-850">Familles de produits</h2>
          <p className="text-xs text-slate-500 mt-1">Configurez les catégories pour regrouper vos produits dans la caisse.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl shadow-lg shadow-brand-600/10 hover:shadow-brand-500/25 font-semibold text-sm transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle famille</span>
        </button>
      </div>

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
            placeholder="Rechercher par code ou libellé..."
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
        ) : filteredFamilies.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-2xl p-8 bg-white shadow-sm">
            <Layers className="w-12 h-12 text-slate-350 mb-3" />
            <p className="text-slate-500 text-sm font-semibold">Aucune famille de produits trouvée</p>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/85 border-b border-slate-150 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Libellé</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-650">
                {filteredFamilies.map((family) => (
                  <tr key={family.id} className="hover:bg-slate-50/50 transition-colors bg-white/40">
                    <td className="px-6 py-4 font-mono font-bold text-brand-600">{family.code}</td>
                    <td className="px-6 py-4 font-semibold text-slate-800">{family.label}</td>
                    <td className="px-6 py-4">
                      {family.isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Check className="w-3.5 h-3.5" />
                          <span>Actif</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <X className="w-3.5 h-3.5" />
                          <span>Inactif</span>
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          onClick={() => openEditModal(family)}
                          className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition-colors shadow-sm"
                          title="Modifier"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(family.id)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100/60 text-rose-600 rounded-lg border border-rose-100 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
                {editingFamily ? 'Modifier la famille' : 'Créer une famille'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Code famille
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="EX: ALIM"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm font-mono text-slate-700"
                  disabled={!!editingFamily}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Libellé
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="EX: Alimentation & Boissons"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700"
                  required
                />
              </div>

              <div className="flex items-center gap-3 py-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4.5 h-4.5 text-brand-600 bg-white border-slate-300 rounded focus:ring-brand-500 focus:ring-opacity-25"
                />
                <label htmlFor="isActive" className="text-sm font-semibold text-slate-600 select-none">
                  Famille active (visible en caisse)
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
