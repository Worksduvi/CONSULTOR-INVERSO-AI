import React, { useEffect, useState } from 'react';
import { X, Check, Loader2, CreditCard, ShieldCheck } from 'lucide-react';
import { Language, SubscriptionTier, UserProfile } from '../types';
import { PRICING_PLANS } from '../constants';
import { fetchBillingCapabilities, startBillingCheckout } from '../services/geminiService';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  isLight: boolean;
  currentTier: SubscriptionTier;
  user: UserProfile | null;
  onRequestSignIn: () => void;
  isAdmin?: boolean;
  onAdminSwitchTier?: (tier: SubscriptionTier) => Promise<void>;
}

const PricingModal: React.FC<PricingModalProps> = ({
  isOpen,
  onClose,
  language,
  isLight,
  currentTier,
  user,
  onRequestSignIn,
  isAdmin = false,
  onAdminSwitchTier,
}) => {
  const [loadingTier, setLoadingTier] = useState<'pro' | 'business' | null>(null);
  const [billingStatus, setBillingStatus] = useState<{
    stripeReady: boolean;
    lemonReady: boolean;
  }>({ stripeReady: false, lemonReady: false });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    fetchBillingCapabilities().then((caps) =>
      setBillingStatus({ stripeReady: caps.stripeReady, lemonReady: caps.lemonReady })
    );
  }, [isOpen]);

  if (!isOpen) return null;

  const isEn = language === 'en';
  const isZh = language === 'zh';

  const handleCheckout = async (tier: 'pro' | 'business') => {
    if (!user) {
      onRequestSignIn();
      return;
    }
    setLoadingTier(tier);
    setNotice(null);
    try {
      const result = await startBillingCheckout({
        tier,
        uid: user.uid,
        email: user.email,
      });
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      setNotice(
        result.error ||
          (isEn
            ? 'Payment gateway ready to connect. Add Stripe or Lemon Squeezy credentials in Settings > Secrets.'
            : 'Pasarela lista para conectar. Configura Stripe o Lemon Squeezy en Settings > Secrets.')
      );
    } catch (err: any) {
      setNotice(err?.message || 'Error iniciando el checkout.');
    } finally {
      setLoadingTier(null);
    }
  };

  const title = isEn
    ? 'Plans & Transparent Pricing'
    : isZh
      ? '套餐与透明定价'
      : 'Planes y Suscripción';
  const subtitle = isEn
    ? 'Zero API keys required. Server-managed AI inference included in every plan via Web SaaS (Merchant of Record).'
    : isZh
      ? '无需自备 API Key。所有套餐均包含服务端透明 AI 推理。'
      : 'Sin necesidad de API Keys propias. Inferencia de IA gestionada en servidor bajo modelo Web SaaS.';

  return (
    <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div
        className={`w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl border overflow-hidden ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
        }`}
      >
        <div className={`px-6 py-5 border-b flex items-start justify-between gap-4 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
          <div>
            <h2 className="text-xl font-bold tracking-tight">{title}</h2>
            <p className={`text-sm mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              {subtitle}
            </p>
          </div>
          <button onClick={onClose} className="p-2 opacity-70 hover:opacity-100 shrink-0" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {notice && (
            <div className="p-4 rounded-lg border border-sky-500/40 bg-sky-950/20 text-sm text-sky-300 leading-relaxed">
              {notice}
            </div>
          )}

          {/* Plan Columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {PRICING_PLANS.map((plan) => {
              const isCurrent = currentTier === plan.id;
              const isRecommended = plan.id === 'pro';
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col rounded-xl border p-6 ${
                    isRecommended
                      ? isLight
                        ? 'border-sky-600 bg-sky-50/40'
                        : 'border-sky-500/70 bg-sky-950/20'
                      : isLight
                        ? 'border-slate-200 bg-white'
                        : 'border-slate-800 bg-slate-950/50'
                  }`}
                >
                  <div className="mb-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold">{plan.name[language]}</h3>
                      {isCurrent && (
                        <span className="text-xs font-medium text-emerald-500">
                          {isEn ? 'Current' : 'Actual'}
                        </span>
                      )}
                    </div>
                    <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {plan.audience[language]}
                    </p>
                  </div>

                  <div className="mb-6 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold tabular-nums">{plan.price}</span>
                    <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {plan.cadence[language]}
                    </span>
                  </div>

                  <ul className="space-y-2.5 text-sm flex-1 mb-6">
                    {plan.features[language].map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                        <span className={isLight ? 'text-slate-700' : 'text-slate-300'}>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.id === 'free' ? (
                    <button
                      disabled={isCurrent}
                      onClick={onClose}
                      className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold border transition-colors ${
                        isLight
                          ? 'border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-50'
                          : 'border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50'
                      }`}
                    >
                      {isCurrent
                        ? isEn ? 'Active plan' : 'Plan activo'
                        : isEn ? 'Continue free' : 'Continuar gratis'}
                    </button>
                  ) : (
                    <button
                      disabled={isCurrent || loadingTier !== null}
                      onClick={() => handleCheckout(plan.id)}
                      className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                        isRecommended
                          ? 'bg-sky-600 hover:bg-sky-500 text-white'
                          : isLight
                            ? 'bg-slate-900 hover:bg-slate-800 text-white'
                            : 'bg-white text-slate-950 hover:bg-slate-200'
                      }`}
                    >
                      {loadingTier === plan.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CreditCard className="w-4 h-4" />
                      )}
                      {isCurrent
                        ? isEn ? 'Active plan' : 'Plan activo'
                        : plan.id === 'pro'
                          ? isEn ? 'Unlock Pro Pass' : 'Activar Pro Pass'
                          : isEn ? 'Upgrade to Business' : 'Activar Business'}
                    </button>
                  )}

                  {isAdmin && onAdminSwitchTier && !isCurrent && (
                    <button
                      onClick={() => onAdminSwitchTier(plan.id)}
                      className="mt-2 w-full py-1.5 text-xs text-slate-400 hover:text-sky-400 transition-colors"
                    >
                      Admin preview: {plan.id.toUpperCase()}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Comparison Matrix */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">
              {isEn ? 'Feature Comparison' : 'Comparativa de Límites y Capacidades'}
            </h3>
            <div className={`overflow-x-auto rounded-lg border ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <table className="w-full text-left text-xs border-collapse">
                <thead className={isLight ? 'bg-slate-50 text-slate-600' : 'bg-slate-950 text-slate-400'}>
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">{isEn ? 'Capability' : 'Capacidad'}</th>
                    <th className="py-2.5 px-4 font-semibold">Gratuito</th>
                    <th className="py-2.5 px-4 font-semibold">Pro Pass</th>
                    <th className="py-2.5 px-4 font-semibold">Business / Team</th>
                  </tr>
                </thead>
                <tbody className={`divide-y tabular-nums ${isLight ? 'divide-slate-200' : 'divide-slate-800'}`}>
                  {[
                    { k: isEn ? 'Monthly interviews' : 'Entrevistas / mes', f: '2', p: isEn ? 'Unlimited' : 'Ilimitadas', b: isEn ? 'Unlimited' : 'Ilimitadas' },
                    { k: isEn ? 'Agents' : 'Agentes', f: '10', p: '55', b: isEn ? '55 + custom' : '55 + propios' },
                    { k: isEn ? 'Exports' : 'Exportación', f: isEn ? 'On-screen' : 'Pantalla', p: 'PDF / PNG HD / SVG / MD', b: isEn ? 'White-label PDF + PNG HD' : 'PDF marca blanca + PNG HD' },
                    { k: isEn ? 'Document context (RAG)' : 'Carga de documentos', f: '—', p: '—', b: 'PDF, TXT, CSV, MD' },
                    { k: isEn ? 'Voice input & readout' : 'Voz bidireccional', f: 'Web Speech', p: 'Web Speech', b: 'Web Speech' },
                  ].map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-4 font-medium">{row.k}</td>
                      <td className="py-2.5 px-4">{row.f}</td>
                      <td className="py-2.5 px-4">{row.p}</td>
                      <td className="py-2.5 px-4">{row.b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Honest Billing & Store Policy Disclosure */}
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t text-xs ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                {billingStatus.lemonReady
                  ? 'Merchant of Record activo: Lemon Squeezy (IVA/Sales Tax gestionado).'
                  : billingStatus.stripeReady
                    ? 'Checkout web activo: Stripe.'
                    : 'Checkout web preparado para Stripe / Lemon Squeezy (Merchant of Record).'}
              </span>
            </div>
            <span className="shrink-0">
              {isEn
                ? 'Mobile app stores require Apple IAP / Google Play Billing.'
                : 'Las tiendas móviles requieren Apple IAP / Google Play Billing.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingModal;
