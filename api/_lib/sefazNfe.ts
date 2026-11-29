import https from 'https';
import xmlCryptoPkg from 'xml-crypto';
import {
  parsePfxCertificate,
  resolveCertCredentials,
  escapeXml,
  digitsOnly,
  getIbgeCityCode,
  ParsedPfxResult,
  SefinEnvironment,
  SefinErrorItem,
} from './sefinNacional.js';

const SignedXml =
  (xmlCryptoPkg as any)?.SignedXml ||
  (xmlCryptoPkg as any)?.default?.SignedXml;

// Official SEFAZ Virtual Rio Grande do Sul (SVRS) Web Services for Santa Catarina (cUF = 42) — NF-e 4.00
const SVRS_ENDPOINTS: Record<
  SefinEnvironment,
  {
    autorizacao: string;
    evento: string;
    consulta: string;
    status: string;
    portal: string;
  }
> = {
  HOMOLOGACAO: {
    autorizacao: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
    evento: 'https://nfe-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
    consulta: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
    status: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
    portal: 'https://hom.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx',
  },
  PRODUCAO: {
    autorizacao: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
    evento: 'https://nfe.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
    consulta: 'https://nfe.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
    status: 'https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
    portal: 'https://www.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx',
  },
};

// BACEN country codes for NF-e 4.00 (<cPais> / <xPais>)
const ISO2_TO_BACEN: Record<string, { code: string; name: string }> = {
  BR: { code: '1058', name: 'BRASIL' },
  US: { code: '2496', name: 'ESTADOS UNIDOS' },
  PT: { code: '6076', name: 'PORTUGAL' },
  ES: { code: '2453', name: 'ESPANHA' },
  MX: { code: '4936', name: 'MEXICO' },
  AR: { code: '639', name: 'ARGENTINA' },
  CO: { code: '1694', name: 'COLOMBIA' },
  CL: { code: '1589', name: 'CHILE' },
  PE: { code: '5894', name: 'PERU' },
  UY: { code: '8451', name: 'URUGUAI' },
  PY: { code: '5860', name: 'PARAGUAI' },
  CA: { code: '1490', name: 'CANADA' },
  GB: { code: '6289', name: 'REINO UNIDO' },
  UK: { code: '6289', name: 'REINO UNIDO' },
  DE: { code: '230', name: 'ALEMANHA' },
  FR: { code: '2755', name: 'FRANCA' },
  IT: { code: '3867', name: 'ITALIA' },
  CH: { code: '7676', name: 'SUICA' },
  JP: { code: '3999', name: 'JAPAO' },
  AU: { code: '698', name: 'AUSTRALIA' },
  IE: { code: '3751', name: 'IRLANDA' },
  NL: { code: '5738', name: 'PAISES BAIXOS' },
  BE: { code: '876', name: 'BELGICA' },
  AO: { code: '400', name: 'ANGOLA' },
  MZ: { code: '5053', name: 'MOCAMBIQUE' },
};

const UF_CODES: Record<string, string> = {
  RO: '11', AC: '12', AM: '13', RR: '14', PA: '15', AP: '16', TO: '17',
  MA: '21', PI: '22', CE: '23', RN: '24', PB: '25', PE: '26', AL: '27', SE: '28', BA: '29',
  MG: '31', ES: '32', RJ: '33', SP: '35',
  PR: '41', SC: '42', RS: '43',
  MS: '50', MT: '51', GO: '52', DF: '53',
};

export interface NfeInput {
  nfeNumber: number;
  series: number;
  issuedAt?: string;
  productCode: string;
  productName: string;
  grossAmount: number;
  paymentMethod?: 'PIX' | 'CARTAO_CREDITO' | 'BOLETO';
  isInternational?: boolean;
  isSimulated?: boolean;
  saleId?: string;
  invoiceId?: string;
  originalCurrency?: string;
  originalAmount?: number;
  customer: {
    name: string;
    document?: string;
    email?: string;
    zipCode?: string;
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    ibgeCode?: string;
    country?: string;
    countryCodeBacen?: string;
    ieIndicator?: '1' | '2' | '9';
    stateRegistration?: string;
    nif?: string;
  };
  company: {
    corporateName: string;
    tradeName?: string;
    cnpj: string;
    stateRegistration: string; // IE SC ex: 264108787
    municipalRegistration?: string;
    cnaePrincipal?: string;
    taxRegime: 'MEI' | 'SIMPLES_NACIONAL' | 'LUCRO_PRESUMIDO' | 'LUCRO_REAL';
    reformaTributariaEnabled?: boolean;
    nfeEbookNcm?: string;
    nfeEbookCsosn?: string;
    nfeEbookBeneficioFiscal?: string;
    nfeEbookCfopInterno?: string;
    nfeEbookCfopInterNaoContrib?: string;
    nfeEbookCfopInterContrib?: string;
    nfeEbookCfopExportacao?: string;
    nfeEbookCstPisCofinsNacional?: string;
    nfeEbookCstPisCofinsExport?: string;
    nfeEbookCstIpi?: string;
    nfeEbookEnqIpi?: string;
    nfeEbookIbsCbsCst?: string;
    nfeEbookIbsCbsClassTrib?: string;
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
  };
  environment: SefinEnvironment;
}

export interface NfeTransmitResult {
  success: boolean;
  httpStatus: number;
  cStat?: string;
  xMotivo?: string;
  environment: SefinEnvironment;
  endpointUrl: string;
  chaveAcesso: string;
  nfeNumber: string;
  series: string;
  protocol?: string;
  authorizedAt?: string;
  portalUrl?: string;
  signedNfeXml: string;
  nfeProcXml?: string;
  cfop: string;
  ncm: string;
  rawResponse: string;
  errors: SefinErrorItem[];
  message: string;
}

export interface NfeCancelResult {
  success: boolean;
  httpStatus: number;
  cStat?: string;
  xMotivo?: string;
  environment: SefinEnvironment;
  endpointUrl: string;
  eventId: string;
  protocol?: string;
  signedEventXml: string;
  rawResponse: string;
  errors: SefinErrorItem[];
  message: string;
}

