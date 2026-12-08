/**
 * ============================================================================
 * SIMULADOR TRIBUTÁRIO & COMPARADOR DE REGIMES - WC CONTABILIDADE
 * MOTOR DE CÁLCULO: IRPF, SIMPLES NACIONAL (I A V), LUCRO PRESUMIDO E LUCRO REAL
 * ============================================================================
 */

/* --------------------------------------------------------------------------
   1. UTILITÁRIOS DE FORMATAÇÃO E CONVERSÃO (MOEDA BRL / NÚMEROS)
   -------------------------------------------------------------------------- */

const TaxUtils = {
    // Formata número como moeda brasileira (ex: R$ 5.400,00)
    formatCurrency(value) {
        if (isNaN(value) || value === null || value === undefined) return 'R$ 0,00';
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(value);
    },

    // Formata percentual com precisão customizada (ex: 7,54%)
    formatPercent(value, decimals = 2) {
        if (isNaN(value) || value === null || value === undefined) return '0,00%';
        return (value * 100).toFixed(decimals).replace('.', ',') + '%';
    },

    // Converte string BRL (ex: "R$ 5.400,50") para número float puro (5400.5)
    parseCurrencyInput(str) {
        if (!str) return 0;
        const clean = str.replace(/[^\d]/g, '');
        if (!clean) return 0;
        return parseFloat(clean) / 100;
    },

    // Aplica máscara dinâmica em inputs de moeda enquanto o usuário digita
    applyCurrencyMask(inputElement) {
        if (!inputElement) return;

        inputElement.addEventListener('input', (e) => {
            const rawValue = e.target.value.replace(/\D/g, '');
            if (!rawValue) {
                e.target.value = '';
                return;
            }
            const numberValue = parseFloat(rawValue) / 100;
            e.target.value = TaxUtils.formatCurrency(numberValue);
        });

        // Seleciona todo o conteúdo ao focar para facilitar edição
        inputElement.addEventListener('focus', (e) => {
            e.target.select();
        });
    }
};

/* --------------------------------------------------------------------------
   2. MOTORES DE CÁLCULO (TAX ENGINES)
   -------------------------------------------------------------------------- */

