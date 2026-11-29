import React, { useState } from 'react';
import { useFiscal } from '../context/FiscalContext';
import { PlatformId, ProductFiscalCategory } from '../types';
import {
  X,
  Zap,
  Sparkles,
  CheckCircle,
  RotateCcw,
  BookOpen,
  Video,
  Globe,
} from 'lucide-react';

interface SimulatorModalProps {
  onClose: () => void;
}

export const SimulatorModal: React.FC<SimulatorModalProps> = ({ onClose }) => {
  const { platforms, simulateSale, simulateRefund, sales, processKiwifyWebhook } = useFiscal();

  const [mode, setMode] = useState<'sale' | 'refund' | 'json'>('sale');
  const [platform, setPlatform] = useState<PlatformId>('hotmart');
  const [productCategory, setProductCategory] = useState<ProductFiscalCategory>('EBOOK');
  const [isInternational, setIsInternational] = useState<boolean>(true);
  const [productName, setProductName] = useState('EBOOK GUIA DIGITAL TESTE');
  const [amount, setAmount] = useState('272.60');
  const [usdAmount, setUsdAmount] = useState('47.00');
  const [paymentMethod, setPaymentMethod] = useState<'PIX' | 'CARTAO_CREDITO' | 'BOLETO'>('CARTAO_CREDITO');
  const [customerName, setCustomerName] = useState('John Miller');
  const [customerDoc, setCustomerDoc] = useState('388.910.420-72');
  const [customerEmail, setCustomerEmail] = useState('john.miller@gmail.com');
  const [customerState, setCustomerState] = useState('SC');

  const defaultKiwifyJson = JSON.stringify(
    {
      url: 'https://tributo-flow.vercel.app/api/webhooks/kiwify',
      signature: '1aeffd73ae28d2c67a318cc4290f08bd55dc1b5f',
      order: {
        order_id: '3f0c384b-bb9b-4009-82f5-2e956c914396',
        order_ref: 'N2rK3oi',
        order_status: 'paid',
        product_type: 'club',
        payment_method: 'pix',
        store_id: '5yDbjPIo1GqwUlO',
        sale_type: 'producer',
        created_at: '2026-11-10 14:49',
        updated_at: '2026-11-10 14:49',
        approved_date: '2026-11-10 14:50',
        webhook_event_type: 'order_approved',
        Product: {
          product_id: 'fd133700-6286-11f0-a9f0-d76d4973f1b3',
          product_name: 'Pacote de Timbres - Aevo Pro 2.0',
          product_offer_id: 'f51678f2-d7d8-458c-b344-bce0fbdc034d',
          product_offer_name: 'Aevo Pro 2.0',
        },
        Customer: {
          full_name: 'Jaide menezes rodrigues',
          first_name: 'Jaide',
          email: 'jaidemenezes@hotmail.com',
          mobile: '+5512981115487',
          CPF: '19911217841',
        },
        Commissions: {
          charge_amount: 3790,
          product_base_price: 3790,
          product_base_price_currency: 'BRL',
          kiwify_fee: 590,
        },
      },
    },
    null,
    2
  );

  const [rawJson, setRawJson] = useState(defaultKiwifyJson);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [selectedSaleToRefund, setSelectedSaleToRefund] = useState(sales[0]?.id || '');
  const [simulatedSuccess, setSimulatedSuccess] = useState<string | null>(null);

  const selectedPlatformConfig = platforms.find(p => p.id === platform);

  const applyPreset = (preset: 'ebook_intl' | 'ebook_br' | 'course_intl' | 'course_br') => {
    if (preset === 'ebook_intl') {
      setPlatform('hotmart');
      setProductCategory('EBOOK');
      setIsInternational(true);
      setProductName('EBOOK GUIA DIGITAL TESTE');
      setUsdAmount('47.00');
      setAmount('272.60');
      setPaymentMethod('CARTAO_CREDITO');
      setCustomerName('John Miller');
      setCustomerEmail('john.miller@gmail.com');
    } else if (preset === 'ebook_br') {
      setPlatform('kiwify');
      setProductCategory('EBOOK');
      setIsInternational(false);
      setProductName('EBOOK METODO COMPLETO (BRASIL)');
      setAmount('47.00');
      setPaymentMethod('PIX');
      setCustomerName('Marina Rocha Azevedo');
      setCustomerDoc('388.910.420-72');
      setCustomerEmail('marina.azevedo@gmail.com');
      setCustomerState('SC');
    } else if (preset === 'course_intl') {
      setPlatform('hotmart');
      setProductCategory('COURSE');
      setIsInternational(true);
      setProductName('ONLINE VIDEO COURSE PRO');
      setUsdAmount('97.00');
      setAmount('562.60');
      setPaymentMethod('CARTAO_CREDITO');
      setCustomerName('Sarah Jenkins');
      setCustomerEmail('sarah.jenkins@gmail.com');
    } else {
      setPlatform('kiwify');
      setProductCategory('COURSE');
      setIsInternational(false);
      setProductName('CURSO VIDEO AULA COMPLETO');
      setAmount('197.00');
      setPaymentMethod('PIX');
      setCustomerName('Marina Rocha Azevedo');
      setCustomerDoc('388.910.420-72');
      setCustomerEmail('marina.azevedo@gmail.com');
      setCustomerState('SP');
    }
  };

  const handleRunSaleSimulation = () => {
    const valBrl = parseFloat(amount.replace(',', '.')) || 47.0;
    const valUsd = parseFloat(usdAmount.replace(',', '.')) || Number((valBrl / 5.8).toFixed(2));

    simulateSale({
      platform,
      productName: productName.trim() || 'Produto Teste',
      amount: valBrl,
      paymentMethod,
      customerName: customerName.trim() || (isInternational ? 'John Miller' : 'Cliente Teste'),
      customerDoc,
      customerEmail,
      productCategory,
      isInternational,
      originalCurrency: isInternational ? 'USD' : 'BRL',
      originalAmount: isInternational ? valUsd : valBrl,
      customerCountry: isInternational ? 'US' : 'BR',
      customerState: isInternational ? 'EX' : customerState,
    });

    const docType = productCategory === 'EBOOK' ? 'NF-e Modelo 55 (SEFAZ-SC)' : 'NFS-e (Sefin Nacional)';
    const regionLabel = isInternational ? 'Exportação (USD)' : 'Nacional (BRL)';
    setSimulatedSuccess(
      `Venda de teste criada como ${docType} • ${regionLabel}! Vá em Notas Fiscais (em Homologação) para testar a transmissão.`
    );
    setTimeout(() => {
      setSimulatedSuccess(null);
      onClose();
    }, 1800);
  };

  const handleRunRefundSimulation = () => {
    if (!selectedSaleToRefund) return;
    simulateRefund(selectedSaleToRefund);
    setSimulatedSuccess('Reembolso processado na plataforma! A nota fiscal foi cancelada automaticamente.');
    setTimeout(() => {
      setSimulatedSuccess(null);
      onClose();
    }, 1800);
  };

  const handleProcessJson = () => {
    setJsonError(null);
    try {
      const parsed = JSON.parse(rawJson);
      processKiwifyWebhook(parsed, { isSimulated: true });
      setSimulatedSuccess('Venda simulada registrada! Ela só poderá ser emitida em ambiente de Homologação (Teste).');
      setTimeout(() => {
        setSimulatedSuccess(null);
        onClose();
      }, 1800);
    } catch (err: any) {
      setJsonError(`Erro no formato JSON: ${err.message}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg my-6 overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-purple-900 to-indigo-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white/10 text-amber-300">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">Simulador de Webhook de Vendas</h2>
              <p className="text-xs text-purple-200">
                Somente Homologação (Teste) • Bloqueado para Produção Oficial
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-purple-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-semibold shrink-0">
          <button
            onClick={() => setMode('sale')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              mode === 'sale'
                ? 'border-[#2c0853] text-[#2c0853] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            1. Simular Venda
          </button>
          <button
            onClick={() => setMode('refund')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              mode === 'refund'
                ? 'border-rose-600 text-rose-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            2. Simular Reembolso
          </button>
          <button
            onClick={() => setMode('json')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              mode === 'json'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            3. Colar JSON Real Kiwify
          </button>
        </div>

        {/* Feedback Alert */}
        {simulatedSuccess && (
          <div className="m-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2 shrink-0">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{simulatedSuccess}</span>
          </div>
        )}

        {/* Form Body */}
        <div className="p-6 space-y-4 text-xs text-slate-700 overflow-y-auto flex-1">
          {mode === 'sale' ? (
            <>
              {/* Presets */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Testes Rápidos (1 clique):
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset('ebook_br')}
                    className="px-2.5 py-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold border border-sky-200 text-[11px] text-left cursor-pointer"
                  >
                    📘 E-book Brasil (NF-e 55)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('ebook_intl')}
                    className="px-2.5 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-semibold border border-indigo-200 text-[11px] text-left cursor-pointer"
                  >
                    🌎 E-book USD (NF-e 55 Exp.)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('course_intl')}
                    className="px-2.5 py-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-900 font-semibold border border-orange-200 text-[11px] text-left cursor-pointer"
                  >
                    🌎 Curso USD (NFS-e Exp.)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('course_br')}
                    className="px-2.5 py-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-900 font-semibold border border-purple-200 text-[11px] text-left cursor-pointer"
                  >
                    🎓 Curso Brasil (NFS-e)
                  </button>
                </div>
              </div>

              {/* Tipo do Produto + Origem */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Tipo do Produto</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setProductCategory('COURSE')}
                      className={`py-2 px-2 rounded-lg border font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                        productCategory === 'COURSE'
                          ? 'border-purple-600 bg-purple-700 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Curso</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductCategory('EBOOK')}
                      className={`py-2 px-2 rounded-lg border font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                        productCategory === 'EBOOK'
                          ? 'border-sky-600 bg-sky-700 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>E-book</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Moeda / Destino</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsInternational(false)}
                      className={`py-2 px-2 rounded-lg border font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                        !isInternational
                          ? 'border-emerald-600 bg-emerald-700 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>🇧🇷 Brasil (BRL)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsInternational(true)}
                      className={`py-2 px-2 rounded-lg border font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                        isInternational
                          ? 'border-indigo-600 bg-indigo-700 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>USD (Exp.)</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Platform Selector */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Plataforma de Vendas</label>
                <select
                  value={platform}
                  onChange={e => setPlatform(e.target.value as PlatformId)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium text-slate-800 bg-white"
                >
                  <option value="hotmart">Hotmart (Internacional USD + Brasil)</option>
                  <option value="kiwify">Kiwify (Webhook Ativo)</option>
                  <option value="custom_api">API RESTful Direta</option>
                </select>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Documento que será gerado:</span>
                  <span className="font-bold text-sky-800">
                    {productCategory === 'EBOOK'
                      ? isInternational
                        ? 'NF-e 55 Exportação (CFOP 7101 • KG)'
                        : `NF-e 55 Nacional (CFOP ${customerState === 'SC' ? '5101' : '6107'} • UN)`
                      : isInternational
                      ? 'NFS-e Exportação (CST 410 • cIndOp 100302)'
                      : 'NFS-e Nacional (cTribNac 080201)'}
                  </span>
                </div>
              </div>

              {/* Product and Value */}
              <div className="grid grid-cols-3 gap-3">
                <div className={isInternational ? 'col-span-3' : 'col-span-2'}>
                  <label className="block font-semibold text-slate-800 mb-1">Nome do Produto</label>
                  <input
                    type="text"
                    value={productName}
                    onChange={e => setProductName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-800"
                  />
                </div>
                {isInternational && (
                  <div className="col-span-1">
                    <label className="block font-semibold text-slate-800 mb-1">Valor (USD)</label>
                    <input
                      type="text"
                      value={usdAmount}
                      onChange={e => {
                        setUsdAmount(e.target.value);
                        const num = parseFloat(e.target.value.replace(',', '.'));
                        if (!Number.isNaN(num)) {
                          setAmount((num * 5.8).toFixed(2));
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-indigo-300 font-bold text-indigo-900 text-right"
                    />
                  </div>
                )}
                <div className={isInternational ? 'col-span-2' : 'col-span-1'}>
                  <label className="block font-semibold text-slate-800 mb-1">
                    {isInternational ? 'Valor Convertido (R$ BRL)' : 'Valor (R$)'}
                  </label>
                  <input
                    type="text"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-slate-900 text-right"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Forma de Pagamento</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['PIX', 'CARTAO_CREDITO', 'BOLETO'] as const).map(pm => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`py-2 rounded-lg border text-center font-semibold transition-all cursor-pointer ${
                        paymentMethod === pm
                          ? 'border-purple-600 bg-purple-50 text-purple-900'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {pm === 'CARTAO_CREDITO' ? 'Cartão' : pm}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Details */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Dados do Comprador:</span>
                  {!isInternational && (
                    <select
                      value={customerState}
                      onChange={e => setCustomerState(e.target.value)}
                      className="px-2 py-0.5 rounded border border-slate-300 bg-white text-[11px] font-bold text-slate-700"
                    >
                      <option value="SC">UF: SC (CFOP 5101)</option>
                      <option value="SP">UF: SP (CFOP 6107)</option>
                      <option value="RJ">UF: RJ (CFOP 6107)</option>
                    </select>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Nome do Cliente"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-md border border-slate-300 bg-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  {!isInternational ? (
                    <input
                      type="text"
                      placeholder="CPF/CNPJ"
                      value={customerDoc}
                      onChange={e => setCustomerDoc(e.target.value)}
                      className="px-3 py-1.5 rounded-md border border-slate-300 bg-white"
                    />
                  ) : (
                    <input
                      type="text"
                      readOnly
                      value="🌎 EUA (Exterior — Sem CPF)"
                      className="px-3 py-1.5 rounded-md border border-indigo-200 bg-indigo-50 text-indigo-800 font-semibold"
                    />
                  )}
                  <input
                    type="email"
                    placeholder="Email"
                    value={customerEmail}
                    onChange={e => setCustomerEmail(e.target.value)}
                    className="px-3 py-1.5 rounded-md border border-slate-300 bg-white"
                  />
                </div>
              </div>
            </>
          ) : mode === 'refund' ? (
            <div className="space-y-4">
              <p className="text-slate-600 leading-relaxed">
                Quando um cliente pede reembolso na Kiwify ou Hotmart, o TributoFlow detecta e cancela a nota fiscal automaticamente (NFS-e na Sefin ou NF-e 55 na SEFAZ-SC).
              </p>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Selecione a venda para estornar:
                </label>
                <select
                  value={selectedSaleToRefund}
                  onChange={e => setSelectedSaleToRefund(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-medium text-slate-800"
                >
                  {sales
                    .filter(s => s.status === 'approved')
                    .slice(0, 10)
                    .map(s => (
                      <option key={s.id} value={s.id}>
                        {s.productName} - R$ {s.amount.toFixed(2)} ({s.customer.name})
                      </option>
                    ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">Payload Webhook Kiwify (JSON)</span>
                <button
                  type="button"
                  onClick={() => setRawJson(defaultKiwifyJson)}
                  className="text-[11px] text-purple-700 hover:text-purple-900 font-semibold underline"
                >
                  Carregar Venda Exemplo (R$ 37,90)
                </button>
              </div>
              <textarea
                value={rawJson}
                onChange={e => setRawJson(e.target.value)}
                rows={9}
                className="w-full p-2.5 rounded-lg border border-slate-300 font-mono text-[11px] text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2c0853]"
              />
              {jsonError && (
                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                  {jsonError}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-white font-medium text-xs"
          >
            Cancelar
          </button>

          {mode === 'sale' ? (
            <button
              onClick={handleRunSaleSimulation}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#2c0853] hover:bg-[#3d0b72] text-white font-bold text-xs shadow-md shadow-purple-950/20 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>Disparar Webhook de Venda</span>
            </button>
          ) : mode === 'refund' ? (
            <button
              onClick={handleRunRefundSimulation}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-950/20 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Simular Estorno / Cancelamento</span>
            </button>
          ) : (
            <button
              onClick={handleProcessJson}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs shadow-md shadow-indigo-950/20 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Processar JSON da Kiwify</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