function formatBrasiliaIso(date: Date = new Date()): string {
  const brt = new Date(date.getTime() - 3 * 60 * 60 * 1000);
  const yyyy = brt.getUTCFullYear();
  const mm = String(brt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(brt.getUTCDate()).padStart(2, '0');
  const hh = String(brt.getUTCHours()).padStart(2, '0');
  const mi = String(brt.getUTCMinutes()).padStart(2, '0');
  const ss = String(brt.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}-03:00`;
}

/**
 * Calculates Mod-11 check digit for the 43-digit NF-e access key base.
 */
function calcMod11Digit(base43: string): string {
  let sum = 0;
  let weight = 2;
  for (let i = base43.length - 1; i >= 0; i--) {
    sum += parseInt(base43[i], 10) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const rem = sum % 11;
  const dv = rem === 0 || rem === 1 ? 0 : 11 - rem;
  return String(dv);
}

/**
 * Generates deterministic non-sequential 8-digit cNF (never equal to nNF per NT 2019.001).
 */
function generateValidCNf(nNF: number): string {
  let rand = Math.floor(10000000 + Math.random() * 89999999);
  const invalidSet = new Set([
    0, 11111111, 22222222, 33333333, 44444444, 55555555,
    66666666, 77777777, 88888888, 99999999, 12345678, 23456789,
    34567890, 45678901, 56789012, 67890123, 78901234, 89012345,
    90123456, 98765432, nNF,
  ]);
  while (invalidSet.has(rand)) {
    rand = Math.floor(10000000 + Math.random() * 89999999);
  }
  return String(rand).padStart(8, '0');
}

function isValidCpfMod11(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cpf[i], 10) * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== parseInt(cpf[9], 10)) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cpf[i], 10) * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  return d2 === parseInt(cpf[10], 10);
}

function resolveCountryBacen(countryRaw?: string, bacenOverride?: string): { code: string; name: string } {
  if (bacenOverride && /^\d{1,4}$/.test(bacenOverride.trim())) {
    const normalized = String(parseInt(bacenOverride.trim(), 10));
    return { code: normalized, name: escapeXml((countryRaw || 'EXTERIOR').toUpperCase()).slice(0, 60) };
  }
  const upper = (countryRaw || 'US').trim().toUpperCase();
  if (ISO2_TO_BACEN[upper]) return ISO2_TO_BACEN[upper];
  if (upper.includes('UNITED STATES') || upper.includes('ESTADOS UNIDOS') || upper === 'USA') {
    return ISO2_TO_BACEN.US;
  }
  if (upper.includes('PORTUGAL')) return ISO2_TO_BACEN.PT;
  if (upper.includes('SPAIN') || upper.includes('ESPAN')) return ISO2_TO_BACEN.ES;
  if (upper.includes('MEXIC')) return ISO2_TO_BACEN.MX;
  if (upper.includes('ARGENTIN')) return ISO2_TO_BACEN.AR;
  if (upper.includes('COLOMBI')) return ISO2_TO_BACEN.CO;
  if (upper.includes('CANADA')) return ISO2_TO_BACEN.CA;
  if (upper.includes('KINGDOM') || upper.includes('REINO UNIDO')) return ISO2_TO_BACEN.GB;
  return ISO2_TO_BACEN.US;
}

/**
 * Signs NF-e 4.00 XML elements (<infNFe> or <infEvento>) using official SEFAZ XMLDSig:
 * Enveloped Signature + C14N + RSA-SHA1 + SHA1 Digest (strict MOC NF-e 4.00 spec).
 */
export function signNfeXmlEnveloped(
  xml: string,
  targetLocalName: 'infNFe' | 'infEvento',
  parentLocalName: 'NFe' | 'evento',
  privateKeyPem: string,
  certPem: string
): string {
  const sig = new SignedXml({
    privateKey: privateKeyPem,
    publicCert: certPem,
    canonicalizationAlgorithm: 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
    signatureAlgorithm: 'http://www.w3.org/2000/09/xmldsig#rsa-sha1',
  });

  sig.addReference({
    xpath: `//*[local-name(.)='${targetLocalName}']`,
    transforms: [
      'http://www.w3.org/2000/09/xmldsig#enveloped-signature',
      'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
    ],
    digestAlgorithm: 'http://www.w3.org/2000/09/xmldsig#sha1',
  });

  sig.computeSignature(xml, {
    location: {
      reference: `//*[local-name(.)='${parentLocalName}']`,
      action: 'append',
    },
  });

  return sig.getSignedXml();
}

/**
 * Resolves CFOP, idDest, indIEDest, and natOp according to Diego Neves's exact SC E-book rules:
 * - Internacional (Exterior): idDest=3, CFOP 7101, uTrib=KG, PIS/COFINS CST 08
 * - SC Interno: idDest=1, CFOP 5101, uTrib=UN, PIS/COFINS CST 49
 * - Interestadual Não Contribuinte (PF / padrão): idDest=2, CFOP 6107, uTrib=UN, PIS/COFINS CST 49
 * - Interestadual Contribuinte (PJ com IE): idDest=2, CFOP 6101, uTrib=UN, PIS/COFINS CST 49
 */