const TaxCalculator = {
    /**
     * 1. CÁLCULO DO IRPF MENSAL (PESSOA FÍSICA)
     */
    calculateIRPF({ grossIncome, dependentsCount, inssDeduction, otherDeductions }) {
        if (grossIncome <= 0) {
            return {
                grossIncome: 0,
                baseIncome: 0,
                totalDeductions: 0,
                dependentsDeduction: 0,
                usedSimplified: false,
                taxDue: 0,
                effectiveRate: 0,
                nominalRate: 0,
                bracketLabel: 'Isento',
                isExempt: true
            };
        }

        const dependentsDeduction = (dependentsCount || 0) * IRPF_CONFIG.DEPENDENT_MONTHLY_DEDUCTION;
        const legalDeductions = (inssDeduction || 0) + (otherDeductions || 0) + dependentsDeduction;
        const simplifiedDiscount = IRPF_CONFIG.SIMPLIFIED_MONTHLY_DISCOUNT;

        // Compara deduções legais x desconto simplificado mensal
        const useSimplified = simplifiedDiscount > legalDeductions;
        const chosenDeduction = useSimplified ? simplifiedDiscount : legalDeductions;

        const baseIncome = Math.max(0, grossIncome - chosenDeduction);

        // Regra de isenção de até 2 salários mínimos com desconto simplificado
        if (grossIncome <= IRPF_CONFIG.EXEMPTION_CEILING_WITH_SIMPLIFIED && useSimplified) {
            return {
                grossIncome,
                baseIncome,
                totalDeductions: chosenDeduction,
                dependentsDeduction,
                usedSimplified: true,
                taxDue: 0,
                effectiveRate: 0,
                nominalRate: 0,
                bracketLabel: 'Isento (Até 2 Salários Mínimos)',
                isExempt: true
            };
        }

        let targetBracket = IRPF_CONFIG.BRACKETS[0];
        for (const bracket of IRPF_CONFIG.BRACKETS) {
            if (baseIncome <= bracket.max) {
                targetBracket = bracket;
                break;
            }
        }

        let taxDue = (baseIncome * targetBracket.rate) - targetBracket.deduction;
        taxDue = Math.max(0, taxDue);
        const effectiveRate = grossIncome > 0 ? (taxDue / grossIncome) : 0;

        return {
            grossIncome,
            baseIncome,
            totalDeductions: chosenDeduction,
            dependentsDeduction,
            usedSimplified: useSimplified,
            taxDue,
            effectiveRate,
            nominalRate: targetBracket.rate,
            bracketLabel: targetBracket.label,
            isExempt: taxDue === 0
        };
    },

    /**
     * 2. CÁLCULO DO SIMPLES NACIONAL (ANEXOS I, II, III, IV e V)
     */
    calculateSimples({ rbt12, monthRevenue, anexoKey }) {
        const anexo = SIMPLES_CONFIG[anexoKey] || SIMPLES_CONFIG.ANEXO_I;

        if (rbt12 <= 0 && monthRevenue <= 0) {
            return {
                rbt12: 0,
                monthRevenue: 0,
                anexoName: anexo.name,
                includesCPP: anexo.includesCPP,
                bracketLabel: '1ª Faixa',
                nominalRate: anexo.brackets[0].rate,
                effectiveRate: anexo.brackets[0].rate,
                taxDue: 0,
                isExceeded: false
            };
        }

        // Teto anual do Simples Nacional (R$ 4.800.000,00)
        if (rbt12 > 4800000.00) {
            return {
                rbt12,
                monthRevenue,
                anexoName: anexo.name,
                includesCPP: anexo.includesCPP,
                bracketLabel: 'Limite Excedido (> R$ 4,8M)',
                nominalRate: 0,
                effectiveRate: 0,
                taxDue: 0,
                isExceeded: true
            };
        }

        let targetBracket = anexo.brackets[0];
        for (const bracket of anexo.brackets) {
            if (rbt12 <= bracket.max) {
                targetBracket = bracket;
                break;
            }
        }

        let effectiveRate = targetBracket.rate;
        if (targetBracket.deduction > 0 && rbt12 > 0) {
            effectiveRate = ((rbt12 * targetBracket.rate) - targetBracket.deduction) / rbt12;
        }

        effectiveRate = Math.max(0, effectiveRate);
        const taxDue = monthRevenue * effectiveRate;

        return {
            rbt12,
            monthRevenue,
            anexoName: anexo.name,
            includesCPP: anexo.includesCPP,
            bracketLabel: targetBracket.label,
            nominalRate: targetBracket.rate,
            effectiveRate,
            taxDue,
            isExceeded: false
        };
    },

    /**
     * 3. CÁLCULO DO LUCRO PRESUMIDO
     */
    calculateLucroPresumido({ grossRevenue, sectorKey }) {
        const sector = LUCRO_PRESUMIDO_CONFIG.SECTORS[sectorKey] || LUCRO_PRESUMIDO_CONFIG.SECTORS.SERVICOS;
        const rates = LUCRO_PRESUMIDO_CONFIG.RATES;

        if (grossRevenue <= 0) {
            return {
                grossRevenue: 0,
                sectorName: sector.name,
                baseIrpj: 0,
                irpjTotal: 0,
                baseCsll: 0,
                csllTotal: 0,
                pisTotal: 0,
                cofinsTotal: 0,
                municipalStateTax: 0,
                municipalStateTaxName: sector.municipalStateTaxName,
                totalTax: 0,
                effectiveRate: 0
            };
        }

        // Base de cálculo presumida
        const baseIrpj = grossRevenue * sector.irpjPresumption;
        const baseCsll = grossRevenue * sector.csllPresumption;

        // IRPJ Básico (15%) + Adicional de 10% sobre excedente a R$ 20k/mês
        const irpjBasic = baseIrpj * rates.IRPJ_BASIC;
        const irpjAdditional = Math.max(0, (baseIrpj - rates.IRPJ_ADDITIONAL_MONTHLY_THRESHOLD) * rates.IRPJ_ADDITIONAL);
        const irpjTotal = irpjBasic + irpjAdditional;

        // CSLL (9% sobre base presumida)
        const csllTotal = baseCsll * rates.CSLL;

        // PIS (0,65%) e COFINS (3,00%) no regime cumulativo
        const pisTotal = grossRevenue * rates.PIS_CUMULATIVO;
        const cofinsTotal = grossRevenue * rates.COFINS_CUMULATIVO;

        // Imposto Estadual/Municipal estimado
        const municipalStateTax = grossRevenue * sector.municipalStateTaxRate;

        // Total dos tributos
        const totalTax = irpjTotal + csllTotal + pisTotal + cofinsTotal + municipalStateTax;
        const effectiveRate = grossRevenue > 0 ? (totalTax / grossRevenue) : 0;

        return {
            grossRevenue,
            sectorName: sector.name,
            irpjPresumptionRate: sector.irpjPresumption,
            csllPresumptionRate: sector.csllPresumption,
            baseIrpj,
            irpjBasic,
            irpjAdditional,
            irpjTotal,
            baseCsll,
            csllTotal,
            pisTotal,
            cofinsTotal,
            municipalStateTax,
            municipalStateTaxName: sector.municipalStateTaxName,
            totalTax,
            effectiveRate
        };
    },

    /**
     * 4. CÁLCULO DO LUCRO REAL (REGIME NÃO-CUMULATIVO)
     */
    calculateLucroReal({ grossRevenue, operationalCosts, sectorKey }) {
        const sector = LUCRO_REAL_CONFIG.SECTORS[sectorKey] || LUCRO_REAL_CONFIG.SECTORS.SERVICOS;
        const rates = LUCRO_REAL_CONFIG.RATES;

        if (grossRevenue <= 0) {
            return {
                grossRevenue: 0,
                operationalCosts: 0,
                netProfit: 0,
                isLoss: false,
                irpjTotal: 0,
                csllTotal: 0,
                pisTotal: 0,
                cofinsTotal: 0,
                municipalStateTax: 0,
                municipalStateTaxName: sector.municipalStateTaxName,
                totalTax: 0,
                effectiveRate: 0
            };
        }

        // Lucro Líquido Contábil Real
        const rawProfit = grossRevenue - (operationalCosts || 0);
        const isLoss = rawProfit <= 0;
        const netProfit = Math.max(0, rawProfit);

        // IRPJ Básico (15%) + Adicional (10% sobre lucro > R$ 20k/mês)
        let irpjBasic = 0;
        let irpjAdditional = 0;
        let irpjTotal = 0;
        let csllTotal = 0;

        if (!isLoss) {
            irpjBasic = netProfit * rates.IRPJ_BASIC;
            irpjAdditional = Math.max(0, (netProfit - rates.IRPJ_ADDITIONAL_MONTHLY_THRESHOLD) * rates.IRPJ_ADDITIONAL);
            irpjTotal = irpjBasic + irpjAdditional;
            csllTotal = netProfit * rates.CSLL;
        }

        // PIS (1,65%) e COFINS (7,60%) Não-Cumulativos com aproveitamento de créditos
        const eligibleCredits = (operationalCosts || 0) * rates.CREDIT_ESTIMATE_PERCENTAGE;
        const nonCumulativeBase = Math.max(0, grossRevenue - eligibleCredits);

        const pisTotal = nonCumulativeBase * rates.PIS_NAO_CUMULATIVO;
        const cofinsTotal = nonCumulativeBase * rates.COFINS_NAO_CUMULATIVO;

        // Imposto Estadual/Municipal
        const municipalStateTax = grossRevenue * sector.municipalStateTaxRate;

        const totalTax = irpjTotal + csllTotal + pisTotal + cofinsTotal + municipalStateTax;
        const effectiveRate = grossRevenue > 0 ? (totalTax / grossRevenue) : 0;

        return {
            grossRevenue,
            operationalCosts: operationalCosts || 0,
            netProfit,
            isLoss,
            irpjBasic,
            irpjAdditional,
            irpjTotal,
            csllTotal,
            pisTotal,
            cofinsTotal,
            eligibleCredits,
            municipalStateTax,
            municipalStateTaxName: sector.municipalStateTaxName,
            totalTax,
            effectiveRate
        };
    }
};

