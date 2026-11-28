import React, { useState } from 'react';
import { useFiscal } from '../context/FiscalContext';
import { ProductFiscalCategory } from '../types';
import {
  Package,
  BookOpen,
  Video,
  Globe,
  Plus,
  Check,
  ShieldCheck,
  FileText,
} from 'lucide-react';

export const ProdutosView: React.FC = () => {
  const {
    company,
    sales,
    productRules,
    getProductFiscalCategory,
    setProductFiscalCategory,
  } = useFiscal();

  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState<ProductFiscalCategory>('EBOOK');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const triggerSavedNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3500);
  };

  // Merge products from real sales + any manually pre-configured rules
  const productsMap = new Map<
    string,
    {
      id: string;
      name: string;
      platforms: Set<string>;
      salesCount: number;
      intlSalesCount: number;
      totalRevenue: number;
      category: ProductFiscalCategory;
    }
  >();

  for (const sale of sales) {
    const key = sale.productName.trim();
    const existing = productsMap.get(key);
    if (existing) {
      existing.salesCount += 1;
      existing.totalRevenue += sale.amount;
      existing.platforms.add(sale.platform);
      if (sale.isInternational || sale.customer?.isInternational) {
        existing.intlSalesCount += 1;
      }
    } else {
      productsMap.set(key, {
        id: sale.productId || key,
        name: key,
        platforms: new Set([sale.platform]),
        salesCount: 1,
        intlSalesCount: sale.isInternational || sale.customer?.isInternational ? 1 : 0,
        totalRevenue: sale.amount,
        category: getProductFiscalCategory(key, sale.productId),
      });
    }
  }

  // Include manually saved product rules that don't have sales yet
  const seenNormalized = new Set(
    Array.from(productsMap.keys()).map(n =>
      n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')
    )
  );

  for (const rule of Object.values(productRules)) {
    const norm = rule.productName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ');
    if (!seenNormalized.has(norm)) {
      seenNormalized.add(norm);
      productsMap.set(rule.productName, {
        id: rule.productKey,
        name: rule.productName,
        platforms: new Set(['pré-configurado']),
        salesCount: 0,
        intlSalesCount: 0,
        totalRevenue: 0,
        category: rule.category,
      });
    }
  }

  const dynamicProducts = Array.from(productsMap.values()).sort(
    (a, b) => b.totalRevenue - a.totalRevenue
  );

  const handleToggleCategory = (prodName: string, prodId: string, cat: ProductFiscalCategory) => {
    setProductFiscalCategory(prodName, cat, prodId);
    triggerSavedNotice(
      `"${prodName}" salvo como ${
        cat === 'EBOOK' ? 'E-book (NF-e Modelo 55 — SEFAZ-SC)' : 'Curso / Vídeo Aula (NFS-e Nacional)'
      }. Todas as notas pendentes e futuras deste produto usarão essa regra.`
    );
  };

  const handleAddManualProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newProductName.trim();
    if (!clean) return;
    setProductFiscalCategory(clean, newProductCategory);
    setNewProductName('');
    triggerSavedNotice(
      `Regra salva para "${clean}" (${
        newProductCategory === 'EBOOK' ? 'E-book • NF-e 55' : 'Curso / Vídeo Aula • NFS-e'
      }).`
    );
  };

  const courseCount = dynamicProducts.filter(p => p.category === 'COURSE').length;
  const ebookCount = dynamicProducts.filter(p => p.category === 'EBOOK').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Produtos & Classificação Fiscal
          </h1>
          <p className="text-xs text-slate-500">
            Defina uma única vez se cada produto é <strong>Curso / Vídeo Aula (NFS-e)</strong> ou{' '}
            <strong>E-book (NF-e Modelo 55)</strong>. A escolha fica salva e é aplicada automaticamente na emissão nacional e internacional.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-purple-50 border border-purple-200 text-purple-900 font-semibold flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 text-purple-600" />
            <span>{courseCount} Curso(s) • NFS-e</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 font-semibold flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-sky-600" />
            <span>{ebookCount} E-book(s) • NF-e 55</span>
          </div>
        </div>
      </div>

      {/* Fiscal Rules Summary Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-purple-950">
            <Video className="w-4 h-4 text-purple-700" />
            <span>Curso / Vídeo Aula → NFS-e (Sefin Nacional)</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            <strong>Nacional:</strong> cTribNac <code className="font-mono font-semibold">{company.serviceCode || '080201'}</code> • NBS <code className="font-mono font-semibold">{company.cNbs || '122051900'}</code> • IBS/CBS <code className="font-mono">{company.ibsCbsCst || '000'}/{company.ibsCbsClassTrib || '000001'}</code>.
          </p>
          <p className="text-slate-600 leading-relaxed">
            <strong>Internacional (Hotmart USD):</strong> Exportação (<code className="font-mono">tribISSQN=3</code>) • Consumo no Exterior • Sem vínculo • MDIC: Não • IBS/CBS <code className="font-mono font-semibold">{company.nfseExportIbsCbsCst || '410'}/{company.nfseExportIbsCbsClassTrib || '410004'}</code> • cIndOp <code className="font-mono font-semibold">{company.nfseExportIbsCbsIndOp || '100302'}</code>.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-sky-950">
            <BookOpen className="w-4 h-4 text-sky-700" />
            <span>E-book / Livro Digital → NF-e Modelo 55 (SEFAZ-SC / SVRS)</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            <strong>Nacional:</strong> IE <code className="font-mono font-semibold">{company.stateRegistration || '264108787'}</code> • NCM <code className="font-mono font-semibold">{company.nfeEbookNcm || '49019900'}</code> • CSOSN <code className="font-mono font-semibold">{company.nfeEbookCsosn || '300'}</code> • Benef. <code className="font-mono font-semibold">{company.nfeEbookBeneficioFiscal || 'SC800001'}</code> • CFOP <code className="font-mono">5101/6107/6101</code> • PIS/COFINS <code className="font-mono">49</code> • IPI <code className="font-mono">54/001</code>.
          </p>
          <p className="text-slate-600 leading-relaxed">
            <strong>Internacional (Exportação):</strong> Unid. Trib. <code className="font-mono font-semibold">KG</code> • CFOP <code className="font-mono font-semibold">{company.nfeEbookCfopExportacao || '7101'}</code> • PIS/COFINS <code className="font-mono font-semibold">{company.nfeEbookCstPisCofinsExport || '08'}</code> • IBS/CBS <code className="font-mono font-semibold">{company.nfeEbookIbsCbsCst || '410'}/{company.nfeEbookIbsCbsClassTrib || '410004'}</code> (Imunidade Art. 150, VI, d CF/88).
          </p>
        </div>
      </div>

      {/* Saved Toast */}
      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Pre-register product rule form */}
      <form
        onSubmit={handleAddManualProduct}
        className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-end gap-3 text-xs"
      >
        <div className="flex-1">
          <label className="block font-semibold text-slate-700 mb-1">
            Pré-cadastrar regra para um produto (ex: nome exato na Hotmart ou Kiwify)
          </label>
          <input
            type="text"
            value={newProductName}
            onChange={e => setNewProductName(e.target.value)}
            placeholder="Ex: Ebook Guia Completo de Marketing Digital"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-600 text-slate-800"
          />
        </div>

        <div className="sm:w-64">
          <label className="block font-semibold text-slate-700 mb-1">Tipo Fiscal</label>
          <select
            value={newProductCategory}
            onChange={e => setNewProductCategory(e.target.value as ProductFiscalCategory)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
          >
            <option value="EBOOK">📘 E-book / Livro Digital (NF-e 55)</option>
            <option value="COURSE">🎓 Curso / Vídeo Aula (NFS-e)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={!newProductName.trim()}
          className="px-4 py-2 rounded-lg bg-[#2c0853] hover:bg-[#3d0b72] text-white font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Salvar Regra</span>
        </button>
      </form>

      {/* Products Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="px-4 py-3.5">Produto</th>
                <th className="px-4 py-3.5">Tipo do Produto (Salvo Automaticamente)</th>
                <th className="px-4 py-3.5">Documento & Tributação Aplicada</th>
                <th className="px-4 py-3.5">Origem</th>
                <th className="px-4 py-3.5 text-center">Vendas</th>
                <th className="px-4 py-3.5 text-right">Faturamento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dynamicProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    <Package className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-600">Nenhum produto sincronizado ainda</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Sincronize suas vendas da Kiwify ou Hotmart na aba Vendas, ou pré-cadastre o nome do produto no campo acima.
                    </p>
                  </td>
                </tr>
              ) : (
                dynamicProducts.map(prod => {
                  const isEbook = prod.category === 'EBOOK';
                  return (
                    <tr key={prod.name} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 max-w-xs">
                        <p className="font-bold text-slate-800">{prod.name}</p>
                        {prod.intlSalesCount > 0 && (
                          <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">
                            <Globe className="w-3 h-3" />
                            {prod.intlSalesCount} venda(s) internacional(is)
                          </span>
                        )}
                      </td>

                      {/* Interactive Course vs Ebook Toggle */}
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200 gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleCategory(prod.name, prod.id, 'COURSE')}
                            className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                              !isEbook
                                ? 'bg-purple-700 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Curso / Vídeo Aula</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleCategory(prod.name, prod.id, 'EBOOK')}
                            className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                              isEbook
                                ? 'bg-sky-700 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>E-book</span>
                          </button>
                        </div>
                      </td>

                      {/* Applied Fiscal Rules */}
                      <td className="px-4 py-3.5">
                        {isEbook ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-bold text-[10px] border border-sky-200">
                              <ShieldCheck className="w-3 h-3" />
                              NF-e Modelo 55 • SEFAZ-SC (Imune)
                            </span>
                            <p className="font-mono text-[10px] text-slate-500">
                              NCM {company.nfeEbookNcm || '49019900'} • CSOSN {company.nfeEbookCsosn || '300'} • {company.nfeEbookBeneficioFiscal || 'SC800001'} • CFOP 5101/6107/7101
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-100 text-purple-900 font-bold text-[10px] border border-purple-200">
                              <FileText className="w-3 h-3" />
                              NFS-e Nacional • Sefin
                            </span>
                            <p className="font-mono text-[10px] text-slate-500">
                              cTribNac {company.serviceCode || '080201'} • NBS {company.cNbs || '122051900'} • CNAE {company.cnaePrincipal || '8599-6/04'}
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {Array.from(prod.platforms).map(pl => (
                            <span
                              key={pl}
                              className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 uppercase"
                            >
                              {pl}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                        {prod.salesCount}
                      </td>

                      <td className="px-4 py-3.5 text-right font-extrabold text-slate-900">
                        R$ {prod.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
