/**
 * ============================================================================
 * MATRIZ DE CONFIGURAÇÕES E TABELAS TRIBUTÁRIAS - WC CONTABILIDADE
 * MÓDULO ISOLADO: IRPF, SIMPLES NACIONAL (I a V), LUCRO PRESUMIDO E LUCRO REAL
 * ============================================================================
 */

// 1. Constantes e Tabela Progressiva do IRPF (Legislação Vigente 2024 / 2026)
const IRPF_CONFIG = {
    DEPENDENT_MONTHLY_DEDUCTION: 189.59,
    SIMPLIFIED_MONTHLY_DISCOUNT: 564.80,
    EXEMPTION_CEILING_WITH_SIMPLIFIED: 2824.00, // 2 salários mínimos
    BRACKETS: [
        { max: 2259.20, rate: 0.00, deduction: 0.00, label: 'Faixa 1 (Isento)' },
        { max: 2826.65, rate: 0.075, deduction: 169.44, label: 'Faixa 2 (7,5%)' },
        { max: 3751.05, rate: 0.150, deduction: 381.44, label: 'Faixa 3 (15,0%)' },
        { max: 4664.68, rate: 0.225, deduction: 662.77, label: 'Faixa 4 (22,5%)' },
        { max: Infinity, rate: 0.275, deduction: 896.00, label: 'Faixa 5 (27,5%)' }
    ]
};

// 2. Tabelas Oficiais do Simples Nacional (Lei Complementar nº 123/2006)
const SIMPLES_CONFIG = {
    ANEXO_I: {
        name: 'Anexo I - Comércio em Geral',
        description: 'Venda de mercadorias no atacado ou varejo',
        includesCPP: true,
        brackets: [
            { max: 180000.00, rate: 0.0400, deduction: 0.00, label: '1ª Faixa' },
            { max: 360000.00, rate: 0.0730, deduction: 5940.00, label: '2ª Faixa' },
            { max: 720000.00, rate: 0.0950, deduction: 13860.00, label: '3ª Faixa' },
            { max: 1800000.00, rate: 0.1070, deduction: 22500.00, label: '4ª Faixa' },
            { max: 3600000.00, rate: 0.1430, deduction: 87300.00, label: '5ª Faixa' },
            { max: 4800000.00, rate: 0.1900, deduction: 378000.00, label: '6ª Faixa' }
        ]
    },
    ANEXO_II: {
        name: 'Anexo II - Indústria e Fábricas',
        description: 'Atividades industriais e transformação de produtos',
        includesCPP: true,
        brackets: [
            { max: 180000.00, rate: 0.0450, deduction: 0.00, label: '1ª Faixa' },
            { max: 360000.00, rate: 0.0780, deduction: 5940.00, label: '2ª Faixa' },
            { max: 720000.00, rate: 0.1000, deduction: 13860.00, label: '3ª Faixa' },
            { max: 1800000.00, rate: 0.1120, deduction: 22500.00, label: '4ª Faixa' },
            { max: 3600000.00, rate: 0.1470, deduction: 85500.00, label: '5ª Faixa' },
            { max: 4800000.00, rate: 0.3000, deduction: 720000.00, label: '6ª Faixa' }
        ]
    },
    ANEXO_III: {
        name: 'Anexo III - Serviços em Geral',
        description: 'Manutenção, instalação, academias, agências e serviços gerais',
        includesCPP: true,
        brackets: [
            { max: 180000.00, rate: 0.0600, deduction: 0.00, label: '1ª Faixa' },
            { max: 360000.00, rate: 0.1120, deduction: 9360.00, label: '2ª Faixa' },
            { max: 720000.00, rate: 0.1350, deduction: 17640.00, label: '3ª Faixa' },
            { max: 1800000.00, rate: 0.1600, deduction: 35640.00, label: '4ª Faixa' },
            { max: 3600000.00, rate: 0.2100, deduction: 125640.00, label: '5ª Faixa' },
            { max: 4800000.00, rate: 0.3300, deduction: 648000.00, label: '6ª Faixa' }
        ]
    },
    ANEXO_IV: {
        name: 'Anexo IV - Serviços Específicos (Construção, Vigilância, Limpeza, Advocacia)',
        description: 'Serviços com CPP recolhida à parte via GPS (não inclusa no DAS)',
        includesCPP: false,
        brackets: [
            { max: 180000.00, rate: 0.0450, deduction: 0.00, label: '1ª Faixa' },
            { max: 360000.00, rate: 0.0900, deduction: 8100.00, label: '2ª Faixa' },
            { max: 720000.00, rate: 0.1020, deduction: 12420.00, label: '3ª Faixa' },
            { max: 1800000.00, rate: 0.1400, deduction: 39780.00, label: '4ª Faixa' },
            { max: 3600000.00, rate: 0.2200, deduction: 183780.00, label: '5ª Faixa' },
            { max: 4800000.00, rate: 0.3300, deduction: 828000.00, label: '6ª Faixa' }
        ]
    },
    ANEXO_V: {
        name: 'Anexo V - Serviços Técnicos e Intelectuais (Engenharia, TI, Medicina)',
        description: 'Serviços intelectuais sem Fator R ou sujeitos à retenção inicial maior',
        includesCPP: true,
        brackets: [
            { max: 180000.00, rate: 0.1550, deduction: 0.00, label: '1ª Faixa' },
            { max: 360000.00, rate: 0.1800, deduction: 4500.00, label: '2ª Faixa' },
            { max: 720000.00, rate: 0.1950, deduction: 9900.00, label: '3ª Faixa' },
            { max: 1800000.00, rate: 0.2050, deduction: 17100.00, label: '4ª Faixa' },
            { max: 3600000.00, rate: 0.2300, deduction: 62100.00, label: '5ª Faixa' },
            { max: 4800000.00, rate: 0.3050, deduction: 540000.00, label: '6ª Faixa' }
        ]
    }
};

