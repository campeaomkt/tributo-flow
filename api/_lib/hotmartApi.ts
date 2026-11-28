// Real Hotmart Developers API v1 integration (OAuth 2.0 client_credentials + Sales History + BRL exchange rate)

export interface HotmartCredentials {
  clientId?: string;
  clientSecret?: string;
  basicToken?: string;
}

export interface RealHotmartSale {
  externalId: string;
  reference: string;
  status: 'approved' | 'refunded' | 'chargedback' | 'pending' | 'refused';
  rawStatus: string;
  productId: string;
  productName: string;
  amount: number; // Always in BRL for Brazilian fiscal documents
  originalAmount: number; // Original currency amount (e.g. USD 47.00)
  originalCurrency: string; // e.g. 'USD', 'EUR', 'BRL'
  exchangeRate: number;
  isInternational: boolean;
  paymentMethod: 'PIX' | 'CARTAO_CREDITO' | 'BOLETO';
  installments: number;
  createdAt: string;
  paidAt: string;
  customer: {
    id: string;
    name: string;
    document: string;
    email: string;
    phone?: string;
    zipCode?: string;
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city: string;
    state: string;
    country: string;
  };
}

export interface HotmartSyncResult {
  success: boolean;
  source: 'hotmart_developers_api';
  period: { startDate: string; endDate: string };
  totalFetched: number;
  sales: RealHotmartSale[];
  error?: string;
}

const HOTMART_AUTH_URL = 'https://api-sec-vlc.hotmart.com/security/oauth/token';
const HOTMART_API_BASE = 'https://developers.hotmart.com/payments/api/v1';

export function hasServerHotmartEnv(): boolean {
  const clientId = (process.env.HOTMART_CLIENT_ID || '').trim();
  const clientSecret = (process.env.HOTMART_CLIENT_SECRET || '').trim();
  const basic = (process.env.HOTMART_BASIC_TOKEN || '').trim();
  return Boolean((clientId && clientSecret) || basic);
}

export function resolveHotmartCredentials(override?: HotmartCredentials): {
  clientId: string;
  clientSecret: string;
  basicToken: string;
} {
  const clientId = (override?.clientId || process.env.HOTMART_CLIENT_ID || '').trim();
  const clientSecret = (override?.clientSecret || process.env.HOTMART_CLIENT_SECRET || '').trim();
  let basicToken = (override?.basicToken || process.env.HOTMART_BASIC_TOKEN || '').trim();

  if (basicToken.toLowerCase().startsWith('basic ')) {
    basicToken = basicToken.slice(6).trim();
  }
  if (!basicToken && clientId && clientSecret) {
    basicToken = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  }

  if (!clientId || !clientSecret || !basicToken) {
    throw new Error(
      'Credenciais da Hotmart incompletas. Informe Client ID e Client Secret (gerados em Ferramentas > Credenciais Developers na Hotmart).'
    );
  }

  return { clientId, clientSecret, basicToken };
}

async function fetchHotmartAccessToken(creds: {
  clientId: string;
  clientSecret: string;
  basicToken: string;
}): Promise<string> {
  const qs = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });

  const res = await fetch(`${HOTMART_AUTH_URL}?${qs.toString()}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${creds.basicToken}`,
    },
  });

  const text = await res.text();
  let parsed: any = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    // ignore
  }

  if (!res.ok || !parsed?.access_token) {
    const detail = parsed?.error_description || parsed?.message || parsed?.error || text.slice(0, 180);
    throw new Error(`Falha na autenticação OAuth da Hotmart (HTTP ${res.status}): ${detail}`);
  }

  return String(parsed.access_token);
}

// Cached FX rates (fallback for USD/EUR -> BRL when Hotmart doesn't return converted BRL value)
let fxCache: { rates: Record<string, number>; fetchedAt: number } | null = null;

