import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ShoppingCart, Trash2, Plus, Minus, CreditCard, Layers, Sparkles, CheckCircle2, ShieldAlert, Calendar, Home, X, Users } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Family } from './Families';

interface PaymentMode {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
}

interface Product {
  id: string;
  code: string;
  label: string;
  priceTtc: number;
  isActive: boolean;
  familyId: string;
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
}

interface TicketLine {
  product: Product;
  quantity: number;
  selectedSession: Session | null;
}

export const Caisse: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [paymentModes, setPaymentModes] = useState<PaymentMode[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null);
  const [selectedPaymentModeId, setSelectedPaymentModeId] = useState<string>('');
  const [ticket, setTicket] = useState<TicketLine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Session select modal state
  const [sessionSelectProduct, setSessionSelectProduct] = useState<Product | null>(null);

  const fetchCaisseData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [productsData, familiesData, paymentModesData, sessionsData] = await Promise.all([
        api.get<Product[]>('/products'),
        api.get<Family[]>('/families'),
        api.get<PaymentMode[]>('/payment-modes'),
        api.get<Session[]>('/sessions'),
      ]);
      setProducts(productsData.filter(p => p.isActive));
      setFamilies(familiesData.filter(f => f.isActive));
      
      const activeModes = paymentModesData.filter(pm => pm.isActive);
      setPaymentModes(activeModes);
      if (activeModes.length > 0) {
        setSelectedPaymentModeId(activeModes[0].id);
      }

      setSessions(sessionsData.filter(s => s.isActive));
    } catch (err: any) {
      setError(err.message || 'Impossible de charger la caisse');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCaisseData();
  }, []);

  const handleProductClick = (product: Product) => {
    setSuccessMessage(null);
    // Find if product has any active sessions
    const productSessions = sessions.filter((s) => s.productId === product.id);

    if (productSessions.length > 0) {
      // Prompt session selection
      setSessionSelectProduct(product);
    } else {
      // Direct add ( alimentation, boutique, etc. )
      addToTicket(product, null);
    }
  };

  const addToTicket = (product: Product, session: Session | null) => {
    setTicket((prevTicket) => {
      const existingLineIndex = prevTicket.findIndex(
        (l) => l.product.id === product.id && l.selectedSession?.id === session?.id
      );

      if (existingLineIndex > -1) {
        const newTicket = [...prevTicket];
        const qtyInCart = newTicket[existingLineIndex].quantity;

        // Check session gauge limits
        if (session) {
          const remaining = session.gauge - session.soldTickets;
          if (qtyInCart >= remaining) {
            alert(`Impossible d'ajouter plus de billets. La jauge maximale de la séance (${session.gauge} places) est atteinte.`);
            return prevTicket;
          }
        }

        newTicket[existingLineIndex].quantity += 1;
        return newTicket;
      }

      // Check gauge limits for new ticket lines
      if (session) {
        const remaining = session.gauge - session.soldTickets;
        if (remaining <= 0) {
          alert("Cette séance est complète.");
          return prevTicket;
        }
      }

      return [...prevTicket, { product, quantity: 1, selectedSession: session }];
    });
  };

  const updateQuantity = (productId: string, sessionId: string | null, amount: number) => {
    setTicket((prevTicket) => {
      return prevTicket
        .map((line) => {
          if (line.product.id === productId && line.selectedSession?.id === sessionId) {
            const newQty = line.quantity + amount;

            // Check session gauge limits if incrementing
            if (amount > 0 && line.selectedSession) {
              const remaining = line.selectedSession.gauge - line.selectedSession.soldTickets;
              if (newQty > remaining) {
                alert(`Impossible d'ajouter plus de billets. Jauge maximale de la séance (${line.selectedSession.gauge} places) atteinte.`);
                return line;
              }
            }

            return { ...line, quantity: newQty };
          }
          return line;
        })
        .filter((line) => line.quantity > 0);
    });
  };

  const removeLine = (productId: string, sessionId: string | null) => {
    setTicket((prevTicket) =>
      prevTicket.filter((l) => !(l.product.id === productId && l.selectedSession?.id === sessionId))
    );
  };

  const clearTicket = () => {
    setTicket([]);
  };

  const totalTtc = ticket.reduce((sum, line) => sum + line.product.priceTtc * line.quantity, 0);
  const totalHt = totalTtc / 1.2;
  const totalVat = totalTtc - totalHt;

  const handleValidateSale = async () => {
    if (ticket.length === 0) return;
    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    if (!selectedPaymentModeId) {
      setError("Veuillez sélectionner un mode de règlement");
      setIsSubmitting(false);
      return;
    }

    try {
      const payload = {
        paymentModeId: selectedPaymentModeId,
        lines: ticket.map((l) => ({
          productId: l.product.id,
          quantity: l.quantity,
          sessionId: l.selectedSession?.id || null,
        })),
      };

      await api.post('/sales', payload);

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#8b5cf6', '#a855f7', '#3b82f6', '#10b981']
      });

      setSuccessMessage('Vente enregistrée avec succès !');
      clearTicket();
      // Re-fetch to update sessions sold capacity gauges
      fetchCaisseData();
    } catch (err: any) {
      setError(err.message || "Erreur lors de la validation de la vente");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredProducts = selectedFamilyId
    ? products.filter((p) => p.familyId === selectedFamilyId)
    : products;

  return (
    <div className="flex-1 flex h-full overflow-hidden animate-fade-in bg-slate-50/10">
      {/* LEFT: Products selection */}
      <div className="flex-1 flex flex-col h-full p-6 overflow-hidden">
        {/* Header & Family Filter Tabs */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-600" />
                <span>Caisse Enregistreuse</span>
              </h2>
              <p className="text-xs text-slate-500 font-medium">Cliquez sur un produit pour l'ajouter au ticket.</p>
            </div>
            {successMessage && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs animate-bounce font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{successMessage}</span>
              </div>
            )}
          </div>

          {/* Families tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200">
            <button
              onClick={() => setSelectedFamilyId(null)}
              className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap ${
                selectedFamilyId === null
                  ? 'bg-brand-600 text-white border-brand-500 shadow-md shadow-brand-600/15'
                  : 'bg-white text-slate-655 border-slate-200 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              Tous les produits
            </button>
            {families.map((family) => (
              <button
                key={family.id}
                onClick={() => setSelectedFamilyId(family.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap ${
                  selectedFamilyId === family.id
                    ? 'bg-brand-600 text-white border-brand-500 shadow-md shadow-brand-600/15'
                    : 'bg-white text-slate-655 border-slate-200 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                {family.label}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="h-48 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-205 rounded-2xl p-8 bg-white shadow-sm">
              <Layers className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-slate-500 text-sm font-semibold">Aucun produit actif dans cette catégorie</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pb-6">
              {filteredProducts.map((product) => {
                const productSessions = sessions.filter(s => s.productId === product.id);
                const isTicketable = productSessions.length > 0;

                return (
                  <button
                    key={product.id}
                    onClick={() => handleProductClick(product)}
                    className="glass-card bg-white hover:bg-slate-50/50 rounded-2xl p-4 text-left flex flex-col justify-between h-36 relative overflow-hidden group select-none active:scale-95 duration-75 shadow-sm border border-slate-200/80"
                  >
                    <div className="absolute top-0 right-0 w-16 h-16 bg-brand-500/5 rounded-full blur-xl group-hover:bg-brand-500/10 transition-colors"></div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[9px] font-bold font-mono tracking-widest text-brand-600 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-md">
                          {product.code}
                        </span>
                        {isTicketable && (
                          <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                            Séance
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-sm text-slate-700 group-hover:text-slate-900 line-clamp-2 leading-tight">
                        {product.label}
                      </h3>
                    </div>
                    <div className="flex justify-between items-end mt-2">
                      <span className="font-mono text-base font-extrabold text-slate-800">
                        {product.priceTtc.toFixed(2)} €
                      </span>
                      <div className="h-7 w-7 rounded-lg bg-slate-50 group-hover:bg-brand-600 group-hover:text-white flex items-center justify-center text-slate-400 group-hover:text-white transition-colors border border-slate-100">
                        <Plus className="w-4 h-4" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Ticket details */}
      <div className="w-[420px] border-l border-slate-200 bg-white/70 flex flex-col h-full relative shadow-sm">
        {/* Ticket Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-slate-700">Ticket en cours</h3>
          </div>
          {ticket.length > 0 && (
            <button
              onClick={clearTicket}
              className="text-xs font-semibold text-rose-600 hover:text-rose-500 transition-colors bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100"
            >
              Vider
            </button>
          )}
        </div>

        {/* Ticket lines list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/20">
          {ticket.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart className="w-16 h-16 text-slate-200 mb-3" />
              <p className="text-sm font-semibold">Le ticket est vide</p>
              <p className="text-xs text-slate-400 mt-1">Sélectionnez des articles à gauche</p>
            </div>
          ) : (
            ticket.map((line, idx) => (
              <div
                key={`${line.product.id}-${line.selectedSession?.id || 'none'}-${idx}`}
                className="flex items-center justify-between p-3 bg-white border border-slate-200/80 rounded-xl hover:border-slate-300 transition-colors animate-fade-in shadow-sm"
              >
                <div className="min-w-0 flex-1 pr-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-[9px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      {line.product.code}
                    </span>
                    <span className="text-xs text-slate-400 font-mono font-medium">
                      {line.product.priceTtc.toFixed(2)} €/u
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-700 truncate">{line.product.label}</h4>
                  
                  {line.selectedSession && (
                    <div className="mt-1 space-y-0.5">
                      <p className="text-[10px] text-brand-600 font-bold flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{line.selectedSession.label}</span>
                      </p>
                      <p className="text-[9px] text-slate-400 font-semibold flex items-center gap-1">
                        <Home className="w-3 h-3 text-slate-400" />
                        <span>{line.selectedSession.room.label} — Le {formatDate(line.selectedSession.date)}</span>
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {/* Quantity editor */}
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                    <button
                      onClick={() => updateQuantity(line.product.id, line.selectedSession?.id || null, -1)}
                      className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 rounded transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center font-mono font-bold text-xs text-slate-700">
                      {line.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(line.product.id, line.selectedSession?.id || null, 1)}
                      className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 rounded transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Total price for line */}
                  <span className="w-16 text-right font-mono font-bold text-xs text-slate-800">
                    {(line.product.priceTtc * line.quantity).toFixed(2)} €
                  </span>

                  <button
                    onClick={() => removeLine(line.product.id, line.selectedSession?.id || null)}
                    className="p-1.5 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Validation summary panel */}
        {ticket.length > 0 && (
          <div className="p-4 bg-white border-t border-slate-200 space-y-4">
            <div className="space-y-1.5 text-xs text-slate-500 font-medium">
              <div className="flex justify-between">
                <span>Total HT</span>
                <span className="font-mono text-slate-650">{totalHt.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between">
                <span>TVA (20%)</span>
                <span className="font-mono text-slate-650">{totalVat.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-800 pt-2 border-t border-slate-150">
                <span>TOTAL TTC</span>
                <span className="font-mono text-brand-600 text-lg">{totalTtc.toFixed(2)} €</span>
              </div>
            </div>

            {/* Mode de règlement selector */}
            <div className="space-y-2 pt-3 border-t border-slate-150">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Mode de règlement
              </span>
              {paymentModes.length === 0 ? (
                <p className="text-xs text-rose-500 font-semibold">Aucun mode de règlement configuré</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {paymentModes.map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setSelectedPaymentModeId(pm.id)}
                      className={`py-2 px-1 text-center text-[10px] font-bold border rounded-xl transition-all duration-200 ${
                        selectedPaymentModeId === pm.id
                          ? 'bg-brand-50 border-brand-500 text-brand-700 shadow-sm shadow-brand-500/10'
                          : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-50'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-semibold animate-shake">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={handleValidateSale}
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-brand-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group text-sm"
            >
              <CreditCard className="w-4 h-4 group-hover:scale-110 transition-transform" />
              <span>Valider la vente</span>
            </button>
          </div>
        )}
      </div>

      {/* SESSION SELECT MODAL */}
      {sessionSelectProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl shadow-2xl relative overflow-hidden animate-fade-in">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-brand-500 to-transparent"></div>
            
            <div className="p-6 border-b border-slate-150 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Sélectionner une séance</h3>
                <p className="text-xs text-slate-500 mt-1">Pour : <span className="font-semibold text-brand-600">[{sessionSelectProduct.code}] {sessionSelectProduct.label}</span></p>
              </div>
              <button
                onClick={() => setSessionSelectProduct(null)}
                className="p-1 bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors border border-slate-200"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-6 max-h-96 overflow-y-auto space-y-3">
              {sessions.filter(s => s.productId === sessionSelectProduct.id).length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4 font-medium">Aucune séance active planifiée pour ce produit.</p>
              ) : (
                sessions
                  .filter(s => s.productId === sessionSelectProduct.id)
                  .map((session) => {
                    const isFull = session.soldTickets >= session.gauge;
                    const remaining = session.gauge - session.soldTickets;

                    return (
                      <button
                        key={session.id}
                        disabled={isFull}
                        onClick={() => {
                          addToTicket(sessionSelectProduct, session);
                          setSessionSelectProduct(null);
                        }}
                        className={`w-full p-4 border text-left rounded-2xl flex items-center justify-between transition-all select-none ${
                          isFull
                            ? 'bg-slate-50 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:border-brand-300 hover:shadow-md'
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <h4 className="font-bold text-sm text-slate-800">{session.label}</h4>
                          <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500 font-medium">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-brand-500" />
                              <span>{formatDate(session.date)}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <Home className="w-3.5 h-3.5 text-slate-400" />
                              <span>{session.room.label}</span>
                            </span>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono border ${
                            isFull
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : remaining <= 2
                              ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}>
                            <Users className="w-3.5 h-3.5" />
                            <span>
                              {isFull ? 'Complet' : `${remaining} libre${remaining > 1 ? 's' : ''}`}
                            </span>
                          </span>
                        </div>
                      </button>
                    );
                  })
              )}
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-150 flex justify-end">
              <button
                type="button"
                onClick={() => setSessionSelectProduct(null)}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold transition-colors"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