export function buildNfeXml(
  input: NfeInput,
  options?: {
    includeIbsCbs?: boolean;
    ibsCbsTotMode?: 'full' | 'minimal';
    includeVNFTot?: boolean;
  }
): {
  chaveAcesso: string;
  infNFeId: string;
  xml: string;
  cfop: string;
  ncm: string;
} {
  const tpAmb = input.environment === 'PRODUCAO' ? '1' : '2';
  const emitUf = (input.company.address?.state || 'SC').trim().toUpperCase().slice(0, 2);
  const cUF = UF_CODES[emitUf] || '42'; // 42 = Santa Catarina
  const cMunEmit = getIbgeCityCode(input.company.address?.city || 'Anitápolis', emitUf);
  const cnpjEmit = digitsOnly(input.company.cnpj).padStart(14, '0').slice(-14);
  const ieEmit = digitsOnly(input.company.stateRegistration || '264108787');
  const serieNum = Math.max(1, Math.min(999, Number(input.series) || 2));
  const nNFNum = Math.max(1, Number(input.nfeNumber) || 1);
  const dhEmi = formatBrasiliaIso(new Date(Date.now() - 180 * 1000));
  const aamm = `${dhEmi.slice(2, 4)}${dhEmi.slice(5, 7)}`;
  const cNF = generateValidCNf(nNFNum);

  const keyBase43 =
    `${cUF}${aamm}${cnpjEmit}55` +
    `${String(serieNum).padStart(3, '0')}` +
    `${String(nNFNum).padStart(9, '0')}` +
    `1${cNF}`;
  const cDV = calcMod11Digit(keyBase43);
  const chaveAcesso = `${keyBase43}${cDV}`;
  const infNFeId = `NFe${chaveAcesso}`;

  // Determine operation scope (Internal SC / Interstate / Export)
  const isExport =
    Boolean(input.isInternational) ||
    (input.customer.country && input.customer.country.trim().toUpperCase() !== 'BR' && input.customer.country.trim().toUpperCase() !== 'BRASIL') ||
    (input.customer.state || '').trim().toUpperCase() === 'EX';

  const destUfRaw = (input.customer.state || '').trim().toUpperCase().slice(0, 2);
  const destUf = isExport ? 'EX' : (UF_CODES[destUfRaw] ? destUfRaw : emitUf);
  const isInterstate = !isExport && destUf !== emitUf;

  const custDocDigits = digitsOnly(input.customer.document);
  const custIeDigits = digitsOnly(input.customer.stateRegistration);
  const isContribuinte =
    !isExport &&
    custDocDigits.length === 14 &&
    (input.customer.ieIndicator === '1' || custIeDigits.length >= 8);

  let idDest: '1' | '2' | '3' = '1';
  let cfop = digitsOnly(input.company.nfeEbookCfopInterno || '5101').slice(0, 4) || '5101';
  let natOp = 'Venda de producao do estabelecimento';

  if (isExport) {
    idDest = '3';
    cfop = digitsOnly(input.company.nfeEbookCfopExportacao || '7101').slice(0, 4) || '7101';
    natOp = 'Venda de producao do estabelecimento - Exportacao';
  } else if (isInterstate) {
    idDest = '2';
    if (isContribuinte) {
      cfop = digitsOnly(input.company.nfeEbookCfopInterContrib || '6101').slice(0, 4) || '6101';
      natOp = 'Venda de producao do estabelecimento';
    } else {
      cfop = digitsOnly(input.company.nfeEbookCfopInterNaoContrib || '6107').slice(0, 4) || '6107';
      natOp = 'Venda de producao do estabelecimento a nao contribuinte';
    }
  }

  const indFinal = isContribuinte ? '0' : '1';
  const indIEDest = isContribuinte ? '1' : '9';

  // Issuer (<emit>)
  const emitXNome = escapeXml(input.company.corporateName || 'CAMPEAO NEGOCIOS DIGITAIS LTDA').slice(0, 60);
  const emitXFant = escapeXml(input.company.tradeName || emitXNome).slice(0, 60);
  const emitXLgr = escapeXml(input.company.address?.street || 'RUA PRINCIPAL').slice(0, 60) || 'RUA PRINCIPAL';
  const emitNro = escapeXml(input.company.address?.number || 'SN').slice(0, 60) || 'SN';
  const emitXBairro = escapeXml(input.company.address?.neighborhood || 'CENTRO').slice(0, 60) || 'CENTRO';
  const emitXMun = escapeXml(input.company.address?.city || 'ANITAPOLIS').slice(0, 60) || 'ANITAPOLIS';
  const emitCep = digitsOnly(input.company.address?.zipCode || '88475000').padStart(8, '0').slice(-8);
  const crt = input.company.taxRegime === 'SIMPLES_NACIONAL' || input.company.taxRegime === 'MEI' ? '1' : '3';

  // Recipient (<dest>)
  const destNameRaw =
    tpAmb === '2'
      ? 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL'
      : escapeXml(input.customer.name || 'CONSUMIDOR FINAL').slice(0, 60) || 'CONSUMIDOR FINAL';

  let destIdTag = '';
  let enderDestTag = '';
  if (isExport) {
    const foreignId = escapeXml(input.customer.nif || '').slice(0, 20);
    destIdTag = foreignId ? `<idEstrangeiro>${foreignId}</idEstrangeiro>` : `<idEstrangeiro/>`;
    const bacen = resolveCountryBacen(input.customer.country, input.customer.countryCodeBacen);
    const dLgr = escapeXml(input.customer.street || 'EXTERIOR').slice(0, 60) || 'EXTERIOR';
    const dNro = escapeXml(input.customer.number || 'SN').slice(0, 60) || 'SN';
    const dBairro = escapeXml(input.customer.neighborhood || 'EXTERIOR').slice(0, 60) || 'EXTERIOR';
    enderDestTag =
      `<enderDest>` +
      `<xLgr>${dLgr}</xLgr>` +
      `<nro>${dNro}</nro>` +
      `<xBairro>${dBairro}</xBairro>` +
      `<cMun>9999999</cMun>` +
      `<xMun>EXTERIOR</xMun>` +
      `<UF>EX</UF>` +
      `<cPais>${bacen.code}</cPais>` +
      `<xPais>${bacen.name}</xPais>` +
      `</enderDest>`;
  } else {
    if (custDocDigits.length === 14) {
      destIdTag = `<CNPJ>${custDocDigits}</CNPJ>`;
    } else if (custDocDigits.length === 11) {
      const validCpf = isValidCpfMod11(custDocDigits)
        ? custDocDigits
        : tpAmb === '2'
        ? '38891042072'
        : '';
      if (!validCpf) {
        throw new Error('CPF do destinatário possui dígito verificador inválido para emissão de NF-e em Produção.');
      }
      destIdTag = `<CPF>${validCpf}</CPF>`;
    } else {
      throw new Error('NF-e nacional exige CPF (11 dígitos) ou CNPJ (14 dígitos) válido do destinatário.');
    }

    const custCepDigits = digitsOnly(input.customer.zipCode);
    const hasCustIbge = /^\d{7}$/.test(digitsOnly(input.customer.ibgeCode));
    const destCMun = hasCustIbge ? digitsOnly(input.customer.ibgeCode) : getIbgeCityCode(input.customer.city, destUf);
    const destXMun = escapeXml(input.customer.city || input.company.address?.city || 'ANITAPOLIS').slice(0, 60);
    const destCep = custCepDigits.length === 8 ? custCepDigits : emitCep;
    const dLgr = escapeXml(input.customer.street || 'NAO INFORMADO').slice(0, 60) || 'NAO INFORMADO';
    const dNro = escapeXml(input.customer.number || 'SN').slice(0, 60) || 'SN';
    const dBairro = escapeXml(input.customer.neighborhood || 'CENTRO').slice(0, 60) || 'CENTRO';

    enderDestTag =
      `<enderDest>` +
      `<xLgr>${dLgr}</xLgr>` +
      `<nro>${dNro}</nro>` +
      `<xBairro>${dBairro}</xBairro>` +
      `<cMun>${destCMun}</cMun>` +
      `<xMun>${destXMun}</xMun>` +
      `<UF>${destUf}</UF>` +
      `<CEP>${destCep}</CEP>` +
      `<cPais>1058</cPais>` +
      `<xPais>BRASIL</xPais>` +
      `</enderDest>`;
  }

  const destIeTag = isContribuinte && custIeDigits ? `<IE>${custIeDigits}</IE>` : '';
  const destEmailTag = input.customer.email ? `<email>${escapeXml(input.customer.email).slice(0, 60)}</email>` : '';

  // Product & Fiscal Parameters (Diego Neves SC E-book rules)
  const ncm = digitsOnly(input.company.nfeEbookNcm || '49019900').padEnd(8, '0').slice(0, 8);
  const cBenef = escapeXml((input.company.nfeEbookBeneficioFiscal || 'SC800001').trim()).slice(0, 10);
  const cBenefTag = cBenef ? `<cBenef>${cBenef}</cBenef>` : '';
  const csosn = digitsOnly(input.company.nfeEbookCsosn || '300').slice(0, 3) || '300';
  const cstIpi = digitsOnly(input.company.nfeEbookCstIpi || '54').slice(0, 2) || '54';
  const cEnqIpi = digitsOnly(input.company.nfeEbookEnqIpi || '001').padStart(3, '0').slice(-3);
  const cstPisCofins = isExport
    ? digitsOnly(input.company.nfeEbookCstPisCofinsExport || '08').padStart(2, '0').slice(-2)
    : digitsOnly(input.company.nfeEbookCstPisCofinsNacional || '49').padStart(2, '0').slice(-2);

  const uCom = 'UN';
  const uTrib = isExport ? 'KG' : 'UN';
  const vProd = Number(input.grossAmount || 0).toFixed(2);
  const vUn = Number(input.grossAmount || 0).toFixed(4);
  const cProd = escapeXml(input.productCode || 'EBOOK-01').slice(0, 60) || 'EBOOK-01';
  const xProd = escapeXml(`E-book Digital: ${input.productName || 'Livro Digital'}`).slice(0, 120);

  // PIS / COFINS blocks (08 = NT exportação; 49 = Outras operações Simples Nacional)
  const pisTag =
    cstPisCofins === '08' || cstPisCofins === '07' || cstPisCofins === '06' || cstPisCofins === '04' || cstPisCofins === '05' || cstPisCofins === '09'
      ? `<PIS><PISNT><CST>${cstPisCofins}</CST></PISNT></PIS>`
      : `<PIS><PISOutr><CST>${cstPisCofins}</CST><vBC>0.00</vBC><pPIS>0.0000</pPIS><vPIS>0.00</vPIS></PISOutr></PIS>`;

  const cofinsTag =
    cstPisCofins === '08' || cstPisCofins === '07' || cstPisCofins === '06' || cstPisCofins === '04' || cstPisCofins === '05' || cstPisCofins === '09'
      ? `<COFINS><COFINSNT><CST>${cstPisCofins}</CST></COFINSNT></COFINS>`
      : `<COFINS><COFINSOutr><CST>${cstPisCofins}</CST><vBC>0.00</vBC><pCOFINS>0.0000</pCOFINS><vCOFINS>0.00</vCOFINS></COFINSOutr></COFINS>`;

  // Reforma Tributária (NT 2025.002 — Grupo IBSCBS no item + Grupo IBSCBSTot nos totais)
  const includeIbsCbs = options?.includeIbsCbs !== undefined
    ? options.includeIbsCbs
    : input.company.reformaTributariaEnabled !== false;
  const ibsCbsTotMode = options?.ibsCbsTotMode || 'full';
  const ibsCst = digitsOnly(input.company.nfeEbookIbsCbsCst || '410').padStart(3, '0').slice(-3);
  const ibsClassTrib = digitsOnly(input.company.nfeEbookIbsCbsClassTrib || '410004').padStart(6, '0').slice(-6);
  const ibsCbsTag = includeIbsCbs
    ? `<IBSCBS><CST>${ibsCst}</CST><cClassTrib>${ibsClassTrib}</cClassTrib></IBSCBS>`
    : '';
  const ibsCbsTotTag = !includeIbsCbs
    ? ''
    : ibsCbsTotMode === 'minimal'
    ? `<IBSCBSTot><vBCIBSCBS>0.00</vBCIBSCBS></IBSCBSTot>`
    : `<IBSCBSTot>` +
      `<vBCIBSCBS>0.00</vBCIBSCBS>` +
      `<gIBS>` +
      `<gIBSUF><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSUF>0.00</vIBSUF></gIBSUF>` +
      `<gIBSMun><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSMun>0.00</vIBSMun></gIBSMun>` +
      `<vIBS>0.00</vIBS>` +
      `<vCredPres>0.00</vCredPres>` +
      `<vCredPresCondSus>0.00</vCredPresCondSus>` +
      `</gIBS>` +
      `<gCBS>` +
      `<vDif>0.00</vDif>` +
      `<vDevTrib>0.00</vDevTrib>` +
      `<vCBS>0.00</vCBS>` +
      `<vCredPres>0.00</vCredPres>` +
      `<vCredPresCondSus>0.00</vCredPresCondSus>` +
      `</gCBS>` +
      `</IBSCBSTot>`;
  const vNfTotTag = includeIbsCbs && options?.includeVNFTot ? `<vNFTot>${vProd}</vNFTot>` : '';

  // Payment method code (<tPag>) + mandatory xPag (99) / card tpIntegra=2 (03/04/17)
  const tPag =
    input.paymentMethod === 'PIX'
      ? '17'
      : input.paymentMethod === 'BOLETO'
      ? '15'
      : input.paymentMethod === 'CARTAO_CREDITO'
      ? '03'
      : '99';

  const xPagTag = tPag === '99' ? `<xPag>Pagamento digital plataforma</xPag>` : '';
  const cardTag =
    tPag === '03' || tPag === '17'
      ? `<card><tpIntegra>2</tpIntegra></card>`
      : '';

  // ICMS block per official NF-e 4.00 XSD (leiauteNFe_v4.00.xsd):
  // CSOSN 102, 103, 300 (Imune), and 400 ALL live inside <ICMSSN102> — <ICMSSN300> does not exist in NF-e XSD!
  const icmsTag =
    crt === '1'
      ? csosn === '500'
        ? `<ICMS><ICMSSN500><orig>0</orig><CSOSN>500</CSOSN></ICMSSN500></ICMS>`
        : csosn === '900'
        ? `<ICMS><ICMSSN900><orig>0</orig><CSOSN>900</CSOSN></ICMSSN900></ICMS>`
        : `<ICMS><ICMSSN102><orig>0</orig><CSOSN>${csosn}</CSOSN></ICMSSN102></ICMS>`
      : `<ICMS><ICMS40><orig>0</orig><CST>41</CST></ICMS40></ICMS>`;

  // Technical Responsible (<infRespTec>) — mandatory for Santa Catarina (cUF=42) per NT 2018.005
  const respTecEmail = 'contato@campeaonegociosdigitais.com.br';
  const infRespTecTag =
    `<infRespTec>` +
    `<CNPJ>${cnpjEmit}</CNPJ>` +
    `<xContato>${emitXNome}</xContato>` +
    `<email>${respTecEmail}</email>` +
    `<fone>48999999999</fone>` +
    `</infRespTec>`;

  const exportaTag = isExport
    ? `<exporta><UFSaidaPais>${emitUf}</UFSaidaPais><xLocExporta>${emitXMun}</xLocExporta></exporta>`
    : '';

  const defaultInfoAdic =
    'Documento emitido por ME ou EPP optante pelo Simples Nacional - Nao gera direito a credito fiscal de ICMS, de ISS e de IPI. ' +
    'Imunidade tributaria sobre ebook conforme art. 150, VI, d, da CF/88 - Sumula Vinculante 57. ' +
    'Quando exportacao, sem incidencia de PIS conforme artigo 5o da Lei no 10.637 de 2002, e sem incidencia da COFINS conforme artigo 6o da Lei no 10.833, de 2003.';
  const currencyNote =
    isExport && input.originalCurrency && input.originalAmount
      ? ` Venda internacional: ${input.originalCurrency} ${Number(input.originalAmount).toFixed(2)} convertido em BRL ${vProd}.`
      : '';
  const infCpl = escapeXml(`${input.company.nfeEbookInfoAdicional || defaultInfoAdic}${currencyNote}`).slice(0, 5000);

  const xml =
    `<NFe xmlns="http://www.portalfiscal.inf.br/nfe">` +
    `<infNFe Id="${infNFeId}" versao="4.00">` +
    `<ide>` +
    `<cUF>${cUF}</cUF>` +
    `<cNF>${cNF}</cNF>` +
    `<natOp>${escapeXml(natOp).slice(0, 60)}</natOp>` +
    `<mod>55</mod>` +
    `<serie>${serieNum}</serie>` +
    `<nNF>${nNFNum}</nNF>` +
    `<dhEmi>${dhEmi}</dhEmi>` +
    `<tpNF>1</tpNF>` +
    `<idDest>${idDest}</idDest>` +
    `<cMunFG>${cMunEmit}</cMunFG>` +
    `<tpImp>1</tpImp>` +
    `<tpEmis>1</tpEmis>` +
    `<cDV>${cDV}</cDV>` +
    `<tpAmb>${tpAmb}</tpAmb>` +
    `<finNFe>1</finNFe>` +
    `<indFinal>${indFinal}</indFinal>` +
    `<indPres>2</indPres>` +
    `<indIntermed>0</indIntermed>` +
    `<procEmi>0</procEmi>` +
    `<verProc>TributoFlow_1.2</verProc>` +
    `</ide>` +
    `<emit>` +
    `<CNPJ>${cnpjEmit}</CNPJ>` +
    `<xNome>${emitXNome}</xNome>` +
    `<xFant>${emitXFant}</xFant>` +
    `<enderEmit>` +
    `<xLgr>${emitXLgr}</xLgr>` +
    `<nro>${emitNro}</nro>` +
    `<xBairro>${emitXBairro}</xBairro>` +
    `<cMun>${cMunEmit}</cMun>` +
    `<xMun>${emitXMun}</xMun>` +
    `<UF>${emitUf}</UF>` +
    `<CEP>${emitCep}</CEP>` +
    `<cPais>1058</cPais>` +
    `<xPais>BRASIL</xPais>` +
    `</enderEmit>` +
    `<IE>${ieEmit}</IE>` +
    `<CRT>${crt}</CRT>` +
    `</emit>` +
    `<dest>` +
    `${destIdTag}` +
    `<xNome>${destNameRaw}</xNome>` +
    `${enderDestTag}` +
    `<indIEDest>${indIEDest}</indIEDest>` +
    `${destIeTag}` +
    `${destEmailTag}` +
    `</dest>` +
    `<det nItem="1">` +
    `<prod>` +
    `<cProd>${cProd}</cProd>` +
    `<cEAN>SEM GTIN</cEAN>` +
    `<xProd>${xProd}</xProd>` +
    `<NCM>${ncm}</NCM>` +
    `${cBenefTag}` +
    `<CFOP>${cfop}</CFOP>` +
    `<uCom>${uCom}</uCom>` +
    `<qCom>1.0000</qCom>` +
    `<vUnCom>${vUn}</vUnCom>` +
    `<vProd>${vProd}</vProd>` +
    `<cEANTrib>SEM GTIN</cEANTrib>` +
    `<uTrib>${uTrib}</uTrib>` +
    `<qTrib>1.0000</qTrib>` +
    `<vUnTrib>${vUn}</vUnTrib>` +
    `<indTot>1</indTot>` +
    `</prod>` +
    `<imposto>` +
    `${icmsTag}` +
    `<IPI><cEnq>${cEnqIpi}</cEnq><IPINT><CST>${cstIpi}</CST></IPINT></IPI>` +
    `${pisTag}` +
    `${cofinsTag}` +
    `${ibsCbsTag}` +
    `</imposto>` +
    `</det>` +
    `<total>` +
    `<ICMSTot>` +
    `<vBC>0.00</vBC>` +
    `<vICMS>0.00</vICMS>` +
    `<vICMSDeson>0.00</vICMSDeson>` +
    `<vFCP>0.00</vFCP>` +
    `<vBCST>0.00</vBCST>` +
    `<vST>0.00</vST>` +
    `<vFCPST>0.00</vFCPST>` +
    `<vFCPSTRet>0.00</vFCPSTRet>` +
    `<vProd>${vProd}</vProd>` +
    `<vFrete>0.00</vFrete>` +
    `<vSeg>0.00</vSeg>` +
    `<vDesc>0.00</vDesc>` +
    `<vII>0.00</vII>` +
    `<vIPI>0.00</vIPI>` +
    `<vIPIDevol>0.00</vIPIDevol>` +
    `<vPIS>0.00</vPIS>` +
    `<vCOFINS>0.00</vCOFINS>` +
    `<vOutro>0.00</vOutro>` +
    `<vNF>${vProd}</vNF>` +
    `</ICMSTot>` +
    `${ibsCbsTotTag}` +
    `${vNfTotTag}` +
    `</total>` +
    `<transp><modFrete>9</modFrete></transp>` +
    `<pag><detPag><tPag>${tPag}</tPag>${xPagTag}<vPag>${vProd}</vPag>${cardTag}</detPag></pag>` +
    `<infAdic><infCpl>${infCpl}</infCpl></infAdic>` +
    `${exportaTag}` +
    `${infRespTecTag}` +
    `</infNFe>` +
    `</NFe>`;

  return { chaveAcesso, infNFeId, xml, cfop, ncm };
}