async function getBrlExchangeRates(): Promise<Record<string, number>> {
  if (fxCache && Date.now() - fxCache.fetchedAt < 30 * 60 * 1000) {
    return fxCache.rates;
  }
  const fallback: Record<string, number> = {
    BRL: 1,
    USD: 5.8,
    EUR: 6.2,
    GBP: 7.3,
    CAD: 4.1,
    MXN: 0.29,
    COP: 0.0014,
    CLP: 0.006,
    AUD: 3.7,
  };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,GBP-BRL,CAD-BRL', {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data: any = await res.json();
      if (data?.USDBRL?.bid) fallback.USD = Number(data.USDBRL.bid) || fallback.USD;
      if (data?.EURBRL?.bid) fallback.EUR = Number(data.EURBRL.bid) || fallback.EUR;
      if (data?.GBPBRL?.bid) fallback.GBP = Number(data.GBPBRL.bid) || fallback.GBP;
      if (data?.CADBRL?.bid) fallback.CAD = Number(data.CADBRL.bid) || fallback.CAD;
    }
  } catch {
    // Use fallback rates safely
  }
  fxCache = { rates: fallback, fetchedAt: Date.now() };
  return fallback;
}

function formatHotmartTimestamp(msOrStr: any): string {
  if (!msOrStr) return new Date().toISOString().replace('T', ' ').slice(0, 19);
  const dt = typeof msOrStr === 'number' ? new Date(msOrStr) : new Date(String(msOrStr));
  if (Number.isNaN(dt.getTime())) return new Date().toISOString().replace('T', ' ').slice(0, 19);
  const brt = new Date(dt.getTime() - 3 * 60 * 60 * 1000);
  const yyyy = brt.getUTCFullYear();
  const mm = String(brt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(brt.getUTCDate()).padStart(2, '0');
  const hh = String(brt.getUTCHours()).padStart(2, '0');
  const mi = String(brt.getUTCMinutes()).padStart(2, '0');
  const ss = String(brt.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

function normalizeHotmartStatus(raw: string): 'approved' | 'refunded' | 'chargedback' | 'pending' | 'refused' {
  const s = (raw || '').toUpperCase().trim();
  if (s === 'APPROVED' || s === 'COMPLETE' || s === 'COMPLETED') return 'approved';
  if (s === 'REFUNDED' || s === 'PARTIALLY_REFUNDED') return 'refunded';
  if (s === 'CHARGEBACK' || s === 'PROTESTED' || s === 'DISPUTE' || s === 'BLOCKED') return 'chargedback';
  if (s === 'CANCELLED' || s === 'CANCELED' || s === 'EXPIRED' || s === 'NO_FUNDS') return 'refused';
  return 'pending';
}

function normalizeHotmartPaymentMethod(raw: string): 'PIX' | 'CARTAO_CREDITO' | 'BOLETO' {
  const s = (raw || '').toUpperCase();
  if (s.includes('PIX')) return 'PIX';
  if (s.includes('BILLET') || s.includes('BOLETO')) return 'BOLETO';
  return 'CARTAO_CREDITO';
}

export async function fetchRealHotmartSales(params: {
  credentials?: HotmartCredentials;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
}): Promise<HotmartSyncResult> {
  const creds = resolveHotmartCredentials(params.credentials);
  const accessToken = await fetchHotmartAccessToken(creds);
  const fxRates = await getBrlExchangeRates();

  const now = new Date();
  const defaultStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const startDate =
    params.startDate && /^\d{4}-\d{2}-\d{2}$/.test(params.startDate)
      ? params.startDate
      : defaultStart.toISOString().slice(0, 10);
  const endDate =
    params.endDate && /^\d{4}-\d{2}-\d{2}$/.test(params.endDate)
      ? params.endDate
      : now.toISOString().slice(0, 10);

  const startMs = new Date(`${startDate}T00:00:00-03:00`).getTime();
  const endMs = new Date(`${endDate}T23:59:59-03:00`).getTime();

  const statusesToQuery = ['APPROVED', 'COMPLETE', 'REFUNDED', 'CHARGEBACK', 'CANCELLED', 'PROTESTED'];
  const deduped = new Map<string, RealHotmartSale>();

  for (const statusFilter of statusesToQuery) {
    let pageToken: string | undefined = undefined;
    let pages = 0;

    while (pages < 8) {
      pages += 1;
      const qs = new URLSearchParams({
        start_date: String(startMs),
        end_date: String(endMs),
        transaction_status: statusFilter,
        max_results: '100',
      });
      if (pageToken) qs.set('page_token', pageToken);

      const res = await fetch(`${HOTMART_API_BASE}/sales/history?${qs.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!res.ok) {
        if (statusFilter !== 'APPROVED' && statusFilter !== 'COMPLETE') break;
        const txt = await res.text();
        throw new Error(`Hotmart Sales History retornou HTTP ${res.status}: ${txt.slice(0, 200)}`);
      }

      const payload: any = await res.json();
      const items: any[] = Array.isArray(payload?.items) ? payload.items : [];

      for (const item of items) {
        const purchase = item?.purchase || {};
        const product = item?.product || {};
        const buyer = item?.buyer || {};
        const tx = String(purchase.transaction || item?.transaction || '').trim();
        if (!tx) continue;

        const rawStatus = String(purchase.status || statusFilter);
        const mappedStatus = normalizeHotmartStatus(rawStatus);

        const priceObj = purchase.price || {};
        const originalCurrency = String(priceObj.currency_code || 'USD').toUpperCase();
        const originalAmount = Number(priceObj.value || 0);

        const countryRaw = String(
          buyer?.address?.country_iso ||
            buyer?.address?.country ||
            (originalCurrency !== 'BRL' ? 'US' : 'BR')
        )
          .trim()
          .toUpperCase();
        const isInternational =
          originalCurrency !== 'BRL' ||
          (countryRaw !== 'BR' && countryRaw !== 'BRA' && countryRaw !== 'BRASIL' && countryRaw !== 'BRAZIL');

        // Convert to BRL if sale was in foreign currency
        const rate = originalCurrency === 'BRL' ? 1 : (fxRates[originalCurrency] || fxRates.USD || 5.8);
        const brlAmount =
          originalCurrency === 'BRL'
            ? Number(originalAmount.toFixed(2))
            : Number((originalAmount * rate).toFixed(2));

        const saleObj: RealHotmartSale = {
          externalId: tx,
          reference: tx,
          status: mappedStatus,
          rawStatus,
          productId: String(product.id || product.ucode || product.name || 'hotmart_prod'),
          productName: String(product.name || 'Produto Hotmart'),
          amount: brlAmount,
          originalAmount,
          originalCurrency,
          exchangeRate: rate,
          isInternational,
          paymentMethod: normalizeHotmartPaymentMethod(String(purchase?.payment?.type || 'CREDIT_CARD')),
          installments: Number(purchase?.payment?.installments_number || 1),
          createdAt: formatHotmartTimestamp(purchase.order_date),
          paidAt: formatHotmartTimestamp(purchase.approved_date || purchase.order_date),
          customer: {
            id: `hm_${buyer.email || tx}`,
            name: String(buyer.name || 'Cliente Hotmart'),
            document: String(buyer.document || buyer.ucode || '').replace(/\D/g, ''),
            email: String(buyer.email || ''),
            phone: String(buyer.phone || ''),
            zipCode: String(buyer?.address?.zipcode || ''),
            street: String(buyer?.address?.address || ''),
            number: String(buyer?.address?.number || ''),
            complement: String(buyer?.address?.complement || ''),
            neighborhood: String(buyer?.address?.neighborhood || ''),
            city: String(buyer?.address?.city || (isInternational ? 'EXTERIOR' : 'Não informado')),
            state: String(buyer?.address?.state || (isInternational ? 'EX' : '')),
            country: countryRaw.length === 2 ? countryRaw : (isInternational ? 'US' : 'BR'),
          },
        };

        // Refunds/chargebacks take precedence over approved if same transaction appears in two filters
        const existing = deduped.get(tx);
        if (!existing || mappedStatus === 'refunded' || mappedStatus === 'chargedback' || mappedStatus === 'refused') {
          deduped.set(tx, saleObj);
        }
      }

      const nextToken = payload?.page_info?.next_page_token;
      if (!nextToken || items.length === 0) break;
      pageToken = String(nextToken);
    }
  }

  const sales = Array.from(deduped.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    success: true,
    source: 'hotmart_developers_api',
    period: { startDate, endDate },
    totalFetched: sales.length,
    sales,
  };
}
