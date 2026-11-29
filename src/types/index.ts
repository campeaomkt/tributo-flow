export type TaxRegime = 'MEI' | 'SIMPLES_NACIONAL' | 'LUCRO_PRESUMIDO' | 'LUCRO_REAL';

export type InvoiceModel = 'NFS-e' | 'NF-e' | 'Split';

export type ProductFiscalCategory = 'COURSE' | 'EBOOK';

export interface ProductFiscalRule {
  productKey: string; // normalized productName or productId
  productName: string;
  category: ProductFiscalCategory; // 'COURSE' => NFS-e (Serviço), 'EBOOK' => NF-e Modelo 55 (Imune)
  ncm?: string; // padrão '49019900' para EBOOK
  serviceCode?: string; // padrão '080201' para COURSE
  updatedAt: string;
}

export type InvoiceTrigger = 
  | 'on_created' 
  | 'on_warranty_expired' 
  | 'on_payment_approved' 
  | 'manual';

export type InvoiceStatus = 'EMITIDA' | 'PENDENTE' | 'CANCELADA' | 'PROCESSANDO' | 'ERRO';

export type PlatformId = 
  | 'kiwify' 
  | 'hotmart' 
  | 'eduzz' 
  | 'monetizze' 
  | 'braip' 
  | 'stripe' 
  | 'shopify' 
  | 'custom_api';

export interface PlatformConfig {
  id: PlatformId;
  name: string;
  logo: string;
  tagline: string;
  enabled: boolean;
  invoiceModel: InvoiceModel;
  trigger: InvoiceTrigger;
  sendEmailToCustomer: boolean;
  cancelOnRefund: boolean;
  clientId: string;
  clientSecret: string;
  accountId: string;
  includeInterestInValue: boolean;
  notificationEmail: string;
  integrationStartDate: string;
  warrantyDays: number;
  webhookUrl: string;
  webhookSecret: string;
  lastSync?: string;
  totalSalesProcessed?: number;
}

export interface Customer {
  id: string;
  name: string;
  document: string; // CPF or CNPJ
  email: string;
  phone?: string;
  zipCode?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  country?: string; // ISO-2 e.g. 'BR', 'US', 'PT'
  countryCodeBacen?: string; // e.g. '2496'
  isInternational?: boolean;
  ieIndicator?: '1' | '2' | '9'; // 9 = Não Contribuinte (padrão PF), 1 = Contribuinte ICMS
  stateRegistration?: string; // IE do destinatário PJ contribuinte
  nif?: string; // Tax ID estrangeiro opcional
  isCompany?: boolean;
}

export interface Product {
  id: string;
  name: string;
  platform: PlatformId;
  externalId: string;
  price: number;
  serviceCode: string; // e.g. 080201
  cnae: string;
  category?: ProductFiscalCategory;
  salesCount: number;
  totalRevenue: number;
}

export interface Sale {
  id: string;
  externalSaleId: string;
  platform: PlatformId;
  productName: string;
  productId: string;
  productCategory?: ProductFiscalCategory;
  amount: number; // Valor em BRL
  originalAmount?: number; // Valor na moeda original (ex: USD 47.00)
  originalCurrency?: string; // ex: 'USD', 'EUR', 'BRL'
  exchangeRate?: number;
  isInternational?: boolean;
  paymentMethod: 'PIX' | 'CARTAO_CREDITO' | 'BOLETO';
  installments?: number;
  status: 'approved' | 'pending' | 'refunded' | 'cancelled';
  createdAt: string;
  paidAt?: string;
  warrantyExpiresAt: string;
  customer: Customer;
  invoiceId?: string;
  invoiceStatus?: InvoiceStatus;
  isSimulated?: boolean;
}

export interface TaxBreakdown {
  regime: TaxRegime;
  effectiveRate: number; // in %
  totalTax: number;
  issRate: number;
  issAmount: number;
  pisRate: number;
  pisAmount: number;
  cofinsRate: number;
  cofinsAmount: number;
  irpjRate: number;
  irpjAmount: number;
  csllRate: number;
  csllAmount: number;
  inssRetained?: number;
}

export type MunicipalProvider = 'BETHA' | 'IPM' | 'PADRAO_NACIONAL';
export type FiscalEnvironment = 'HOMOLOGACAO' | 'PRODUCAO';

export interface FiscalInvoice {
  id: string;
  number: string; // e.g. "20260000412"
  series: string; // e.g. "1"
  rpsNumber: string; // e.g. "8492"
  verificationCode: string; // e.g. "4A8F-9C12-E7B0"
  accessKey: string;
  saleId: string;
  platform: PlatformId;
  model: InvoiceModel;
  status: InvoiceStatus;
  issuedAt: string;
  cancelledAt?: string;
  cancellationReason?: string;
  scheduledFor?: string;
  customer: Customer;
  productId?: string;
  productName: string;
  productCategory?: ProductFiscalCategory;
  isInternational?: boolean;
  originalCurrency?: string;
  originalAmount?: number;
  exchangeRate?: number;
  cfop?: string;
  ncm?: string;
  description: string;
  serviceCode: string; // Código de tributação municipal
  cnae: string;
  grossAmount: number;
  netAmount: number;
  taxes: TaxBreakdown;
  xmlUrl?: string;
  pdfUrl?: string;
  municipalAuthUrl?: string;
  emailSent: boolean;
  // Direct Municipal / Sefin Nacional / SEFAZ-SC NF-e 55 Transmission Data
  transmissionMode?: 'DIRETO_PREFEITURA' | 'MANUAL';
  municipalProvider?: MunicipalProvider;
  environment?: FiscalEnvironment;
  municipalProtocol?: string;
  officialInvoiceNumber?: string;
  municipalAuthCode?: string;
  municipalUrl?: string;
  authorizedAt?: string;
  dpsId?: string;
  chaveAcessoNacional?: string;
  nfseXmlNacional?: string;
  nfeProtocol?: string;
  sefinEndpointUrl?: string;
  sefinErrors?: Array<{ codigo: string; descricao: string; complemento?: string }>;
  lastTransmissionError?: string;
  soapRequestXml?: string;
  soapResponseXml?: string;
  signedXml?: string;
  isSimulated?: boolean;
}