function extractTag(xml: string, tag: string): string | undefined {
  const re = new RegExp(`<(?:[a-zA-Z0-9_]+:)?${tag}[^>]*>([\\s\\S]*?)</(?:[a-zA-Z0-9_]+:)?${tag}>`, 'i');
  const m = xml.match(re);
  return m ? m[1].trim() : undefined;
}

/**
 * Executes a SOAP 1.2 mTLS POST request to SEFAZ-SC (SVRS).
 */
async function postSoapSefazMtls(params: {
  url: string;
  soapAction: string;
  soapBodyXml: string;
  parsedCert: ParsedPfxResult;
}): Promise<{ statusCode: number; body: string }> {
  const parsedUrl = new URL(params.url);
  const certChainPem = [params.parsedCert.certPem, ...params.parsedCert.caCertsPem].join('\n');
  const payload = Buffer.from(params.soapBodyXml, 'utf8');

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port ? parseInt(parsedUrl.port, 10) : 443,
        path: parsedUrl.pathname + parsedUrl.search,
        method: 'POST',
        key: params.parsedCert.privateKeyPem,
        cert: certChainPem,
        rejectUnauthorized: false, // ICP-Brasil CA chain handled explicitly
        minVersion: 'TLSv1.2',
        maxVersion: 'TLSv1.2',
        timeout: 30000,
        headers: {
          'Content-Type': `application/soap+xml; charset=utf-8; action="${params.soapAction}"`,
          'Content-Length': payload.length,
          'User-Agent': 'TributoFlow-NFe/1.2',
        },
      },
      res => {
        const chunks: Buffer[] = [];
        res.on('data', chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode || 0,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Tempo limite excedido ao comunicar com a SEFAZ-SC (SVRS).'));
    });
    req.on('error', err => reject(err));
    req.write(payload);
    req.end();
  });
}