/* --------------------------------------------------------------------------
   3. CONTROLADOR DA INTERFACE (DOM CONTROLLER & RENDERING)
   -------------------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    const simSection = document.getElementById('simulador');
    if (!simSection) return;

    // Gerenciador de Abas (Tabs)
    const tabButtons = document.querySelectorAll('.sim-tab-btn');
    const tabPanels = document.querySelectorAll('.sim-tab-panel');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');

            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            const activePanel = document.getElementById(`panel-${targetTab}`);
            if (activePanel) activePanel.classList.add('active');
        });
    });

    /* ----------------------------------------------------------------------
       ABA 1: PESSOA FÍSICA (IRPF)
       ---------------------------------------------------------------------- */
    const irpfGrossInput = document.getElementById('irpf-gross');
    const irpfDependentsInput = document.getElementById('irpf-dependents');
    const irpfInssInput = document.getElementById('irpf-inss');
    const irpfOtherInput = document.getElementById('irpf-other');
    const irpfCalcBtn = document.getElementById('irpf-calc-btn');
    const irpfResultBox = document.getElementById('irpf-result-box');

    const renderIRPF = () => {
        const grossIncome = TaxUtils.parseCurrencyInput(irpfGrossInput?.value);
        const dependentsCount = Math.max(0, parseInt(irpfDependentsInput?.value, 10) || 0);
        const inssDeduction = TaxUtils.parseCurrencyInput(irpfInssInput?.value);
        const otherDeductions = TaxUtils.parseCurrencyInput(irpfOtherInput?.value);

        if (grossIncome <= 0) {
            irpfResultBox.innerHTML = `
                <div class="sim-empty-state">
                    <i class="fa-solid fa-calculator text-gold"></i>
                    <h4>Pronto para simular</h4>
                    <p>Informe sua renda bruta mensal ao lado para calcular sua alíquota efetiva e imposto estimado.</p>
                </div>
            `;
            return;
        }

        const result = TaxCalculator.calculateIRPF({
            grossIncome,
            dependentsCount,
            inssDeduction,
            otherDeductions
        });

        const waText = encodeURIComponent(
            `*Simulação IRPF realizada no site*\n` +
            `💰 *Renda Bruta:* ${TaxUtils.formatCurrency(result.grossIncome)}\n` +
            `📉 *Deduções Utilizadas:* ${TaxUtils.formatCurrency(result.totalDeductions)} (${result.usedSimplified ? 'Desconto Simplificado' : 'Deduções Legais'})\n` +
            `📊 *Alíquota Efetiva:* ${TaxUtils.formatPercent(result.effectiveRate)}\n` +
            `💵 *IRPF Estimado:* ${TaxUtils.formatCurrency(result.taxDue)} / mês\n\n` +
            `Gostaria de saber como a WC Contabilidade pode me ajudar a reduzir legalmente este imposto na Declaração Anual.`
        );

        irpfResultBox.innerHTML = `
            <div class="sim-result-card card-3d" data-tilt>
                <div class="sim-result-header">
                    <span class="sim-badge ${result.isExempt ? 'badge-exempt' : 'badge-tax'}">
                        ${result.isExempt ? '<i class="fa-solid fa-circle-check"></i> ISENTO DE IRPF' : '<i class="fa-solid fa-file-invoice-dollar"></i> CÁLCULO ESTIMADO'}
                    </span>
                    <span class="sim-bracket-tag">${result.bracketLabel}</span>
                </div>

                <div class="sim-metrics-highlight">
                    <div class="sim-highlight-box main-highlight">
                        <span class="sim-metric-label">Alíquota Efetiva Real</span>
                        <div class="sim-metric-value text-gold-gradient">${TaxUtils.formatPercent(result.effectiveRate)}</div>
                        <span class="sim-metric-sub">Percentual real sobre sua renda bruta</span>
                    </div>

                    <div class="sim-highlight-box secondary-highlight">
                        <span class="sim-metric-label">Imposto Estimado</span>
                        <div class="sim-metric-value">${TaxUtils.formatCurrency(result.taxDue)}</div>
                        <span class="sim-metric-sub">Retenção mensal estimada</span>
                    </div>
                </div>

                <div class="sim-breakdown-wrap">
                    <h5 class="sim-breakdown-title"><i class="fa-solid fa-list-check text-gold"></i> Detalhamento do Cálculo</h5>
                    <table class="sim-table">
                        <tbody>
                            <tr>
                                <td>Rendimento Bruto Mensal:</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.grossIncome)}</td>
                            </tr>
                            <tr>
                                <td>Dedução Utilizada:</td>
                                <td class="text-right text-success">- ${TaxUtils.formatCurrency(result.totalDeductions)} <small class="text-muted">(${result.usedSimplified ? 'Desconto Simplificado' : 'Deduções Legais'})</small></td>
                            </tr>
                            <tr>
                                <td>Base de Cálculo Efetiva:</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.baseIncome)}</td>
                            </tr>
                            <tr>
                                <td>Alíquota Nominal da Faixa:</td>
                                <td class="text-right">${TaxUtils.formatPercent(result.nominalRate, 1)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="sim-cta-wrap">
                    <a href="https://wa.me/556391263748?text=${waText}" target="_blank" class="btn btn-gold btn-block btn-glow">
                        <i class="fa-brands fa-whatsapp"></i>
                        <span>Reduzir Este Imposto com a WC Contabilidade</span>
                    </a>
                </div>

                <p class="sim-disclaimer">
                    <i class="fa-solid fa-circle-info"></i> Esta é uma simulação informativa baseada nas regras vigentes do IRPF e não substitui a apuração contábil oficial.
                </p>
            </div>
        `;
    };

    /* ----------------------------------------------------------------------
       ABA 2: SIMPLES NACIONAL (ANEXOS I A V)
       ---------------------------------------------------------------------- */
    const simplesRbt12Input = document.getElementById('simples-rbt12');
    const simplesMonthInput = document.getElementById('simples-month');
    const simplesAnexoSelect = document.getElementById('simples-anexo');
    const simplesCalcBtn = document.getElementById('simples-calc-btn');
    const simplesResultBox = document.getElementById('simples-result-box');

    const renderSimples = () => {
        const rbt12 = TaxUtils.parseCurrencyInput(simplesRbt12Input?.value);
        const monthRevenue = TaxUtils.parseCurrencyInput(simplesMonthInput?.value);
        const anexoKey = simplesAnexoSelect?.value || 'ANEXO_I';

        if (rbt12 <= 0 && monthRevenue <= 0) {
            simplesResultBox.innerHTML = `
                <div class="sim-empty-state">
                    <i class="fa-solid fa-building text-gold"></i>
                    <h4>Pronto para simular</h4>
                    <p>Informe o faturamento dos últimos 12 meses (RBT12) e a receita do mês para apurar a alíquota efetiva do Simples Nacional.</p>
                </div>
            `;
            return;
        }

        const result = TaxCalculator.calculateSimples({
            rbt12: rbt12 > 0 ? rbt12 : monthRevenue * 12,
            monthRevenue: monthRevenue > 0 ? monthRevenue : (rbt12 / 12),
            anexoKey
        });

        if (result.isExceeded) {
            simplesResultBox.innerHTML = `
                <div class="sim-result-card card-3d alert-card">
                    <div class="sim-result-header">
                        <span class="sim-badge badge-warning"><i class="fa-solid fa-triangle-exclamation"></i> Limite Excedido</span>
                    </div>
                    <div class="sim-alert-content">
                        <h4>Faturamento Superior a R$ 4,8 Milhões/ano</h4>
                        <p>O faturamento ultrapassa o teto do Simples Nacional. Sua empresa deve apurar pelo <strong>Lucro Presumido</strong> ou <strong>Lucro Real</strong>.</p>
                        <a href="https://wa.me/556391263748?text=Ol%C3%A1%21+Meu+faturamento+ultrapassou+o+Simples+Nacional+e+preciso+de+um+Planejamento+Tribut%C3%A1rio." target="_blank" class="btn btn-gold btn-block">
                            <i class="fa-brands fa-whatsapp"></i> Falar com Especialista Tributário
                        </a>
                    </div>
                </div>
            `;
            return;
        }

        const waText = encodeURIComponent(
            `*Simulação Simples Nacional realizada no site*\n` +
            `🏢 *Enquadramento:* ${result.anexoName}\n` +
            `📈 *Faturamento Últimos 12M (RBT12):* ${TaxUtils.formatCurrency(result.rbt12)}\n` +
            `💵 *Faturamento Mês:* ${TaxUtils.formatCurrency(result.monthRevenue)}\n` +
            `📊 *Alíquota Efetiva Apurada:* ${TaxUtils.formatPercent(result.effectiveRate)}\n` +
            `🧾 *DAS Estimado:* ${TaxUtils.formatCurrency(result.taxDue)} / mês\n\n` +
            `Gostaria de uma análise para saber se minha empresa pode reduzir essa alíquota ou recuperar créditos tributários.`
        );

        simplesResultBox.innerHTML = `
            <div class="sim-result-card card-3d" data-tilt>
                <div class="sim-result-header">
                    <span class="sim-badge badge-tax"><i class="fa-solid fa-chart-pie"></i> SIMULAÇÃO DAS</span>
                    <span class="sim-bracket-tag">${result.bracketLabel}</span>
                </div>

                <div class="sim-metrics-highlight">
                    <div class="sim-highlight-box main-highlight">
                        <span class="sim-metric-label">Alíquota Efetiva (DAS)</span>
                        <div class="sim-metric-value text-gold-gradient">${TaxUtils.formatPercent(result.effectiveRate)}</div>
                        <span class="sim-metric-sub">Calculada pela fórmula da LC 123/06</span>
                    </div>

                    <div class="sim-highlight-box secondary-highlight">
                        <span class="sim-metric-label">Imposto do Mês (DAS)</span>
                        <div class="sim-metric-value">${TaxUtils.formatCurrency(result.taxDue)}</div>
                        <span class="sim-metric-sub">Valor estimado da guia única</span>
                    </div>
                </div>

                <div class="sim-breakdown-wrap">
                    <h5 class="sim-breakdown-title"><i class="fa-solid fa-list-check text-gold"></i> Detalhamento da Apuração</h5>
                    <table class="sim-table">
                        <tbody>
                            <tr>
                                <td>Receita Bruta 12 Meses (RBT12):</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.rbt12)}</td>
                            </tr>
                            <tr>
                                <td>Receita do Mês Apurado:</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.monthRevenue)}</td>
                            </tr>
                            <tr>
                                <td>Alíquota Nominal da Tabela:</td>
                                <td class="text-right">${TaxUtils.formatPercent(result.nominalRate)}</td>
                            </tr>
                            <tr>
                                <td>Enquadramento:</td>
                                <td class="text-right text-muted"><small>${result.anexoName}</small></td>
                            </tr>
                            ${!result.includesCPP ? '<tr><td>Observação CPP:</td><td class="text-right text-warning"><small>CPP recolhida fora do DAS (Anexo IV)</small></td></tr>' : ''}
                        </tbody>
                    </table>
                </div>

                <div class="sim-cta-wrap">
                    <a href="https://wa.me/556391263748?text=${waText}" target="_blank" class="btn btn-gold btn-block btn-glow">
                        <i class="fa-brands fa-whatsapp"></i>
                        <span>Otimizar Imposto da Minha Empresa</span>
                    </a>
                </div>

                <p class="sim-disclaimer">
                    <i class="fa-solid fa-circle-info"></i> Esta é uma simulação informativa baseada nas regras vigentes da LC 123 e não substitui a apuração contábil oficial realizada pela WC Contabilidade.
                </p>
            </div>
        `;
    };

    /* ----------------------------------------------------------------------
       ABA 3: LUCRO PRESUMIDO
       ---------------------------------------------------------------------- */
    const presGrossInput = document.getElementById('pres-gross');
    const presSectorSelect = document.getElementById('pres-sector');
    const presCalcBtn = document.getElementById('pres-calc-btn');
    const presResultBox = document.getElementById('pres-result-box');

    const renderPresumido = () => {
        const grossRevenue = TaxUtils.parseCurrencyInput(presGrossInput?.value);
        const sectorKey = presSectorSelect?.value || 'SERVICOS';

        if (grossRevenue <= 0) {
            presResultBox.innerHTML = `
                <div class="sim-empty-state">
                    <i class="fa-solid fa-scale-balanced text-gold"></i>
                    <h4>Pronto para simular</h4>
                    <p>Informe o faturamento bruto mensal e a atividade para calcular IRPJ, CSLL, PIS, COFINS e alíquota efetiva no Lucro Presumido.</p>
                </div>
            `;
            return;
        }

        const result = TaxCalculator.calculateLucroPresumido({ grossRevenue, sectorKey });

        const waText = encodeURIComponent(
            `*Simulação Lucro Presumido realizada no site*\n` +
            `🏢 *Atividade:* ${result.sectorName}\n` +
            `💰 *Faturamento Mensal:* ${TaxUtils.formatCurrency(result.grossRevenue)}\n` +
            `📊 *Alíquota Efetiva Total:* ${TaxUtils.formatPercent(result.effectiveRate)}\n` +
            `💵 *Total Tributos Estimados:* ${TaxUtils.formatCurrency(result.totalTax)} / mês\n` +
            `• IRPJ: ${TaxUtils.formatCurrency(result.irpjTotal)}\n` +
            `• CSLL: ${TaxUtils.formatCurrency(result.csllTotal)}\n` +
            `• PIS/COFINS: ${TaxUtils.formatCurrency(result.pisTotal + result.cofinsTotal)}\n\n` +
            `Gostaria de um Planejamento Tributário da WC Contabilidade para comparar Lucro Presumido com o Simples Nacional e Lucro Real.`
        );

        presResultBox.innerHTML = `
            <div class="sim-result-card card-3d" data-tilt>
                <div class="sim-result-header">
                    <span class="sim-badge badge-tax"><i class="fa-solid fa-file-invoice"></i> LUCRO PRESUMIDO</span>
                    <span class="sim-bracket-tag">${result.sectorName}</span>
                </div>

                <div class="sim-metrics-highlight">
                    <div class="sim-highlight-box main-highlight">
                        <span class="sim-metric-label">Alíquota Efetiva Total</span>
                        <div class="sim-metric-value text-gold-gradient">${TaxUtils.formatPercent(result.effectiveRate)}</div>
                        <span class="sim-metric-sub">Soma de IRPJ, CSLL, PIS, COFINS e ${result.municipalStateTaxName}</span>
                    </div>

                    <div class="sim-highlight-box secondary-highlight">
                        <span class="sim-metric-label">Total de Tributos</span>
                        <div class="sim-metric-value">${TaxUtils.formatCurrency(result.totalTax)}</div>
                        <span class="sim-metric-sub">Estimativa mensal de recolhimento</span>
                    </div>
                </div>

                <div class="sim-breakdown-wrap">
                    <h5 class="sim-breakdown-title"><i class="fa-solid fa-list-check text-gold"></i> Detalhamento do Lucro Presumido</h5>
                    <table class="sim-table">
                        <tbody>
                            <tr>
                                <td>Faturamento Bruto Mensal:</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.grossRevenue)}</td>
                            </tr>
                            <tr>
                                <td>Base Presumida IRPJ (${TaxUtils.formatPercent(result.irpjPresumptionRate, 0)}):</td>
                                <td class="text-right">${TaxUtils.formatCurrency(result.baseIrpj)}</td>
                            </tr>
                            <tr>
                                <td>IRPJ Estimado (15% + Adicional 10%):</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.irpjTotal)}</td>
                            </tr>
                            <tr>
                                <td>CSLL Estimada (9% s/ ${TaxUtils.formatPercent(result.csllPresumptionRate, 0)}):</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.csllTotal)}</td>
                            </tr>
                            <tr>
                                <td>PIS (0,65%) e COFINS (3,00%) Cumulativos:</td>
                                <td class="text-right">${TaxUtils.formatCurrency(result.pisTotal + result.cofinsTotal)}</td>
                            </tr>
                            <tr>
                                <td>${result.municipalStateTaxName}:</td>
                                <td class="text-right">${TaxUtils.formatCurrency(result.municipalStateTax)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="sim-cta-wrap">
                    <a href="https://wa.me/556391263748?text=${waText}" target="_blank" class="btn btn-gold btn-block btn-glow">
                        <i class="fa-brands fa-whatsapp"></i>
                        <span>Comparar Lucro Presumido com a WC Contabilidade</span>
                    </a>
                </div>

                <p class="sim-disclaimer">
                    <i class="fa-solid fa-circle-info"></i> Esta é uma simulação informativa baseada nas regras gerais do Lucro Presumido e não substitui a apuração contábil oficial.
                </p>
            </div>
        `;
    };

    /* ----------------------------------------------------------------------
       ABA 4: LUCRO REAL
       ---------------------------------------------------------------------- */
    const realGrossInput = document.getElementById('real-gross');
    const realCostsInput = document.getElementById('real-costs');
    const realSectorSelect = document.getElementById('real-sector');
    const realCalcBtn = document.getElementById('real-calc-btn');
    const realResultBox = document.getElementById('real-result-box');

    const renderReal = () => {
        const grossRevenue = TaxUtils.parseCurrencyInput(realGrossInput?.value);
        const operationalCosts = TaxUtils.parseCurrencyInput(realCostsInput?.value);
        const sectorKey = realSectorSelect?.value || 'SERVICOS';

        if (grossRevenue <= 0) {
            realResultBox.innerHTML = `
                <div class="sim-empty-state">
                    <i class="fa-solid fa-chart-line text-gold"></i>
                    <h4>Pronto para simular</h4>
                    <p>Informe o faturamento bruto e os custos/despesas operacionais para calcular a tributação sobre o lucro real contábil.</p>
                </div>
            `;
            return;
        }

        const result = TaxCalculator.calculateLucroReal({ grossRevenue, operationalCosts, sectorKey });

        const waText = encodeURIComponent(
            `*Simulação Lucro Real realizada no site*\n` +
            `💰 *Faturamento Mensal:* ${TaxUtils.formatCurrency(result.grossRevenue)}\n` +
            `📉 *Custos / Despesas Operacionais:* ${TaxUtils.formatCurrency(result.operationalCosts)}\n` +
            `📈 *Lucro Líquido Real:* ${TaxUtils.formatCurrency(result.netProfit)}\n` +
            `📊 *Alíquota Efetiva Apurada:* ${TaxUtils.formatPercent(result.effectiveRate)}\n` +
            `💵 *Total Tributos Estimados:* ${TaxUtils.formatCurrency(result.totalTax)} / mês\n\n` +
            `Gostaria de agendar uma consultoria com a WC Contabilidade para saber se o Lucro Real é a opção mais vantajosa para minha empresa.`
        );

        realResultBox.innerHTML = `
            <div class="sim-result-card card-3d" data-tilt>
                <div class="sim-result-header">
                    <span class="sim-badge ${result.isLoss ? 'badge-warning' : 'badge-tax'}">
                        ${result.isLoss ? '<i class="fa-solid fa-triangle-exclamation"></i> PREJUÍZO FISCAL' : '<i class="fa-solid fa-chart-pie"></i> LUCRO REAL'}
                    </span>
                    <span class="sim-bracket-tag">${result.isLoss ? 'Isento de IRPJ/CSLL' : 'Tributação sobre Lucro Efetivo'}</span>
                </div>

                <div class="sim-metrics-highlight">
                    <div class="sim-highlight-box main-highlight">
                        <span class="sim-metric-label">Alíquota Efetiva Global</span>
                        <div class="sim-metric-value text-gold-gradient">${TaxUtils.formatPercent(result.effectiveRate)}</div>
                        <span class="sim-metric-sub">Percentual real sobre o faturamento</span>
                    </div>

                    <div class="sim-highlight-box secondary-highlight">
                        <span class="sim-metric-label">Total de Tributos</span>
                        <div class="sim-metric-value">${TaxUtils.formatCurrency(result.totalTax)}</div>
                        <span class="sim-metric-sub">Imposto total apurado no mês</span>
                    </div>
                </div>

                <div class="sim-breakdown-wrap">
                    <h5 class="sim-breakdown-title"><i class="fa-solid fa-list-check text-gold"></i> Detalhamento do Lucro Real</h5>
                    <table class="sim-table">
                        <tbody>
                            <tr>
                                <td>Faturamento Bruto Mensal:</td>
                                <td class="text-right font-weight-bold">${TaxUtils.formatCurrency(result.grossRevenue)}</td>
                            </tr>
                            <tr>
                                <td>Custos / Despesas Comprovadas:</td>
                                <td class="text-right text-success">- ${TaxUtils.formatCurrency(result.operationalCosts)}</td>
                            </tr>
                            <tr>
                                <td>Lucro Líquido Real (Base IRPJ/CSLL):</td>
                                <td class="text-right font-weight-bold">${result.isLoss ? 'R$ 0,00 (Prejuízo)' : TaxUtils.formatCurrency(result.netProfit)}</td>
                            </tr>
                            <tr>
                                <td>IRPJ (15% + Adicional 10%):</td>
                                <td class="text-right">${TaxUtils.formatCurrency(result.irpjTotal)}</td>
                            </tr>
                            <tr>
                                <td>CSLL (9% s/ Lucro Real):</td>
                                <td class="text-right">${TaxUtils.formatCurrency(result.csllTotal)}</td>
                            </tr>
                            <tr>
                                <td>PIS (1,65%) e COFINS (7,60%) Líquidos:</td>
                                <td class="text-right">${TaxUtils.formatCurrency(result.pisTotal + result.cofinsTotal)} <small class="text-muted">(c/ créditos)</small></td>
                            </tr>
                            <tr>
                                <td>${result.municipalStateTaxName}:</td>
                                <td class="text-right">${TaxUtils.formatCurrency(result.municipalStateTax)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="sim-cta-wrap">
                    <a href="https://wa.me/556391263748?text=${waText}" target="_blank" class="btn btn-gold btn-block btn-glow">
                        <i class="fa-brands fa-whatsapp"></i>
                        <span>Avaliar Lucro Real com a WC Contabilidade</span>
                    </a>
                </div>

                <p class="sim-disclaimer">
                    <i class="fa-solid fa-circle-info"></i> Esta é uma simulação informativa baseada nas regras gerais do Lucro Real e não substitui a escrituração contábil oficial (ECD/ECF).
                </p>
            </div>
        `;
    };

    // Aplicação das Máscaras Monetárias
    [
        irpfGrossInput, irpfInssInput, irpfOtherInput,
        simplesRbt12Input, simplesMonthInput,
        presGrossInput,
        realGrossInput, realCostsInput
    ].forEach(input => {
        if (input) TaxUtils.applyCurrencyMask(input);
    });

    // Event Listeners - Botões de Calcular
    if (irpfCalcBtn) irpfCalcBtn.addEventListener('click', (e) => { e.preventDefault(); renderIRPF(); });
    if (simplesCalcBtn) simplesCalcBtn.addEventListener('click', (e) => { e.preventDefault(); renderSimples(); });
    if (presCalcBtn) presCalcBtn.addEventListener('click', (e) => { e.preventDefault(); renderPresumido(); });
    if (realCalcBtn) realCalcBtn.addEventListener('click', (e) => { e.preventDefault(); renderReal(); });

    // Live calculations ao digitar ou alterar seleção
    [irpfGrossInput, irpfDependentsInput, irpfInssInput, irpfOtherInput].forEach(el => {
        if (el) el.addEventListener('keyup', () => { if (TaxUtils.parseCurrencyInput(irpfGrossInput?.value) > 0) renderIRPF(); });
    });

    [simplesRbt12Input, simplesMonthInput, simplesAnexoSelect].forEach(el => {
        if (el) {
            el.addEventListener('change', () => { if (TaxUtils.parseCurrencyInput(simplesRbt12Input?.value) > 0 || TaxUtils.parseCurrencyInput(simplesMonthInput?.value) > 0) renderSimples(); });
            el.addEventListener('keyup', () => { if (TaxUtils.parseCurrencyInput(simplesRbt12Input?.value) > 0 || TaxUtils.parseCurrencyInput(simplesMonthInput?.value) > 0) renderSimples(); });
        }
    });

    [presGrossInput, presSectorSelect].forEach(el => {
        if (el) {
            el.addEventListener('change', () => { if (TaxUtils.parseCurrencyInput(presGrossInput?.value) > 0) renderPresumido(); });
            el.addEventListener('keyup', () => { if (TaxUtils.parseCurrencyInput(presGrossInput?.value) > 0) renderPresumido(); });
        }
    });

    [realGrossInput, realCostsInput, realSectorSelect].forEach(el => {
        if (el) {
            el.addEventListener('change', () => { if (TaxUtils.parseCurrencyInput(realGrossInput?.value) > 0) renderReal(); });
            el.addEventListener('keyup', () => { if (TaxUtils.parseCurrencyInput(realGrossInput?.value) > 0) renderReal(); });
        }
    });

    // Renderizações iniciais com dados padrão
    renderIRPF();
    renderSimples();
    renderPresumido();
    renderReal();
});
