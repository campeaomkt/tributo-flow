import React, { useState } from 'react';
import { useFiscal } from '../context/FiscalContext';
import { PlatformConfig, InvoiceModel, InvoiceTrigger } from '../types';
import { X, Eye, EyeOff, Copy, Check, Info } from 'lucide-react';

interface IntegrationModalProps {
  platform: PlatformConfig;
  onClose: () => void;
}

export const IntegrationModal: React.FC<IntegrationModalProps> = ({ platform, onClose }) => {
  const {
    updatePlatform,
    kiwifyServerConfigured,
    kiwifySecretValue,
    setKiwifySecretMem,
    hotmartServerConfigured,
    hotmartSecretValue,
    hotmartBasicValue,
    setHotmartSecretMem,
    setHotmartBasicMem,
  } = useFiscal();

  const isKiwify = platform.id === 'kiwify';
  const isHotmart = platform.id === 'hotmart';

  const [enabled, setEnabled] = useState(platform.enabled);
  const [invoiceModel, setInvoiceModel] = useState<InvoiceModel>(platform.invoiceModel);
  const [trigger, setTrigger] = useState<InvoiceTrigger>(platform.trigger);
  const [sendEmail, setSendEmail] = useState(platform.sendEmailToCustomer);
  const [cancelOnRefund, setCancelOnRefund] = useState(platform.cancelOnRefund);

  // Parameters
  const [clientId, setClientId] = useState(platform.clientId || '');
  const [clientSecret, setClientSecret] = useState(
    isKiwify ? kiwifySecretValue : isHotmart ? hotmartSecretValue : ''
  );
  const [basicToken, setBasicToken] = useState(isHotmart ? hotmartBasicValue : '');
  const [showSecret, setShowSecret] = useState(false);
  const [showBasic, setShowBasic] = useState(false);
  const [accountId, setAccountId] = useState(platform.accountId || '');
  const [includeInterest, setIncludeInterest] = useState(platform.includeInterestInValue);
  const [email, setEmail] = useState(platform.notificationEmail || 'campeao.mkt.user@gmail.com');
  const [startDate, setStartDate] = useState(platform.integrationStartDate || '2026-02-01');
  const [warrantyDays, setWarrantyDays] = useState(platform.warrantyDays || 7);

  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const liveWebhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/${platform.id}`
      : platform.webhookUrl;

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(liveWebhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleSave = () => {
    if (isKiwify && clientSecret.trim()) {
      setKiwifySecretMem(clientSecret.trim());
    }
    if (isHotmart) {
      if (clientSecret.trim()) {
        setHotmartSecretMem(clientSecret.trim());
      }
      if (basicToken.trim()) {
        setHotmartBasicMem(basicToken.trim());
      }
    }

    updatePlatform(platform.id, {
      enabled,
      invoiceModel,
      trigger,
      sendEmailToCustomer: sendEmail,
      cancelOnRefund,
      clientId: clientId.trim(),
      clientSecret: '',
      accountId: accountId.trim(),
      includeInterestInValue: includeInterest,
      notificationEmail: email.trim(),
      integrationStartDate: startDate,
      warrantyDays: Number(warrantyDays),
    });

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-xl my-8 overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-sm">
              {isKiwify ? '🥝' : isHotmart ? '🔥' : '⚡'}
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-800">{platform.name}</h2>
              {isHotmart && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                  Internacional (USD) + Brasil
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs sm:text-sm text-slate-700">
          {/* Habilitar integração */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="font-semibold text-slate-800 text-sm">Habilitar integração</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={e => setEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2c0853]"></div>
            </label>
          </div>

          {/* Qual modelo de nota fiscal? */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-sm">
              <span>Modelo de nota fiscal padrão</span>
              <Info className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-[11px] text-slate-500">
              Na aba <strong>Produtos</strong> você pode definir individualmente cada produto como <strong>Curso (NFS-e)</strong> ou <strong>E-book (NF-e Modelo 55)</strong> — essa escolha tem prioridade automática.
            </p>
            <div className="space-y-2 pl-1">
              {[
                { value: 'NFS-e', label: 'NFS-e (Cursos / Vídeo Aulas — Sefin Nacional)' },
                { value: 'NF-e', label: 'NF-e Modelo 55 (E-books / Livros Digitais — SEFAZ-SC)' },
                { value: 'Split', label: 'Split (Divisão com Co-produtores / Afiliados)' },
              ].map(opt => (
                <label key={opt.value} className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="invoiceModel"
                    checked={invoiceModel === opt.value}
                    onChange={() => setInvoiceModel(opt.value as InvoiceModel)}
                    className="w-4 h-4 text-[#2c0853] focus:ring-[#2c0853]"
                  />
                  <span className="text-slate-700">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Quando emitir a nota fiscal? */}
          <div className="space-y-2 pt-2">
            <p className="font-semibold text-slate-800 text-sm">Quando emitir a nota fiscal?</p>
            <div className="space-y-2 pl-1">
              {[
                { value: 'on_created', label: 'Na geração da venda' },
                { value: 'on_warranty_expired', label: 'Após o período de garantia (Recomendado para evitar cancelamentos)' },
                { value: 'on_payment_approved', label: 'Após a aprovação do pagamento' },
                { value: 'manual', label: 'Não emitir automaticamente (Apenas sob demanda)' },
              ].map(opt => (
                <label key={opt.value} className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="trigger"
                    checked={trigger === opt.value}
                    onChange={() => setTrigger(opt.value as InvoiceTrigger)}
                    className="w-4 h-4 text-[#2c0853] focus:ring-[#2c0853]"
                  />
                  <span className="text-slate-700">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Enviar nota fiscal via email para o cliente? */}
          <div className="flex items-center justify-between pt-2">
            <span className="font-medium text-slate-700">Enviar nota fiscal via email para o cliente?</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={e => setSendEmail(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2c0853]"></div>
            </label>
          </div>

          {/* Cancelar nota fiscal quando houver um reembolso? */}
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-700">Cancelar nota fiscal quando houver um reembolso/chargeback?</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cancelOnRefund}
                onChange={e => setCancelOnRefund(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2c0853]"></div>
            </label>
          </div>

          {/* Instructions Box */}
          {isHotmart ? (
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-slate-700 space-y-2 text-xs">
              <p className="font-semibold text-orange-950">
                Como obter suas credenciais reais da Hotmart (API + Webhook):
              </p>
              <ol className="list-decimal list-inside space-y-1 text-orange-900 leading-relaxed">
                <li>No painel da Hotmart, acesse <strong>Ferramentas &gt; Credenciais da API (Hotmart Developers)</strong>;</li>
                <li>Clique em <strong>Criar Credencial</strong>, marque <strong>API Hotmart</strong> e copie <strong>Client ID</strong>, <strong>Client Secret</strong> e <strong>Basic</strong>;</li>
                <li>Cole abaixo (salvo criptografado no navegador);</li>
                <li>Opcional: em <strong>Ferramentas &gt; Webhook (API e Notificações)</strong>, cole a URL de Webhook abaixo marcando Compra Aprovada, Reembolsada, Cancelada e Chargeback.</li>
              </ol>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#e6f4fe] border border-[#bae6fd] text-slate-700 space-y-2 text-xs">
              <p className="font-semibold text-sky-950">
                Para habilitar a integração com a {platform.name}, siga os passos abaixo:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-sky-900 leading-relaxed">
                <li>No Dashboard da {platform.name}, acesse o menu <strong>Apps &gt; API</strong>;</li>
                <li>Clique no botão <strong>Criar API Key</strong>;</li>
                <li>No campo Nome digite <strong>TributoFlow</strong>;</li>
                <li>Na sessão <strong>Endpoints</strong> selecione apenas os endpoints <strong>Relatórios, Vendas, Reembolsar vendas e Webhooks</strong>;</li>
                <li>Cole as credenciais nos campos abaixo.</li>
              </ol>
            </div>
          )}

          {/* Parameters Section */}
          <div className="pt-2 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">Parâmetros</h3>
              <span className="text-[11px] text-slate-400">* Campos obrigatórios</span>
            </div>

            {/* Client ID */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                <span className="text-red-500">*</span> Client ID
              </label>
              <input
                type="text"
                value={clientId}
                onChange={e => setClientId(e.target.value)}
                placeholder={
                  isHotmart
                    ? 'Cole o Client ID da Hotmart Developers'
                    : 'Ex: cb4871c1-cdc7-4b85-a27c-4e89ef5557fb'
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800 font-mono text-xs"
              />
            </div>

            {/* Client Secret */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-700 font-medium">
                  <span className="text-red-500">*</span> Client Secret
                </label>
                {((isKiwify && kiwifyServerConfigured) || (isHotmart && hotmartServerConfigured)) && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    ✓ Configurado no Servidor (.env Vercel)
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={clientSecret}
                  onChange={e => setClientSecret(e.target.value)}
                  placeholder={
                    isHotmart
                      ? hotmartServerConfigured
                        ? 'Usando HOTMART_CLIENT_SECRET da Vercel (ou cole para sobrescrever)'
                        : 'Cole o Client Secret gerado na Hotmart Developers'
                      : isKiwify && kiwifyServerConfigured
                      ? 'Usando KIWIFY_CLIENT_SECRET da Vercel (deixe vazio ou cole para sobrescrever)'
                      : 'Cole o Client Secret real gerado em Apps > API'
                  }
                  className="w-full px-3.5 py-2 pr-10 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {(isKiwify || isHotmart) && (
                <p className="text-[11px] text-emerald-700 font-medium mt-1">
                  ✓ Fica salvo automaticamente no cofre criptografado deste navegador — você não precisa preencher de novo ao fechar e abrir o app.
                </p>
              )}
            </div>

            {/* Hotmart Basic Token OR Kiwify Account ID */}
            {isHotmart ? (
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Basic Token (Opcional — gerado junto com Client ID/Secret na Hotmart)
                </label>
                <div className="relative">
                  <input
                    type={showBasic ? 'text' : 'password'}
                    value={basicToken}
                    onChange={e => setBasicToken(e.target.value)}
                    placeholder="Ex: Basic Y2xpZW50SWQ6Y2xpZW50U2VjcmV0 (opcional se informar ID + Secret)"
                    className="w-full px-3.5 py-2 pr-10 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowBasic(!showBasic)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showBasic ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  <span className="text-red-500">*</span> Account ID
                </label>
                <input
                  type="text"
                  value={accountId}
                  onChange={e => setAccountId(e.target.value)}
                  placeholder="Ex: 5yDbjPlo1GqwUlO"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800 font-mono text-xs"
                />
              </div>
            )}

            {/* Incluir juros no valor da venda? */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                <span className="text-red-500">*</span> Incluir juros no valor da venda?
              </label>
              <select
                value={includeInterest ? 'Sim' : 'Não'}
                onChange={e => setIncludeInterest(e.target.value === 'Sim')}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800 bg-white"
              >
                <option value="Sim">Sim</option>
                <option value="Não">Não</option>
              </select>
            </div>

            {/* Email */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                <span className="text-red-500">*</span> Email para notificações
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="campeao.mkt.user@gmail.com"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800"
              />
            </div>

            {/* Data de início da integração */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                <span className="text-red-500">*</span> Data de início da integração
              </label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800"
              />
            </div>

            {/* Dias de garantia (opcional) */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                Dias de garantia (opcional)
              </label>
              <input
                type="number"
                min="0"
                max="90"
                value={warrantyDays}
                onChange={e => setWarrantyDays(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2c0853] text-slate-800"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Se configurado para emitir após a garantia, o sistema aguarda esses dias antes de transmitir a nota.
              </p>
            </div>

            {/* Webhook URL Endpoint */}
            <div className="pt-2 space-y-2">
              <label className="block text-slate-700 font-medium">
                URL de Webhook (Cole no Dashboard da {platform.name})
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={liveWebhookUrl}
                  className="w-full px-3.5 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-mono text-xs select-all"
                />
                <button
                  type="button"
                  onClick={handleCopyWebhook}
                  className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 flex items-center gap-1.5 shrink-0"
                >
                  {copiedWebhook ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedWebhook ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full border border-slate-300 hover:bg-white text-slate-700 font-medium text-xs transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2 rounded-full bg-[#2c0853] hover:bg-[#3d0b72] text-white font-semibold text-xs shadow-sm shadow-purple-950/20 transition-all cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};