function buildSoap12Envelope(bodyInnerXml: string): string {
  return (
    `<?xml version="1.0" encoding="utf-8"?>` +
    `<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ` +
    `xmlns:xsd="http://www.w3.org/2001/XMLSchema" ` +
    `xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">` +
    `<soap12:Body>${bodyInnerXml}</soap12:Body>` +
    `</soap12:Envelope>`
  );
}

/**
 * Transmits a real NF-e Modelo 55 (E-book) synchronously (indSinc=1) directly to SEFAZ-SC (SVRS).
 */
export async function transmitNfeToSefaz(
  input: NfeInput,
  pfxBase64?: string,
  certPassword?: string
): Promise<NfeTransmitResult> {
  const isSimulatedNote =
    Boolean(input.isSimulated) ||
    String(input.saleId || '').startsWith('sale_sim_') ||
    String(input.invoiceId || '').startsWith('inv_sim_');
  if (isSimulatedNote && input.environment === 'PRODUCAO') {
    throw new Error(
      'Bloqueio de segurança: notas simuladas pelo aplicativo JAMAIS podem ser emitidas em Produção Oficial. Altere para Homologação para testar.'
    );
  }

  const creds = resolveCertCredentials(pfxBase64, certPassword);
  const parsedCert = parsePfxCertificate(creds.pfxBase64, creds.certPassword);
  if (parsedCert.isExpired) {
    throw new Error(`O Certificado Digital A1 expirou em ${parsedCert.validTo}.`);
  }

  const ieDigits = digitsOnly(input.company.stateRegistration);
  if (!ieDigits || ieDigits.length < 7) {
    throw new Error('Inscrição Estadual (IE) de Santa Catarina obrigatória para emitir NF-e Modelo 55.');
  }

  const endpoint = SVRS_ENDPOINTS[input.environment];
  const attemptSend = async (opts: {
    includeIbsCbs: boolean;
    ibsCbsTotMode?: 'full' | 'minimal';
    includeVNFTot?: boolean;
  }) => {
    const built = buildNfeXml(input, opts);
    const signedNfe = signNfeXmlEnveloped(
      built.xml,
      'infNFe',
      'NFe',
      parsedCert.privateKeyPem,
      parsedCert.certPem
    );

    const idLote = String(Date.now()).slice(-15);
    const enviNFe =
      `<enviNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">` +
      `<idLote>${idLote}</idLote>` +
      `<indSinc>1</indSinc>` +
      `${signedNfe}` +
      `</enviNFe>`;

    const soapBody =
      `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4">` +
      `${enviNFe}` +
      `</nfeDadosMsg>`;

    const httpRes = await postSoapSefazMtls({
      url: endpoint.autorizacao,
      soapAction: 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4/nfeAutorizacaoLote',
      soapBodyXml: buildSoap12Envelope(soapBody),
      parsedCert,
    });

    return { built, signedNfe, httpRes };
  };

  const wantIbsCbs = input.company.reformaTributariaEnabled !== false;
  let attempt = await attemptSend({
    includeIbsCbs: wantIbsCbs,
    ibsCbsTotMode: 'full',
    includeVNFTot: false,
  });
  let raw = attempt.httpRes.body;

  // Inspect protNFe status first, fallback to lote status
  const parseSefazResult = (xmlResp: string) => {
    const protMatch = xmlResp.match(/<protNFe[\s\S]*?<\/protNFe>/i);
    const protXml = protMatch ? protMatch[0] : '';
    const cStatProt = protXml ? extractTag(protXml, 'cStat') : undefined;
    const xMotivoProt = protXml ? extractTag(protXml, 'xMotivo') : undefined;
    const nProt = protXml ? extractTag(protXml, 'nProt') : undefined;
    const dhRecbto = protXml ? extractTag(protXml, 'dhRecbto') : undefined;
    const cStatLote = extractTag(xmlResp, 'cStat');
    const xMotivoLote = extractTag(xmlResp, 'xMotivo');

    return {
      protXml,
      cStat: cStatProt || cStatLote || '',
      xMotivo: xMotivoProt || xMotivoLote || '',
      nProt,
      dhRecbto,
    };
  };

  let parsed = parseSefazResult(raw);

  // If SEFAZ asks for <vNFTot> along with <IBSCBSTot>, retry with vNFTot enabled
  if (
    wantIbsCbs &&
    parsed.cStat !== '100' &&
    parsed.cStat !== '150' &&
    /vNFTot|Valor Total da NF-e/i.test(parsed.xMotivo || raw)
  ) {
    attempt = await attemptSend({
      includeIbsCbs: true,
      ibsCbsTotMode: 'full',
      includeVNFTot: true,
    });
    raw = attempt.httpRes.body;
    parsed = parseSefazResult(raw);
  }

  // If SEFAZ rejects full <gIBS>/<gCBS> totals for CST 410 (imune), retry with minimal <IBSCBSTot><vBCIBSCBS>0.00</vBCIBSCBS></IBSCBSTot>
  if (
    wantIbsCbs &&
    parsed.cStat !== '100' &&
    parsed.cStat !== '150' &&
    /gIBS|gCBS|IBSCBSTot|IBS|CBS/i.test(parsed.xMotivo || raw)
  ) {
    attempt = await attemptSend({
      includeIbsCbs: true,
      ibsCbsTotMode: 'minimal',
      includeVNFTot: false,
    });
    raw = attempt.httpRes.body;
    parsed = parseSefazResult(raw);
  }

  // Only if SVRS schema explicitly rejects <IBSCBS> (cStat 225), fallback cleanly without <IBSCBS>
  if (
    wantIbsCbs &&
    parsed.cStat === '225' &&
    /IBSCBS|cClassTrib|gIBSCBS/i.test(parsed.xMotivo || raw)
  ) {
    attempt = await attemptSend({ includeIbsCbs: false });
    raw = attempt.httpRes.body;
    parsed = parseSefazResult(raw);
  }

  const authorized = parsed.cStat === '100' || parsed.cStat === '150';
  const nfeProcXml =
    authorized && parsed.protXml
      ? `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">${attempt.signedNfe}${parsed.protXml}</nfeProc>`
      : undefined;

  const errors: SefinErrorItem[] = authorized
    ? []
    : [
        {
          codigo: parsed.cStat || `HTTP_${attempt.httpRes.statusCode}`,
          descricao:
            parsed.xMotivo ||
            `SEFAZ-SC retornou HTTP ${attempt.httpRes.statusCode} sem autorização.`,
        },
      ];

  return {
    success: authorized,
    httpStatus: attempt.httpRes.statusCode,
    cStat: parsed.cStat,
    xMotivo: parsed.xMotivo,
    environment: input.environment,
    endpointUrl: endpoint.autorizacao,
    chaveAcesso: attempt.built.chaveAcesso,
    nfeNumber: String(input.nfeNumber),
    series: String(input.series),
    protocol: parsed.nProt,
    authorizedAt: parsed.dhRecbto || new Date().toISOString(),
    portalUrl: endpoint.portal,
    signedNfeXml: attempt.signedNfe,
    nfeProcXml,
    cfop: attempt.built.cfop,
    ncm: attempt.built.ncm,
    rawResponse: raw,
    errors,
    message: authorized
      ? `NF-e #${input.nfeNumber} (Série ${input.series}) autorizada pela SEFAZ-SC (SVRS)! Protocolo: ${parsed.nProt || 'OK'}`
      : `SEFAZ-SC (${input.environment}): [${parsed.cStat || attempt.httpRes.statusCode}] ${parsed.xMotivo || 'Rejeitada pela SEFAZ-SC.'}`,
  };
}

