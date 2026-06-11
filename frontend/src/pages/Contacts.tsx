import React, { FormEvent, useEffect, useState } from 'react';
import { api } from '../services/api';
import { Contact, ReservationFolder } from '../types/reservations';
import { Building2, Mail, Pencil, Phone, Plus, Save, Search, UserRound, X } from 'lucide-react';

interface ContactDetails extends Contact {
  folders: Array<ReservationFolder & { isPrimary: boolean; paidAmount: number; totalAmount: number }>;
}

const emptyForm = {
  lastName: '',
  firstName: '',
  email: '',
  phone: '',
  company: '',
  notes: ''
};

export const Contacts: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<ContactDetails | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = async (query = search) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<Contact[]>(`/contacts${query ? `?search=${encodeURIComponent(query)}` : ''}`);
      setContacts(data);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger les contacts');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts('');
  }, []);

  const openContact = async (contact: Contact) => {
    setError(null);
    try {
      const details = await api.get<ContactDetails>(`/contacts/${contact.id}`);
      setSelectedContact(details);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger la fiche contact');
    }
  };

  const editContact = (contact: Contact) => {
    setEditingId(contact.id);
    setForm({
      lastName: contact.lastName,
      firstName: contact.firstName,
      email: contact.email || '',
      phone: contact.phone || '',
      company: contact.company || '',
      notes: contact.notes || ''
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const submitContact = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      if (editingId) {
        await api.put(`/contacts/${editingId}`, form);
      } else {
        await api.post('/contacts', form);
      }
      resetForm();
      await fetchContacts();
    } catch (err: any) {
      setError(err.message || 'Impossible d enregistrer le contact');
    }
  };

  return (
    <div className="flex-1 h-full overflow-hidden p-8 bg-slate-50/30 animate-fade-in">
      <div className="h-full grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <section className="min-w-0 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
                <UserRound className="w-6 h-6 text-brand-600" />
                <span>Contacts</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1 font-medium">Clients, societes et contacts de reservation.</p>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                fetchContacts(search);
              }}
              className="w-80 flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm"
            >
              <Search className="w-4 h-4 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="flex-1 text-sm outline-none bg-transparent"
                placeholder="Rechercher"
              />
            </form>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-sm font-semibold">
              {error}
            </div>
          )}

          <div className="flex-1 overflow-y-auto glass-panel rounded-2xl border border-slate-200/80">
            {isLoading ? (
              <div className="h-48 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : contacts.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400">
                <UserRound className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-sm font-semibold">Aucun contact</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-150 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-4">Contact</th>
                    <th className="px-5 py-4">Coordonnees</th>
                    <th className="px-5 py-4">Societe</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {contacts.map((contact) => (
                    <tr key={contact.id} className="bg-white/60 hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <button onClick={() => openContact(contact)} className="font-bold text-brand-600 hover:text-brand-500">
                          {contact.lastName} {contact.firstName}
                        </button>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500 space-y-1">
                        {contact.email && <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{contact.email}</div>}
                        {contact.phone && <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{contact.phone}</div>}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-slate-600">{contact.company || '-'}</td>
                      <td className="px-5 py-4 text-right">
                        <button onClick={() => editContact(contact)} className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50">
                          <Pencil className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <aside className="flex flex-col gap-6 min-h-0">
          <form onSubmit={submitContact} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                {editingId ? <Pencil className="w-4 h-4 text-brand-600" /> : <Plus className="w-4 h-4 text-brand-600" />}
                <span>{editingId ? 'Modifier' : 'Nouveau contact'}</span>
              </h3>
              {editingId && (
                <button type="button" onClick={resetForm} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="glass-input px-3 py-2 text-sm" placeholder="Nom" />
              <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="glass-input px-3 py-2 text-sm" placeholder="Prenom" />
              <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="glass-input px-3 py-2 text-sm col-span-2" placeholder="Email" />
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="glass-input px-3 py-2 text-sm col-span-2" placeholder="Telephone" />
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="glass-input px-3 py-2 text-sm col-span-2" placeholder="Societe" />
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="glass-input px-3 py-2 text-sm col-span-2 min-h-24 resize-none" placeholder="Notes" />
            </div>
            <button className="mt-4 w-full bg-brand-600 hover:bg-brand-500 text-white rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2">
              <Save className="w-4 h-4" />
              <span>Enregistrer</span>
            </button>
          </form>

          <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm overflow-y-auto">
            {selectedContact ? (
              <div>
                <div className="flex items-start gap-3 mb-5">
                  <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center border border-brand-100">
                    <UserRound className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-slate-800">{selectedContact.lastName} {selectedContact.firstName}</h3>
                    {selectedContact.company && (
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1"><Building2 className="w-3 h-3" />{selectedContact.company}</p>
                    )}
                  </div>
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Dossiers associes</h4>
                <div className="space-y-2">
                  {selectedContact.folders.length === 0 ? (
                    <p className="text-sm text-slate-400">Aucun dossier associe.</p>
                  ) : (
                    selectedContact.folders.map((folder) => (
                      <div key={folder.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                        <div className="flex justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-brand-600">{folder.number}</span>
                          <span className="text-[10px] font-bold text-slate-500">{folder.status}</span>
                        </div>
                        <div className="mt-2 flex justify-between text-xs text-slate-500">
                          <span>{folder.totalAmount.toFixed(2)} EUR</span>
                          <span>{folder.paidAmount.toFixed(2)} EUR payes</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center">
                <UserRound className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-sm font-semibold">Selectionnez un contact</p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
