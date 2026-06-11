import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Contact, ReservationFolder, ReservationFolderStatus } from '../types/reservations';
import { Archive, Calendar, Euro, FilePlus2, Search, UserRound } from 'lucide-react';

const statusOptions: Array<{ value: 'TOUS' | ReservationFolderStatus; label: string }> = [
  { value: 'TOUS', label: 'Tous' },
  { value: 'BROUILLON', label: 'Brouillon' },
  { value: 'EN_ATTENTE', label: 'En attente' },
  { value: 'PARTIELLEMENT_PAYE', label: 'Partiellement paye' },
  { value: 'CLOTURE', label: 'Cloture' },
  { value: 'ANNULE', label: 'Annule' }
];

export const ReservationFolders: React.FC = () => {
  const navigate = useNavigate();
  const [folders, setFolders] = useState<ReservationFolder[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'TOUS' | ReservationFolderStatus>('TOUS');
  const [notes, setNotes] = useState('');
  const [contactId, setContactId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status !== 'TOUS') params.set('status', status);
    return params.toString();
  }, [search, status]);

  const fetchFolders = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<ReservationFolder[]>(`/reservation-folders${query ? `?${query}` : ''}`);
      setFolders(data);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger les dossiers');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFolders();
  }, [query]);

  useEffect(() => {
    api.get<Contact[]>('/contacts').then(setContacts).catch(() => setContacts([]));
  }, []);

  const createFolder = async (event: FormEvent) => {
    event.preventDefault();
    setIsCreating(true);
    setError(null);
    try {
      const folder = await api.post<ReservationFolder>('/reservation-folders', {
        notes,
        contactIds: contactId ? [contactId] : []
      });
      navigate(`/reservations/${folder.id}`);
    } catch (err: any) {
      setError(err.message || 'Impossible de creer le dossier');
    } finally {
      setIsCreating(false);
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('fr-FR');

  return (
    <div className="flex-1 h-full overflow-hidden p-8 bg-slate-50/30 animate-fade-in">
      <div className="h-full flex flex-col min-h-0">
        <div className="flex items-start justify-between gap-6 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
              <Archive className="w-6 h-6 text-brand-600" />
              <span>Dossiers de reservation</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 font-medium">Reservations, contacts, lignes et paiements partiels.</p>
          </div>

          <form onSubmit={createFolder} className="w-[420px] bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-3">
              <FilePlus2 className="w-4 h-4 text-brand-600" />
              <span>Nouveau dossier</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={contactId} onChange={(e) => setContactId(e.target.value)} className="glass-input px-3 py-2 text-sm col-span-2">
                <option value="">Sans contact initial</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.lastName} {contact.firstName}
                  </option>
                ))}
              </select>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="glass-input px-3 py-2 text-sm col-span-2" placeholder="Notes" />
              <button disabled={isCreating} className="col-span-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl py-2.5 text-sm font-bold disabled:opacity-60">
                Creer
              </button>
            </div>
          </form>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-80 flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
            <Search className="w-4 h-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 text-sm outline-none bg-transparent" placeholder="Numero, contact, email, telephone" />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setStatus(option.value)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap ${
                  status === option.value
                    ? 'bg-brand-600 border-brand-600 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-sm font-semibold">{error}</div>}

        <div className="flex-1 overflow-y-auto glass-panel rounded-2xl border border-slate-200/80">
          {isLoading ? (
            <div className="h-48 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : folders.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400">
              <Archive className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-sm font-semibold">Aucun dossier</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-150 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4">Numero</th>
                  <th className="px-5 py-4">Contact principal</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4 text-right">Montant</th>
                  <th className="px-5 py-4 text-right">Paye</th>
                  <th className="px-5 py-4 text-right">Reste</th>
                  <th className="px-5 py-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {folders.map((folder) => {
                  const primary = folder.contacts.find((link) => link.isPrimary)?.contact || folder.contacts[0]?.contact;
                  return (
                    <tr key={folder.id} className="bg-white/60 hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <Link to={`/reservations/${folder.id}`} className="font-mono font-bold text-brand-600 hover:text-brand-500">
                          {folder.number}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {primary ? (
                          <span className="inline-flex items-center gap-2 font-semibold"><UserRound className="w-4 h-4 text-slate-400" />{primary.lastName} {primary.firstName}</span>
                        ) : '-'}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500"><Calendar className="w-3.5 h-3.5 inline mr-1" />{formatDate(folder.createdAt)}</td>
                      <td className="px-5 py-4 text-right font-mono">{folder.totalAmount.toFixed(2)} EUR</td>
                      <td className="px-5 py-4 text-right font-mono text-emerald-600">{folder.paidAmount.toFixed(2)} EUR</td>
                      <td className="px-5 py-4 text-right font-mono font-bold"><Euro className="w-3.5 h-3.5 inline mr-1" />{folder.remainingAmount.toFixed(2)}</td>
                      <td className="px-5 py-4"><StatusBadge status={folder.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export const StatusBadge: React.FC<{ status: ReservationFolderStatus }> = ({ status }) => {
  const classes: Record<ReservationFolderStatus, string> = {
    BROUILLON: 'bg-slate-100 text-slate-600 border-slate-200',
    EN_ATTENTE: 'bg-amber-50 text-amber-700 border-amber-200',
    PARTIELLEMENT_PAYE: 'bg-blue-50 text-blue-700 border-blue-200',
    CLOTURE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ANNULE: 'bg-rose-50 text-rose-700 border-rose-200'
  };

  return <span className={`inline-flex px-2.5 py-1 rounded-lg border text-[10px] font-bold ${classes[status]}`}>{status}</span>;
};
