import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import {
  Contact,
  PaymentModeOption,
  ProductOption,
  ReservationFolder,
  SessionOption
} from '../types/reservations';
import { StatusBadge } from './ReservationFolders';
import { ArrowLeft, Ban, Calendar, CreditCard, Plus, Save, Trash2, UserPlus, WalletCards } from 'lucide-react';

export const ReservationFolderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [folder, setFolder] = useState<ReservationFolder | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [sessions, setSessions] = useState<SessionOption[]>([]);
  const [paymentModes, setPaymentModes] = useState<PaymentModeOption[]>([]);
  const [notes, setNotes] = useState('');
  const [contactId, setContactId] = useState('');
  const [itemProductId, setItemProductId] = useState('');
  const [itemSessionId, setItemSessionId] = useState('');
  const [itemQuantity, setItemQuantity] = useState(1);
  const [paymentModeId, setPaymentModeId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isLocked = folder?.status === 'CLOTURE' || folder?.status === 'ANNULE';
  const selectedProductSessions = useMemo(
    () => sessions.filter((session) => session.productId === itemProductId),
    [sessions, itemProductId]
  );

  const fetchData = async () => {
    if (!id) return;
    setError(null);
    setIsLoading(true);
    try {
      const [folderData, contactsData, productsData, sessionsData, modesData] = await Promise.all([
        api.get<ReservationFolder>(`/reservation-folders/${id}`),
        api.get<Contact[]>('/contacts'),
        api.get<ProductOption[]>('/products'),
        api.get<SessionOption[]>('/sessions'),
        api.get<PaymentModeOption[]>('/payment-modes')
      ]);
      setFolder(folderData);
      setNotes(folderData.notes || '');
      setContacts(contactsData);
      setProducts(productsData.filter((product) => product.isActive));
      setSessions(sessionsData.filter((session) => session.isActive));
      const activeModes = modesData.filter((mode) => mode.isActive);
      setPaymentModes(activeModes);
      if (!paymentModeId && activeModes[0]) {
        setPaymentModeId(activeModes[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de charger le dossier');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const saveNotes = async (event: FormEvent) => {
    event.preventDefault();
    if (!id) return;
    await mutate(() => api.put<ReservationFolder>(`/reservation-folders/${id}`, { notes }));
  };

  const attachContact = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !contactId) return;
    await mutate(() => api.post<ReservationFolder>(`/reservation-folders/${id}/contacts`, { contactId, isPrimary: folder?.contacts.length === 0 }));
    setContactId('');
  };

  const addItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !itemProductId) return;
    await mutate(() => api.post<ReservationFolder>(`/reservation-folders/${id}/items`, {
      productId: itemProductId,
      sessionId: itemSessionId || null,
      quantity: itemQuantity
    }));
    setItemProductId('');
    setItemSessionId('');
    setItemQuantity(1);
  };

  const removeItem = async (itemId: string) => {
    if (!id) return;
    await mutate(() => api.delete<ReservationFolder>(`/reservation-folders/${id}/items/${itemId}`));
  };

  const addPayment = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !paymentModeId) return;
    await mutate(() => api.post<ReservationFolder>(`/reservation-folders/${id}/payments`, {
      paymentModeId,
      amount: Number(paymentAmount),
      reference: paymentReference,
      note: paymentNote
    }));
    setPaymentAmount('');
    setPaymentReference('');
    setPaymentNote('');
  };

  const cancelFolder = async () => {
    if (!id) return;
    await mutate(() => api.post<ReservationFolder>(`/reservation-folders/${id}/cancel`, {}));
  };

  const mutate = async (operation: () => Promise<ReservationFolder>) => {
    setError(null);
    try {
      const updated = await operation();
      setFolder(updated);
      setNotes(updated.notes || '');
    } catch (err: any) {
      setError(err.message || 'Operation impossible');
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  if (isLoading) {
    return (
      <div className="flex-1 h-full flex items-center justify-center bg-slate-50/30">
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!folder) {
    return <div className="flex-1 p-8 text-rose-600 font-semibold">{error || 'Dossier introuvable'}</div>;
  }

  return (
    <div className="flex-1 h-full overflow-y-auto p-8 bg-slate-50/30 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link to="/reservations" className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-brand-600 mb-3">
            <ArrowLeft className="w-4 h-4" />
            <span>Retour aux dossiers</span>
          </Link>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 flex items-center gap-3">
            <span className="font-mono text-brand-600">{folder.number}</span>
            <StatusBadge status={folder.status} />
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">Cree le {formatDate(folder.createdAt)} - Mis a jour le {formatDate(folder.updatedAt)}</p>
        </div>
        {folder.status !== 'ANNULE' && folder.status !== 'CLOTURE' && (
          <button onClick={cancelFolder} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 text-sm font-bold hover:bg-rose-100">
            <Ban className="w-4 h-4" />
            <span>Annuler</span>
          </button>
        )}
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-sm font-semibold">{error}</div>}

      <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-6">
        <main className="space-y-6 min-w-0">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Contacts associes</h3>
            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              {folder.contacts.length === 0 ? (
                <p className="text-sm text-slate-400">Aucun contact rattache.</p>
              ) : (
                folder.contacts.map((link) => (
                  <div key={link.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-slate-800">{link.contact.lastName} {link.contact.firstName}</span>
                      {link.isPrimary && <span className="text-[10px] font-bold text-brand-600">Principal</span>}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{link.contact.email || link.contact.phone || '-'}</p>
                  </div>
                ))
              )}
            </div>
            {!isLocked && (
              <form onSubmit={attachContact} className="flex gap-2">
                <select value={contactId} onChange={(e) => setContactId(e.target.value)} className="glass-input px-3 py-2 text-sm flex-1">
                  <option value="">Ajouter un contact existant</option>
                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>{contact.lastName} {contact.firstName}</option>
                  ))}
                </select>
                <button className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold text-sm flex items-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </form>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Lignes de reservation</h3>
            <div className="space-y-3 mb-4">
              {folder.items.length === 0 ? (
                <p className="text-sm text-slate-400">Aucune ligne.</p>
              ) : (
                folder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-800">{item.product.code} - {item.product.label}</p>
                      {item.session && (
                        <p className="text-xs text-brand-600 font-semibold mt-1">
                          <Calendar className="w-3.5 h-3.5 inline mr-1" />
                          {item.session.label} - {formatDate(item.session.date)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs text-slate-500">x{item.quantity}</span>
                      <span className="font-mono text-sm font-bold text-slate-800 w-24 text-right">{item.totalTtc.toFixed(2)} EUR</span>
                      {!isLocked && (
                        <button onClick={() => removeItem(item.id)} className="p-2 rounded-lg text-rose-500 hover:bg-rose-50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            {!isLocked && (
              <form onSubmit={addItem} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_90px_110px] gap-2">
                <select value={itemProductId} onChange={(e) => { setItemProductId(e.target.value); setItemSessionId(''); }} className="glass-input px-3 py-2 text-sm">
                  <option value="">Produit</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>{product.code} - {product.label}</option>
                  ))}
                </select>
                <select value={itemSessionId} onChange={(e) => setItemSessionId(e.target.value)} className="glass-input px-3 py-2 text-sm" disabled={selectedProductSessions.length === 0}>
                  <option value="">Sans seance</option>
                  {selectedProductSessions.map((session) => (
                    <option key={session.id} value={session.id}>{session.label}</option>
                  ))}
                </select>
                <input type="number" min={1} value={itemQuantity} onChange={(e) => setItemQuantity(Number(e.target.value))} className="glass-input px-3 py-2 text-sm" />
                <button className="bg-brand-600 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4" />
                  <span>Ligne</span>
                </button>
              </form>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Paiements</h3>
            <div className="space-y-3 mb-4">
              {folder.payments.length === 0 ? (
                <p className="text-sm text-slate-400">Aucun paiement enregistre.</p>
              ) : (
                folder.payments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                    <div>
                      <p className="font-bold text-sm text-slate-800">{payment.paymentMode.label}</p>
                      <p className="text-xs text-slate-500 mt-1">{formatDate(payment.paidAt)} {payment.reference ? `- ${payment.reference}` : ''}</p>
                    </div>
                    <span className="font-mono text-sm font-bold text-emerald-600">{payment.amount.toFixed(2)} EUR</span>
                  </div>
                ))
              )}
            </div>
            {!isLocked && (
              <form onSubmit={addPayment} className="grid grid-cols-4 gap-2">
                <select value={paymentModeId} onChange={(e) => setPaymentModeId(e.target.value)} className="glass-input px-3 py-2 text-sm">
                  {paymentModes.map((mode) => (
                    <option key={mode.id} value={mode.id}>{mode.label}</option>
                  ))}
                </select>
                <input type="number" step="0.01" min="0.01" max={folder.remainingAmount} value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} className="glass-input px-3 py-2 text-sm" placeholder="Montant" />
                <input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} className="glass-input px-3 py-2 text-sm" placeholder="Reference" />
                <button disabled={folder.remainingAmount <= 0} className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
                  <CreditCard className="w-4 h-4" />
                  <span>Payer</span>
                </button>
                <input value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} className="glass-input px-3 py-2 text-sm col-span-4" placeholder="Note de paiement" />
              </form>
            )}
          </section>
        </main>

        <aside className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><WalletCards className="w-4 h-4 text-brand-600" />Synthese</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Montant total</span><span className="font-mono font-bold">{folder.totalAmount.toFixed(2)} EUR</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Total paye</span><span className="font-mono font-bold text-emerald-600">{folder.paidAmount.toFixed(2)} EUR</span></div>
              <div className="flex justify-between pt-3 border-t border-slate-150 text-base"><span className="font-bold text-slate-800">Reste a payer</span><span className="font-mono font-extrabold text-brand-600">{folder.remainingAmount.toFixed(2)} EUR</span></div>
            </div>
          </section>

          <form onSubmit={saveNotes} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Notes</h3>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} disabled={isLocked} className="glass-input px-3 py-2 text-sm w-full min-h-40 resize-none disabled:opacity-60" />
            {!isLocked && (
              <button className="mt-3 w-full bg-brand-600 hover:bg-brand-500 text-white rounded-xl py-2.5 text-sm font-bold flex items-center justify-center gap-2">
                <Save className="w-4 h-4" />
                <span>Enregistrer</span>
              </button>
            )}
          </form>
        </aside>
      </div>
    </div>
  );
};