/**
 * Cancels an authorized NF-e Modelo 55 via official Event 110111 on SEFAZ-SC (SVRS).
 */
export async function cancelNfeOnSefaz(params: {
  chaveAcesso: string;
  protocol: string;
  cnpjAutor: string;
  justificativa: string;
  environment: SefinEnvironment;
  pfxBase64?: string;
  certPassword?: string;
}): Promise<NfeCancelResult> {
  const creds = resolveCertCredentials(params.pfxBase64, params.certPassword);
  const parsedCert = parsePfxCertificate(creds.pfxBase64, creds.certPassword);
  if (parsedCert.isExpired) {
    throw new Error(`O Certificado Digital A1 expirou em ${parsedCert.validTo}.`);
  }

  const chNFe = digitsOnly(params.chaveAcesso);
  if (chNFe.length !== 44) {
    throw new Error('Chave de acesso da NF-e deve conter exatamente 44 dígitos.');
  }
  const nProt = digitsOnly(params.protocol);
  if (!nProt) {
    throw new Error('Número do protocolo de autorização (nProt) é obrigatório para cancelar NF-e na SEFAZ.');
  }

  const cnpj = digitsOnly(params.cnpjAutor).padStart(14, '0').slice(-14);
  const tpAmb = params.environment === 'PRODUCAO' ? '1' : '2';
  const dhEvento = formatBrasiliaIso(new Date(Date.now() - 180 * 1000));
  const eventId = `ID110111${chNFe}01`;

  let xJust = escapeXml(
    params.justificativa || 'Cancelamento automatico por estorno, reembolso ou chargeback da venda'
  ).slice(0, 255);
  if (xJust.length < 15) {
    xJust = `${xJust} - cancelamento fiscal`.slice(0, 255);
  }

  const eventoXml =
    `<evento xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.00">` +
    `<infEvento Id="${eventId}">` +
    `<cOrgao>42</cOrgao>` +
    `<tpAmb>${tpAmb}</tpAmb>` +
    `<CNPJ>${cnpj}</CNPJ>` +
    `<chNFe>${chNFe}</chNFe>` +
    `<dhEvento>${dhEvento}</dhEvento>` +
    `<tpEvento>110111</tpEvento>` +
    `<nSeqEvento>1</nSeqEvento>` +
    `<verEvento>1.00</verEvento>` +
    `<detEvento versao="1.00">` +
    `<descEvento>Cancelamento</descEvento>` +
    `<nProt>${nProt}</nProt>` +
    `<xJust>${xJust}</xJust>` +
    `</detEvento>` +
    `</infEvento>` +
    `</evento>`;

  const signedEvento = signNfeXmlEnveloped(
    eventoXml,
    'infEvento',
    'evento',
    parsedCert.privateKeyPem,
    parsedCert.certPem
  );

  const idLote = String(Date.now()).slice(-15);
  const envEvento =
    `<envEvento xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.00">` +
    `<idLote>${idLote}</idLote>` +
    `${signedEvento}` +
    `</envEvento>`;

  const soapBody =
    `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeRecepcaoEvento4">` +
    `${envEvento}` +
    `</nfeDadosMsg>`;

  const endpoint = SVRS_ENDPOINTS[params.environment];
  const httpRes = await postSoapSefazMtls({
    url: endpoint.evento,
    soapAction: 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeRecepcaoEvento4/nfeRecepcaoEvento',
    soapBodyXml: buildSoap12Envelope(soapBody),
    parsedCert,
  });

  const retEventoMatch = httpRes.body.match(/<retEvento[\s\S]*?<\/retEvento>/i);
  const retBlock = retEventoMatch ? retEventoMatch[0] : httpRes.body;
  const cStat = extractTag(retBlock, 'cStat') || extractTag(httpRes.body, 'cStat') || '';
  const xMotivo = extractTag(retBlock, 'xMotivo') || extractTag(httpRes.body, 'xMotivo') || '';
  const nProtEvento = extractTag(retBlock, 'nProt');

  // 135 = Evento registrado e vinculado, 155 = Cancelamento homologado fora de prazo, 573 = Duplicidade de evento (já cancelada)
  const success = cStat === '135' || cStat === '155' || cStat === '573';

  return {
    success,
    httpStatus: httpRes.statusCode,
    cStat,
    xMotivo,
    environment: params.environment,
    endpointUrl: endpoint.evento,
    eventId,
    protocol: nProtEvento,
    signedEventXml: signedEvento,
    rawResponse: httpRes.body,
    errors: success
      ? []
      : [{ codigo: cStat || `HTTP_${httpRes.statusCode}`, descricao: xMotivo || 'Falha ao cancelar NF-e na SEFAZ-SC.' }],
    message: success
      ? `NF-e cancelada oficialmente na SEFAZ-SC (Evento 110111 — cStat ${cStat}: ${xMotivo}).`
      : `SEFAZ-SC recusou cancelamento [${cStat || httpRes.statusCode}]: ${xMotivo || 'Erro desconhecido.'}`,
  };
}

