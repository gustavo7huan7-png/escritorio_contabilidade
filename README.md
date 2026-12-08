# Website Institucional - WC Contabilidade (@wccontabilidade.to)

Website moderno, responsivo e de alta performance desenvolvido em **HTML5 puro, CSS3 e JavaScript**, com estética visual baseada na paleta de cores **Preto, Dourado e Branco**, apresentando **vídeo de fundo animado**, efeitos de **vidro fosco (Glassmorphism)**, **inclinação tridimensional (3D Tilt)** e um **Comparador e Simulador Tributário Completo (IRPF, Simples Nacional, Lucro Presumido e Lucro Real)**.

---

## 🏢 Dados da Empresa Integrados

- **Razão Social:** WC Contabilidade Ltda
- **Nome Fantasia:** WC Contabilidade
- **Instagram:** [@wccontabilidade.to](https://www.instagram.com/wccontabilidade.to)
- **WhatsApp / Telefone:** (63) 99136-8304
- **E-mail:** `wccontabilidade.to@gmail.com`
- **Endereço:** Av. Antônio do Bar, 596 A, Centro, Augustinópolis - TO, CEP 77960-000
- **CNPJ:** 68.041.931/0001-71

---

## 📊 Comparador & Simulador Tributário Completo (`#simulador`)

O simulador suporta 4 modalidades tributárias completas com cálculos em tempo real e tabelas isoladas em [**`js/taxConfig.js`**](file:///C:/Users/gusta/.gemini/antigravity/scratch/escritorio-contabilidade/js/taxConfig.js):

### 1. Pessoa Física (IRPF Mensal)
- Compara automaticamente **Deduções Legais** (dependentes R$ 189,59/mês, INSS, previdência e pensão) com o **Desconto Simplificado** (R$ 564,80) para aplicar a menor carga fiscal.
- Aplica a tabela progressiva oficial (0%, 7,5%, 15%, 22,5% e 27,5%).

### 2. Simples Nacional (Anexos I a V)
- Suporta todos os anexos oficiais da Lei Complementar nº 123/2006:
  - **Anexo I:** Comércio em Geral (4,0% a 19,0%)
  - **Anexo II:** Indústria e Fábricas (4,5% a 30,0%)
  - **Anexo III:** Prestação de Serviços em Geral (6,0% a 33,0%)
  - **Anexo IV:** Serviços Especiais / Obras / Advocacia (4,5% a 33,0% - CPP fora do DAS)
  - **Anexo V:** Serviços Técnicos / TI / Medicina (15,5% a 30,5%)
- Fórmula oficial: $\text{Alíquota Efetiva} = \frac{(\text{RBT12} \times \text{Alíquota Nominal}) - \text{Parcela a Deduzir}}{\text{RBT12}}$

### 3. Lucro Presumido
- Presunção setorial de base: **32% para Serviços** e **8% para Comércio/Indústria** (CSLL de 12%).
- IRPJ Básico (15%) + Adicional de 10% sobre base mensal excedente a R$ 20.000,00.
- CSLL (9%), PIS (0,65%) e COFINS (3,00%) no regime cumulativo + ISS/ICMS estimado.

### 4. Lucro Real (Regime Não-Cumulativo)
- Dedução real de custos e despesas operacionais comprovadas.
- IRPJ (15% + 10% adicional) e CSLL (9%) sobre o Lucro Líquido Contábil Real.
- PIS (1,65%) e COFINS (7,60%) não-cumulativos com créditos estimados sobre custos.
- Apuração automática de Prejuízo Fiscal (isenção de IRPJ/CSLL no mês deficitário).

---

## 📁 Estrutura de Arquivos

```
escritorio-contabilidade/
├── index.html            # Estrutura HTML com as 4 abas do Simulador e seções institucionais
├── css/
│   └── style.css         # Estilos, tema escuro/dourado, abas e cards de resultados 3D
├── js/
│   ├── taxConfig.js      # Matrizes fiscais isoladas (IRPF, Simples I-V, Presumido, Real)
│   ├── tax-simulator.js  # Motor de cálculo e renderização de resultados
│   └── main.js           # Menu mobile, 3D tilt, FAQ, contadores e WhatsApp
├── videos/
│   └── meu-video.mp4     # Vídeo de fundo corporativo
└── README.md             # Manual de customização e orientações
```

---

## 🚀 Como Visualizar e Testar Localmente

1. Abra o arquivo [index.html](file:///C:/Users/gusta/.gemini/antigravity/scratch/escritorio-contabilidade/index.html) em qualquer navegador web.
2. Acesse a seção **"Simulador"** para alternar entre as 4 abas e comparar a tributação em tempo real.