export interface CompanySettings {
  corporateName: string; // "CAMPEAO NEGOCIOS DIGITAIS LTDA"
  tradeName: string; // "CAMPEAO NEGOCIOS DIGITIAS"
  cnpj: string; // "40.731.222/0001-07"
  municipalRegistration: string; // "1618"
  stateRegistration?: string; // "264108787"
  crt: string; // "Simples Nacional"
  specialRegime: string; // "Microempresário e Empresa de Pequeno Porte (ME EPP)"
  simplesApuracaoRegime: string; // "Regime de apuração dos tributos federais e municipal pelo SN"
  email: string; // "campeao.mkt.user@gmail.com"
  phone: string; // "(69) 9265-3785"
  mobile: string; // "(69) 99265-3785"
  municipalProvider?: MunicipalProvider;
  fiscalEnvironment?: FiscalEnvironment;
  municipalWsUrl?: string;
  dpsSeries?: string; // Série exclusiva do TributoFlow (padrão "2" para não colidir com Série 1 de outros emissores)
  nextDpsNumber?: number; // Próximo número sequencial de DPS a ser transmitido
  autoTransmitEnabled?: boolean; // Transmissão automática em fila enquanto o app está aberto
  autoTransmitStartDate?: string; // Data mínima (YYYY-MM-DD) das vendas elegíveis para auto-emissão (evita reemitir histórico da Spedy)
  taxRegime: TaxRegime;
  simplesAnexo: 'ANEXO_I' | 'ANEXO_III' | 'ANEXO_V';
  fatorRActive: boolean;
  customEffectiveRate?: number; // Alíquota efetiva real do DAS informada pelo usuário (%)
  rbt12: number; // Receita Bruta Total 12 meses
  payroll12: number; // Folha de pagamento 12 meses
  defaultIssRate: number; // e.g. 2.0%
  serviceCode: string; // "080201" (cTribNac 6 dígitos — LC 116 item 8.02 Cursos/Treinamentos)
  cnaePrincipal: string; // "8599-6/04" (Treinamento em desenvolvimento profissional e cursos)
  // Reforma Tributária (IBS / CBS — NFS-e Nacional v1.01)
  reformaTributariaEnabled?: boolean; // Enviar grupo <IBSCBS> + <cNBS> na DPS v1.01
  cNbs?: string; // Código NBS 9 dígitos (ex: "122051900" = 1.2205.19.00 para cTribNac 080201)
  ibsCbsFinNfse?: string; // Finalidade da NFS-e ("0" = Regular)
  ibsCbsIndFinal?: '0' | '1'; // Consumidor final ("1" = Sim, "0" = Não)
  ibsCbsIndOp?: string; // Código Indicador da Operação - 6 dígitos (ex: "100301")
  ibsCbsIndDest?: string; // Indicador do destinatário ("0" = próprio tomador/adquirente)
  ibsCbsCst?: string; // CST IBS/CBS - 3 dígitos (ex: "000" = Tributação integral)
  ibsCbsClassTrib?: string; // cClassTrib - 6 dígitos (ex: "000001")
  // NFS-e Internacional (Exportação de Serviços)
  nfseExportIbsCbsCst?: string; // Padrão "410"
  nfseExportIbsCbsClassTrib?: string; // Padrão "410004"
  nfseExportIbsCbsIndOp?: string; // Padrão "100302"
  // NF-e Modelo 55 (E-book Imune — SEFAZ-SC / SVRS)
  nfeSeries?: string; // Série exclusiva do TributoFlow (padrão "2")
  nextNfeNumber?: number; // Próximo número sequencial da NF-e Modelo 55
  nfeEbookNcm?: string; // "49019900"
  nfeEbookCsosn?: string; // "300" (Imune Simples Nacional)
  nfeEbookBeneficioFiscal?: string; // "SC800001"
  nfeEbookCfopInterno?: string; // "5101"
  nfeEbookCfopInterNaoContrib?: string; // "6107"
  nfeEbookCfopInterContrib?: string; // "6101"
  nfeEbookCfopExportacao?: string; // "7101"
  nfeEbookCstPisCofinsNacional?: string; // "49"
  nfeEbookCstPisCofinsExport?: string; // "08"
  nfeEbookCstIpi?: string; // "54"
  nfeEbookEnqIpi?: string; // "001"
  nfeEbookIbsCbsCst?: string; // "410"
  nfeEbookIbsCbsClassTrib?: string; // "410004"
  nfeEbookInfoAdicional?: string;
  address: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
  };
  accountantEmail: string;
  accountantName: string;
  accountantToken: string;
  certificateStatus: 'ACTIVE' | 'EXPIRED' | 'MISSING';
  certificateExpiryDate: string;
  certificateFileName?: string;
  certificateSubject?: string;
  certificateIssuer?: string;
  certificateCnpj?: string;
  certificatePassword?: string;
}

export interface MonthlyClosing {
  year: number;
  month: number; // 1-12
  monthName: string;
  grossRevenue: number;
  netRevenue: number;
  invoicesCount: number;
  cancelledCount: number;
  estimatedTaxes: number;
  simplesDasEstimate: number;
  issDue: number;
  isClosed: boolean;
  closedAt?: string;
}