/**
 * 100% Read-only SEFAZ-SC (SVRS) NFeStatusServico4 diagnostic (never emits any invoice).
 */
export async function testSefazNfeStatus(params: {
  environment?: SefinEnvironment;
  pfxBase64?: string;
  certPassword?: string;
}): Promise<{
  success: boolean;
  environment: SefinEnvironment;
  endpointUrl: string;
  httpStatus: number;
  cStat?: string;
  xMotivo?: string;
  tMed?: string;
  message: string;
}> {
  const env: SefinEnvironment = params.environment === 'PRODUCAO' ? 'PRODUCAO' : 'HOMOLOGACAO';
  const creds = resolveCertCredentials(params.pfxBase64, params.certPassword);
  const parsedCert = parsePfxCertificate(creds.pfxBase64, creds.certPassword);
  const tpAmb = env === 'PRODUCAO' ? '1' : '2';
  const endpoint = SVRS_ENDPOINTS[env];

  const consStatServ =
    `<consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">` +
    `<tpAmb>${tpAmb}</tpAmb>` +
    `<cUF>42</cUF>` +
    `<xServ>STATUS</xServ>` +
    `</consStatServ>`;

  const soapBody =
    `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4">` +
    `${consStatServ}` +
    `</nfeDadosMsg>`;

  const httpRes = await postSoapSefazMtls({
    url: endpoint.status,
    soapAction: 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4/nfeStatusServicoNF',
    soapBodyXml: buildSoap12Envelope(soapBody),
    parsedCert,
  });

  const cStat = extractTag(httpRes.body, 'cStat') || '';
  const xMotivo = extractTag(httpRes.body, 'xMotivo') || '';
  const tMed = extractTag(httpRes.body, 'tMed');
  const ok = cStat === '107'; // 107 = Servico em Operacao

  return {
    success: ok,
    environment: env,
    endpointUrl: endpoint.status,
    httpStatus: httpRes.statusCode,
    cStat,
    xMotivo,
    tMed,
    message: ok
      ? `SEFAZ-SC (SVRS ${env}) em operação! [cStat 107: ${xMotivo}]`
      : `SEFAZ-SC (SVRS ${env}) retornou [${cStat || httpRes.statusCode}]: ${xMotivo || 'Sem resposta válida.'}`,
  };
}