// 3. Regras e Alíquotas do Lucro Presumido
const LUCRO_PRESUMIDO_CONFIG = {
    SECTORS: {
        SERVICOS: {
            name: 'Prestação de Serviços em Geral',
            irpjPresumption: 0.32, // 32%
            csllPresumption: 0.32, // 32%
            municipalStateTaxRate: 0.03, // ISS médio ~3% a 5%
            municipalStateTaxName: 'ISS Estimado (3%)'
        },
        COMERCIO: {
            name: 'Comércio / Venda de Mercadorias',
            irpjPresumption: 0.08, // 8%
            csllPresumption: 0.12, // 12%
            municipalStateTaxRate: 0.04, // ICMS médio efetivo
            municipalStateTaxName: 'ICMS Efetivo Médio (4%)'
        },
        INDUSTRIA: {
            name: 'Indústria / Produção Fabril',
            irpjPresumption: 0.08, // 8%
            csllPresumption: 0.12, // 12%
            municipalStateTaxRate: 0.05, // ICMS + IPI médio
            municipalStateTaxName: 'ICMS + IPI Médio (5%)'
        },
        TRANSPORTE: {
            name: 'Transporte de Cargas / Outros',
            irpjPresumption: 0.08, // 8%
            csllPresumption: 0.12, // 12%
            municipalStateTaxRate: 0.035,
            municipalStateTaxName: 'ICMS Transporte (3,5%)'
        }
    },
    RATES: {
        IRPJ_BASIC: 0.15, // 15%
        IRPJ_ADDITIONAL: 0.10, // 10% adicional
        IRPJ_ADDITIONAL_MONTHLY_THRESHOLD: 20000.00, // R$ 20.000/mês (equiv. R$ 60.000/trimestre)
        CSLL: 0.09, // 9%
        PIS_CUMULATIVO: 0.0065, // 0,65%
        COFINS_CUMULATIVO: 0.0300 // 3,00%
    }
};

// 4. Regras e Alíquotas do Lucro Real
const LUCRO_REAL_CONFIG = {
    SECTORS: {
        SERVICOS: {
            name: 'Prestação de Serviços',
            municipalStateTaxRate: 0.03,
            municipalStateTaxName: 'ISS Estimado (3%)'
        },
        COMERCIO: {
            name: 'Comércio / Varejo',
            municipalStateTaxRate: 0.04,
            municipalStateTaxName: 'ICMS Médio Não-Cumulativo (4%)'
        },
        INDUSTRIA: {
            name: 'Indústria em Geral',
            municipalStateTaxRate: 0.05,
            municipalStateTaxName: 'ICMS + IPI Líquido (5%)'
        }
    },
    RATES: {
        IRPJ_BASIC: 0.15, // 15%
        IRPJ_ADDITIONAL: 0.10, // 10% adicional
        IRPJ_ADDITIONAL_MONTHLY_THRESHOLD: 20000.00, // R$ 20.000/mês
        CSLL: 0.09, // 9%
        PIS_NAO_CUMULATIVO: 0.0165, // 1,65%
        COFINS_NAO_CUMULATIVO: 0.0760, // 7,60%
        CREDIT_ESTIMATE_PERCENTAGE: 0.65 // Média de despesas elegíveis a crédito PIS/COFINS
    }
};
