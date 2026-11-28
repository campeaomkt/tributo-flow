// Consolidated Vercel Serverless Function for all /api/nfe/* routes (SEFAZ-SC / SVRS NF-e Modelo 55)
import {
  transmitNfeToSefaz,
  cancelNfeOnSefaz,
  testSefazNfeStatus,
} from '../_lib/sefazNfe.js';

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
      case 'transmit': {
        if (req.method !== 'POST') {
          return res.status(405).json({ success: false, message: 'Use método POST.' });
        }
        const { nfeInput, pfxBase64, certPassword } = req.body || {};
        if (!nfeInput || typeof nfeInput !== 'object') {
          return res.status(400).json({ success: false, message: 'Dados da NF-e não enviados.' });
        }
        const result = await transmitNfeToSefaz(nfeInput, pfxBase64, certPassword);
        return res.status(200).json(result);
      }

      case 'cancel': {
        if (req.method !== 'POST') {
          return res.status(405).json({ success: false, message: 'Use método POST.' });
        }
        const { chaveAcesso, protocol, cnpjAutor, justificativa, environment, pfxBase64, certPassword } = req.body || {};
        if (typeof chaveAcesso !== 'string' || !chaveAcesso.trim()) {
          return res.status(400).json({ success: false, message: 'Chave de acesso da NF-e (44 dígitos) é obrigatória.' });
        }
        const result = await cancelNfeOnSefaz({
          chaveAcesso,
          protocol: String(protocol || ''),
          cnpjAutor: String(cnpjAutor || ''),
          justificativa: String(justificativa || 'Cancelamento automatico por estorno ou reembolso da venda'),
          environment: environment === 'PRODUCAO' ? 'PRODUCAO' : 'HOMOLOGACAO',
          pfxBase64,
          certPassword,
        });
        return res.status(200).json(result);
      }

      case 'test-status': {
        if (req.method !== 'POST') {
          return res.status(405).json({ success: false, message: 'Use método POST.' });
        }
        const { environment, pfxBase64, certPassword } = req.body || {};
        const result = await testSefazNfeStatus({
          environment: environment === 'PRODUCAO' ? 'PRODUCAO' : 'HOMOLOGACAO',
          pfxBase64,
          certPassword,
        });
        return res.status(200).json(result);
      }

      default:
        return res.status(404).json({ success: false, error: `Rota NF-e desconhecida: ${action}` });
    }
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      httpStatus: 0,
      message: err?.message || 'Erro no processamento da requisição NF-e (SEFAZ-SC).',
      errors: [{ codigo: 'NFE_ERR', descricao: err?.message || 'Erro interno NF-e.' }],
    });
  }
}
