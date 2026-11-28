// Consolidated Vercel Serverless Function for /api/hotmart/* routes
import { fetchRealHotmartSales, hasServerHotmartEnv } from '../_lib/hotmartApi.js';

function resolveAction(req: any): string {
  const fromQuery = req.query?.action;
  if (typeof fromQuery === 'string' && fromQuery.trim()) return fromQuery.trim();
  if (Array.isArray(fromQuery) && fromQuery[0]) return String(fromQuery[0]).trim();
  const urlPath = String(req.url || '').split('?')[0];
  const parts = urlPath.split('/').filter(Boolean);
  return parts[parts.length - 1] || '';
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const action = resolveAction(req);

  try {
    switch (action) {
      case 'status': {
        return res.status(200).json({ configured: hasServerHotmartEnv() });
      }

      case 'sync': {
        if (req.method !== 'POST') {
          return res.status(405).json({ success: false, error: 'Use método POST.' });
        }
        const { clientId, clientSecret, basicToken, startDate, endDate } = req.body || {};
        const result = await fetchRealHotmartSales({
          credentials: { clientId, clientSecret, basicToken },
          startDate: typeof startDate === 'string' ? startDate : undefined,
          endDate: typeof endDate === 'string' ? endDate : undefined,
        });
        return res.status(200).json(result);
      }

      default:
        return res.status(404).json({ success: false, error: `Rota Hotmart desconhecida: ${action}` });
    }
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      source: 'hotmart_developers_api',
      totalFetched: 0,
      sales: [],
      error: err?.message || 'Erro ao sincronizar vendas reais da Hotmart.',
    });
  }
}
