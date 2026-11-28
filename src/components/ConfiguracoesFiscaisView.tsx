import React, { useState } from 'react';
import { useFiscal } from '../context/FiscalContext';
import { TaxRegime, MunicipalProvider, FiscalEnvironment } from '../types';
import {
  Building2,
  ShieldCheck,
  Calculator,
  Save,
  Check,
  HelpCircle,
  FileBadge,
  Sparkles,
  Info,
  Upload,
  AlertTriangle,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  KeyRound,
  Zap,
  Server,
  Loader2,
  Activity,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { validatePfxCertificate, SefinConnectionTestResult } from '../services/directTransmitter';
import { calculateTaxes } from '../services/taxCalculator';

export const ConfiguracoesFiscaisView: React.FC = () => {
  const {
    company,
    updateCompany,
    setIsCompanyModalOpen,
    hasLoadedCert,
    certSource,
    setInMemoryCertificate,
    clearInMemoryCertificate,
    testSefinMtls,
    testSefazNfeStatus,
  } = useFiscal();

  const [taxRegime, setTaxRegime] = useState<TaxRegime>(company.taxRegime);
  const [simplesAnexo, setSimplesAnexo] = useState(company.simplesAnexo);
  const [fatorRActive, setFatorRActive] = useState(company.fatorRActive);
  const [customEffectiveRate, setCustomEffectiveRate] = useState(
    company.customEffectiveRate !== undefined ? company.customEffectiveRate.toString() : ''
  );
  const [rbt12, setRbt12] = useState(company.rbt12.toString());
  const [payroll12, setPayroll12] = useState(company.payroll12.toString());
  const [defaultIssRate, setDefaultIssRate] = useState(company.defaultIssRate.toString());
  const [serviceCode, setServiceCode] = useState(company.serviceCode || '080201');
  const [cnaePrincipal, setCnaePrincipal] = useState(company.cnaePrincipal || '8599-6/04');
  const [corporateName, setCorporateName] = useState(company.corporateName);
  const [cnpj, setCnpj] = useState(company.cnpj);
  const [municipalRegistration, setMunicipalRegistration] = useState(company.municipalRegistration || '1618');
  const [stateRegistration, setStateRegistration] = useState(company.stateRegistration || '264108787');
  const [accountantName, setAccountantName] = useState(company.accountantName);
  const [accountantEmail, setAccountantEmail] = useState(company.accountantEmail);
  const [municipalProvider, setMunicipalProvider] = useState<MunicipalProvider>(company.municipalProvider || 'PADRAO_NACIONAL');
  const [fiscalEnvironment, setFiscalEnvironment] = useState<FiscalEnvironment>(company.fiscalEnvironment || 'HOMOLOGACAO');
  const [dpsSeries, setDpsSeries] = useState(company.dpsSeries || '2');
  const [nextDpsNumber, setNextDpsNumber] = useState(String(company.nextDpsNumber || 1));

  // Reforma Tributária (IBS / CBS — NFS-e Nacional v1.01)
  const [reformaTributariaEnabled, setReformaTributariaEnabled] = useState(
    company.reformaTributariaEnabled !== false
  );
  const [cNbs, setCNbs] = useState(company.cNbs || '122051900');
  const [ibsCbsFinNfse, setIbsCbsFinNfse] = useState(company.ibsCbsFinNfse || '0');
  const [ibsCbsIndFinal, setIbsCbsIndFinal] = useState<'0' | '1'>(company.ibsCbsIndFinal || '1');
  const [ibsCbsIndOp, setIbsCbsIndOp] = useState(company.ibsCbsIndOp || '100301');
  const [ibsCbsIndDest, setIbsCbsIndDest] = useState(company.ibsCbsIndDest || '0');
  const [ibsCbsCst, setIbsCbsCst] = useState(company.ibsCbsCst || '000');
  const [ibsCbsClassTrib, setIbsCbsClassTrib] = useState(company.ibsCbsClassTrib || '000001');

  // NFS-e Internacional (Exportação de Serviço — Diego Neves)
  const [nfseExportIbsCbsCst, setNfseExportIbsCbsCst] = useState(company.nfseExportIbsCbsCst || '410');
  const [nfseExportIbsCbsClassTrib, setNfseExportIbsCbsClassTrib] = useState(company.nfseExportIbsCbsClassTrib || '410004');
  const [nfseExportIndOp, setNfseExportIndOp] = useState(company.nfseExportIbsCbsIndOp || '100302');

  // NF-e Modelo 55 (E-book SEFAZ-SC / SVRS — Diego Neves)
  const [nfeSeries, setNfeSeries] = useState(company.nfeSeries || '2');
  const [nextNfeNumber, setNextNfeNumber] = useState(String(company.nextNfeNumber || 1));
  const [nfeEbookNcm, setNfeEbookNcm] = useState(company.nfeEbookNcm || '49019900');
  const [nfeEbookCsosn, setNfeEbookCsosn] = useState(company.nfeEbookCsosn || '300');
  const [nfeEbookBeneficioFiscal, setNfeEbookBeneficioFiscal] = useState(company.nfeEbookBeneficioFiscal || 'SC800001');
  const [nfeEbookCfopInterno, setNfeEbookCfopInterno] = useState(company.nfeEbookCfopInterno || '5101');
  const [nfeEbookCfopInterNaoContrib, setNfeEbookCfopInterNaoContrib] = useState(company.nfeEbookCfopInterNaoContrib || '6107');
  const [nfeEbookCfopInterContrib, setNfeEbookCfopInterContrib] = useState(company.nfeEbookCfopInterContrib || '6101');
  const [nfeEbookCfopExportacao, setNfeEbookCfopExportacao] = useState(company.nfeEbookCfopExportacao || '7101');
  const [nfeEbookCstPisCofinsNacional, setNfeEbookCstPisCofinsNacional] = useState(company.nfeEbookCstPisCofinsNacional || '49');
  const [nfeEbookCstPisCofinsExport, setNfeEbookCstPisCofinsExport] = useState(company.nfeEbookCstPisCofinsExport || '08');
  const [nfeEbookCstIpi, setNfeEbookCstIpi] = useState(company.nfeEbookCstIpi || '54');
  const [nfeEbookEnqIpi, setNfeEbookEnqIpi] = useState(company.nfeEbookEnqIpi || '001');
  const [nfeEbookIbsCbsCst, setNfeEbookIbsCbsCst] = useState(company.nfeEbookIbsCbsCst || '410');
  const [nfeEbookIbsCbsClassTrib, setNfeEbookIbsCbsClassTrib] = useState(company.nfeEbookIbsCbsClassTrib || '410004');
  const [nfeEbookInfoAdicional, setNfeEbookInfoAdicional] = useState(
    company.nfeEbookInfoAdicional ||
      'Documento emitido por ME ou EPP optante pelo Simples Nacional - Não gera direito a crédito fiscal de ICMS, de ISS e de IPI. Imunidade tributária sobre ebook conforme art. 150, VI, d, da CF/88 - Súmula Vinculante 57. Quando exportação, sem incidência de PIS conforme artigo 5º da Lei nº 10.637 de 2002, e sem incidência da COFINS conforme artigo 6º da Lei nº 10.833, de 2003.'
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  const [certPassword, setCertPassword] = useState('');
  const [certFileName, setCertFileName] = useState(company.certificateFileName || '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileBase64, setSelectedFileBase64] = useState<string>('');
  const [isValidatingCert, setIsValidatingCert] = useState(false);
  const [showCertPassword, setShowCertPassword] = useState(false);
  const [certFeedback, setCertFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isTestingMtls, setIsTestingMtls] = useState(false);
  const [mtlsResult, setMtlsResult] = useState<SefinConnectionTestResult | null>(null);
  const [isTestingSefazNfe, setIsTestingSefazNfe] = useState(false);
  const [sefazNfeTestResult, setSefazNfeTestResult] = useState<{
    success: boolean;
    message: string;
    endpointUrl?: string;
    cStat?: string;
  } | null>(null);

  const handleTestMtlsConnection = async () => {
    setIsTestingMtls(true);
    setMtlsResult(null);
    try {
      const res = await testSefinMtls();
      setMtlsResult(res);
    } catch (err: any) {
      setMtlsResult({
        success: false,
        error: err?.message || 'Erro inesperado ao testar conexão mTLS.',
      });
    } finally {
      setIsTestingMtls(false);
    }
  };

  const handleTestSefazNfe = async () => {
    setIsTestingSefazNfe(true);
    setSefazNfeTestResult(null);
    try {
      const res = await testSefazNfeStatus(fiscalEnvironment);
      setSefazNfeTestResult({
        success: res.success,
        message: res.message,
        endpointUrl: res.endpointUrl,
        cStat: res.cStat,
      });
    } catch (err: any) {
      setSefazNfeTestResult({
        success: false,
        message: err?.message || 'Erro ao consultar status da SEFAZ-SC (SVRS).',
      });
    } finally {
      setIsTestingSefazNfe(false);
    }
  };

  // Calculate live Fator R & effective tax rate preview
  const numRbt12 = parseFloat(rbt12) || 0;
  const numPayroll = parseFloat(payroll12) || 0;
  const parsedCustomRate =
    customEffectiveRate.trim() !== ''
      ? parseFloat(customEffectiveRate.replace(',', '.'))
      : undefined;
  const validCustomRate =
    parsedCustomRate !== undefined && !Number.isNaN(parsedCustomRate) && parsedCustomRate >= 0
      ? parsedCustomRate
      : undefined;
  const liveFatorR = numRbt12 > 0 ? ((numPayroll / numRbt12) * 100).toFixed(1) : '0';
  const isFatorRBenefited = numRbt12 > 0 && parseFloat(liveFatorR) >= 28.0;
  const livePreviewTax = calculateTaxes(100, {
    ...company,
    taxRegime,
    simplesAnexo,
    fatorRActive,
    customEffectiveRate: validCustomRate,
    rbt12: numRbt12,
    payroll12: numPayroll,
    defaultIssRate: parseFloat(defaultIssRate.replace(',', '.')) || 2.0,
  });

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setCertFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const b64 = result.includes(',') ? result.split(',').pop() || '' : result;
        setSelectedFileBase64(b64);
        setCertFeedback({
          type: 'success',
          message: `Arquivo "${file.name}" lido! Agora digite a senha do certificado e clique em "Instalar & Validar" para autenticar a chave privada.`,
        });
      };
      reader.onerror = () => {
        setCertFeedback({
          type: 'error',
          message: 'Não foi possível ler o arquivo selecionado. Tente selecionar o .pfx novamente.',
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInstallCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveFileName = selectedFile ? selectedFile.name : certFileName;

    if (!selectedFileBase64) {
      setCertFeedback({
        type: 'error',
        message: 'Por favor, selecione o arquivo do certificado digital (.pfx ou .p12) do seu computador.',
      });
      return;
    }

    if (!certPassword || certPassword.trim().length === 0) {
      setCertFeedback({
        type: 'error',
        message: 'A senha do certificado é obrigatória para descriptografar a chave privada A1.',
      });
      return;
    }

    setIsValidatingCert(true);
    setCertFeedback(null);
    try {
      const validation = await validatePfxCertificate(selectedFileBase64, certPassword);
      if (!validation.success) {
        setCertFeedback({
          type: 'error',
          message: validation.error || 'Falha ao validar certificado .pfx ou senha incorreta.',
        });
        return;
      }

      if (validation.isExpired) {
        setCertFeedback({
          type: 'error',
          message: `Este certificado está EXPIRADO desde ${validation.validTo?.slice(0, 10)}. Utilize um Certificado A1 válido.`,
        });
        return;
      }

      // Store binary + password strictly in memory (never in localStorage)
      setInMemoryCertificate(selectedFileBase64, certPassword);

      updateCompany({
        certificateStatus: 'ACTIVE',
        certificateFileName: effectiveFileName,
        certificateSubject: validation.subjectCN,
        certificateIssuer: validation.issuerCN,
        certificateCnpj: validation.cnpj,
        certificateExpiryDate: validation.validTo ? validation.validTo.slice(0, 10) : '',
      });

      setCertPassword('');
      setCertFeedback({
        type: 'success',
        message: `Certificado ICP-Brasil validado com sucesso! Titular: ${validation.subjectCN} • Válido até ${validation.validTo?.slice(0, 10)}.`,
      });
    } catch (err: any) {
      setCertFeedback({
        type: 'error',
        message: err?.message || 'Erro ao comunicar com o servidor para validar o certificado.',
      });
    } finally {
      setIsValidatingCert(false);
    }
  };

  const handleRemoveCert = () => {
    setCertFileName('');
    setCertPassword('');
    setSelectedFile(null);
    setSelectedFileBase64('');
    clearInMemoryCertificate();
    updateCompany({
      certificateStatus: 'MISSING',
      certificateExpiryDate: '',
      certificateFileName: '',
      certificateSubject: '',
      certificateIssuer: '',
      certificateCnpj: '',
    });
    setCertFeedback({
      type: 'error',
      message: 'Certificado A1 removido da memória.',
    });
    setTimeout(() => setCertFeedback(null), 3500);
  };

  const handleSave = () => {
    updateCompany({
      taxRegime,
      simplesAnexo,
      fatorRActive,
      customEffectiveRate: validCustomRate,
      rbt12: numRbt12,
      payroll12: numPayroll,
      defaultIssRate: parseFloat(defaultIssRate.replace(',', '.')) || 2.0,
      serviceCode,
      cnaePrincipal,
      corporateName,
      cnpj,
      municipalRegistration,
      stateRegistration: stateRegistration.replace(/\D/g, '') || '264108787',
      accountantName,
      accountantEmail,
      municipalProvider,
      fiscalEnvironment,
      dpsSeries: dpsSeries.replace(/\D/g, '') || '2',
      nextDpsNumber: Math.max(1, parseInt(nextDpsNumber.replace(/\D/g, ''), 10) || 1),
      reformaTributariaEnabled,
      cNbs: cNbs.replace(/\D/g, '').slice(0, 9) || '122051900',
      ibsCbsFinNfse: ibsCbsFinNfse.replace(/\D/g, '').slice(0, 1) || '0',
      ibsCbsIndFinal,
      ibsCbsIndOp: ibsCbsIndOp.replace(/\D/g, '').slice(0, 6) || '100301',
      ibsCbsIndDest: ibsCbsIndDest.replace(/\D/g, '').slice(0, 1) || '0',
      ibsCbsCst: ibsCbsCst.replace(/\D/g, '').slice(0, 3) || '000',
      ibsCbsClassTrib: ibsCbsClassTrib.replace(/\D/g, '').slice(0, 6) || '000001',
      nfseExportIbsCbsCst: nfseExportIbsCbsCst.replace(/\D/g, '').slice(0, 3) || '410',
      nfseExportIbsCbsClassTrib: nfseExportIbsCbsClassTrib.replace(/\D/g, '').slice(0, 6) || '410004',
      nfseExportIbsCbsIndOp: nfseExportIndOp.replace(/\D/g, '').slice(0, 6) || '100302',
      nfeSeries: nfeSeries.replace(/\D/g, '') || '2',
      nextNfeNumber: Math.max(1, parseInt(nextNfeNumber.replace(/\D/g, ''), 10) || 1),
      nfeEbookNcm: nfeEbookNcm.replace(/\D/g, '').slice(0, 8) || '49019900',
      nfeEbookCsosn: nfeEbookCsosn.replace(/\D/g, '').slice(0, 3) || '300',
      nfeEbookBeneficioFiscal: nfeEbookBeneficioFiscal.trim().toUpperCase() || 'SC800001',
      nfeEbookCfopInterno: nfeEbookCfopInterno.replace(/\D/g, '').slice(0, 4) || '5101',
      nfeEbookCfopInterNaoContrib: nfeEbookCfopInterNaoContrib.replace(/\D/g, '').slice(0, 4) || '6107',
      nfeEbookCfopInterContrib: nfeEbookCfopInterContrib.replace(/\D/g, '').slice(0, 4) || '6101',
      nfeEbookCfopExportacao: nfeEbookCfopExportacao.replace(/\D/g, '').slice(0, 4) || '7101',
      nfeEbookCstPisCofinsNacional: nfeEbookCstPisCofinsNacional.replace(/\D/g, '').slice(0, 2) || '49',
      nfeEbookCstPisCofinsExport: nfeEbookCstPisCofinsExport.replace(/\D/g, '').slice(0, 2) || '08',
      nfeEbookCstIpi: nfeEbookCstIpi.replace(/\D/g, '').slice(0, 2) || '54',
      nfeEbookEnqIpi: nfeEbookEnqIpi.replace(/\D/g, '').slice(0, 3) || '001',
      nfeEbookIbsCbsCst: nfeEbookIbsCbsCst.replace(/\D/g, '').slice(0, 3) || '410',
      nfeEbookIbsCbsClassTrib: nfeEbookIbsCbsClassTrib.replace(/\D/g, '').slice(0, 6) || '410004',
      nfeEbookInfoAdicional: nfeEbookInfoAdicional.trim(),
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Regimes Tributários & Parâmetros Fiscais</h1>
          <p className="text-xs text-slate-500">
            Configure seu enquadramento tributário (Simples Nacional, Fator R, Lucro Presumido, MEI) e regras de apuração automática
          </p>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2c0853] hover:bg-[#3d0b72] text-white font-bold text-xs shadow-md transition-all"
        >
          {savedSuccess ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
          <span>{savedSuccess ? 'Salvo com sucesso!' : 'Salvar Alterações'}</span>
        </button>
      </div>

      {/* Clarification Banner: Padrão Nacional NFS-e (Sefin Nacional) */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 text-white rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-white/10 text-cyan-300">
            <HelpCircle className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-bold text-sm">Emissão Oficial pelo Padrão Nacional da NFS-e (Sefin Nacional)</h3>
            <p className="text-xs text-blue-200">Obrigatório para ME e EPP do Simples Nacional desde 01/11/2026 (Resolução CGSN nº 191/2026):</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
          <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 space-y-1">
            <p className="font-bold text-cyan-300">1. Envio Direto via API REST mTLS</p>
            <p className="text-blue-100 text-[11px] leading-relaxed">
              O TributoFlow gera o XML da <strong>DPS</strong>, assina com <strong>XMLDSig RSA-SHA256</strong> usando seu Certificado A1, compacta em GZip+Base64 e envia direto à <strong>Sefin Nacional</strong>.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 space-y-1">
            <p className="font-bold text-pink-300">2. Produção Restrita (Testes Reais)</p>
            <p className="text-blue-100 text-[11px] leading-relaxed">
              Teste tudo no servidor oficial de homologação (<code>sefin.producaorestrita.nfse.gov.br</code>) sem gerar imposto ou valor fiscal antes de virar para Produção.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 space-y-1">
            <p className="font-bold text-emerald-300">3. Anitápolis/SC + Receita Federal</p>
            <p className="text-blue-100 text-[11px] leading-relaxed">
              Município IBGE <strong>4201109</strong> • Inscrição Municipal <strong>{company.municipalRegistration || '1618'}</strong>. As notas autorizadas aparecem automaticamente no <strong>nfse.gov.br</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Dados da Empresa Summary Card matching user print */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center border border-purple-200">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base">Dados da Empresa</h2>
              <p className="text-xs text-slate-500">Informações cadastrais e fiscais da pessoa jurídica emissora</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCompanyModalOpen(true)}
            className="px-4 py-2 rounded-full bg-[#2c0853] hover:bg-[#3d0b72] text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <span>Editar Dados da Empresa</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Razão Social & Fantasia</span>
            <p className="font-bold text-slate-900">{company.corporateName}</p>
            <p className="text-slate-600 font-medium">{company.tradeName || 'CAMPEAO NEGOCIOS DIGITIAS'}</p>
            <p className="text-slate-500 text-[11px]">CNPJ: {company.cnpj}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Regimes e Inscrições</span>
            <p className="font-bold text-slate-900">CRT: {company.crt || 'Simples Nacional'}</p>
            <p className="text-slate-600 text-[11px] truncate" title={company.specialRegime}>
              {company.specialRegime || 'Microempresário e Empresa de Pequeno Porte (ME EPP)'}
            </p>
            <p className="text-slate-500 text-[11px]">
              IE: {company.stateRegistration || '264108787'} • IM: <strong>{company.municipalRegistration || '1618'}</strong>
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Endereço & Contato</span>
            <p className="font-bold text-slate-900">
              {company.address?.street}, {company.address?.number}
            </p>
            <p className="text-slate-600 text-[11px]">
              {company.address?.neighborhood} - {company.address?.city}/{company.address?.state} - CEP {company.address?.zipCode}
            </p>
            <p className="text-slate-500 text-[11px] truncate">
              {company.email || 'campeao.mkt.user@gmail.com'} • {company.mobile || '(69) 99265-3785'}
            </p>
          </div>
        </div>
      </div>

      {/* Tax Regime Selector Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-800 text-base">Regime Tributário Vigente</h2>
            <p className="text-xs text-slate-500">O TributoFlow calcula a retenção e alíquota de cada venda de acordo com esta escolha</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Simples Nacional */}
          <div
            onClick={() => setTaxRegime('SIMPLES_NACIONAL')}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              taxRegime === 'SIMPLES_NACIONAL'
                ? 'border-purple-600 bg-purple-50/50 shadow-xs'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-slate-900">Simples Nacional</span>
              <input
                type="radio"
                checked={taxRegime === 'SIMPLES_NACIONAL'}
                onChange={() => setTaxRegime('SIMPLES_NACIONAL')}
                className="text-purple-600"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Guia única DAS. Alíquotas progressivas com Fator R inteligente (Anexo III e V). Mais usado por infoprodutores.
            </p>
          </div>

          {/* Lucro Presumido */}
          <div
            onClick={() => setTaxRegime('LUCRO_PRESUMIDO')}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              taxRegime === 'LUCRO_PRESUMIDO'
                ? 'border-purple-600 bg-purple-50/50 shadow-xs'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-slate-900">Lucro Presumido</span>
              <input
                type="radio"
                checked={taxRegime === 'LUCRO_PRESUMIDO'}
                onChange={() => setTaxRegime('LUCRO_PRESUMIDO')}
                className="text-purple-600"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              PIS (0.65%), COFINS (3.0%), IRPJ (4.8%), CSLL (2.88%) e ISSQN (2% a 5%). Ideal para faturamento &gt; R$ 4.8M.
            </p>
          </div>

          {/* MEI */}
          <div
            onClick={() => setTaxRegime('MEI')}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              taxRegime === 'MEI'
                ? 'border-purple-600 bg-purple-50/50 shadow-xs'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-slate-900">MEI</span>
              <input
                type="radio"
                checked={taxRegime === 'MEI'}
                onChange={() => setTaxRegime('MEI')}
                className="text-purple-600"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Microempreendedor individual. Alíquota 0% nas notas com imposto fixo no DAS-MEI mensal.
            </p>
          </div>

          {/* Lucro Real */}
          <div
            onClick={() => setTaxRegime('LUCRO_REAL')}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              taxRegime === 'LUCRO_REAL'
                ? 'border-purple-600 bg-purple-50/50 shadow-xs'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-slate-900">Lucro Real</span>
              <input
                type="radio"
                checked={taxRegime === 'LUCRO_REAL'}
                onChange={() => setTaxRegime('LUCRO_REAL')}
                className="text-purple-600"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Regime não cumulativo com apuração sobre o lucro líquido contábil.
            </p>
          </div>
        </div>

        {/* Simples Nacional & Fator R Configuration */}
        {taxRegime === 'SIMPLES_NACIONAL' && (
          <div className="p-5 rounded-xl bg-purple-50/60 border border-purple-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-700" />
                <h3 className="font-bold text-purple-950 text-sm">Alíquota Real do Simples Nacional (DAS) & Fator R</h3>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-700 text-white text-xs font-bold">
                Alíquota ativa nas notas: {livePreviewTax.effectiveRate}%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alíquota Efetiva Real do seu DAS (%) — Opcional
                </label>
                <input
                  type="text"
                  value={customEffectiveRate}
                  onChange={e => setCustomEffectiveRate(e.target.value)}
                  placeholder="Ex: 4.0 ou 4.5 (deixe vazio para tabela automática)"
                  className="w-full px-3 py-2 rounded-lg border border-purple-300 bg-white font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Se você já sabe exatamente quanto paga no DAS (veja na guia PGDAS-D ou com seu contador), informe aqui. Ao salvar, todas as notas pendentes são recalculadas automaticamente.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Anexo Padrão do Simples Nacional
                </label>
                <select
                  value={simplesAnexo}
                  onChange={e => setSimplesAnexo(e.target.value as 'ANEXO_I' | 'ANEXO_III' | 'ANEXO_V')}
                  disabled={validCustomRate !== undefined}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 disabled:opacity-50"
                >
                  <option value="ANEXO_I">Anexo I — Comércio / E-books (a partir de 4,0%)</option>
                  <option value="ANEXO_III">Anexo III — Serviços / Cursos / Suporte (a partir de 6,0%)</option>
                  <option value="ANEXO_V">Anexo V — Serviços sem Fator R (a partir de 15,5%)</option>
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  {validCustomRate !== undefined
                    ? 'Substituído pela Alíquota Efetiva Real informada ao lado.'
                    : 'No Simples Nacional o imposto é pago na guia mensal DAS — o percentual na nota é informativo (Lei da Transparência).'}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-purple-200/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-950">Otimizador de Fator R (Anexo III vs Anexo V)</span>
                <label className="flex items-center gap-2 text-xs font-semibold text-purple-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fatorRActive}
                    onChange={e => setFatorRActive(e.target.checked)}
                    className="rounded text-purple-600"
                  />
                  <span>Calcular Anexo automaticamente pelo Fator R</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Receita Bruta Acumulada 12 Meses (RBT12)
                  </label>
                  <input
                    type="number"
                    value={rbt12}
                    onChange={e => setRbt12(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Folha de Pagamento Acumulada 12 Meses
                  </label>
                  <input
                    type="number"
                    value={payroll12}
                    onChange={e => setPayroll12(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                  />
                </div>

                <div className="p-3 rounded-lg bg-white border border-purple-200 flex flex-col justify-center">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Fator R Calculado:</span>
                    <span className={`text-base font-extrabold ${isFatorRBenefited ? 'text-emerald-700' : 'text-slate-700'}`}>
                      {numRbt12 > 0 ? `${liveFatorR}%` : '—'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-0.5">
                    {!fatorRActive
                      ? 'Fator R automático desativado (usa o Anexo escolhido acima)'
                      : numRbt12 <= 0
                      ? 'Preencha RBT12 > 0 para ativar (sem dados, usa o Anexo acima)'
                      : isFatorRBenefited
                      ? '✓ Enquadrado no Anexo III (Alíquota inicial 6.0%)'
                      : 'Abaixo de 28% (Enquadrado no Anexo V — 15.5%)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Municipal & Fiscal Codes */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="font-bold text-slate-800 text-base">Parâmetros Municipais & CNAE</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Código de Tributação Nacional (cTribNac - 6 dígitos)
            </label>
            <input
              type="text"
              value={serviceCode}
              onChange={e => setServiceCode(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
              placeholder="Ex: 080201"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              080201 = Item 8.02 (Instrução, treinamento, cursos e conteúdo educacional)
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              CNAE Principal
            </label>
            <input
              type="text"
              value={cnaePrincipal}
              onChange={e => setCnaePrincipal(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
              placeholder="Ex: 8599-6/04"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Treinamento em desenvolvimento profissional e cursos livres
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Alíquota de ISS de Referência (%)
            </label>
            <input
              type="text"
              value={defaultIssRate}
              onChange={e => setDefaultIssRate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
              placeholder="Ex: 2.0"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Anitápolis/SC (IBGE 4201109) • Simples Nacional recolhe via DAS
            </span>
          </div>
        </div>
      </div>

      {/* Reforma Tributária (IBS / CBS — NFS-e Padrão Nacional v1.01) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-200">
              <FileBadge className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-slate-800 text-base">Reforma Tributária (IBS / CBS — DPS v1.01)</h2>
                <span
                  className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                    reformaTributariaEnabled
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {reformaTributariaEnabled ? 'Ativo (Sim)' : 'Desativado (Não)'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Envia o grupo <code>&lt;IBSCBS&gt;</code> e o código <code>&lt;cNBS&gt;</code> na DPS v1.01, equivalente a responder <strong>"Sim"</strong> para enviar informações da Reforma no Portal Nacional.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 select-none">
            <span className="text-xs font-bold text-slate-700">
              {reformaTributariaEnabled ? 'Enviar na DPS' : 'Não enviar'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={reformaTributariaEnabled}
              onClick={() => setReformaTributariaEnabled(prev => !prev)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                reformaTributariaEnabled ? 'bg-indigo-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  reformaTributariaEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
        </div>

        {reformaTributariaEnabled && (
          <div className="space-y-4 pt-2 border-t border-slate-100 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Código NBS (cNBS — 9 dígitos)
                </label>
                <input
                  type="text"
                  value={cNbs}
                  onChange={e => setCNbs(e.target.value.replace(/\D/g, '').slice(0, 9))}
                  placeholder="122051900"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Padrão <strong>122051900</strong> (1.2205.19.00 — Educação e treinamento p/ item 080201)
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Indicador de Operação (cIndOp)
                </label>
                <input
                  type="text"
                  value={ibsCbsIndOp}
                  onChange={e => setIbsCbsIndOp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="100301"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  6 dígitos (Anexo VII). Padrão <strong>100301</strong> (serviços digitais/remotos onerosos)
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  CST IBS/CBS (3 dígitos)
                </label>
                <input
                  type="text"
                  value={ibsCbsCst}
                  onChange={e => setIbsCbsCst(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  placeholder="000"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Padrão <strong>000</strong> (Tributação integral)
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Classificação (cClassTrib — 6 dígitos)
                </label>
                <input
                  type="text"
                  value={ibsCbsClassTrib}
                  onChange={e => setIbsCbsClassTrib(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000001"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  3 primeiros dígitos devem coincidir com o CST (ex: <strong>000001</strong>)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Finalidade da NFS-e (finNFSe)
                </label>
                <select
                  value={ibsCbsFinNfse}
                  onChange={e => setIbsCbsFinNfse(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                >
                  <option value="0">0 — NFS-e Regular (Padrão)</option>
                  <option value="1">1 — Nota de Crédito</option>
                  <option value="2">2 — Nota de Débito</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Consumidor Final (indFinal)
                </label>
                <select
                  value={ibsCbsIndFinal}
                  onChange={e => setIbsCbsIndFinal(e.target.value as '0' | '1')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                >
                  <option value="1">1 — Sim (Consumidor final — padrão Kiwify/B2C)</option>
                  <option value="0">0 — Não (Operação intermediária / B2B)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Destinatário do Serviço (indDest)
                </label>
                <select
                  value={ibsCbsIndDest}
                  onChange={e => setIbsCbsIndDest(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                >
                  <option value="0">0 — O próprio tomador/adquirente (Padrão)</option>
                  <option value="1">1 — Terceiro diferente do tomador</option>
                </select>
              </div>
            </div>
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-indigo-950 text-xs">
                  NFS-e Internacional — Exportação de Serviços (Hotmart / Exterior)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                  Consumo no Exterior • Sem vínculo • Fomento Nenhum • MDIC: Não
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    CST IBS/CBS Exportação (3 dígitos)
                  </label>
                  <input
                    type="text"
                    value={nfseExportIbsCbsCst}
                    onChange={e => setNfseExportIbsCbsCst(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Classificação Tributária Exportação
                  </label>
                  <input
                    type="text"
                    value={nfseExportIbsCbsClassTrib}
                    onChange={e => setNfseExportIbsCbsClassTrib(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Indicador de Operação Exportação (cIndOp)
                  </label>
                  <input
                    type="text"
                    value={nfseExportIndOp}
                    onChange={e => setNfseExportIndOp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* NF-e Modelo 55 — E-books (SEFAZ-SC / SVRS) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center border border-sky-200">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-slate-800 text-base">
                  NF-e Modelo 55 — E-books (SEFAZ-SC / SVRS Direto)
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold text-[10px] border border-sky-300">
                  IE SC: {stateRegistration || '264108787'} • Imune Art. 150, VI, d CF/88
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Emissão oficial de NF-e 4.00 direto na SEFAZ-SC (SVRS) usando o mesmo Certificado A1, sem intermediários pagos. Aplicada automaticamente a todos os produtos marcados como <strong>E-book</strong> na aba Produtos.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestSefazNfe}
            disabled={isTestingSefazNfe || !hasLoadedCert}
            className="px-3.5 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer"
          >
            {isTestingSefazNfe ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Activity className="w-3.5 h-3.5" />
            )}
            <span>
              {isTestingSefazNfe
                ? 'Consultando SEFAZ-SC...'
                : `Testar SEFAZ-SC (${fiscalEnvironment === 'PRODUCAO' ? 'Produção' : 'Homologação'})`}
            </span>
          </button>
        </div>

        {sefazNfeTestResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
              sefazNfeTestResult.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {sefazNfeTestResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p>{sefazNfeTestResult.message}</p>
              {sefazNfeTestResult.endpointUrl && (
                <p className="font-mono text-[10px] opacity-80 mt-0.5 break-all">
                  Endpoint SVRS: {sefazNfeTestResult.endpointUrl}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Inscrição Estadual (SC)</label>
            <input
              type="text"
              value={stateRegistration}
              onChange={e => setStateRegistration(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Série NF-e</label>
            <input
              type="text"
              value={nfeSeries}
              onChange={e => setNfeSeries(e.target.value.replace(/\D/g, '').slice(0, 3))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Próximo Nº NF-e</label>
            <input
              type="number"
              min={1}
              value={nextNfeNumber}
              onChange={e => setNextNfeNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">NCM (E-book)</label>
            <input
              type="text"
              value={nfeEbookNcm}
              onChange={e => setNfeEbookNcm(e.target.value.replace(/\D/g, '').slice(0, 8))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">CSOSN / Cód. Benefício</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={nfeEbookCsosn}
                onChange={e => setNfeEbookCsosn(e.target.value.replace(/\D/g, '').slice(0, 3))}
                className="w-16 px-2 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                title="CSOSN"
              />
              <input
                type="text"
                value={nfeEbookBeneficioFiscal}
                onChange={e => setNfeEbookBeneficioFiscal(e.target.value.toUpperCase().slice(0, 10))}
                className="flex-1 min-w-0 px-2 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
                title="Código Benefício Fiscal SC"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">CFOP Interno (SC)</label>
            <input
              type="text"
              value={nfeEbookCfopInterno}
              onChange={e => setNfeEbookCfopInterno(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">CFOP Inter. Não Contrib.</label>
            <input
              type="text"
              value={nfeEbookCfopInterNaoContrib}
              onChange={e => setNfeEbookCfopInterNaoContrib(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">CFOP Inter. Contrib.</label>
            <input
              type="text"
              value={nfeEbookCfopInterContrib}
              onChange={e => setNfeEbookCfopInterContrib(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">CFOP Exportação (uTrib: KG)</label>
            <input
              type="text"
              value={nfeEbookCfopExportacao}
              onChange={e => setNfeEbookCfopExportacao(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">PIS/COFINS Nac.</label>
            <input
              type="text"
              value={nfeEbookCstPisCofinsNacional}
              onChange={e => setNfeEbookCstPisCofinsNacional(e.target.value.replace(/\D/g, '').slice(0, 2))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">PIS/COFINS Exp.</label>
            <input
              type="text"
              value={nfeEbookCstPisCofinsExport}
              onChange={e => setNfeEbookCstPisCofinsExport(e.target.value.replace(/\D/g, '').slice(0, 2))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">CST IPI</label>
            <input
              type="text"
              value={nfeEbookCstIpi}
              onChange={e => setNfeEbookCstIpi(e.target.value.replace(/\D/g, '').slice(0, 2))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Enq. IPI</label>
            <input
              type="text"
              value={nfeEbookEnqIpi}
              onChange={e => setNfeEbookEnqIpi(e.target.value.replace(/\D/g, '').slice(0, 3))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">CST IBS/CBS</label>
            <input
              type="text"
              value={nfeEbookIbsCbsCst}
              onChange={e => setNfeEbookIbsCbsCst(e.target.value.replace(/\D/g, '').slice(0, 3))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">ClassTrib IBS/CBS</label>
            <input
              type="text"
              value={nfeEbookIbsCbsClassTrib}
              onChange={e => setNfeEbookIbsCbsClassTrib(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-slate-700 mb-1">
            Informações Adicionais Complementares (infCpl)
          </label>
          <textarea
            rows={3}
            value={nfeEbookInfoAdicional}
            onChange={e => setNfeEbookInfoAdicional(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs leading-relaxed"
          />
        </div>
      </div>

      {/* Motor de Transmissão Direta Sefin Nacional (Sem Intermediários) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200">
              <Zap className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-slate-800 text-base">API Oficial Sefin Nacional (Padrão Nacional NFS-e)</h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-300">
                  Conexão Direta mTLS
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Transmissão real de DPS assinada (XMLDSig RSA-SHA256 + GZip/Base64) direto aos servidores do Emissor Nacional, sem intermediários pagos
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Padrão de Transmissão Ativo
            </label>
            <select
              value={municipalProvider}
              onChange={e => setMunicipalProvider(e.target.value as MunicipalProvider)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-600"
            >
              <option value="PADRAO_NACIONAL">API Oficial Sefin Nacional (Padrão Nacional NFS-e — Obrigatório SN)</option>
            </select>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Anitápolis/SC (IBGE 4201109) • Inscrição Municipal: <strong>{municipalRegistration || '1618'}</strong>
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Ambiente Sefin Nacional
            </label>
            <select
              value={fiscalEnvironment}
              onChange={e => setFiscalEnvironment(e.target.value as FiscalEnvironment)}
              className={`w-full px-3.5 py-2.5 rounded-lg border font-semibold focus:outline-none focus:ring-2 focus:ring-purple-600 ${
                fiscalEnvironment === 'HOMOLOGACAO'
                  ? 'border-amber-400 bg-amber-50 text-amber-950'
                  : 'border-emerald-400 bg-emerald-50 text-emerald-950'
              }`}
            >
              <option value="HOMOLOGACAO">Homologação — Produção Restrita (Testes reais sem valor fiscal)</option>
              <option value="PRODUCAO">Produção Oficial (Emite NFS-e válida no nfse.gov.br)</option>
            </select>
            <span className="text-[10px] text-slate-500 mt-1 block">
              {fiscalEnvironment === 'HOMOLOGACAO'
                ? 'Modo seguro ativo: valida certificado, XML e regras na Receita sem gerar imposto.'
                : 'Atenção: em Produção, cada nota autorizada tem validade fiscal imediata.'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-100">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Série da DPS (Exclusiva do TributoFlow)
            </label>
            <input
              type="text"
              value={dpsSeries}
              onChange={e => setDpsSeries(e.target.value.replace(/\D/g, '').slice(0, 5))}
              placeholder="Ex: 2"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Use <strong>Série 2</strong> para não colidir (erro E0014) com notas já emitidas na Série 1 em outro emissor (como Spedy).
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Próximo Número da DPS
            </label>
            <input
              type="number"
              min={1}
              value={nextDpsNumber}
              onChange={e => setNextDpsNumber(e.target.value)}
              placeholder="Ex: 1"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Avança automaticamente (+1) a cada NFS-e autorizada pela Sefin Nacional.
            </span>
          </div>
        </div>

        {/* Technical specs of autonomous engine */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Endpoint REST (POST /nfse)</span>
            <p className="font-mono text-[11px] font-semibold text-purple-900 truncate">
              {fiscalEnvironment === 'PRODUCAO'
                ? 'sefin.nfse.gov.br/SefinNacional/nfse'
                : 'sefin.producaorestrita.nfse.gov.br/SefinNacional/nfse'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Assinatura & Transporte</span>
            <p className="font-semibold text-slate-800">
              XMLDSig RSA-SHA256 + GZip/B64 + mTLS
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Custo de Transmissão</span>
            <p className="font-bold text-emerald-700">
              R$ 0,00 (Direto no Governo)
            </p>
          </div>
        </div>
      </div>

      {/* Company Registration Details */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="font-bold text-slate-800 text-base">Identificação do Prestador de Serviços</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Razão Social</label>
            <input
              type="text"
              value={corporateName}
              onChange={e => setCorporateName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-medium text-slate-800"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">CNPJ</label>
            <input
              type="text"
              value={cnpj}
              onChange={e => setCnpj(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Inscrição Municipal (CCM)</label>
            <input
              type="text"
              value={municipalRegistration}
              onChange={e => setMunicipalRegistration(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-slate-800"
            />
          </div>
        </div>

        {/* Digital Certificate A1 Card */}
        {certFeedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              certFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {certFeedback.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{certFeedback.message}</span>
          </div>
        )}

        {hasLoadedCert && company.certificateStatus === 'ACTIVE' ? (
          <div className="p-5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900 text-sm">Certificado Digital e-CNPJ A1 Validado</p>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-300">
                      {certSource === 'server_env' ? 'Configurado no Servidor (.env)' : 'Salvo no Cofre Criptografado'}
                    </span>
                  </div>
                  <p className="text-slate-700 font-medium mt-0.5">
                    {company.certificateSubject || company.corporateName}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Arquivo: <strong className="font-mono text-slate-800">{company.certificateFileName || certFileName || 'certificado.pfx'}</strong>
                    {company.certificateExpiryDate ? ` • Validade até ${company.certificateExpiryDate}` : ''}
                    {company.certificateIssuer ? ` • Emissor: ${company.certificateIssuer}` : ''}
                  </p>
                </div>
              </div>

              {certSource === 'memory' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRemoveCert}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Trocar / Remover</span>
                  </button>
                </div>
              )}
            </div>

            <div className="p-3 bg-white rounded-lg border border-emerald-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 text-slate-600">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Certificado e senha salvos com <strong>criptografia AES-GCM no navegador</strong> — continuam ativos mesmo após fechar o app.
                </span>
              </div>
              <button
                type="button"
                onClick={handleTestMtlsConnection}
                disabled={isTestingMtls}
                className="px-3.5 py-2 rounded-lg bg-[#2c0853] hover:bg-[#3d0b72] text-white font-bold text-[11px] flex items-center gap-1.5 transition-colors shrink-0 disabled:opacity-60"
              >
                {isTestingMtls ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                ) : (
                  <Activity className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>
                  {isTestingMtls
                    ? 'Testando mTLS na Sefin...'
                    : 'Testar Conexão mTLS (Homologação + Produção)'}
                </span>
              </button>
            </div>

            {mtlsResult && (
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">
                    Diagnóstico mTLS na Sefin Nacional (Somente Leitura — Sem Emitir Nota)
                  </p>
                  <span className="text-[10px] font-mono text-slate-500">
                    Sefin /nfse + ADN /parametrizacao/4201109/convenio
                  </span>
                </div>

                {mtlsResult.error && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                    {mtlsResult.error}
                  </div>
                )}

                {mtlsResult.homologacao && mtlsResult.producao && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { label: 'Homologação (Produção Restrita)', data: mtlsResult.homologacao },
                      { label: 'Produção (Oficial)', data: mtlsResult.producao },
                    ].map(item => (
                      <div
                        key={item.label}
                        className={`p-3 rounded-lg border space-y-1.5 ${
                          item.data.authenticated
                            ? 'bg-emerald-50/70 border-emerald-300'
                            : 'bg-rose-50/70 border-rose-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{item.label}</span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[10px] ${
                              item.data.authenticated
                                ? 'bg-emerald-600 text-white'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {item.data.authenticated ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            {item.data.authenticated
                              ? `Autenticado (HTTP ${item.data.httpStatus})`
                              : `Recusado (HTTP ${item.data.httpStatus})`}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-slate-600 break-all">
                          {item.data.hostname} • Modo TLS: <strong>{item.data.tlsModeUsed}</strong>
                        </p>
                        {item.data.strategyLogs.length > 0 && (
                          <p className="font-mono text-[10px] text-slate-500 break-all">
                            Tentativas: {item.data.strategyLogs.join(' | ')}
                          </p>
                        )}
                        <div className="p-2 rounded bg-slate-900 text-slate-100 font-mono text-[10px] max-h-24 overflow-y-auto break-all">
                          {item.data.responsePreview}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {mtlsResult.certificate && (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[10px] text-slate-600 space-y-1">
                    <p className="font-bold text-slate-700">
                      Cadeia extraída do .pfx (ClientAuth EKU: {mtlsResult.certificate.hasClientAuthEku ? 'Sim' : 'Não'}):
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 font-mono">
                      {mtlsResult.certificate.allCertSubjects.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleInstallCertificate} className="p-5 rounded-xl border border-amber-300 bg-amber-50/50 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500 text-white shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">Carregar Certificado Digital A1 (.pfx / .p12)</p>
                <p className="text-slate-600 leading-relaxed mt-0.5">
                  Selecione o arquivo <strong>.pfx ou .p12</strong> do seu e-CNPJ e informe a <strong>senha</strong>. Após validado, o certificado e a senha ficam salvos automaticamente no <strong>cofre criptografado (AES-GCM)</strong> do seu navegador para você não precisar enviar de novo ao fechar e abrir o app.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Step 1: File */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  <span className="text-red-500">*</span> 1. Arquivo do Certificado (.pfx ou .p12):
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-purple-400 bg-white hover:bg-purple-50/50 cursor-pointer text-purple-800 font-semibold transition-colors">
                  <Upload className="w-4 h-4 text-purple-600" />
                  <span>{selectedFile ? `Trocar: ${selectedFile.name}` : 'Selecionar arquivo .pfx / .p12'}</span>
                  <input
                    type="file"
                    accept=".pfx,.p12"
                    onChange={handleSelectFile}
                    className="hidden"
                  />
                </label>
                {selectedFile && (
                  <p className="text-[11px] text-emerald-700 font-semibold mt-1.5 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Arquivo pronto: {selectedFile.name}
                  </p>
                )}
              </div>

              {/* Step 2: Password */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  <span className="text-red-500">*</span> 2. Senha do Certificado A1:
                </label>
                <div className="relative">
                  <input
                    type={showCertPassword ? 'text' : 'password'}
                    value={certPassword}
                    onChange={e => setCertPassword(e.target.value)}
                    placeholder="Digite a senha do seu certificado .pfx"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2c0853]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCertPassword(!showCertPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showCertPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Validada criptograficamente com a chave privada do .pfx.
                </p>
              </div>
            </div>

            {/* Step 3: Install Button */}
            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={isValidatingCert}
                className="px-5 py-2.5 rounded-xl bg-[#2c0853] hover:bg-[#3d0b72] text-white font-bold text-xs shadow-md shadow-purple-950/20 transition-all flex items-center gap-2 disabled:opacity-60"
              >
                {isValidatingCert ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                ) : (
                  <KeyRound className="w-4 h-4 text-amber-300" />
                )}
                <span>{isValidatingCert ? 'Validando Certificado A1...' : 'Validar & Ativar Certificado A1'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
