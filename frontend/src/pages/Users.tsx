import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Edit2, Trash2, ShieldAlert, Check, X, Search, Shield, Key, Mail, User as UserIcon, CheckCircle2 } from 'lucide-react';

interface TenantUser {
  id: string;
  email: string;
  name: string;
  role: string;
  accessCaisse: boolean;
  accessParametrage: boolean;
  accessReservations: boolean;
  createdAt: string;
}

export const Users: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<TenantUser | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('USER');
  const [accessCaisse, setAccessCaisse] = useState(true);
  const [accessParametrage, setAccessParametrage] = useState(true);
  const [accessReservations, setAccessReservations] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<TenantUser[]>('/users');
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger les utilisateurs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openCreateModal = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setRole('USER');
    setAccessCaisse(true);
    setAccessParametrage(true);
    setAccessReservations(true);
    setFormError(null);
    setIsOpen(true);
  };

  const openEditModal = (user: TenantUser) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setPassword(''); // Leave blank by default
    setRole(user.role);
    setAccessCaisse(user.accessCaisse);
    setAccessParametrage(user.accessParametrage);
    setAccessReservations(user.accessReservations);
    setFormError(null);
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccess(null);

    if (!name || name.length < 2) {
      setFormError('Le nom doit faire au moins 2 caractères');
      return;
    }
    if (!email) {
      setFormError('Veuillez renseigner un email valide');
      return;
    }
    if (!editingUser && (!password || password.length < 4)) {
      setFormError('Le mot de passe doit faire au moins 4 caractères');
      return;
    }

    try {
      const payload = {
        name,
        email,
        password,
        role,
        accessCaisse: role === 'ADMIN' ? true : accessCaisse,
        accessParametrage: role === 'ADMIN' ? true : accessParametrage,
        accessReservations: role === 'ADMIN' ? true : accessReservations,
      };

      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        setSuccess(`Utilisateur "${name}" mis à jour avec succès !`);
      } else {
        await api.post('/users', payload);
        setSuccess(`Utilisateur "${name}" créé avec succès !`);
      }
      setIsOpen(false);
      fetchUsers();
    } catch (err: any) {
      setFormError(err.message || 'Erreur lors de la sauvegarde');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (id === currentUser?.id) {
      alert('Vous ne pouvez pas supprimer votre propre compte.');
      return;
    }
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer l'utilisateur "${name}" ?`)) {
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      await api.delete(`/users/${id}`);
      setSuccess(`Utilisateur "${name}" supprimé.`);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la suppression');
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-8 animate-fade-in bg-slate-50/30">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-850">Utilisateurs & Droits</h2>
          <p className="text-xs text-slate-500 mt-1">Gérez les accès et rôles des collaborateurs de votre organisation.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl shadow-lg shadow-brand-600/10 hover:shadow-brand-500/25 font-semibold text-sm transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un utilisateur</span>
        </button>
      </div>

      {success && (
        <div className="mt-6 flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold animate-fade-in">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="mt-6 flex items-center gap-3 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-xl text-sm font-medium animate-fade-in">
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
            placeholder="Rechercher par nom, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none rounded-xl text-sm shadow-sm transition-all"
          />
        </div>
      </div>

      {/* Users List Table */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="h-48 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-2xl p-8 bg-white shadow-sm">
            <UserIcon className="w-12 h-12 text-slate-355 mb-3" />
            <p className="text-slate-500 text-sm font-semibold">Aucun utilisateur trouvé</p>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/85 border-b border-slate-150 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4">Nom</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Rôle</th>
                  <th className="px-6 py-4 text-center">Accès Caisse</th>
                  <th className="px-6 py-4 text-center">Accès Paramètres</th>
                  <th className="px-6 py-4 text-center">Accès Résas</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-655">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isAdmin = u.role === 'ADMIN';

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50 transition-colors bg-white/40">
                      <td className="px-6 py-4 font-bold text-slate-800 flex items-center gap-2">
                        <span>{u.name}</span>
                        {isSelf && (
                          <span className="text-[9px] bg-slate-100 border border-slate-200 text-slate-500 px-2 py-0.5 rounded-full font-bold">
                            Vous
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-500">{u.email}</td>
                      <td className="px-6 py-4">
                        {isAdmin ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-xs font-semibold">
                            <Shield className="w-3.5 h-3.5" />
                            <span>Administrateur (SU)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-xs font-semibold">
                            <span>Collaborateur</span>
                          </span>
                        )}
                      </td>
                      {/* Permissions columns */}
                      <td className="px-6 py-4 text-center">
                        {isAdmin ? (
                          <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider">Illimité</span>
                        ) : u.accessCaisse ? (
                          <span className="inline-flex p-1 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100"><Check className="w-4 h-4" /></span>
                        ) : (
                          <span className="inline-flex p-1 bg-rose-50 text-rose-500 rounded-lg border border-rose-100"><X className="w-4 h-4" /></span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isAdmin ? (
                          <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider">Illimité</span>
                        ) : u.accessParametrage ? (
                          <span className="inline-flex p-1 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100"><Check className="w-4 h-4" /></span>
                        ) : (
                          <span className="inline-flex p-1 bg-rose-50 text-rose-500 rounded-lg border border-rose-100"><X className="w-4 h-4" /></span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isAdmin ? (
                          <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider">Illimité</span>
                        ) : u.accessReservations ? (
                          <span className="inline-flex p-1 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100"><Check className="w-4 h-4" /></span>
                        ) : (
                          <span className="inline-flex p-1 bg-rose-50 text-rose-500 rounded-lg border border-rose-100"><X className="w-4 h-4" /></span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition-colors shadow-sm"
                            title="Modifier"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(u.id, u.name)}
                            disabled={isSelf}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100/60 disabled:opacity-30 disabled:cursor-not-allowed text-rose-600 rounded-lg border border-rose-100 transition-colors"
                            title={isSelf ? "Impossible de supprimer votre propre compte" : "Supprimer"}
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
                {editingUser ? 'Modifier l\'utilisateur' : 'Ajouter un utilisateur'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Nom Complet
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="EX: Jean Dupont"
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700 font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Adresse Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="EX: jean.dupont@gtsvision.com"
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Mot de passe {editingUser && <span className="text-[9px] text-slate-400 uppercase font-normal">(Laisser vide si inchangé)</span>}
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingUser ? "••••••••" : "Mot de passe initial"}
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700"
                    required={!editingUser}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Rôle (Niveau d'accès général)
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 outline-none text-sm text-slate-700 font-semibold"
                  disabled={editingUser?.id === currentUser?.id}
                >
                  <option value="USER">Collaborateur (Droits fins assignables)</option>
                  <option value="ADMIN">Administrateur (Super Utilisateur - Accès total)</option>
                </select>
              </div>

              {role === 'USER' && (
                <div className="pt-2 space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Permissions spécifiques
                  </label>
                  
                  {/* Caisse switch */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-xs font-semibold text-slate-700">Accès Caisse (Ventes)</span>
                    <input
                      type="checkbox"
                      checked={accessCaisse}
                      onChange={(e) => setAccessCaisse(e.target.checked)}
                      className="w-4.5 h-4.5 text-brand-600 bg-white border-slate-300 rounded focus:ring-brand-500 focus:ring-opacity-25"
                    />
                  </div>

                  {/* Paramètres switch */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-xs font-semibold text-slate-700">Accès Paramétrage (Produits/Salles)</span>
                    <input
                      type="checkbox"
                      checked={accessParametrage}
                      onChange={(e) => setAccessParametrage(e.target.checked)}
                      className="w-4.5 h-4.5 text-brand-600 bg-white border-slate-300 rounded focus:ring-brand-500 focus:ring-opacity-25"
                    />
                  </div>

                  {/* Résas switch */}
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-xs font-semibold text-slate-700">Accès Réservations & Clients</span>
                    <input
                      type="checkbox"
                      checked={accessReservations}
                      onChange={(e) => setAccessReservations(e.target.checked)}
                      className="w-4.5 h-4.5 text-brand-600 bg-white border-slate-300 rounded focus:ring-brand-500 focus:ring-opacity-25"
                    />
                  </div>
                </div>
              )}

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
