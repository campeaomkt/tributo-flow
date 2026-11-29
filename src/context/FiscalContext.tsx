import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  CompanySettings, 
  PlatformConfig, 
  Sale, 
  FiscalInvoice, 
  MonthlyClosing, 
  PlatformId,
  MunicipalProvider,
  FiscalEnvironment,
  ProductFiscalCategory,
  ProductFiscalRule,
  InvoiceModel
} from '../types';
import { 
  initialCompanySettings, 
  initialPlatforms, 
  generateInitialInvoices, 
  initialMonthlyClosings 
} from '../services/mockData';
import { calculateTaxes } from '../services/taxCalculator';
import { generateLocalDanfsePdf } from '../services/danfsePdfGenerator';
import {
  transmitDirectToPrefeitura,
  transmitNfeDirect,
  cancelNfseDirect,
  cancelNfeDirect,
  consultNfseDirect,
  downloadOfficialDanfse,
  fetchServerCertStatus,
  testSefinMtlsConnection,
  testSefazNfeDirect,
  fetchKiwifyServerStatus,
  syncKiwifySalesFromApi,
  fetchHotmartServerStatus,
  syncHotmartSalesFromApi,
  DirectTransmissionResult,
  ServerCertStatus,
  SefinConnectionTestResult,
} from '../services/directTransmitter';
import {
  saveVaultItem,
  loadVaultItem,
  deleteVaultItem,
  saveAppData,
  loadAppData,
  deleteAppData,
} from '../services/localVault';

interface DateFilter {
  start: string;
  end: string;
  label: string;
}

interface FiscalContextType {
  company: CompanySettings;
  platforms: PlatformConfig[];
  sales: Sale[];
  invoices: FiscalInvoice[];
  monthlyClosings: MonthlyClosing[];
  currentView: string;
  setCurrentView: (view: string) => void;
  dateFilter: DateFilter;
  setDateFilter: (filter: DateFilter) => void;
  selectedInvoiceForDanfe: FiscalInvoice | null;
  setSelectedInvoiceForDanfe: (inv: FiscalInvoice | null) => void;
  selectedPlatformForModal: PlatformConfig | null;
  setSelectedPlatformForModal: (platform: PlatformConfig | null) => void;
  isSimulatorOpen: boolean;
  setIsSimulatorOpen: (open: boolean) => void;
  isCompanyModalOpen: boolean;
  setIsCompanyModalOpen: (open: boolean) => void;
  selectedInvoiceForSoapLogs: FiscalInvoice | null;
  setSelectedInvoiceForSoapLogs: (inv: FiscalInvoice | null) => void;

  // In-memory A1 certificate state (never persisted to localStorage)
  hasLoadedCert: boolean;
  certSource: 'memory' | 'server_env' | 'none';
  serverCertStatus: ServerCertStatus;
  setInMemoryCertificate: (pfxBase64: string, password: string) => void;
  clearInMemoryCertificate: () => void;

  // Real Kiwify Public API v1 sync state
  isSyncingKiwify: boolean;
  kiwifyServerConfigured: boolean;
  hasKiwifySecret: boolean;
  kiwifySecretValue: string;
  kiwifySyncError: string | null;
  setKiwifySecretMem: (secret: string) => void;

  // Real Hotmart Developers API v1 sync state
  isSyncingHotmart: boolean;
  hotmartServerConfigured: boolean;
  hasHotmartSecret: boolean;
  hotmartSecretValue: string;
  hotmartBasicValue: string;
  hotmartSyncError: string | null;
  setHotmartSecretMem: (secret: string) => void;
  setHotmartBasicMem: (basicToken: string) => void;

  // Persistent per-product fiscal classification (COURSE -> NFS-e, EBOOK -> NF-e Modelo 55)
  productRules: Record<string, ProductFiscalRule>;
  getProductFiscalCategory: (productName: string, productId?: string) => ProductFiscalCategory;
  setProductFiscalCategory: (productName: string, category: ProductFiscalCategory, productId?: string) => void;

  // Automatic in-app transmission & refund-cancellation queue (while tab is open)
  autoTransmitState: {
    isRunning: boolean;
    currentInvoiceId: string | null;
    currentCustomerName: string | null;
    eligibleCount: number;
    eligibleCancelCount: number;
    transmittedSessionCount: number;
    cancelledSessionCount: number;
    failedSessionCount: number;
    lastRunAt: string | null;
    lastMessage: string | null;
  };
  runAutoTransmitNow: (options?: { manual?: boolean }) => Promise<void>;
  clearAutoTransmitFailures: () => void;

  // Actions
  updateCompany: (settings: Partial<CompanySettings>) => void;
  updatePlatform: (platformId: PlatformId, config: Partial<PlatformConfig>) => void;
  emitInvoice: (invoiceId: string) => void;
  emitBatchInvoices: (invoiceIds: string[]) => void;
  transmitInvoiceDirect: (
    invoiceId: string,
    provider?: MunicipalProvider,
    environment?: FiscalEnvironment
  ) => Promise<DirectTransmissionResult>;
  cancelInvoice: (invoiceId: string, reason: string) => Promise<{ success: boolean; message: string }>;
  consultInvoiceSefin: (invoiceId: string) => Promise<{ success: boolean; message: string; nfseXml?: string }>;
  downloadOfficialDanfsePdf: (invoiceId: string) => Promise<{ success: boolean; message: string }>;
  testSefinMtls: () => Promise<SefinConnectionTestResult>;
  testSefazNfeStatus: (env?: FiscalEnvironment) => Promise<{
    success: boolean;
    environment: FiscalEnvironment;
    endpointUrl?: string;
    httpStatus: number;
    cStat?: string;
    xMotivo?: string;
    message: string;
  }>;
  simulateSale: (saleInput: {
    platform: PlatformId;
    productName: string;
    amount: number;
    paymentMethod: 'PIX' | 'CARTAO_CREDITO' | 'BOLETO';
    customerName: string;
    customerDoc: string;
    customerEmail: string;
    productCategory?: ProductFiscalCategory;
    isInternational?: boolean;
    originalCurrency?: string;
    originalAmount?: number;
    customerCountry?: string;
    customerState?: string;
  }) => void;
  simulateRefund: (saleId: string) => void;
  processKiwifyWebhook: (payload: any, options?: { isSimulated?: boolean }) => void;
  processHotmartWebhook: (payload: any) => void;
  syncKiwifySales: (override?: {
    clientId?: string;
    clientSecret?: string;
    accountId?: string;
    startDate?: string;
    endDate?: string;
  }) => Promise<{ success: boolean; totalFetched: number; addedCount: number; error?: string }>;
  syncHotmartSales: (override?: {
    clientId?: string;
    clientSecret?: string;
    basicToken?: string;
    startDate?: string;
    endDate?: string;
  }) => Promise<{ success: boolean; totalFetched: number; addedCount: number; error?: string }>;
  updateSaleAndInvoice: (saleId: string, updates: {
    amount?: number;
    productName?: string;
    customerName?: string;
    customerDoc?: string;
    customerEmail?: string;
  }) => void;
  closeMonth: (year: number, month: number) => void;
  resetToDefault: () => void;
}

const FiscalContext = createContext<FiscalContextType | undefined>(undefined);

const STORAGE_KEYS = {
  COMPANY: 'tributoflow_company_v8',
  PLATFORMS: 'tributoflow_platforms_v8',
  SALES: 'tributoflow_sales_v8',
  INVOICES: 'tributoflow_invoices_v8',
  CLOSINGS: 'tributoflow_closings_v8',
  PRODUCT_RULES: 'tributoflow_product_rules_v1',
};

