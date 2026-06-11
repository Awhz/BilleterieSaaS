import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { Lock, Mail, AlertCircle, Sparkles, Eye, EyeOff, User, Building, CheckCircle } from 'lucide-react';

export const Login: React.FC = () => {
  const { login, isAuthenticated, error, setError } = useAuth();
  const [email, setEmail] = useState('admin@gtsvision.com');
  const [password, setPassword] = useState('admin123');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Registration Mode States
  const [isRegistering, setIsRegistering] = useState(false);
  const [tenantCode, setTenantCode] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Veuillez remplir tous les champs');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      // Handled in AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError(null);
    setRegisterSuccess(null);
    setIsSubmitting(true);

    if (!tenantCode || !tenantName || !adminName || !adminEmail || !adminPassword) {
      setRegisterError('Veuillez remplir tous les champs requis');
      setIsSubmitting(false);
      return;
    }

    // Tenant code format check (lowercase, numbers, dashes)
    const codeRegex = /^[a-z0-9-]+$/;
    if (!codeRegex.test(tenantCode)) {
      setRegisterError('Le code organisation ne doit contenir que des lettres minuscules, chiffres et tirets');
      setIsSubmitting(false);
      return;
    }

    try {
      await api.post('/auth/register-tenant', {
        tenantCode,
        tenantName,
        adminEmail,
        adminName,
        adminPassword
      });

      setRegisterSuccess(`L'organisation "${tenantName}" a été créée avec succès ! default data a été initialisée.`);
      // Pre-fill login credentials
      setEmail(adminEmail);
      setPassword(adminPassword);
      setIsRegistering(false);
      setError(null);
    } catch (err: any) {
      setRegisterError(err.message || 'Erreur lors de la création de l\'organisation');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-slate-50 relative overflow-hidden px-4 py-12">
      {/* Soft light decorative color glow blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-brand-500/5 rounded-full blur-[130px] animate-pulse"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[130px] animate-pulse delay-1000"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo and title */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-purple-500 items-center justify-center shadow-lg shadow-brand-500/20 mb-4 animate-bounce">
            <span className="text-white font-extrabold text-2xl tracking-tighter">GV</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">GTS.VISION</h2>
          <p className="text-sm text-slate-500 mt-2 font-medium">
            La billetterie & caisse nouvelle génération
            <span className="text-brand-600 font-semibold"> SaaS</span>
          </p>
        </div>

        {/* Form Card */}
        <div className="glass-panel bg-white/85 rounded-3xl p-8 shadow-xl relative overflow-hidden border border-slate-200">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-brand-500 to-transparent"></div>

          {registerSuccess && (
            <div className="mb-6 flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-250 text-emerald-800 rounded-2xl text-xs font-semibold animate-fade-in">
              <CheckCircle className="w-5 h-5 flex-shrink-0 text-emerald-600" />
              <span>{registerSuccess}</span>
            </div>
          )}

          {!isRegistering ? (
            // LOGIN FORM
            <form onSubmit={handleLoginSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Adresse Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 focus:bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all duration-200 outline-none rounded-xl text-slate-800 text-sm shadow-sm font-semibold"
                    placeholder="nom@gtsvision.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-3 bg-slate-50 focus:bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all duration-200 outline-none rounded-xl text-slate-800 text-sm shadow-sm"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-xl text-sm animate-fade-in font-medium">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-brand-500/25 hover:shadow-brand-500/35 transition-all duration-350 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 group-hover:scale-125 transition-transform" />
                    <span>Se connecter</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <p className="text-xs text-slate-550">
                  Besoin d'un espace SaaS pour votre activité ?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegistering(true);
                      setRegisterError(null);
                      setRegisterSuccess(null);
                    }}
                    className="text-brand-600 hover:text-brand-500 font-bold hover:underline focus:outline-none"
                  >
                    Créer une organisation
                  </button>
                </p>
              </div>

              {/* Seed credentials info tip */}
              <div className="mt-6 p-3 bg-slate-50 border border-slate-150 rounded-2xl text-xs text-slate-500 text-center">
                <span className="font-semibold text-slate-600 font-sans">Compte Démo GTS.Core :</span><br />
                Email : <code className="text-brand-600 font-bold">admin@gtsvision.com</code><br />
                Mot de passe : <code className="text-brand-600 font-bold">admin123</code>
              </div>
            </form>
          ) : (
            // REGISTER SAAS TENANT FORM
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <h3 className="font-bold text-slate-800 text-base mb-1">Créer une organisation</h3>
                <p className="text-xs text-slate-400 font-medium mb-3">Enregistrez votre entreprise pour créer votre caisse isolée.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Code Organisation
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={tenantCode}
                      onChange={(e) => setTenantCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none rounded-xl text-xs text-slate-800 font-mono font-bold"
                      placeholder="ex: cinema-moliere"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Nom de l'Entreprise
                  </label>
                  <input
                    type="text"
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none rounded-xl text-xs text-slate-800 font-semibold"
                    placeholder="ex: Théâtre Molière"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Nom de l'Administrateur (Vous)
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none rounded-xl text-xs text-slate-800 font-semibold"
                    placeholder="ex: Gérant Billetterie"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Email de connexion Admin
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none rounded-xl text-xs text-slate-800"
                    placeholder="admin@organisation.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Mot de passe Admin
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none rounded-xl text-xs text-slate-800"
                    placeholder="Mot de passe admin"
                    required
                  />
                </div>
              </div>

              {registerError && (
                <div className="flex items-center gap-2 p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-xl text-xs font-semibold animate-shake">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{registerError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group text-xs uppercase tracking-wider"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 group-hover:scale-125 transition-transform" />
                    <span>Créer mon Espace</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setIsRegistering(false)}
                  className="text-xs text-slate-500 hover:text-slate-700 font-semibold focus:outline-none"
                >
                  Retour à la connexion
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