export const FiscalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [company, setCompany] = useState<CompanySettings>(() => {
    const savedV8 = localStorage.getItem(STORAGE_KEYS.COMPANY);
    if (savedV8) {
      try {
        const parsed = JSON.parse(savedV8);
        const sanitizedFatorR =
          parsed.fatorRActive && (!parsed.rbt12 || parsed.rbt12 <= 0) && (!parsed.payroll12 || parsed.payroll12 <= 0)
            ? false
            : Boolean(parsed.fatorRActive);
        const todayLocalIso = (() => {
          const d = new Date();
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        })();
        const migratedServiceCode =
          !parsed.serviceCode || parsed.serviceCode === '010701' || parsed.serviceCode === '01.07'
            ? '080201'
            : parsed.serviceCode;
        const migratedCNbs =
          !parsed.cNbs || parsed.cNbs === '115013000'
            ? '122051900'
            : parsed.cNbs;
        const migratedCnae =
          !parsed.cnaePrincipal || parsed.cnaePrincipal === '6202-3/00'
            ? '8599-6/04'
            : parsed.cnaePrincipal;
        return {
          ...initialCompanySettings,
          ...parsed,
          fatorRActive: sanitizedFatorR,
          serviceCode: migratedServiceCode,
          cnaePrincipal: migratedCnae,
          dpsSeries: parsed.dpsSeries || '2',
          nextDpsNumber: Math.max(1, Number(parsed.nextDpsNumber) || 1),
          autoTransmitEnabled: Boolean(parsed.autoTransmitEnabled),
          autoTransmitStartDate: parsed.autoTransmitStartDate || todayLocalIso,
          reformaTributariaEnabled:
            parsed.reformaTributariaEnabled !== undefined ? Boolean(parsed.reformaTributariaEnabled) : true,
          cNbs: migratedCNbs,
          ibsCbsFinNfse: parsed.ibsCbsFinNfse || '0',
          ibsCbsIndFinal: parsed.ibsCbsIndFinal === '0' ? '0' : '1',
          ibsCbsIndOp: parsed.ibsCbsIndOp || '100301',
          ibsCbsIndDest: parsed.ibsCbsIndDest || '0',
          ibsCbsCst: parsed.ibsCbsCst || '000',
          ibsCbsClassTrib: parsed.ibsCbsClassTrib || '000001',
          nfseExportIbsCbsCst: parsed.nfseExportIbsCbsCst || '410',
          nfseExportIbsCbsClassTrib: parsed.nfseExportIbsCbsClassTrib || '410004',
          nfseExportIbsCbsIndOp: parsed.nfseExportIbsCbsIndOp || '100302',
          stateRegistration: parsed.stateRegistration || '264108787',
          nfeSeries: parsed.nfeSeries || '2',
          nextNfeNumber: Math.max(1, Number(parsed.nextNfeNumber) || 1),
          nfeEbookNcm: parsed.nfeEbookNcm || '49019900',
          nfeEbookCsosn: parsed.nfeEbookCsosn || '300',
          nfeEbookBeneficioFiscal: parsed.nfeEbookBeneficioFiscal || 'SC800001',
          nfeEbookCfopInterno: parsed.nfeEbookCfopInterno || '5101',
          nfeEbookCfopInterNaoContrib: parsed.nfeEbookCfopInterNaoContrib || '6107',
          nfeEbookCfopInterContrib: parsed.nfeEbookCfopInterContrib || '6101',
          nfeEbookCfopExportacao: parsed.nfeEbookCfopExportacao || '7101',
          nfeEbookCstPisCofinsNacional: parsed.nfeEbookCstPisCofinsNacional || '49',
          nfeEbookCstPisCofinsExport: parsed.nfeEbookCstPisCofinsExport || '08',
          nfeEbookCstIpi: parsed.nfeEbookCstIpi || '54',
          nfeEbookEnqIpi: parsed.nfeEbookEnqIpi || '001',
          nfeEbookIbsCbsCst: parsed.nfeEbookIbsCbsCst || '410',
          nfeEbookIbsCbsClassTrib: parsed.nfeEbookIbsCbsClassTrib || '410004',
          nfeEbookInfoAdicional: parsed.nfeEbookInfoAdicional || initialCompanySettings.nfeEbookInfoAdicional,
          municipalRegistration: parsed.municipalRegistration || '1618',
          certificatePassword: undefined, // Never hydrate secret from localStorage
        };
      } catch {
        return initialCompanySettings;
      }
    }
    const legacy =
      localStorage.getItem('tributoflow_company_v7') ||
      localStorage.getItem('tributoflow_company_v6') ||
      localStorage.getItem('tributoflow_company_v5');
    if (legacy) {
      try {
        const parsed = JSON.parse(legacy);
        const sanitizedFatorR =
          parsed.fatorRActive && (!parsed.rbt12 || parsed.rbt12 <= 0) && (!parsed.payroll12 || parsed.payroll12 <= 0)
            ? false
            : Boolean(parsed.fatorRActive);
        return {
          ...initialCompanySettings,
          ...parsed,
          fatorRActive: sanitizedFatorR,
          municipalRegistration: parsed.municipalRegistration || '1618',
          municipalProvider: 'PADRAO_NACIONAL',
          fiscalEnvironment: 'HOMOLOGACAO',
          serviceCode:
            !parsed.serviceCode || parsed.serviceCode === '01.07' || parsed.serviceCode === '010701'
              ? '080201'
              : parsed.serviceCode,
          cnaePrincipal:
            !parsed.cnaePrincipal || parsed.cnaePrincipal === '6202-3/00'
              ? '8599-6/04'
              : parsed.cnaePrincipal,
          cNbs: !parsed.cNbs || parsed.cNbs === '115013000' ? '122051900' : parsed.cNbs,
          certificateStatus: 'MISSING',
          certificatePassword: undefined,
        };
      } catch {
        return initialCompanySettings;
      }
    }
    return initialCompanySettings;
  });

  // Certificate credentials persisted encrypted in browser IndexedDB vault (AES-GCM)
  const [certPfxBase64, setCertPfxBase64] = useState<string>('');
  const [certPasswordMem, setCertPasswordMem] = useState<string>('');
  const [serverCertStatus, setServerCertStatus] = useState<ServerCertStatus>({ configured: false });

  const certSource: 'memory' | 'server_env' | 'none' = certPfxBase64
    ? 'memory'
    : serverCertStatus.configured
    ? 'server_env'
    : 'none';
  const hasLoadedCert = certSource !== 'none';

  const setInMemoryCertificate = (pfxBase64: string, password: string) => {
    setCertPfxBase64(pfxBase64);
    setCertPasswordMem(password);
    void saveVaultItem('a1_cert', JSON.stringify({ pfxBase64, password }));
  };

  const clearInMemoryCertificate = () => {
    setCertPfxBase64('');
    setCertPasswordMem('');
    void deleteVaultItem('a1_cert');
  };

  // Kiwify API clientSecret persisted encrypted in browser IndexedDB vault (AES-GCM)
  const [kiwifySecretMem, setKiwifySecretState] = useState<string>('');
  const [kiwifyServerConfigured, setKiwifyServerConfigured] = useState<boolean>(false);
  const [isSyncingKiwify, setIsSyncingKiwify] = useState<boolean>(false);
  const [kiwifySyncError, setKiwifySyncError] = useState<string | null>(null);
  const hasKiwifySecret = Boolean(kiwifySecretMem.trim() || kiwifyServerConfigured);

  const setKiwifySecretMem = (secret: string) => {
    const clean = secret.trim();
    setKiwifySecretState(clean);
    if (clean) {
      void saveVaultItem('kiwify_client_secret', clean);
    } else {
      void deleteVaultItem('kiwify_client_secret');
    }
  };

  // Hotmart API credentials persisted encrypted in browser IndexedDB vault (AES-GCM)
  const [hotmartSecretMem, setHotmartSecretState] = useState<string>('');
  const [hotmartBasicMem, setHotmartBasicState] = useState<string>('');
  const [hotmartServerConfigured, setHotmartServerConfigured] = useState<boolean>(false);
  const [isSyncingHotmart, setIsSyncingHotmart] = useState<boolean>(false);
  const [hotmartSyncError, setHotmartSyncError] = useState<string | null>(null);
  const hasHotmartSecret = Boolean(hotmartSecretMem.trim() || hotmartBasicMem.trim() || hotmartServerConfigured);

  const setHotmartSecretMem = (secret: string) => {
    const clean = secret.trim();
    setHotmartSecretState(clean);
    if (clean) {
      void saveVaultItem('hotmart_client_secret', clean);
    } else {
      void deleteVaultItem('hotmart_client_secret');
    }
  };

  const setHotmartBasicMem = (basicToken: string) => {
    const clean = basicToken.trim();
    setHotmartBasicState(clean);
    if (clean) {
      void saveVaultItem('hotmart_basic_token', clean);
    } else {
      void deleteVaultItem('hotmart_basic_token');
    }
  };

  // Persistent per-product fiscal classification (COURSE -> NFS-e, EBOOK -> NF-e Modelo 55)
  const normalizeProductKey = (name?: string, productId?: string) => {
    const raw = (name || productId || 'produto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    return raw.replace(/\s+/g, ' ');
  };

  const [productRules, setProductRules] = useState<Record<string, ProductFiscalRule>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PRODUCT_RULES);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const productRulesRef = useRef(productRules);
  productRulesRef.current = productRules;

  const getProductFiscalCategory = (productName: string, productId?: string): ProductFiscalCategory => {
    const rules = productRulesRef.current;
    const byName = rules[normalizeProductKey(productName)];
    if (byName) return byName.category;
    if (productId) {
      const byId = rules[normalizeProductKey(productId)];
      if (byId) return byId.category;
    }
    // Smart initial default before user overrides: detect ebook/livro keywords
    const lower = (productName || '').toLowerCase();
    if (/\b(e-?book|livro digital|pdf|guia digital)\b/i.test(lower)) {
      return 'EBOOK';
    }
    return 'COURSE';
  };

  const resolveCfopForInvoice = (
    customer: { state?: string; country?: string; isInternational?: boolean; ieIndicator?: '1' | '2' | '9'; stateRegistration?: string; document?: string },
    isIntl: boolean | undefined,
    comp: CompanySettings
  ): string => {
    const exportFlag =
      Boolean(isIntl || customer.isInternational) ||
      (customer.country && !['BR', 'BRA', 'BRASIL', 'BRAZIL'].includes(customer.country.trim().toUpperCase())) ||
      (customer.state || '').trim().toUpperCase() === 'EX';
    if (exportFlag) return comp.nfeEbookCfopExportacao || '7101';
    const emitUf = (comp.address?.state || 'SC').trim().toUpperCase();
    const destUf = (customer.state || emitUf).trim().toUpperCase();
    if (destUf === emitUf) return comp.nfeEbookCfopInterno || '5101';
    const docDigits = (customer.document || '').replace(/\D/g, '');
    const isContrib =
      docDigits.length === 14 &&
      (customer.ieIndicator === '1' || (customer.stateRegistration || '').replace(/\D/g, '').length >= 8);
    return isContrib ? (comp.nfeEbookCfopInterContrib || '6101') : (comp.nfeEbookCfopInterNaoContrib || '6107');
  };

  const setProductFiscalCategory = (
    productName: string,
    category: ProductFiscalCategory,
    productId?: string
  ) => {
    const key = normalizeProductKey(productName, productId);
    const activeComp = companyRef.current;
    const rule: ProductFiscalRule = {
      productKey: key,
      productName: productName.trim() || key,
      category,
      ncm: category === 'EBOOK' ? activeComp.nfeEbookNcm || '49019900' : undefined,
      serviceCode: category === 'COURSE' ? activeComp.serviceCode || '080201' : undefined,
      updatedAt: new Date().toISOString(),
    };

    setProductRules(prev => {
      const next = { ...prev, [key]: rule };
      if (productId) {
        const idKey = normalizeProductKey(productId);
        if (idKey && idKey !== key) {
          next[idKey] = { ...rule, productKey: idKey };
        }
      }
      productRulesRef.current = next;
      try {
        localStorage.setItem(STORAGE_KEYS.PRODUCT_RULES, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });

    // Immediately update pending invoices & sales matching this product (never mutates already EMITIDA notes)
    const nextModel: InvoiceModel = category === 'EBOOK' ? 'NF-e' : 'NFS-e';
    setSales(prev => {
      const updated = prev.map(s => {
        if (normalizeProductKey(s.productName, s.productId) !== key && (!productId || s.productId !== productId)) {
          return s;
        }
        return { ...s, productCategory: category };
      });
      salesRef.current = updated;
      return updated;
    });

    setInvoices(prev => {
      const updated = prev.map(inv => {
        if (inv.status !== 'PENDENTE' && inv.status !== 'ERRO') return inv;
        const matchesName = normalizeProductKey(inv.productName, inv.productId) === key;
        const matchesId = Boolean(productId && inv.productId && inv.productId === productId);
        if (!matchesName && !matchesId) return inv;

        const cfop = category === 'EBOOK' ? resolveCfopForInvoice(inv.customer, inv.isInternational, activeComp) : undefined;
        const ncm = category === 'EBOOK' ? activeComp.nfeEbookNcm || '49019900' : undefined;
        const description =
          category === 'EBOOK'
            ? `E-book Digital (Imune Art. 150, VI, d CF/88): ${inv.productName}`
            : `Curso, treinamento e material educacional digital: ${inv.productName}`;

        return {
          ...inv,
          model: nextModel,
          productCategory: category,
          cfop,
          ncm,
          description,
          cnae: category === 'EBOOK' ? '4761-0/01' : activeComp.cnaePrincipal || '8599-6/04',
        };
      });
      invoicesRef.current = updated;
      return updated;
    });
  };

  const [platforms, setPlatforms] = useState<PlatformConfig[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PLATFORMS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((p: PlatformConfig) => ({ ...p, clientSecret: '' }));
        }
      } catch {
        // fallback
      }
    }
    return initialPlatforms;
  });

  const hasHydratedIdbRef = useRef<boolean>(false);

  const [sales, setSales] = useState<Sale[]>(() => generateInitialInvoices().sales);
  const [invoices, setInvoices] = useState<FiscalInvoice[]>(() => generateInitialInvoices().invoices);
  const [hasHydratedIdb, setHasHydratedIdb] = useState(false);

  // Live refs for race-free sequential auto-transmission queue
  const companyRef = useRef(company);
  companyRef.current = company;
  const platformsRef = useRef(platforms);
  platformsRef.current = platforms;
  const salesRef = useRef(sales);
  salesRef.current = sales;
  const invoicesRef = useRef(invoices);
  invoicesRef.current = invoices;
  const nextDpsNumberRef = useRef<number>(Math.max(1, Number(company.nextDpsNumber) || 1));
  const nextNfeNumberRef = useRef<number>(Math.max(1, Number(company.nextNfeNumber) || 1));
  const autoQueueBusyRef = useRef<boolean>(false);
  const autoFailedIdsRef = useRef<Set<string>>(new Set());
  const autoCancelFailedIdsRef = useRef<Set<string>>(new Set());

  const [autoTransmitState, setAutoTransmitState] = useState<{
    isRunning: boolean;
    currentInvoiceId: string | null;
    currentCustomerName: string | null;
    eligibleCount: number;
    eligibleCancelCount: number;
    transmittedSessionCount: number;
    cancelledSessionCount: number;
    failedSessionCount: number;
    lastRunAt: string | null;
    lastMessage: string | null;
  }>({
    isRunning: false,
    currentInvoiceId: null,
    currentCustomerName: null,
    eligibleCount: 0,
    eligibleCancelCount: 0,
    transmittedSessionCount: 0,
    cancelledSessionCount: 0,
    failedSessionCount: 0,
    lastRunAt: null,
    lastMessage: null,
  });

  const [monthlyClosings, setMonthlyClosings] = useState<MonthlyClosing[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CLOSINGS);
      return saved ? JSON.parse(saved) : initialMonthlyClosings;
    } catch {
      return initialMonthlyClosings;
    }
  });

  const VALID_VIEWS = [
    'dashboard',
    'vendas',
    'notas',
    'fechamento',
    'apps',
    'portal_contador',
    'configuracoes',
    'api_docs',
    'produtos',
    'clientes',
  ];

  const [currentView, setCurrentViewState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const hashView = window.location.hash.replace(/^#\/?/, '').trim();
      if (VALID_VIEWS.includes(hashView)) return hashView;
      try {
        const savedView = localStorage.getItem('tributoflow_current_view');
        if (savedView && VALID_VIEWS.includes(savedView)) return savedView;
      } catch {
        // ignore storage errors
      }
    }
    return 'dashboard';
  });

  const setCurrentView = (view: string) => {
    const nextView = VALID_VIEWS.includes(view) ? view : 'dashboard';
    setCurrentViewState(nextView);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('tributoflow_current_view', nextView);
      } catch {
        // ignore storage errors
      }
      if (window.location.hash !== `#${nextView}`) {
        try {
          window.history.replaceState(null, '', `#${nextView}`);
        } catch {
          window.location.hash = nextView;
        }
      }
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('tributoflow_current_view', currentView);
    } catch {
      // ignore storage errors
    }
    if (window.location.hash !== `#${currentView}`) {
      try {
        window.history.replaceState(null, '', `#${currentView}`);
      } catch {
        // ignore history errors
      }
    }
  }, [currentView]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleHashChange = () => {
      const hashView = window.location.hash.replace(/^#\/?/, '').trim();
      if (VALID_VIEWS.includes(hashView)) {
        setCurrentViewState(hashView);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);
  const [dateFilter, setDateFilter] = useState<DateFilter>(() => {
    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
    ];
    const start = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const end = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return {
      start,
      end,
      label: `Este mês (${monthNames[monthIndex]}/${year})`,
    };
  });

  const [selectedInvoiceForDanfe, setSelectedInvoiceForDanfe] = useState<FiscalInvoice | null>(null);
  const [selectedInvoiceForSoapLogs, setSelectedInvoiceForSoapLogs] = useState<FiscalInvoice | null>(null);
  const [selectedPlatformForModal, setSelectedPlatformForModal] = useState<PlatformConfig | null>(null);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState<boolean>(false);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState<boolean>(false);

  // Hydrate encrypted local vault + large sales/invoices from IndexedDB (never overflows 5MB localStorage)
  useEffect(() => {
    let cancelled = false;

    const hydrateAll = async () => {
      // 0. Free bloated legacy localStorage keys that could hit Chrome's 5MB quota
      try {
        localStorage.removeItem(STORAGE_KEYS.SALES);
        localStorage.removeItem(STORAGE_KEYS.INVOICES);
        localStorage.removeItem('tributoflow_sales_v7');
        localStorage.removeItem('tributoflow_invoices_v7');
      } catch {
        // ignore
      }

      // 0.5 Restore persisted sales & invoices from IndexedDB (supports tens of thousands of records)
      const [idbSales, idbInvoices] = await Promise.all([
        loadAppData<Sale[]>(STORAGE_KEYS.SALES),
        loadAppData<FiscalInvoice[]>(STORAGE_KEYS.INVOICES),
      ]);
      if (!cancelled) {
        if (Array.isArray(idbSales) && idbSales.length > 0) {
          setSales(idbSales);
        }
        if (Array.isArray(idbInvoices) && idbInvoices.length > 0) {
          // Recalculate pending/error invoices against current company tax & service code settings
          const refreshedInvoices = idbInvoices.map(inv => {
            if (inv.status !== 'PENDENTE' && inv.status !== 'ERRO') return inv;
            const recalculatedTaxes = calculateTaxes(inv.grossAmount, company);
            const nextServiceCode =
              !inv.serviceCode || inv.serviceCode === '010701' || inv.serviceCode === '01.07'
                ? company.serviceCode || '080201'
                : inv.serviceCode;
            const nextCnae =
              !inv.cnae || inv.cnae === '6202-3/00'
                ? company.cnaePrincipal || '8599-6/04'
                : inv.cnae;
            const nextDescription = inv.description?.startsWith('Licenciamento e acesso a plataforma de conteúdo digital:')
              ? inv.description.replace(
                  'Licenciamento e acesso a plataforma de conteúdo digital:',
                  'Curso, treinamento e material educacional digital:'
                )
              : inv.description;
            const sameTaxes =
              inv.taxes &&
              inv.taxes.effectiveRate === recalculatedTaxes.effectiveRate &&
              inv.taxes.totalTax === recalculatedTaxes.totalTax &&
              inv.taxes.regime === recalculatedTaxes.regime;
            if (
              sameTaxes &&
              nextServiceCode === inv.serviceCode &&
              nextCnae === inv.cnae &&
              nextDescription === inv.description
            ) {
              return inv;
            }
            return {
              ...inv,
              serviceCode: nextServiceCode,
              cnae: nextCnae,
              description: nextDescription,
              taxes: recalculatedTaxes,
              netAmount: Number((inv.grossAmount - recalculatedTaxes.totalTax).toFixed(2)),
            };
          });
          setInvoices(refreshedInvoices);
        }
        hasHydratedIdbRef.current = true;
        setHasHydratedIdb(true);
      }

      // 1. Restore A1 certificate from encrypted IndexedDB vault if saved previously
      const savedCertRaw = await loadVaultItem('a1_cert');
      if (!cancelled && savedCertRaw) {
        try {
          const parsed = JSON.parse(savedCertRaw);
          if (parsed?.pfxBase64 && parsed?.password) {
            setCertPfxBase64(parsed.pfxBase64);
            setCertPasswordMem(parsed.password);
            setCompany(prev => ({
              ...prev,
              certificateStatus: 'ACTIVE',
            }));
          }
        } catch {
          // ignore malformed vault record
        }
      }

      // 2. Check server-side A1 certificate env
      const status = await fetchServerCertStatus();
      if (!cancelled) {
        setServerCertStatus(status);
        if (status.configured) {
          setCompany(prev => ({
            ...prev,
            certificateStatus: status.isExpired ? 'EXPIRED' : 'ACTIVE',
            certificateSubject: status.subjectCN,
            certificateIssuer: status.issuerCN,
            certificateCnpj: status.cnpj,
            certificateExpiryDate: status.validTo ? status.validTo.slice(0, 10) : prev.certificateExpiryDate,
            certificateFileName: prev.certificateFileName || 'Variável de Ambiente (Servidor)',
          }));
        }
      }

      // 3. Restore Kiwify Client Secret from encrypted IndexedDB vault (or migrate from legacy v7) & auto-sync
      const [vaultSecret, kiwifyStatus] = await Promise.all([
        loadVaultItem('kiwify_client_secret'),
        fetchKiwifyServerStatus(),
      ]);

      if (cancelled) return;

      let effectiveSecret = vaultSecret || '';
      let migratedClientId: string | undefined;
      let migratedAccountId: string | undefined;

      if (!effectiveSecret) {
        try {
          const legacyRaw = localStorage.getItem('tributoflow_platforms_v7');
          if (legacyRaw) {
            const legacyList = JSON.parse(legacyRaw);
            const legacyKw = Array.isArray(legacyList)
              ? legacyList.find((p: any) => p?.id === 'kiwify')
              : null;
            const rawSecret = typeof legacyKw?.clientSecret === 'string' ? legacyKw.clientSecret.trim() : '';
            const isRealSecret = rawSecret.length > 0 && !/^[•*]+$/.test(rawSecret);

            if (legacyKw?.clientId || legacyKw?.accountId) {
              migratedClientId = legacyKw.clientId || undefined;
              migratedAccountId = legacyKw.accountId || undefined;
              setPlatforms(prev =>
                prev.map(p =>
                  p.id === 'kiwify'
                    ? {
                        ...p,
                        clientId: legacyKw.clientId || p.clientId,
                        accountId: legacyKw.accountId || p.accountId,
                      }
                    : p
                )
              );
            }

            if (isRealSecret) {
              effectiveSecret = rawSecret;
              await saveVaultItem('kiwify_client_secret', rawSecret);
              // Scrub plaintext secret from legacy localStorage entry
              const scrubbed = legacyList.map((p: any) => (p?.id === 'kiwify' ? { ...p, clientSecret: '' } : p));
              localStorage.setItem('tributoflow_platforms_v7', JSON.stringify(scrubbed));
            }
          }
        } catch {
          // ignore malformed legacy data
        }
      }

      setKiwifyServerConfigured(kiwifyStatus.configured);
      if (effectiveSecret) {
        setKiwifySecretState(effectiveSecret);
      }

      if (effectiveSecret || kiwifyStatus.configured) {
        void syncKiwifySales({
          clientId: migratedClientId,
          clientSecret: effectiveSecret || undefined,
          accountId: migratedAccountId,
        });
      }

      // 4. Restore Hotmart encrypted credentials & server status
      const [hmSecret, hmBasic, hmStatus] = await Promise.all([
        loadVaultItem('hotmart_client_secret'),
        loadVaultItem('hotmart_basic_token'),
        fetchHotmartServerStatus(),
      ]);
      if (cancelled) return;
      setHotmartServerConfigured(hmStatus.configured);
      if (hmSecret) setHotmartSecretState(hmSecret);
      if (hmBasic) setHotmartBasicState(hmBasic);

      const hmPlatform = platformsRef.current.find(p => p.id === 'hotmart');
      if (hmPlatform?.enabled && (hmSecret || hmBasic || hmStatus.configured)) {
        void syncHotmartSales({
          clientId: hmPlatform.clientId || undefined,
          clientSecret: hmSecret || undefined,
          basicToken: hmBasic || undefined,
        });
      }
    };

    void hydrateAll();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync lightweight config to localStorage (safely wrapped so QuotaExceededError can never crash React)
  useEffect(() => {
    try {
      const { certificatePassword: _omit, ...safeCompany } = company;
      localStorage.setItem(STORAGE_KEYS.COMPANY, JSON.stringify(safeCompany));
    } catch {
      // ignore storage quota errors
    }
  }, [company]);

  useEffect(() => {
    try {
      const safePlatforms = platforms.map(({ clientSecret: _omit, ...rest }) => ({ ...rest, clientSecret: '' }));
      localStorage.setItem(STORAGE_KEYS.PLATFORMS, JSON.stringify(safePlatforms));
    } catch {
      // ignore storage quota errors
    }
  }, [platforms]);

  // Persist large sales & invoices lists in IndexedDB (hundreds of MB capacity, never hits 5MB localStorage limit)
  useEffect(() => {
    if (!hasHydratedIdbRef.current && sales.length === 0) return;
    void saveAppData(STORAGE_KEYS.SALES, sales);
  }, [sales]);

  useEffect(() => {
    if (!hasHydratedIdbRef.current && invoices.length === 0) return;
    void saveAppData(STORAGE_KEYS.INVOICES, invoices);
  }, [invoices]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CLOSINGS, JSON.stringify(monthlyClosings));
    } catch {
      // ignore storage quota errors
    }
  }, [monthlyClosings]);

  // Poll backend for real webhooks received while running
  useEffect(() => {
    const fetchReceivedEvents = async () => {
      try {
        const res = await fetch('/api/webhooks/history');
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.events)) {
          data.events.forEach((evt: any) => {
            if (evt.platform === 'kiwify' && evt.body) {
              processKiwifyWebhook(evt.body);
            } else if (evt.platform === 'hotmart' && evt.body) {
              processHotmartWebhook(evt.body);
            }
          });
        }
      } catch (e) {
        // Ignore polling errors
      }
    };

    fetchReceivedEvents();
    const interval = setInterval(fetchReceivedEvents, 4000);
    return () => clearInterval(interval);
  }, []);

  const updateCompany = (settings: Partial<CompanySettings>) => {
    const taxKeys: Array<keyof CompanySettings> = [
      'taxRegime',
      'simplesAnexo',
      'fatorRActive',
      'customEffectiveRate',
      'rbt12',
      'payroll12',
      'defaultIssRate',
    ];
    const hasTaxChange = taxKeys.some(k => Object.prototype.hasOwnProperty.call(settings, k));
    const hasServiceMetaChange =
      Object.prototype.hasOwnProperty.call(settings, 'serviceCode') ||
      Object.prototype.hasOwnProperty.call(settings, 'cnaePrincipal');

    if (typeof settings.nextDpsNumber === 'number' && !Number.isNaN(settings.nextDpsNumber)) {
      nextDpsNumberRef.current = Math.max(1, settings.nextDpsNumber);
    }
    if (typeof settings.nextNfeNumber === 'number' && !Number.isNaN(settings.nextNfeNumber)) {
      nextNfeNumberRef.current = Math.max(1, settings.nextNfeNumber);
    }

    setCompany(prev => {
      const nextCompany = { ...prev, ...settings };
      companyRef.current = nextCompany;
      if (hasTaxChange || hasServiceMetaChange) {
        setInvoices(prevInvoices =>
          prevInvoices.map(inv => {
            if (inv.status !== 'PENDENTE' && inv.status !== 'ERRO') return inv;
            const newTaxes = hasTaxChange ? calculateTaxes(inv.grossAmount, nextCompany) : inv.taxes;
            return {
              ...inv,
              serviceCode: hasServiceMetaChange ? nextCompany.serviceCode : inv.serviceCode,
              cnae: hasServiceMetaChange ? nextCompany.cnaePrincipal : inv.cnae,
              taxes: newTaxes,
              netAmount: Number((inv.grossAmount - newTaxes.totalTax).toFixed(2)),
            };
          })
        );
      }
      return nextCompany;
    });
  };

  const updatePlatform = (platformId: PlatformId, config: Partial<PlatformConfig>) => {
    setPlatforms(prev => {
      const next = prev.map(p => (p.id === platformId ? { ...p, ...config } : p));
      platformsRef.current = next;
      return next;
    });
  };

  const emitInvoice = (invoiceId: string) => {
    setInvoices(prev =>
      prev.map(inv => {
        if (inv.id !== invoiceId) return inv;
        const now = new Date();
        const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        
        return {
          ...inv,
          status: 'EMITIDA',
          issuedAt: formattedDate,
          scheduledFor: undefined,
          emailSent: true,
        };
      })
    );

    // Update sale status too
    setSales(prev =>
      prev.map(s => {
        if (s.invoiceId === invoiceId) {
          return { ...s, invoiceStatus: 'EMITIDA' };
        }
        return s;
      })
    );
  };

  const emitBatchInvoices = (invoiceIds: string[]) => {
    invoiceIds.forEach(id => emitInvoice(id));
  };

  const transmitInvoiceDirect = async (
    invoiceId: string,
    provider: MunicipalProvider = 'PADRAO_NACIONAL',
    environment?: FiscalEnvironment
  ): Promise<DirectTransmissionResult> => {
    const activeCompany = companyRef.current;
    const effectiveEnv: FiscalEnvironment =
      environment || activeCompany.fiscalEnvironment || 'HOMOLOGACAO';
    const inv = invoicesRef.current.find(i => i.id === invoiceId);
    if (!inv) throw new Error('Nota fiscal não encontrada.');

    const linkedSale = salesRef.current.find(s => s.id === inv.saleId);
    const isSimulatedNote =
      Boolean(inv.isSimulated) ||
      Boolean(linkedSale?.isSimulated) ||
      inv.id.startsWith('inv_sim_') ||
      inv.saleId.startsWith('sale_sim_') ||
      Boolean(linkedSale?.id?.startsWith('sale_sim_'));

    if (isSimulatedNote && effectiveEnv === 'PRODUCAO') {
      const blockedMsg =
        'Bloqueio de segurança: notas simuladas pelo app JAMAIS podem ser emitidas em Produção Oficial. Altere para Homologação para testar.';
      setInvoices(prev => {
        const updated = prev.map(i =>
          i.id === invoiceId
            ? {
                ...i,
                lastTransmissionError: blockedMsg,
                sefinErrors: [{ codigo: 'SIMULATED_PROD_BLOCKED', descricao: blockedMsg }],
              }
            : i
        );
        invoicesRef.current = updated;
        return updated;
      });
      return {
        success: false,
        httpStatus: 403,
        officialNumber: inv.number,
        municipalProtocol: '',
        municipalAuthCode: '',
        municipalUrl: '',
        authorizedAt: '',
        provider: 'PADRAO_NACIONAL',
        environment: effectiveEnv,
        endpointUrl: '',
        dpsId: '',
        soapRequestXml: '',
        soapResponseXml: '',
        signedXml: '',
        errors: [{ codigo: 'SIMULATED_PROD_BLOCKED', descricao: blockedMsg }],
        message: blockedMsg,
      };
    }

    const resolvedCategory = inv.productCategory || getProductFiscalCategory(inv.productName, inv.productId);
    const isNfe55 = inv.model === 'NF-e' || resolvedCategory === 'EBOOK';

    if (isNfe55) {
      // --- ROUTE TO OFFICIAL SEFAZ-SC (SVRS) NF-e MODELO 55 FOR E-BOOKS ---
      const activeNfeSeries = (activeCompany.nfeSeries || '2').replace(/\D/g, '') || '2';
      const nextNfeNum = Math.max(
        1,
        nextNfeNumberRef.current || 1,
        Number(activeCompany.nextNfeNumber) || 1
      );
      const invToSend: FiscalInvoice = {
        ...inv,
        model: 'NF-e',
        productCategory: 'EBOOK',
        series: activeNfeSeries,
        rpsNumber: String(nextNfeNum),
      };

      const result = await transmitNfeDirect(
        invToSend,
        activeCompany,
        effectiveEnv,
        certPfxBase64 || undefined,
        certPasswordMem || undefined,
        linkedSale?.paymentMethod
      );

      if (result.success) {
        const advancedNext = nextNfeNum + 1;
        nextNfeNumberRef.current = Math.max(nextNfeNumberRef.current, advancedNext);
        setCompany(prev => {
          const updated = {
            ...prev,
            nfeSeries: activeNfeSeries,
            nextNfeNumber: Math.max(prev.nextNfeNumber || 1, advancedNext),
          };
          companyRef.current = updated;
          return updated;
        });

        setInvoices(prev => {
          const updated = prev.map(i => {
            if (i.id !== invoiceId) return i;
            return {
              ...i,
              model: 'NF-e' as const,
              productCategory: 'EBOOK' as const,
              series: invToSend.series,
              rpsNumber: invToSend.rpsNumber,
              cfop: result.cfop || i.cfop,
              ncm: result.ncm || i.ncm || activeCompany.nfeEbookNcm || '49019900',
              status: 'EMITIDA' as const,
              issuedAt: result.authorizedAt,
              transmissionMode: 'DIRETO_PREFEITURA' as const,
              municipalProvider: 'PADRAO_NACIONAL' as const,
              environment: result.environment,
              municipalProtocol: result.nfeProtocol || result.municipalProtocol,
              nfeProtocol: result.nfeProtocol || result.municipalProtocol,
              officialInvoiceNumber: result.officialNumber,
              municipalAuthCode: result.chaveAcesso || result.municipalAuthCode,
              chaveAcessoNacional: result.chaveAcesso,
              dpsId: result.dpsId,
              nfseXmlNacional: result.nfseXml,
              sefinEndpointUrl: result.endpointUrl,
              municipalUrl: result.municipalUrl,
              authorizedAt: result.authorizedAt,
              soapRequestXml: result.soapRequestXml,
              soapResponseXml: result.soapResponseXml,
              signedXml: result.signedXml,
              verificationCode: result.chaveAcesso || result.municipalAuthCode,
              accessKey: result.chaveAcesso || i.accessKey,
              number: result.officialNumber.replace('/', ''),
              scheduledFor: undefined,
              sefinErrors: [],
              lastTransmissionError: undefined,
              emailSent: true,
            };
          });
          invoicesRef.current = updated;
          return updated;
        });

        setSales(prev => {
          const updated = prev.map(s => (s.invoiceId === invoiceId ? { ...s, invoiceStatus: 'EMITIDA' as const } : s));
          salesRef.current = updated;
          return updated;
        });
      } else {
        // SEFAZ duplicate NF-e rejection codes (204 = Duplicidade, 539 = Duplicidade com diferença na chave)
        const isDuplicateNfe =
          result.cStat === '204' ||
          result.cStat === '539' ||
          result.errors?.some(e => e.codigo === '204' || e.codigo === '539');
        if (isDuplicateNfe) {
          const advancedNext = nextNfeNum + 1;
          nextNfeNumberRef.current = Math.max(nextNfeNumberRef.current, advancedNext);
          setCompany(prev => {
            const updated = {
              ...prev,
              nfeSeries: activeNfeSeries,
              nextNfeNumber: Math.max(prev.nextNfeNumber || 1, advancedNext),
            };
            companyRef.current = updated;
            return updated;
          });
        }

        setInvoices(prev => {
          const updated = prev.map(i => {
            if (i.id !== invoiceId) return i;
            return {
              ...i,
              model: 'NF-e' as const,
              series: invToSend.series,
              rpsNumber: invToSend.rpsNumber,
              cfop: result.cfop || i.cfop,
              ncm: result.ncm || i.ncm,
              status: 'PENDENTE' as const,
              environment: result.environment,
              sefinEndpointUrl: result.endpointUrl,
              soapRequestXml: result.soapRequestXml || i.soapRequestXml,
              soapResponseXml: result.soapResponseXml || i.soapResponseXml,
              signedXml: result.signedXml || i.signedXml,
              sefinErrors: result.errors,
              lastTransmissionError: result.message,
            };
          });
          invoicesRef.current = updated;
          return updated;
        });
      }

      return result;
    }

    // --- ROUTE TO OFFICIAL SEFIN NACIONAL (NFS-e PADRÃO NACIONAL v1.01) FOR COURSES / VIDEO AULAS ---
    const activeSeries = (activeCompany.dpsSeries || '2').replace(/\D/g, '') || '2';
    const nextNum = Math.max(
      1,
      nextDpsNumberRef.current || 1,
      Number(activeCompany.nextDpsNumber) || 1
    );
    const invToSend: FiscalInvoice = {
      ...inv,
      model: 'NFS-e',
      productCategory: 'COURSE',
      series: activeSeries,
      rpsNumber: String(nextNum),
    };

    const result = await transmitDirectToPrefeitura(
      invToSend,
      activeCompany,
      provider,
      effectiveEnv,
      certPfxBase64 || undefined,
      certPasswordMem || undefined
    );

    if (result.success) {
      const advancedNext = nextNum + 1;
      nextDpsNumberRef.current = Math.max(nextDpsNumberRef.current, advancedNext);
      setCompany(prev => {
        const updated = {
          ...prev,
          dpsSeries: activeSeries,
          nextDpsNumber: Math.max(prev.nextDpsNumber || 1, advancedNext),
        };
        companyRef.current = updated;
        return updated;
      });

      setInvoices(prev => {
        const updated = prev.map(i => {
          if (i.id !== invoiceId) return i;
          return {
            ...i,
            series: invToSend.series,
            rpsNumber: invToSend.rpsNumber,
            status: 'EMITIDA' as const,
            issuedAt: result.authorizedAt,
            transmissionMode: 'DIRETO_PREFEITURA' as const,
            municipalProvider: 'PADRAO_NACIONAL' as const,
            environment: result.environment,
            municipalProtocol: result.municipalProtocol,
            officialInvoiceNumber: result.officialNumber,
            municipalAuthCode: result.chaveAcesso || result.municipalAuthCode,
            chaveAcessoNacional: result.chaveAcesso,
            dpsId: result.dpsId,
            nfseXmlNacional: result.nfseXml,
            sefinEndpointUrl: result.endpointUrl,
            municipalUrl: result.municipalUrl,
            authorizedAt: result.authorizedAt,
            soapRequestXml: result.soapRequestXml,
            soapResponseXml: result.soapResponseXml,
            signedXml: result.signedXml,
            verificationCode: result.chaveAcesso || result.municipalAuthCode,
            accessKey: result.chaveAcesso || i.accessKey,
            number: result.officialNumber.replace('/', ''),
            scheduledFor: undefined,
            sefinErrors: [],
            lastTransmissionError: undefined,
            emailSent: true,
          };
        });
        invoicesRef.current = updated;
        return updated;
      });

      setSales(prev => {
        const updated = prev.map(s => (s.invoiceId === invoiceId ? { ...s, invoiceStatus: 'EMITIDA' as const } : s));
        salesRef.current = updated;
        return updated;
      });
    } else {
      const isDuplicateDps =
        result.errors?.some(e => e.codigo === 'E0014') ||
        (result.message || '').includes('E0014');
      if (isDuplicateDps) {
        const advancedNext = nextNum + 1;
        nextDpsNumberRef.current = Math.max(nextDpsNumberRef.current, advancedNext);
        setCompany(prev => {
          const updated = {
            ...prev,
            dpsSeries: activeSeries,
            nextDpsNumber: Math.max(prev.nextDpsNumber || 1, advancedNext),
          };
          companyRef.current = updated;
          return updated;
        });
      }

      setInvoices(prev => {
        const updated = prev.map(i => {
          if (i.id !== invoiceId) return i;
          return {
            ...i,
            series: invToSend.series,
            rpsNumber: invToSend.rpsNumber,
            status: 'PENDENTE' as const,
            municipalProvider: 'PADRAO_NACIONAL' as const,
            environment: result.environment,
            dpsId: result.dpsId || i.dpsId,
            sefinEndpointUrl: result.endpointUrl,
            soapRequestXml: result.soapRequestXml || i.soapRequestXml,
            soapResponseXml: result.soapResponseXml || i.soapResponseXml,
            signedXml: result.signedXml || i.signedXml,
            sefinErrors: result.errors,
            lastTransmissionError: result.message,
          };
        });
        invoicesRef.current = updated;
        return updated;
      });
    }

    return result;
  };

  const cancelInvoice = async (
    invoiceId: string,
    reason: string
  ): Promise<{ success: boolean; message: string }> => {
    const activeCompany = companyRef.current;
    const inv = invoicesRef.current.find(i => i.id === invoiceId);
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    if (inv?.chaveAcessoNacional) {
      if (inv.model === 'NF-e') {
        // Official NF-e Modelo 55 Cancellation Event 110111 on SEFAZ-SC (SVRS)
        const cancelRes = await cancelNfeDirect({
          chaveAcesso: inv.chaveAcessoNacional,
          protocol: inv.nfeProtocol || inv.municipalProtocol || '',
          cnpjAutor: activeCompany.cnpj,
          justificativa: reason,
          environment: inv.environment || activeCompany.fiscalEnvironment || 'HOMOLOGACAO',
          pfxBase64: certPfxBase64 || undefined,
          certPassword: certPasswordMem || undefined,
        });
        if (!cancelRes.success) {
          return { success: false, message: cancelRes.message };
        }
      } else {
        // Official NFS-e Cancellation Event e101101 on Sefin Nacional
        const cancelRes = await cancelNfseDirect({
          chaveAcesso: inv.chaveAcessoNacional,
          cnpjAutor: activeCompany.cnpj,
          motivoDesc: reason,
          motivoCode: '2',
          environment: inv.environment || activeCompany.fiscalEnvironment || 'HOMOLOGACAO',
          pfxBase64: certPfxBase64 || undefined,
          certPassword: certPasswordMem || undefined,
        });
        if (!cancelRes.success) {
          return { success: false, message: cancelRes.message };
        }
      }
    }

    setInvoices(prev => {
      const updated = prev.map(item => {
        if (item.id !== invoiceId) return item;
        return {
          ...item,
          status: 'CANCELADA' as const,
          cancelledAt: formattedDate,
          cancellationReason: reason,
        };
      });
      invoicesRef.current = updated;
      return updated;
    });

    setSales(prev => {
      const updated = prev.map(s => (s.invoiceId === invoiceId ? { ...s, invoiceStatus: 'CANCELADA' as const } : s));
      salesRef.current = updated;
      return updated;
    });

    return {
      success: true,
      message: inv?.model === 'NF-e' ? 'NF-e cancelada com sucesso na SEFAZ-SC.' : 'NFS-e cancelada com sucesso.',
    };
  };

  const consultInvoiceSefin = async (invoiceId: string) => {
    const inv = invoices.find(i => i.id === invoiceId);
    if (!inv?.chaveAcessoNacional) {
      return { success: false, message: 'Esta nota ainda não possui Chave de Acesso autorizada pela Sefin Nacional.' };
    }
    const res = await consultNfseDirect({
      chaveAcesso: inv.chaveAcessoNacional,
      environment: inv.environment || company.fiscalEnvironment || 'HOMOLOGACAO',
      pfxBase64: certPfxBase64 || undefined,
      certPassword: certPasswordMem || undefined,
    });
    if (res.success && res.nfseXml) {
      setInvoices(prev =>
        prev.map(i => (i.id === invoiceId ? { ...i, nfseXmlNacional: res.nfseXml, soapResponseXml: res.nfseXml } : i))
      );
    }
    return { success: res.success, message: res.message, nfseXml: res.nfseXml };
  };

  const downloadOfficialDanfsePdf = async (invoiceId: string) => {
    const inv = invoices.find(i => i.id === invoiceId);
    if (!inv) {
      return { success: false, message: 'Nota fiscal não encontrada.' };
    }
    if (!inv.chaveAcessoNacional) {
      return { success: false, message: 'Esta nota ainda não possui Chave de Acesso autorizada pela Sefin Nacional.' };
    }

    try {
      const res = await downloadOfficialDanfse({
        chaveAcesso: inv.chaveAcessoNacional,
        environment: inv.environment || company.fiscalEnvironment || 'HOMOLOGACAO',
        pfxBase64: certPfxBase64 || undefined,
        certPassword: certPasswordMem || undefined,
      });

      if (res.success && res.pdfBase64) {
        const byteCharacters = atob(res.pdfBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `DANFSe_${inv.officialInvoiceNumber || inv.number}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return { success: true, message: 'DANFSe oficial (PDF) baixado do ADN Nacional!' };
      }
    } catch {
      // Fall through to local DANFSe PDF generation below
    }

    // SERPRO's adn.nfse.gov.br/danfse frequently returns HTTP 503 Service Unavailable.
    // Seamlessly generate a print-ready A4 DANFSe PDF directly from the official authorized XML!
    try {
      generateLocalDanfsePdf(inv, company);
      return {
        success: true,
        message:
          'O servidor de PDF do governo (ADN) está temporariamente fora do ar (HTTP 503), então geramos e baixamos seu DANFSe em PDF automaticamente a partir do XML oficial autorizado!',
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Não foi possível gerar o DANFSe PDF.',
      };
    }
  };

  const testSefinMtls = async (): Promise<SefinConnectionTestResult> => {
    return testSefinMtlsConnection({
      ibgeCode: '4201109',
      pfxBase64: certPfxBase64 || undefined,
      certPassword: certPasswordMem || undefined,
    });
  };

  const testSefazNfeStatus = async (env?: FiscalEnvironment) => {
    return testSefazNfeDirect({
      environment: env || companyRef.current.fiscalEnvironment || 'HOMOLOGACAO',
      pfxBase64: certPfxBase64 || undefined,
      certPassword: certPasswordMem || undefined,
    });
  };

  const simulateSale = (input: {
    platform: PlatformId;
    productName: string;
    amount: number;
    paymentMethod: 'PIX' | 'CARTAO_CREDITO' | 'BOLETO';
    customerName: string;
    customerDoc: string;
    customerEmail: string;
    productCategory?: ProductFiscalCategory;
    isInternational?: boolean;
    originalCurrency?: string;
    originalAmount?: number;
    customerCountry?: string;
    customerState?: string;
  }) => {
    const platform = platformsRef.current.find(p => p.id === input.platform);
    const activeComp = companyRef.current;
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const warrantyDate = new Date();
    const warrantyDays = platform?.warrantyDays ?? 7;
    warrantyDate.setDate(warrantyDate.getDate() + warrantyDays);
    const formattedWarranty = `${warrantyDate.getFullYear()}-${String(warrantyDate.getMonth() + 1).padStart(2, '0')}-${String(warrantyDate.getDate()).padStart(2, '0')} 23:59:59`;

    const saleId = `sale_sim_${Date.now()}`;
    const invId = `inv_sim_${Date.now()}`;
    const invStatus: 'EMITIDA' | 'PENDENTE' = 'PENDENTE';

    const category: ProductFiscalCategory =
      input.productCategory || getProductFiscalCategory(input.productName);
    const isEbook = category === 'EBOOK';
    const isIntl = Boolean(input.isInternational);
    const country = isIntl ? (input.customerCountry || 'US') : 'BR';
    const state = isIntl ? 'EX' : (input.customerState || 'SP');

    // Persist the chosen rule for this product so Produtos tab immediately reflects it
    if (input.productCategory) {
      setProductFiscalCategory(input.productName, input.productCategory);
    }

    const newCustomer = {
      id: `cust_${Date.now()}`,
      name: input.customerName,
      document: isIntl ? '' : input.customerDoc,
      email: input.customerEmail,
      city: isIntl ? 'Miami' : state === 'SC' ? 'Florianópolis' : 'São Paulo',
      state,
      country,
      zipCode: isIntl ? '33101' : state === 'SC' ? '88010001' : '01001000',
      street: isIntl ? '100 Biscayne Blvd' : 'Av. Paulista',
      number: '100',
      neighborhood: isIntl ? 'Downtown' : 'Centro',
      isInternational: isIntl,
    };

    const newSale: Sale = {
      id: saleId,
      externalSaleId: `${input.platform.toUpperCase().slice(0, 3)}-${Math.floor(1000000 + Math.random() * 9000000)}`,
      platform: input.platform,
      productName: input.productName,
      productId: `prod_${Date.now()}`,
      productCategory: category,
      amount: input.amount,
      originalCurrency: isIntl ? (input.originalCurrency || 'USD') : 'BRL',
      originalAmount: isIntl ? (input.originalAmount ?? Number((input.amount / 5.8).toFixed(2))) : input.amount,
      isInternational: isIntl,
      paymentMethod: input.paymentMethod,
      installments: 1,
      status: 'approved',
      createdAt: formattedDate,
      paidAt: formattedDate,
      warrantyExpiresAt: formattedWarranty,
      customer: newCustomer,
      invoiceId: invId,
      invoiceStatus: invStatus,
      isSimulated: true,
    };

    const taxes = calculateTaxes(input.amount, activeComp);
    const invoiceNum = (20260000001 + invoicesRef.current.length).toString();
    const cfop = isEbook ? resolveCfopForInvoice(newCustomer, isIntl, activeComp) : undefined;

    const newInvoice: FiscalInvoice = {
      id: invId,
      number: invoiceNum,
      series: isEbook ? (activeComp.nfeSeries || '2') : (activeComp.dpsSeries || '2'),
      rpsNumber: String((isEbook ? (activeComp.nextNfeNumber || 1) : (activeComp.nextDpsNumber || 1)) + invoicesRef.current.length),
      verificationCode: 'PENDENTE',
      accessKey: '',
      saleId: saleId,
      platform: input.platform,
      model: isEbook ? 'NF-e' : 'NFS-e',
      productId: newSale.productId,
      productCategory: category,
      isInternational: isIntl,
      originalCurrency: newSale.originalCurrency,
      originalAmount: newSale.originalAmount,
      cfop,
      ncm: isEbook ? (activeComp.nfeEbookNcm || '49019900') : undefined,
      status: invStatus,
      environment: 'HOMOLOGACAO',
      isSimulated: true,
      issuedAt: formattedDate,
      scheduledFor: `${formattedWarranty} (Aguardando Transmissão — Homologação)`,
      customer: newCustomer,
      productName: input.productName,
      description: isEbook
        ? `E-book Digital (${isIntl ? 'Exportação' : 'Nacional'} — Imune Art. 150, VI, d CF/88): ${input.productName}`
        : `Curso, treinamento e material educacional digital (${isIntl ? 'Exportação de Serviço' : 'Nacional'}): ${input.productName}`,
      serviceCode: activeComp.serviceCode || '080201',
      cnae: isEbook ? '4761-0/01' : (activeComp.cnaePrincipal || '8599-6/04'),
      grossAmount: input.amount,
      netAmount: Number((input.amount - taxes.totalTax).toFixed(2)),
      taxes,
      emailSent: false,
    };

    setSales(prev => [newSale, ...prev]);
    setInvoices(prev => [newInvoice, ...prev]);

    updatePlatform(input.platform, {
      totalSalesProcessed: (platform?.totalSalesProcessed || 0) + 1,
      lastSync: formattedDate,
    });
  };

  const simulateRefund = (saleId: string, reason = 'Estorno ou reembolso confirmado na plataforma de pagamento') => {
    const sale = salesRef.current.find(s => s.id === saleId);
    if (!sale) return;

    const platform = platformsRef.current.find(p => p.id === sale.platform);

    // Mark sale as refunded
    setSales(prev =>
      prev.map(s => (s.id === saleId ? { ...s, status: 'refunded' } : s))
    );

    // If platform cancels invoice on refund, immediately cancel (official e101101 if already authorized)
    if (platform?.cancelOnRefund !== false && sale.invoiceId) {
      void cancelInvoice(sale.invoiceId, reason);
    }
  };

  const processKiwifyWebhook = (payload: any, options?: { isSimulated?: boolean }) => {
    const isSimulatedCall = Boolean(options?.isSimulated);
    try {
      const order = payload.order || payload;
      const orderId = order.order_id || `KW-${Date.now()}`;
      const orderRef = order.order_ref || orderId;

      const platformConfig = platformsRef.current.find(p => p.id === 'kiwify');
      const statusLower = String(order.order_status || '').toLowerCase();
      const eventLower = String(order.webhook_event_type || payload.webhook_event_type || '').toLowerCase();
      const isChargeback =
        statusLower.includes('chargeback') ||
        statusLower.includes('disput') ||
        eventLower.includes('chargeback');
      const isRefundedOrCanceled =
        isChargeback ||
        statusLower === 'refunded' ||
        statusLower === 'canceled' ||
        statusLower === 'cancelled' ||
        statusLower === 'reversed' ||
        statusLower.includes('refund') ||
        statusLower.includes('estorn') ||
        eventLower === 'order_refunded' ||
        eventLower.includes('refund') ||
        eventLower.includes('cancel');

      if (isRefundedOrCanceled) {
        const existingSale = salesRef.current.find(
          s => s.externalSaleId === orderId || s.externalSaleId === orderRef
        );
        if (existingSale) {
          simulateRefund(
            existingSale.id,
            isChargeback
              ? 'Chargeback ou contestacao de pagamento confirmada na Kiwify'
              : 'Reembolso ou estorno de compra confirmado na plataforma Kiwify'
          );
        }
        return;
      }

      // Extract main product name
      const mainProductName = order.Product?.product_name || 'Pacote de Timbres - Aevo Pro 2.0';

      // Extract Order Bumps from various possible Kiwify payload formats
      const bumps = Array.isArray(order.order_bump) 
        ? order.order_bump 
        : Array.isArray(order.OrderBump)
        ? order.OrderBump
        : Array.isArray(order.bumps)
        ? order.bumps
        : Array.isArray(order.items)
        ? order.items.filter((it: any) => it.product_id !== order.Product?.product_id)
        : [];

      const bumpNames = bumps
        .map((b: any) => b.product_name || b.name || b.title)
        .filter(Boolean);

      const fullProductName = bumpNames.length > 0 
        ? `${mainProductName} + Order Bump: ${bumpNames.join(', ')}`
        : mainProductName;

      const customerName = order.Customer?.full_name || order.Customer?.first_name || 'Cliente Kiwify';
      const customerDoc = order.Customer?.CPF || order.Customer?.cnpj || '000.000.000-00';
      const customerEmail = order.Customer?.email || 'cliente@kiwify.com.br';
      
      // Amount in Kiwify comes in cents (e.g. 3790 = R$ 37.90; 5780 = R$ 57.80 with bump)
      const rawCharge = 
        order.Commissions?.charge_amount ?? 
        order.charge_amount ?? 
        order.Commissions?.product_base_price ?? 
        3790;
      
      const amount = typeof rawCharge === 'number' 
        ? (rawCharge > 100 ? rawCharge / 100 : rawCharge) 
        : parseFloat(rawCharge) || 37.90;
      
      const paymentMethod = order.payment_method === 'pix' ? 'PIX' : order.payment_method === 'boleto' ? 'BOLETO' : 'CARTAO_CREDITO';
      const now = new Date();
      const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      
      const warrantyDays = platformConfig?.warrantyDays ?? 7;
      const warrantyDate = new Date();
      warrantyDate.setDate(warrantyDate.getDate() + warrantyDays);
      const formattedWarranty = `${warrantyDate.getFullYear()}-${String(warrantyDate.getMonth() + 1).padStart(2, '0')}-${String(warrantyDate.getDate()).padStart(2, '0')} 23:59:59`;

      // Check if sale already exists: UPDATE IT with the real Kiwify details!
      const existingSale = sales.find(s => s.externalSaleId === orderId || s.externalSaleId === orderRef);
      if (existingSale) {
        setSales(prev =>
          prev.map(s => {
            if (s.id !== existingSale.id) return s;
            return {
              ...s,
              productName: fullProductName,
              amount: amount,
              paymentMethod: paymentMethod,
              paidAt: order.approved_date || s.paidAt,
              customer: {
                ...s.customer,
                name: customerName,
                document: customerDoc,
                email: customerEmail,
              },
            };
          })
        );

        const newTaxes = calculateTaxes(amount, company);
        setInvoices(prev =>
          prev.map(inv => {
            if (inv.saleId !== existingSale.id) return inv;
            return {
              ...inv,
              productName: fullProductName,
              description: `Curso, treinamento e material educacional digital: ${fullProductName}`,
              grossAmount: amount,
              netAmount: amount - newTaxes.totalTax,
              taxes: newTaxes,
              customer: {
                ...inv.customer,
                name: customerName,
                document: customerDoc,
                email: customerEmail,
              },
            };
          })
        );
        return;
      }

      const tsSuffix = Date.now();
      const saleId = isSimulatedCall ? `sale_sim_kw_${tsSuffix}` : `sale_kw_${tsSuffix}`;
      const invId = isSimulatedCall ? `inv_sim_kw_${tsSuffix}` : `inv_kw_${tsSuffix}`;

      // Invoices remain PENDENTE until transmitted
      const invStatus: 'EMITIDA' | 'PENDENTE' = 'PENDENTE';
      const activeComp = companyRef.current;
      const productIdVal = order.Product?.product_id || 'prod_kw';
      const category = getProductFiscalCategory(fullProductName, productIdVal);
      const isEbook = category === 'EBOOK';

      const newCustomer = {
        id: `cust_${tsSuffix}`,
        name: customerName,
        document: customerDoc,
        email: customerEmail,
        city: 'São Paulo',
        state: 'SP',
        country: 'BR',
        isInternational: false,
      };

      const newSale: Sale = {
        id: saleId,
        externalSaleId: orderRef,
        platform: 'kiwify',
        productName: fullProductName,
        productId: productIdVal,
        productCategory: category,
        amount,
        paymentMethod,
        installments: order.installments || 1,
        status: 'approved',
        createdAt: order.created_at || formattedDate,
        paidAt: order.approved_date || formattedDate,
        warrantyExpiresAt: formattedWarranty,
        customer: newCustomer,
        invoiceId: invId,
        invoiceStatus: invStatus,
        isSimulated: isSimulatedCall || undefined,
      };

      const taxes = calculateTaxes(amount, activeComp);
      const invoiceNum = (20260000001 + invoicesRef.current.length).toString();
      const cfop = isEbook ? resolveCfopForInvoice(newCustomer, false, activeComp) : undefined;

      const newInvoice: FiscalInvoice = {
        id: invId,
        number: invoiceNum,
        series: isEbook ? (activeComp.nfeSeries || '2') : (activeComp.dpsSeries || '2'),
        rpsNumber: String((isEbook ? (activeComp.nextNfeNumber || 1) : (activeComp.nextDpsNumber || 1)) + invoicesRef.current.length),
        verificationCode: 'PENDENTE',
        accessKey: '',
        saleId: saleId,
        platform: 'kiwify',
        model: isEbook ? 'NF-e' : 'NFS-e',
        productId: productIdVal,
        productCategory: category,
        cfop,
        ncm: isEbook ? (activeComp.nfeEbookNcm || '49019900') : undefined,
        status: invStatus,
        environment: isSimulatedCall ? 'HOMOLOGACAO' : undefined,
        isSimulated: isSimulatedCall || undefined,
        issuedAt: formattedDate,
        scheduledFor: `${formattedWarranty} (Aguardando Transmissão)`,
        customer: newCustomer,
        productName: fullProductName,
        description: isEbook
          ? `E-book Digital (Imune Art. 150, VI, d CF/88): ${fullProductName}`
          : `Curso, treinamento e material educacional digital: ${fullProductName}`,
        serviceCode: activeComp.serviceCode || '080201',
        cnae: isEbook ? '4761-0/01' : (activeComp.cnaePrincipal || '8599-6/04'),
        grossAmount: amount,
        netAmount: Number((amount - taxes.totalTax).toFixed(2)),
        taxes,
        emailSent: false,
      };

      setSales(prev => [newSale, ...prev]);
      setInvoices(prev => [newInvoice, ...prev]);

      // Automatically enable Kiwify platform and update sales count
      updatePlatform('kiwify', {
        enabled: true,
        totalSalesProcessed: (platformConfig?.totalSalesProcessed || 0) + 1,
        lastSync: formattedDate,
      });
    } catch (err) {
      console.error('Erro ao processar webhook da Kiwify:', err);
    }
  };

  const syncKiwifySales = async (override?: {
    clientId?: string;
    clientSecret?: string;
    accountId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{ success: boolean; totalFetched: number; addedCount: number; error?: string }> => {
    const kwPlatform = platformsRef.current.find(p => p.id === 'kiwify');
    const effClientId = override?.clientId?.trim() || kwPlatform?.clientId?.trim() || '';
    const effClientSecret = override?.clientSecret?.trim() || kiwifySecretMem.trim() || '';
    const effAccountId = override?.accountId?.trim() || kwPlatform?.accountId?.trim() || '';
    const effStartDate = override?.startDate?.trim() || kwPlatform?.integrationStartDate || undefined;

    if (override?.clientSecret?.trim()) {
      setKiwifySecretMem(override.clientSecret.trim());
    }

    setIsSyncingKiwify(true);
    setKiwifySyncError(null);

    try {
      const apiRes = await syncKiwifySalesFromApi({
        clientId: effClientId || undefined,
        clientSecret: effClientSecret || undefined,
        accountId: effAccountId || undefined,
        startDate: effStartDate,
        endDate: override?.endDate,
      });

      if (!apiRes.success) {
        const errMsg = apiRes.error || 'Não foi possível sincronizar as vendas reais da Kiwify.';
        setKiwifySyncError(errMsg);
        return { success: false, totalFetched: 0, addedCount: 0, error: errMsg };
      }

      const warrantyDays = kwPlatform?.warrantyDays ?? 7;
      let addedCount = 0;

      // Merge real Kiwify sales without overwriting already-emitted invoices
      const realSalesList = apiRes.sales;

      setSales(prevSales => {
        const existingMap = new Map<string, Sale>();
        prevSales.forEach(s => existingMap.set(s.externalSaleId.toUpperCase(), s));

        const nextSales: Sale[] = [];
        const seenRefs = new Set<string>();

        for (const item of realSalesList) {
          const refKey = item.reference.toUpperCase();
          seenRefs.add(refKey);
          const existing = existingMap.get(refKey);

          const baseDate = new Date(item.paidAt.replace(' ', 'T'));
          const warrantyDt = Number.isNaN(baseDate.getTime()) ? new Date() : new Date(baseDate.getTime());
          warrantyDt.setDate(warrantyDt.getDate() + warrantyDays);
          const formattedWarranty = `${warrantyDt.getFullYear()}-${String(warrantyDt.getMonth() + 1).padStart(2, '0')}-${String(warrantyDt.getDate()).padStart(2, '0')} 23:59:59`;

          const isCanceledOrReversed =
            item.status === 'refunded' ||
            item.status === 'chargedback' ||
            item.status === 'refused';
          const mappedStatus: Sale['status'] =
            item.status === 'refunded' || item.status === 'chargedback'
              ? 'refunded'
              : item.status === 'refused'
              ? 'cancelled'
              : item.status === 'approved'
              ? 'approved'
              : 'pending';

          if (existing) {
            nextSales.push({
              ...existing,
              productName: item.productName,
              productId: item.productId,
              amount: item.amount,
              paymentMethod: item.paymentMethod,
              installments: item.installments,
              status: mappedStatus,
              createdAt: item.createdAt,
              paidAt: item.paidAt,
              customer: {
                ...existing.customer,
                name: item.customer.name,
                document: item.customer.document,
                email: item.customer.email,
                phone: item.customer.phone,
                zipCode: item.customer.zipCode || existing.customer.zipCode,
                street: item.customer.street || existing.customer.street,
                number: item.customer.number || existing.customer.number,
                complement: item.customer.complement || existing.customer.complement,
                neighborhood: item.customer.neighborhood || existing.customer.neighborhood,
                city: item.customer.city || existing.customer.city,
                state: item.customer.state || existing.customer.state,
              },
            });
          } else {
            addedCount += 1;
            const saleId = `sale_kw_${item.externalId || item.reference}`;
            const invId = `inv_kw_${item.externalId || item.reference}`;
            nextSales.push({
              id: saleId,
              externalSaleId: item.reference,
              platform: 'kiwify',
              productName: item.productName,
              productId: item.productId,
              amount: item.amount,
              paymentMethod: item.paymentMethod,
              installments: item.installments,
              status: mappedStatus,
              createdAt: item.createdAt,
              paidAt: item.paidAt,
              warrantyExpiresAt: formattedWarranty,
              customer: {
                id: item.customer.id,
                name: item.customer.name,
                document: item.customer.document,
                email: item.customer.email,
                phone: item.customer.phone,
                zipCode: item.customer.zipCode || '',
                street: item.customer.street || '',
                number: item.customer.number || '',
                complement: item.customer.complement || '',
                neighborhood: item.customer.neighborhood || '',
                city: item.customer.city || 'Não informado',
                state: item.customer.state || '',
              },
              invoiceId: invId,
              invoiceStatus: isCanceledOrReversed ? 'CANCELADA' : 'PENDENTE',
            });
          }
        }

        // Preserve any non-Kiwify sales or manually added records not in this date range
        for (const old of prevSales) {
          if (!seenRefs.has(old.externalSaleId.toUpperCase())) {
            nextSales.push(old);
          }
        }

        const sortedSales = nextSales.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        salesRef.current = sortedSales;
        return sortedSales;
      });

      setInvoices(prevInvoices => {
        const existingBySaleId = new Map<string, FiscalInvoice>();
        prevInvoices.forEach(inv => existingBySaleId.set(inv.saleId, inv));

        const nextInvoices: FiscalInvoice[] = [];
        const seenSaleIds = new Set<string>();
        let nextSeq = prevInvoices.length;

        for (const item of realSalesList) {
          const saleId = `sale_kw_${item.externalId || item.reference}`;
          const invId = `inv_kw_${item.externalId || item.reference}`;
          seenSaleIds.add(saleId);
          const existing = existingBySaleId.get(saleId);
          const activeComp = companyRef.current;
          const taxes = calculateTaxes(item.amount, activeComp);
          const isRefundOrCancel =
            item.status === 'refunded' ||
            item.status === 'chargedback' ||
            item.status === 'refused';

          const category = getProductFiscalCategory(item.productName, item.productId);
          const isEbook = category === 'EBOOK';
          const customerObj = {
            id: item.customer.id,
            name: item.customer.name,
            document: item.customer.document,
            email: item.customer.email,
            phone: item.customer.phone,
            zipCode: item.customer.zipCode || existing?.customer.zipCode || '',
            street: item.customer.street || existing?.customer.street || '',
            number: item.customer.number || existing?.customer.number || '',
            complement: item.customer.complement || existing?.customer.complement || '',
            neighborhood: item.customer.neighborhood || existing?.customer.neighborhood || '',
            city: item.customer.city || existing?.customer.city || 'Não informado',
            state: item.customer.state || existing?.customer.state || '',
            country: 'BR',
            isInternational: false,
          };
          const cfop = isEbook ? resolveCfopForInvoice(customerObj, false, activeComp) : undefined;

          if (existing) {
            // Preserve authorized fields until official cancellation completes automatically
            if (existing.status === 'EMITIDA' || existing.chaveAcessoNacional) {
              nextInvoices.push(existing);
            } else {
              nextInvoices.push({
                ...existing,
                model: isEbook ? 'NF-e' : 'NFS-e',
                productId: item.productId,
                productCategory: category,
                cfop,
                ncm: isEbook ? (activeComp.nfeEbookNcm || '49019900') : undefined,
                productName: item.productName,
                description: isEbook
                  ? `E-book Digital (Imune Art. 150, VI, d CF/88): ${item.productName}`
                  : `Curso, treinamento e material educacional digital: ${item.productName}`,
                serviceCode: activeComp.serviceCode || '080201',
                cnae: isEbook ? '4761-0/01' : (activeComp.cnaePrincipal || '8599-6/04'),
                grossAmount: item.amount,
                netAmount: Number((item.amount - taxes.totalTax).toFixed(2)),
                taxes,
                status: isRefundOrCancel ? 'CANCELADA' : existing.status,
                customer: customerObj,
              });
            }
          } else {
            nextSeq += 1;
            const invoiceNum = (20260000000 + nextSeq).toString();
            const baseDate = new Date(item.paidAt.replace(' ', 'T'));
            const warrantyDt = Number.isNaN(baseDate.getTime()) ? new Date() : new Date(baseDate.getTime());
            warrantyDt.setDate(warrantyDt.getDate() + warrantyDays);
            const formattedWarranty = `${warrantyDt.getFullYear()}-${String(warrantyDt.getMonth() + 1).padStart(2, '0')}-${String(warrantyDt.getDate()).padStart(2, '0')} 23:59:59`;

            nextInvoices.push({
              id: invId,
              number: invoiceNum,
              series: isEbook ? (activeComp.nfeSeries || '2') : (activeComp.dpsSeries || '2'),
              rpsNumber: String((isEbook ? (activeComp.nextNfeNumber || 1) : (activeComp.nextDpsNumber || 1)) + nextSeq - 1),
              verificationCode: 'PENDENTE',
              accessKey: '',
              saleId,
              platform: 'kiwify',
              model: isEbook ? 'NF-e' : 'NFS-e',
              productId: item.productId,
              productCategory: category,
              cfop,
              ncm: isEbook ? (activeComp.nfeEbookNcm || '49019900') : undefined,
              status: item.status === 'refunded' || item.status === 'chargedback' ? 'CANCELADA' : 'PENDENTE',
              issuedAt: item.paidAt,
              scheduledFor: `${formattedWarranty} (Aguardando Transmissão)`,
              customer: customerObj,
              productName: item.productName,
              description: isEbook
                ? `E-book Digital (Imune Art. 150, VI, d CF/88): ${item.productName}`
                : `Curso, treinamento e material educacional digital: ${item.productName}`,
              serviceCode: activeComp.serviceCode || '080201',
              cnae: isEbook ? '4761-0/01' : (activeComp.cnaePrincipal || '8599-6/04'),
              grossAmount: item.amount,
              netAmount: Number((item.amount - taxes.totalTax).toFixed(2)),
              taxes,
              emailSent: false,
            });
          }
        }

        for (const old of prevInvoices) {
          if (!seenSaleIds.has(old.saleId)) {
            nextInvoices.push(old);
          }
        }

        const sortedInvoices = nextInvoices.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
        invoicesRef.current = sortedInvoices;
        return sortedInvoices;
      });

      updatePlatform('kiwify', {
        enabled: true,
        totalSalesProcessed: realSalesList.length,
        lastSync: new Date().toLocaleString('pt-BR'),
      });

      return {
        success: true,
        totalFetched: realSalesList.length,
        addedCount,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'Erro inesperado ao sincronizar com a API da Kiwify.';
      setKiwifySyncError(errMsg);
      return { success: false, totalFetched: 0, addedCount: 0, error: errMsg };
    } finally {
      setIsSyncingKiwify(false);
    }
  };

  const processHotmartWebhook = (payload: any) => {
    try {
      const event = String(payload?.event || payload?.hottok_event || '').toUpperCase();
      const data = payload?.data || payload || {};
      const purchase = data.purchase || {};
      const buyer = data.buyer || {};
      const product = data.product || {};

      const transactionId = String(purchase.transaction || data.transaction || `HM-${Date.now()}`);
      const statusUpper = String(purchase.status || '').toUpperCase();
      const isChargeback =
        event.includes('CHARGEBACK') ||
        event.includes('PROTEST') ||
        statusUpper.includes('CHARGEBACK') ||
        statusUpper.includes('PROTEST');
      const isRefundedOrCanceled =
        isChargeback ||
        event.includes('REFUND') ||
        event.includes('CANCEL') ||
        statusUpper === 'REFUNDED' ||
        statusUpper === 'CANCELLED' ||
        statusUpper === 'CANCELED' ||
        statusUpper === 'EXPIRED';

      if (isRefundedOrCanceled) {
        const existingSale = salesRef.current.find(
          s => s.externalSaleId === transactionId || s.id === `sale_hm_${transactionId}`
        );
        if (existingSale) {
          simulateRefund(
            existingSale.id,
            isChargeback
              ? 'Chargeback ou contestacao confirmada na plataforma Hotmart'
              : 'Reembolso ou estorno confirmado na plataforma Hotmart'
          );
        }
        return;
      }

      const activeComp = companyRef.current;
      const hmPlatform = platformsRef.current.find(p => p.id === 'hotmart');
      const productName = product.name || 'Infoproduto Hotmart';
      const productId = String(product.id || product.ucode || 'prod_hm');
      const category = getProductFiscalCategory(productName, productId);
      const isEbook = category === 'EBOOK';

      const currency = String(
        purchase.price?.currency_value ||
          purchase.original_offer_price?.currency_value ||
          'USD'
      ).toUpperCase();
      const origValue = Number(purchase.price?.value ?? purchase.original_offer_price?.value ?? 0);
      const countryCode = String(buyer.address?.country_iso || buyer.address?.country || (currency !== 'BRL' ? 'US' : 'BR')).toUpperCase();
      const isInternational =
        currency !== 'BRL' ||
        (countryCode.length > 0 && !['BR', 'BRA', 'BRASIL', 'BRAZIL'].includes(countryCode));

      // Approximate BRL conversion for instant webhook arrival (next API sync fetches live PTAX/FX)
      const fallbackFx = currency === 'BRL' ? 1 : currency === 'EUR' ? 6.2 : currency === 'GBP' ? 7.3 : 5.8;
      const amountBrl = Number((origValue * fallbackFx).toFixed(2));

      const rawPay = String(purchase.payment?.type || '').toUpperCase();
      const paymentMethod: 'PIX' | 'CARTAO_CREDITO' | 'BOLETO' = rawPay.includes('PIX')
        ? 'PIX'
        : rawPay.includes('BILLET') || rawPay.includes('BOLETO')
        ? 'BOLETO'
        : 'CARTAO_CREDITO';

      const now = new Date();
      const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      const warrantyDays = hmPlatform?.warrantyDays ?? 7;
      const warrantyDate = new Date();
      warrantyDate.setDate(warrantyDate.getDate() + warrantyDays);
      const formattedWarranty = `${warrantyDate.getFullYear()}-${String(warrantyDate.getMonth() + 1).padStart(2, '0')}-${String(warrantyDate.getDate()).padStart(2, '0')} 23:59:59`;

      const customerObj = {
        id: `cust_hm_${transactionId}`,
        name: buyer.name || 'International Buyer',
        document: String(buyer.document || '').replace(/\D/g, ''),
        email: buyer.email || 'buyer@hotmart.com',
        phone: buyer.checkout_phone || '',
        zipCode: buyer.address?.zipcode || '',
        street: buyer.address?.address || '',
        number: buyer.address?.number || 'S/N',
        complement: buyer.address?.complement || '',
        neighborhood: buyer.address?.neighborhood || '',
        city: buyer.address?.city || (isInternational ? 'EXTERIOR' : 'São Paulo'),
        state: isInternational ? 'EX' : (buyer.address?.state || 'SP'),
        country: countryCode.length === 2 ? countryCode : isInternational ? 'US' : 'BR',
        isInternational,
      };

      const existingSale = salesRef.current.find(
        s => s.externalSaleId === transactionId || s.id === `sale_hm_${transactionId}`
      );
      if (existingSale) return;

      const saleId = `sale_hm_${transactionId}`;
      const invId = `inv_hm_${transactionId}`;
      const taxes = calculateTaxes(amountBrl, activeComp);
      const invoiceNum = (20260000001 + invoicesRef.current.length).toString();
      const cfop = isEbook ? resolveCfopForInvoice(customerObj, isInternational, activeComp) : undefined;

      const newSale: Sale = {
        id: saleId,
        externalSaleId: transactionId,
        platform: 'hotmart',
        productName,
        productId,
        productCategory: category,
        amount: amountBrl,
        originalAmount: origValue,
        originalCurrency: currency,
        exchangeRate: fallbackFx,
        isInternational,
        paymentMethod,
        installments: Number(purchase.payment?.installments_number || 1),
        status: 'approved',
        createdAt: formattedDate,
        paidAt: formattedDate,
        warrantyExpiresAt: formattedWarranty,
        customer: customerObj,
        invoiceId: invId,
        invoiceStatus: 'PENDENTE',
      };

      const newInvoice: FiscalInvoice = {
        id: invId,
        number: invoiceNum,
        series: isEbook ? (activeComp.nfeSeries || '2') : (activeComp.dpsSeries || '2'),
        rpsNumber: String((isEbook ? (activeComp.nextNfeNumber || 1) : (activeComp.nextDpsNumber || 1)) + invoicesRef.current.length),
        verificationCode: 'PENDENTE',
        accessKey: '',
        saleId,
        platform: 'hotmart',
        model: isEbook ? 'NF-e' : 'NFS-e',
        productId,
        productCategory: category,
        isInternational,
        originalCurrency: currency,
        originalAmount: origValue,
        exchangeRate: fallbackFx,
        cfop,
        ncm: isEbook ? (activeComp.nfeEbookNcm || '49019900') : undefined,
        status: 'PENDENTE',
        issuedAt: formattedDate,
        scheduledFor: `${formattedWarranty} (Aguardando Transmissão)`,
        customer: customerObj,
        productName,
        description: isEbook
          ? `E-book Digital (${isInternational ? 'Exportação' : 'Nacional'} — Imune Art. 150, VI, d CF/88): ${productName}`
          : `Curso, treinamento e material educacional digital (${isInternational ? 'Exportação de Serviço' : 'Nacional'}): ${productName}`,
        serviceCode: activeComp.serviceCode || '080201',
        cnae: isEbook ? '4761-0/01' : (activeComp.cnaePrincipal || '8599-6/04'),
        grossAmount: amountBrl,
        netAmount: Number((amountBrl - taxes.totalTax).toFixed(2)),
        taxes,
        emailSent: false,
      };

      setSales(prev => [newSale, ...prev]);
      setInvoices(prev => [newInvoice, ...prev]);

      updatePlatform('hotmart', {
        enabled: true,
        totalSalesProcessed: (hmPlatform?.totalSalesProcessed || 0) + 1,
        lastSync: formattedDate,
      });
    } catch (err) {
      console.error('Erro ao processar webhook da Hotmart:', err);
    }
  };

  const syncHotmartSales = async (override?: {
    clientId?: string;
    clientSecret?: string;
    basicToken?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{ success: boolean; totalFetched: number; addedCount: number; error?: string }> => {
    const hmPlatform = platformsRef.current.find(p => p.id === 'hotmart');
    const effClientId = override?.clientId?.trim() || hmPlatform?.clientId?.trim() || '';
    const effClientSecret = override?.clientSecret?.trim() || hotmartSecretMem.trim() || '';
    const effBasicToken = override?.basicToken?.trim() || hotmartBasicMem.trim() || '';
    const effStartDate = override?.startDate?.trim() || hmPlatform?.integrationStartDate || undefined;

    if (override?.clientSecret?.trim()) {
      setHotmartSecretMem(override.clientSecret.trim());
    }
    if (override?.basicToken?.trim()) {
      setHotmartBasicMem(override.basicToken.trim());
    }

    setIsSyncingHotmart(true);
    setHotmartSyncError(null);

    try {
      const apiRes = await syncHotmartSalesFromApi({
        clientId: effClientId || undefined,
        clientSecret: effClientSecret || undefined,
        basicToken: effBasicToken || undefined,
        startDate: effStartDate,
        endDate: override?.endDate,
      });

      if (!apiRes.success) {
        const errMsg = apiRes.error || 'Não foi possível sincronizar as vendas reais da Hotmart.';
        setHotmartSyncError(errMsg);
        return { success: false, totalFetched: 0, addedCount: 0, error: errMsg };
      }

      const warrantyDays = hmPlatform?.warrantyDays ?? 7;
      let addedCount = 0;
      const realSalesList = apiRes.sales;

      setSales(prevSales => {
        const existingMap = new Map<string, Sale>();
        prevSales.forEach(s => existingMap.set(s.externalSaleId.toUpperCase(), s));

        const nextSales: Sale[] = [];
        const seenRefs = new Set<string>();

        for (const item of realSalesList) {
          const refKey = item.reference.toUpperCase();
          seenRefs.add(refKey);
          const existing = existingMap.get(refKey);
          const category = getProductFiscalCategory(item.productName, item.productId);

          const baseDate = new Date(item.paidAt.replace(' ', 'T'));
          const warrantyDt = Number.isNaN(baseDate.getTime()) ? new Date() : new Date(baseDate.getTime());
          warrantyDt.setDate(warrantyDt.getDate() + warrantyDays);
          const formattedWarranty = `${warrantyDt.getFullYear()}-${String(warrantyDt.getMonth() + 1).padStart(2, '0')}-${String(warrantyDt.getDate()).padStart(2, '0')} 23:59:59`;

          const isCanceledOrReversed =
            item.status === 'refunded' ||
            item.status === 'chargedback' ||
            item.status === 'refused';
          const mappedStatus: Sale['status'] =
            item.status === 'refunded' || item.status === 'chargedback'
              ? 'refunded'
              : item.status === 'refused'
              ? 'cancelled'
              : item.status === 'approved'
              ? 'approved'
              : 'pending';

          const customerObj = {
            id: item.customer.id,
            name: item.customer.name,
            document: item.customer.document,
            email: item.customer.email,
            phone: item.customer.phone,
            zipCode: item.customer.zipCode || existing?.customer.zipCode || '',
            street: item.customer.street || existing?.customer.street || '',
            number: item.customer.number || existing?.customer.number || '',
            complement: item.customer.complement || existing?.customer.complement || '',
            neighborhood: item.customer.neighborhood || existing?.customer.neighborhood || '',
            city: item.customer.city || existing?.customer.city || (item.isInternational ? 'EXTERIOR' : 'Não informado'),
            state: item.isInternational ? 'EX' : (item.customer.state || existing?.customer.state || ''),
            country: item.customer.country || (item.isInternational ? 'US' : 'BR'),
            isInternational: item.isInternational,
          };

          if (existing) {
            nextSales.push({
              ...existing,
              productName: item.productName,
              productId: item.productId,
              productCategory: category,
              amount: item.amount,
              originalAmount: item.originalAmount,
              originalCurrency: item.originalCurrency,
              exchangeRate: item.exchangeRate,
              isInternational: item.isInternational,
              paymentMethod: item.paymentMethod,
              installments: item.installments,
              status: mappedStatus,
              createdAt: item.createdAt,
              paidAt: item.paidAt,
              customer: customerObj,
            });
          } else {
            addedCount += 1;
            const saleId = `sale_hm_${item.externalId || item.reference}`;
            const invId = `inv_hm_${item.externalId || item.reference}`;
            nextSales.push({
              id: saleId,
              externalSaleId: item.reference,
              platform: 'hotmart',
              productName: item.productName,
              productId: item.productId,
              productCategory: category,
              amount: item.amount,
              originalAmount: item.originalAmount,
              originalCurrency: item.originalCurrency,
              exchangeRate: item.exchangeRate,
              isInternational: item.isInternational,
              paymentMethod: item.paymentMethod,
              installments: item.installments,
              status: mappedStatus,
              createdAt: item.createdAt,
              paidAt: item.paidAt,
              warrantyExpiresAt: formattedWarranty,
              customer: customerObj,
              invoiceId: invId,
              invoiceStatus: isCanceledOrReversed ? 'CANCELADA' : 'PENDENTE',
            });
          }
        }

        for (const old of prevSales) {
          if (!seenRefs.has(old.externalSaleId.toUpperCase())) {
            nextSales.push(old);
          }
        }

        const sortedSales = nextSales.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        salesRef.current = sortedSales;
        return sortedSales;
      });

      setInvoices(prevInvoices => {
        const existingBySaleId = new Map<string, FiscalInvoice>();
        prevInvoices.forEach(inv => existingBySaleId.set(inv.saleId, inv));

        const nextInvoices: FiscalInvoice[] = [];
        const seenSaleIds = new Set<string>();
        let nextSeq = prevInvoices.length;

        for (const item of realSalesList) {
          const saleId = `sale_hm_${item.externalId || item.reference}`;
          const invId = `inv_hm_${item.externalId || item.reference}`;
          seenSaleIds.add(saleId);
          const existing = existingBySaleId.get(saleId);
          const activeComp = companyRef.current;
          const taxes = calculateTaxes(item.amount, activeComp);
          const isRefundOrCancel =
            item.status === 'refunded' ||
            item.status === 'chargedback' ||
            item.status === 'refused';
          const category = getProductFiscalCategory(item.productName, item.productId);
          const isEbook = category === 'EBOOK';

          const customerObj = {
            id: item.customer.id,
            name: item.customer.name,
            document: item.customer.document,
            email: item.customer.email,
            phone: item.customer.phone,
            zipCode: item.customer.zipCode || existing?.customer.zipCode || '',
            street: item.customer.street || existing?.customer.street || '',
            number: item.customer.number || existing?.customer.number || '',
            complement: item.customer.complement || existing?.customer.complement || '',
            neighborhood: item.customer.neighborhood || existing?.customer.neighborhood || '',
            city: item.customer.city || existing?.customer.city || (item.isInternational ? 'EXTERIOR' : 'Não informado'),
            state: item.isInternational ? 'EX' : (item.customer.state || existing?.customer.state || ''),
            country: item.customer.country || (item.isInternational ? 'US' : 'BR'),
            isInternational: item.isInternational,
          };
          const cfop = isEbook ? resolveCfopForInvoice(customerObj, item.isInternational, activeComp) : undefined;

          if (existing) {
            // Preserve authorized fields until official cancellation completes automatically
            if (existing.status === 'EMITIDA' || existing.chaveAcessoNacional) {
              nextInvoices.push(existing);
            } else {
              nextInvoices.push({
                ...existing,
                model: isEbook ? 'NF-e' : 'NFS-e',
                productId: item.productId,
                productCategory: category,
                isInternational: item.isInternational,
                originalCurrency: item.originalCurrency,
                originalAmount: item.originalAmount,
                exchangeRate: item.exchangeRate,
                cfop,
                ncm: isEbook ? (activeComp.nfeEbookNcm || '49019900') : undefined,
                productName: item.productName,
                description: isEbook
                  ? `E-book Digital (${item.isInternational ? 'Exportação' : 'Nacional'} — Imune Art. 150, VI, d CF/88): ${item.productName}`
                  : `Curso, treinamento e material educacional digital (${item.isInternational ? 'Exportação de Serviço' : 'Nacional'}): ${item.productName}`,
                serviceCode: activeComp.serviceCode || '080201',
                cnae: isEbook ? '4761-0/01' : (activeComp.cnaePrincipal || '8599-6/04'),
                grossAmount: item.amount,
                netAmount: Number((item.amount - taxes.totalTax).toFixed(2)),
                taxes,
                status: isRefundOrCancel ? 'CANCELADA' : existing.status,
                customer: customerObj,
              });
            }
          } else {
            nextSeq += 1;
            const invoiceNum = (20260000000 + nextSeq).toString();
            const baseDate = new Date(item.paidAt.replace(' ', 'T'));
            const warrantyDt = Number.isNaN(baseDate.getTime()) ? new Date() : new Date(baseDate.getTime());
            warrantyDt.setDate(warrantyDt.getDate() + warrantyDays);
            const formattedWarranty = `${warrantyDt.getFullYear()}-${String(warrantyDt.getMonth() + 1).padStart(2, '0')}-${String(warrantyDt.getDate()).padStart(2, '0')} 23:59:59`;

            nextInvoices.push({
              id: invId,
              number: invoiceNum,
              series: isEbook ? (activeComp.nfeSeries || '2') : (activeComp.dpsSeries || '2'),
              rpsNumber: String((isEbook ? (activeComp.nextNfeNumber || 1) : (activeComp.nextDpsNumber || 1)) + nextSeq - 1),
              verificationCode: 'PENDENTE',
              accessKey: '',
              saleId,
              platform: 'hotmart',
              model: isEbook ? 'NF-e' : 'NFS-e',
              productId: item.productId,
              productCategory: category,
              isInternational: item.isInternational,
              originalCurrency: item.originalCurrency,
              originalAmount: item.originalAmount,
              exchangeRate: item.exchangeRate,
              cfop,
              ncm: isEbook ? (activeComp.nfeEbookNcm || '49019900') : undefined,
              status: isRefundOrCancel ? 'CANCELADA' : 'PENDENTE',
              issuedAt: item.paidAt,
              scheduledFor: `${formattedWarranty} (Aguardando Transmissão)`,
              customer: customerObj,
              productName: item.productName,
              description: isEbook
                ? `E-book Digital (${item.isInternational ? 'Exportação' : 'Nacional'} — Imune Art. 150, VI, d CF/88): ${item.productName}`
                : `Curso, treinamento e material educacional digital (${item.isInternational ? 'Exportação de Serviço' : 'Nacional'}): ${item.productName}`,
              serviceCode: activeComp.serviceCode || '080201',
              cnae: isEbook ? '4761-0/01' : (activeComp.cnaePrincipal || '8599-6/04'),
              grossAmount: item.amount,
              netAmount: Number((item.amount - taxes.totalTax).toFixed(2)),
              taxes,
              emailSent: false,
            });
          }
        }

        for (const old of prevInvoices) {
          if (!seenSaleIds.has(old.saleId)) {
            nextInvoices.push(old);
          }
        }

        const sortedInvoices = nextInvoices.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
        invoicesRef.current = sortedInvoices;
        return sortedInvoices;
      });

      updatePlatform('hotmart', {
        enabled: true,
        totalSalesProcessed: realSalesList.length,
        lastSync: new Date().toLocaleString('pt-BR'),
      });

      return {
        success: true,
        totalFetched: realSalesList.length,
        addedCount,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'Erro inesperado ao sincronizar com a API da Hotmart.';
      setHotmartSyncError(errMsg);
      return { success: false, totalFetched: 0, addedCount: 0, error: errMsg };
    } finally {
      setIsSyncingHotmart(false);
    }
  };

  const updateSaleAndInvoice = (saleId: string, updates: {
    amount?: number;
    productName?: string;
    customerName?: string;
    customerDoc?: string;
    customerEmail?: string;
  }) => {
    setSales(prev =>
      prev.map(s => {
        if (s.id !== saleId) return s;
        return {
          ...s,
          amount: updates.amount !== undefined ? updates.amount : s.amount,
          productName: updates.productName || s.productName,
          customer: {
            ...s.customer,
            name: updates.customerName || s.customer.name,
            document: updates.customerDoc || s.customer.document,
            email: updates.customerEmail || s.customer.email,
          },
        };
      })
    );

    setInvoices(prev =>
      prev.map(inv => {
        if (inv.saleId !== saleId) return inv;
        autoFailedIdsRef.current.delete(inv.id);
        const newAmount = updates.amount !== undefined ? updates.amount : inv.grossAmount;
        const newTaxes = calculateTaxes(newAmount, company);
        const newProd = updates.productName || inv.productName;
        return {
          ...inv,
          grossAmount: newAmount,
          netAmount: newAmount - newTaxes.totalTax,
          taxes: newTaxes,
          productName: newProd,
          description: `Curso, treinamento e material educacional digital: ${newProd}`,
          customer: {
            ...inv.customer,
            name: updates.customerName || inv.customer.name,
            document: updates.customerDoc || inv.customer.document,
            email: updates.customerEmail || inv.customer.email,
          },
        };
      })
    );
  };

  // --- AUTOMATIC IN-APP TRANSMISSION ENGINE (RESPECTS USER TRIGGER + WARRANTY + CUTOFF DATE) ---
  const parseLocalTimestamp = (raw?: string): Date | null => {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split('-').map(Number);
      return new Date(y, m - 1, d, 0, 0, 0);
    }
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(trimmed)) {
      const parsed = new Date(trimmed.replace(' ', 'T'));
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const getLocalIsoDay = (date: Date): string => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const getEligibleAutoInvoices = (now: Date): FiscalInvoice[] => {
    const activeCompany = companyRef.current;
    const activePlatforms = platformsRef.current;
    const activeSales = salesRef.current;
    const activeInvoices = invoicesRef.current;
    const cutoffIso = activeCompany.autoTransmitStartDate || getLocalIsoDay(now);

    const salesById = new Map<string, Sale>();
    activeSales.forEach(s => salesById.set(s.id, s));

    const platformById = new Map<string, PlatformConfig>();
    activePlatforms.forEach(p => platformById.set(p.id, p));

    return activeInvoices
      .filter(inv => {
        if (inv.status !== 'PENDENTE') return false;
        if (autoFailedIdsRef.current.has(inv.id)) return false;

        const docDigits = (inv.customer?.document || '').replace(/\D/g, '');
        const isIntlInvoice = Boolean(inv.isInternational || inv.customer?.isInternational);
        if (!isIntlInvoice && docDigits.length !== 11 && docDigits.length !== 14) return false;

        const platform = platformById.get(inv.platform);
        if (!platform || !platform.enabled) return false;
        if (platform.trigger === 'manual') return false;

        const sale = salesById.get(inv.saleId);
        if (!sale) return false;
        if (sale.status === 'refunded' || sale.status === 'cancelled') return false;

        // Hard safety rule: simulated invoices can NEVER be auto-transmitted to Production
        const isSimulatedNote =
          Boolean(inv.isSimulated) ||
          Boolean(sale.isSimulated) ||
          inv.id.startsWith('inv_sim_') ||
          inv.saleId.startsWith('sale_sim_') ||
          sale.id.startsWith('sale_sim_');
        if (isSimulatedNote && (activeCompany.fiscalEnvironment || 'HOMOLOGACAO') === 'PRODUCAO') {
          return false;
        }

        const baseDate = parseLocalTimestamp(sale.paidAt || sale.createdAt || inv.issuedAt);
        if (!baseDate) return false;

        // Safety cutoff: NEVER auto-emit historical sales older than autoTransmitStartDate
        const saleIsoDay = getLocalIsoDay(baseDate);
        if (saleIsoDay < cutoffIso) return false;

        if (platform.trigger === 'on_created') {
          return true;
        }
        if (platform.trigger === 'on_payment_approved') {
          return sale.status === 'approved';
        }
        if (platform.trigger === 'on_warranty_expired') {
          if (sale.status !== 'approved') return false;
          const warrantyDays = Math.max(0, Number(platform.warrantyDays ?? 7));
          const eligibleAtMs = baseDate.getTime() + warrantyDays * 24 * 60 * 60 * 1000;
          return now.getTime() >= eligibleAtMs;
        }
        return false;
      })
      .sort((a, b) => (a.issuedAt || '').localeCompare(b.issuedAt || ''));
  };

  const getEligibleAutoCancelInvoices = (): FiscalInvoice[] => {
    const activePlatforms = platformsRef.current;
    const activeSales = salesRef.current;
    const activeInvoices = invoicesRef.current;

    const salesById = new Map<string, Sale>();
    activeSales.forEach(s => salesById.set(s.id, s));

    const platformById = new Map<string, PlatformConfig>();
    activePlatforms.forEach(p => platformById.set(p.id, p));

    return activeInvoices
      .filter(inv => {
        // Only auto-cancel real invoices that were authorized on Sefin Nacional and are still EMITIDA
        if (inv.status !== 'EMITIDA' || !inv.chaveAcessoNacional) return false;
        if (autoCancelFailedIdsRef.current.has(inv.id)) return false;

        const platform = platformById.get(inv.platform);
        if (platform && platform.cancelOnRefund === false) return false;

        const sale = salesById.get(inv.saleId);
        if (!sale) return false;
        return sale.status === 'refunded' || sale.status === 'cancelled';
      })
      .sort((a, b) => (a.issuedAt || '').localeCompare(b.issuedAt || ''));
  };

  const runAutoTransmitNow = async (options?: { manual?: boolean }) => {
    if (autoQueueBusyRef.current) return;
    const isManual = Boolean(options?.manual);

    if (!hasLoadedCert) {
      const eligibleNow = getEligibleAutoInvoices(new Date()).length;
      const cancelsNow = getEligibleAutoCancelInvoices().length;
      setAutoTransmitState(prev => ({
        ...prev,
        eligibleCount: eligibleNow,
        eligibleCancelCount: cancelsNow,
        lastRunAt: new Date().toLocaleTimeString('pt-BR'),
        lastMessage: 'Carregue seu Certificado A1 em Configurações Fiscais para iniciar a transmissão e cancelamento automático.',
      }));
      return;
    }

    autoQueueBusyRef.current = true;
    setAutoTransmitState(prev => ({
      ...prev,
      isRunning: true,
      lastMessage:
        isManual && (hasKiwifySecret || hasHotmartSecret)
          ? 'Consultando vendas e estornos recentes nas plataformas e verificando fila...'
          : 'Verificando fila de notas elegíveis...',
    }));

    const syncNotes: string[] = [];

    try {
      // On manual click, fetch recent Kiwify & Hotmart sales/refunds first so new approvals or refunds enter the queue immediately
      if (isManual && (hasKiwifySecret || hasHotmartSecret)) {
        const now = new Date();
        const maxLookback = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const defaultLookback = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
        const cutoffDt = parseLocalTimestamp(companyRef.current.autoTransmitStartDate);
        const syncFrom =
          cutoffDt && cutoffDt.getTime() >= maxLookback.getTime() && cutoffDt.getTime() <= now.getTime()
            ? cutoffDt
            : defaultLookback;

        if (hasKiwifySecret) {
          const syncRes = await syncKiwifySales({
            startDate: getLocalIsoDay(syncFrom),
            endDate: getLocalIsoDay(now),
          });
          if (syncRes.success) {
            syncNotes.push(`Kiwify: ${syncRes.totalFetched} venda(s), ${syncRes.addedCount} nova(s)`);
          } else if (syncRes.error) {
            syncNotes.push(`aviso Kiwify: ${syncRes.error}`);
          }
        }

        if (hasHotmartSecret) {
          const hmRes = await syncHotmartSales({
            startDate: getLocalIsoDay(syncFrom),
            endDate: getLocalIsoDay(now),
          });
          if (hmRes.success) {
            syncNotes.push(`Hotmart: ${hmRes.totalFetched} venda(s), ${hmRes.addedCount} nova(s)`);
          } else if (hmRes.error) {
            syncNotes.push(`aviso Hotmart: ${hmRes.error}`);
          }
        }

        // Allow React to flush state updates before evaluating the queue
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      const syncSummaryNote = syncNotes.length > 0 ? ` (${syncNotes.join(' | ')})` : '';

      const pendingCancels = getEligibleAutoCancelInvoices();
      const initialQueue = companyRef.current.autoTransmitEnabled
        ? getEligibleAutoInvoices(new Date())
        : [];

      setAutoTransmitState(prev => ({
        ...prev,
        eligibleCount: getEligibleAutoInvoices(new Date()).length,
        eligibleCancelCount: pendingCancels.length,
      }));

      if (pendingCancels.length === 0 && initialQueue.length === 0) {
        const kiwifyCfg = platformsRef.current.find(p => p.id === 'kiwify');
        const failedTotal = autoFailedIdsRef.current.size + autoCancelFailedIdsRef.current.size;
        const cutoffIso = companyRef.current.autoTransmitStartDate || getLocalIsoDay(new Date());
        const nowTime = new Date().toLocaleTimeString('pt-BR');

        let emptyMsg = `Fila verificada às ${nowTime}${syncSummaryNote}: nenhuma nota pendente a partir de ${cutoffIso} para emitir ou cancelar.`;
        if (kiwifyCfg?.trigger === 'manual') {
          emptyMsg = `Fila verificada às ${nowTime}: a Kiwify está em "Não emitir automaticamente". Altere a regra em Apps > Kiwify.`;
        } else if (failedTotal > 0) {
          emptyMsg = `Fila verificada às ${nowTime}${syncSummaryNote}: 0 novas elegíveis (${failedTotal} nota(s) com falha anterior — clique em "Reenfileirar Falhas").`;
        }

        setAutoTransmitState(prev => ({
          ...prev,
          lastRunAt: nowTime,
          lastMessage: emptyMsg,
        }));
        return;
      }

      setAutoTransmitState(prev => ({
        ...prev,
        lastMessage:
          pendingCancels.length > 0
            ? `Processando ${pendingCancels.length} cancelamento(s) de estorno/reembolso na Sefin Nacional...`
            : `Iniciando transmissão automática de ${initialQueue.length} nota(s) elegível(is)...`,
      }));
      // 1. FIRST: Auto-cancel any emitted NFS-e whose sale was refunded, estornada, chargedback, or cancelled
      for (const invToCancel of pendingCancels) {
        const freshInv = invoicesRef.current.find(i => i.id === invToCancel.id);
        if (!freshInv || freshInv.status !== 'EMITIDA' || !freshInv.chaveAcessoNacional) continue;

        setAutoTransmitState(prev => ({
          ...prev,
          currentInvoiceId: freshInv.id,
          currentCustomerName: freshInv.customer.name,
          lastMessage: `Cancelando NFS-e #${freshInv.officialInvoiceNumber || freshInv.number} (estorno/reembolso) para ${freshInv.customer.name}...`,
        }));

        try {
          const cancelRes = await cancelInvoice(
            freshInv.id,
            'Cancelamento automatico por estorno, reembolso ou chargeback confirmado na plataforma'
          );
          if (cancelRes.success) {
            setAutoTransmitState(prev => ({
              ...prev,
              cancelledSessionCount: prev.cancelledSessionCount + 1,
              lastRunAt: new Date().toLocaleTimeString('pt-BR'),
              lastMessage: `NFS-e #${freshInv.officialInvoiceNumber || freshInv.number} cancelada automaticamente na Sefin Nacional (reembolso/estorno)!`,
            }));
          } else {
            autoCancelFailedIdsRef.current.add(freshInv.id);
            setAutoTransmitState(prev => ({
              ...prev,
              failedSessionCount: prev.failedSessionCount + 1,
              lastRunAt: new Date().toLocaleTimeString('pt-BR'),
              lastMessage: `Falha ao cancelar NFS-e de ${freshInv.customer.name}: ${cancelRes.message}`,
            }));
          }
        } catch (err: any) {
          autoCancelFailedIdsRef.current.add(freshInv.id);
          setAutoTransmitState(prev => ({
            ...prev,
            failedSessionCount: prev.failedSessionCount + 1,
            lastRunAt: new Date().toLocaleTimeString('pt-BR'),
            lastMessage: `Erro ao cancelar NFS-e de ${freshInv.customer.name}: ${err?.message || 'falha inesperada'}`,
          }));
        }

        await new Promise(resolve => setTimeout(resolve, 1200));
      }

      // 2. SECOND: Auto-emit approved pending invoices respecting the user's configured trigger
      for (const candidate of initialQueue) {
        // Respect immediate pause by user
        if (!companyRef.current.autoTransmitEnabled) {
          setAutoTransmitState(prev => ({
            ...prev,
            isRunning: false,
            currentInvoiceId: null,
            currentCustomerName: null,
            lastMessage: 'Transmissão automática pausada pelo usuário.',
          }));
          break;
        }

        // Re-check that invoice is still PENDENTE and linked sale wasn't refunded in the meantime
        const freshInv = invoicesRef.current.find(i => i.id === candidate.id);
        const freshSale = salesRef.current.find(s => s.id === candidate.saleId);
        if (
          !freshInv ||
          freshInv.status !== 'PENDENTE' ||
          !freshSale ||
          freshSale.status === 'refunded' ||
          freshSale.status === 'cancelled'
        ) {
          continue;
        }

        const docLabel = freshInv.model === 'NF-e' ? 'NF-e 55 (SEFAZ-SC)' : 'NFS-e';
        setAutoTransmitState(prev => ({
          ...prev,
          currentInvoiceId: freshInv.id,
          currentCustomerName: freshInv.customer.name,
          lastMessage: `Transmitindo automaticamente ${docLabel} para ${freshInv.customer.name}...`,
        }));

        try {
          const res = await transmitInvoiceDirect(
            freshInv.id,
            'PADRAO_NACIONAL',
            companyRef.current.fiscalEnvironment || 'HOMOLOGACAO'
          );

          if (res.success) {
            setAutoTransmitState(prev => ({
              ...prev,
              transmittedSessionCount: prev.transmittedSessionCount + 1,
              lastRunAt: new Date().toLocaleTimeString('pt-BR'),
              lastMessage: `${docLabel} #${res.officialNumber} autorizada automaticamente para ${freshInv.customer.name}!`,
            }));
          } else {
            autoFailedIdsRef.current.add(freshInv.id);
            setAutoTransmitState(prev => ({
              ...prev,
              failedSessionCount: prev.failedSessionCount + 1,
              lastRunAt: new Date().toLocaleTimeString('pt-BR'),
              lastMessage: `Rejeitada (${docLabel}) para ${freshInv.customer.name}: ${res.message}`,
            }));
          }
        } catch (err: any) {
          autoFailedIdsRef.current.add(freshInv.id);
          setAutoTransmitState(prev => ({
            ...prev,
            failedSessionCount: prev.failedSessionCount + 1,
            lastRunAt: new Date().toLocaleTimeString('pt-BR'),
            lastMessage: `Erro ao transmitir ${docLabel} para ${freshInv.customer.name}: ${err?.message || 'falha inesperada'}`,
          }));
        }

        // Polite 1.2s spacing between Sefin Nacional emissions
        await new Promise(resolve => setTimeout(resolve, 1200));
      }
    } finally {
      autoQueueBusyRef.current = false;
      const remaining = getEligibleAutoInvoices(new Date()).length;
      const remainingCancels = getEligibleAutoCancelInvoices().length;
      setAutoTransmitState(prev => ({
        ...prev,
        isRunning: false,
        currentInvoiceId: null,
        currentCustomerName: null,
        eligibleCount: remaining,
        eligibleCancelCount: remainingCancels,
        lastRunAt: new Date().toLocaleTimeString('pt-BR'),
      }));
    }
  };

  const clearAutoTransmitFailures = () => {
    autoFailedIdsRef.current.clear();
    autoCancelFailedIdsRef.current.clear();
    setAutoTransmitState(prev => ({
      ...prev,
      failedSessionCount: 0,
      eligibleCount: getEligibleAutoInvoices(new Date()).length,
      eligibleCancelCount: getEligibleAutoCancelInvoices().length,
      lastMessage: 'Lista de falhas limpa. Notas pendentes de emissão e cancelamento serão reavaliadas.',
    }));
  };

  // Recompute eligible emission & refund-cancellation counts whenever data changes
  useEffect(() => {
    if (!hasHydratedIdb) return;
    const count = getEligibleAutoInvoices(new Date()).length;
    const cancelCount = getEligibleAutoCancelInvoices().length;
    setAutoTransmitState(prev =>
      prev.eligibleCount === count && prev.eligibleCancelCount === cancelCount
        ? prev
        : { ...prev, eligibleCount: count, eligibleCancelCount: cancelCount }
    );
  }, [hasHydratedIdb, sales, invoices, platforms, company.autoTransmitStartDate, company.autoTransmitEnabled]);

  // Automatic queue runner while app is open (runs emissions when autoTransmitEnabled AND auto-cancels refunds/chargebacks whenever cert is loaded)
  useEffect(() => {
    if (!hasHydratedIdb || !hasLoadedCert) return;
    const hasPendingCancels = getEligibleAutoCancelInvoices().length > 0;
    if (!company.autoTransmitEnabled && !hasPendingCancels) return;

    // Kick off quickly after opening, syncing refunds, or receiving new sales
    const immediateTimer = setTimeout(() => {
      void runAutoTransmitNow();
    }, 1500);

    // Re-check every 30s (catches new webhooks, approvals, and refunds)
    const interval = company.autoTransmitEnabled
      ? setInterval(() => {
          void runAutoTransmitNow();
        }, 30000)
      : null;

    return () => {
      clearTimeout(immediateTimer);
      if (interval) clearInterval(interval);
    };
  }, [
    hasHydratedIdb,
    company.autoTransmitEnabled,
    company.autoTransmitStartDate,
    company.fiscalEnvironment,
    hasLoadedCert,
    sales,
    invoices.length,
    platforms,
  ]);

  // Periodic background Kiwify & Hotmart sync (last 30 days every 2 minutes) to detect both new approved sales AND late refunds/chargebacks
  useEffect(() => {
    if (!hasHydratedIdb || !company.autoTransmitEnabled || (!hasKiwifySecret && !hasHotmartSecret)) return;

    const runIncrementalSync = () => {
      const now = new Date();
      const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const startIso = getLocalIsoDay(start);
      const endIso = getLocalIsoDay(now);
      if (hasKiwifySecret) {
        void syncKiwifySales({ startDate: startIso, endDate: endIso });
      }
      if (hasHotmartSecret) {
        void syncHotmartSales({ startDate: startIso, endDate: endIso });
      }
    };

    const interval = setInterval(runIncrementalSync, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [hasHydratedIdb, company.autoTransmitEnabled, hasKiwifySecret, hasHotmartSecret]);

  const closeMonth = (year: number, month: number) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    setMonthlyClosings(prev =>
      prev.map(c => {
        if (c.year === year && c.month === month) {
          return {
            ...c,
            isClosed: true,
            closedAt: formattedDate,
          };
        }
        return c;
      })
    );
  };

  const resetToDefault = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.COMPANY);
      localStorage.removeItem(STORAGE_KEYS.PLATFORMS);
      localStorage.removeItem(STORAGE_KEYS.SALES);
      localStorage.removeItem(STORAGE_KEYS.INVOICES);
      localStorage.removeItem(STORAGE_KEYS.CLOSINGS);
      localStorage.removeItem(STORAGE_KEYS.PRODUCT_RULES);
    } catch {
      // ignore
    }
    void deleteAppData(STORAGE_KEYS.SALES);
    void deleteAppData(STORAGE_KEYS.INVOICES);
    setCompany(initialCompanySettings);
    setPlatforms(initialPlatforms);
    setProductRules({});
    const { sales, invoices } = generateInitialInvoices();
    setSales(sales);
    setInvoices(invoices);
    setMonthlyClosings(initialMonthlyClosings);
  };

  return (
    <FiscalContext.Provider
      value={{
        company,
        platforms,
        sales,
        invoices,
        monthlyClosings,
        currentView,
        setCurrentView,
        dateFilter,
        setDateFilter,
        selectedInvoiceForDanfe,
        setSelectedInvoiceForDanfe,
        selectedInvoiceForSoapLogs,
        setSelectedInvoiceForSoapLogs,
        selectedPlatformForModal,
        setSelectedPlatformForModal,
        isSimulatorOpen,
        setIsSimulatorOpen,
        isCompanyModalOpen,
        setIsCompanyModalOpen,
        hasLoadedCert,
        certSource,
        serverCertStatus,
        setInMemoryCertificate,
        clearInMemoryCertificate,
        isSyncingKiwify,
        kiwifyServerConfigured,
        hasKiwifySecret,
        kiwifySecretValue: kiwifySecretMem,
        kiwifySyncError,
        setKiwifySecretMem,
        isSyncingHotmart,
        hotmartServerConfigured,
        hasHotmartSecret,
        hotmartSecretValue: hotmartSecretMem,
        hotmartBasicValue: hotmartBasicMem,
        hotmartSyncError,
        setHotmartSecretMem,
        setHotmartBasicMem,
        productRules,
        getProductFiscalCategory,
        setProductFiscalCategory,
        autoTransmitState,
        runAutoTransmitNow,
        clearAutoTransmitFailures,
        updateCompany,
        updatePlatform,
        emitInvoice,
        emitBatchInvoices,
        transmitInvoiceDirect,
        cancelInvoice,
        consultInvoiceSefin,
        downloadOfficialDanfsePdf,
        testSefinMtls,
        testSefazNfeStatus,
        simulateSale,
        simulateRefund,
        processKiwifyWebhook,
        processHotmartWebhook,
        syncKiwifySales,
        syncHotmartSales,
        updateSaleAndInvoice,
        closeMonth,
        resetToDefault,
      }}
    >
      {children}
    </FiscalContext.Provider>
  );
};

export const useFiscal = () => {
  const context = useContext(FiscalContext);
  if (!context) {
    throw new Error('useFiscal must be used within a FiscalProvider');
  }
  return context;
};
