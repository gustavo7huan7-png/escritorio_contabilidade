/**
 * ============================================================================
 * JAVASCRIPT PRINCIPAL - WC CONTABILIDADE (@wccontabilidade.to)
 * INTERATIVIDADE, EFEITO 3D TILT, ACCORDION FAQ, CONTADORES & FORMULÁRIO
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {

    /* --------------------------------------------------------------------------
       1. NAVBAR FIXA & ALTERAÇÃO DE ESTILO AO ROLAR (SCROLL)
       -------------------------------------------------------------------------- */
    const navbar = document.getElementById('navbar');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    const handleScroll = () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // Highlight do menu ativo de acordo com a seção visível
        let scrollY = window.pageYOffset;
        sections.forEach(current => {
            const sectionHeight = current.offsetHeight;
            const sectionTop = current.offsetTop - 120;
            const sectionId = current.getAttribute('id');

            if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    };

    window.addEventListener('scroll', handleScroll);

    /* --------------------------------------------------------------------------
       2. MENU MOBILE (HAMBÚRGUER & OVERLAY)
       -------------------------------------------------------------------------- */
    const mobileToggle = document.getElementById('mobile-toggle');
    const navMenu = document.getElementById('nav-menu');
    const mobileOverlay = document.getElementById('mobile-overlay');

    const toggleMenu = () => {
        const isOpen = navMenu.classList.toggle('active');
        mobileOverlay.classList.toggle('active', isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
        const icon = mobileToggle.querySelector('i');
        if (isOpen) {
            icon.classList.remove('fa-bars');
            icon.classList.add('fa-xmark');
        } else {
            icon.classList.remove('fa-xmark');
            icon.classList.add('fa-bars');
        }
    };

    if (mobileToggle) {
        mobileToggle.addEventListener('click', toggleMenu);
    }

    if (mobileOverlay) {
        mobileOverlay.addEventListener('click', toggleMenu);
    }

    // Fechar menu mobile ao clicar em qualquer link
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (navMenu.classList.contains('active')) {
                toggleMenu();
            }
        });
    });

    /* --------------------------------------------------------------------------
       3. EFEITO 3D TILT NOS CARDS (INCLINAÇÃO TRIDIMENSIONAL INTERATIVA)
       -------------------------------------------------------------------------- */
    if (window.matchMedia('(pointer: fine)').matches) {
        document.addEventListener('mousemove', (e) => {
            const card = e.target.closest('[data-tilt]');
            if (!card) return;

            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -7;
            const rotateY = ((x - centerX) / centerX) * 7;

            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
        });

        document.addEventListener('mouseout', (e) => {
            const card = e.target.closest('[data-tilt]');
            if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
                card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
            }
        });
    }

    /* --------------------------------------------------------------------------
       4. ANIMAÇÃO DE CONTADORES NUMÉRICOS (INTERSECTION OBSERVER)
       -------------------------------------------------------------------------- */
    const counterElements = document.querySelectorAll('[data-target]');
    let countersStarted = false;

    const startCounters = () => {
        counterElements.forEach(counter => {
            const target = parseFloat(counter.getAttribute('data-target'));
            const duration = 2000; // 2 segundos
            const stepTime = 20;
            const steps = duration / stepTime;
            const increment = target / steps;
            let current = 0;

            const isDecimal = target % 1 !== 0;

            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    counter.textContent = isDecimal ? target.toFixed(1) : Math.round(target);
                    clearInterval(timer);
                } else {
                    counter.textContent = isDecimal ? current.toFixed(1) : Math.round(current);
                }
            }, stepTime);
        });
    };

    const statsSection = document.querySelector('.stats-bar-section');
    if (statsSection) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !countersStarted) {
                    countersStarted = true;
                    startCounters();
                }
            });
        }, { threshold: 0.3 });

        observer.observe(statsSection);
    }

    /* --------------------------------------------------------------------------
       5. FAQ ACCORDION (EXPANSÃO SUAVE DE DÚVIDAS)
       -------------------------------------------------------------------------- */
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(item => {
        const questionBtn = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');

        questionBtn.addEventListener('click', () => {
            const isActive = item.classList.contains('active');

            // Fecha todos os outros itens para manter limpo
            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                    const otherAnswer = otherItem.querySelector('.faq-answer');
                    if (otherAnswer) {
                        otherAnswer.style.maxHeight = null;
                    }
                }
            });

            // Alterna o item clicado
            if (!isActive) {
                item.classList.add('active');
                answer.style.maxHeight = answer.scrollHeight + 30 + 'px';
            } else {
                item.classList.remove('active');
                answer.style.maxHeight = null;
            }
        });
    });

    /* --------------------------------------------------------------------------
       6. MÁSCARA INTELIGENTE PARA TELEFONE / WHATSAPP
       -------------------------------------------------------------------------- */
    const phoneInput = document.getElementById('form-phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 11) value = value.slice(0, 11);

            if (value.length > 6) {
                e.target.value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`;
            } else if (value.length > 2) {
                e.target.value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
            } else if (value.length > 0) {
                e.target.value = `(${value}`;
            }
        });
    }

    /* --------------------------------------------------------------------------
       7. SISTEMA DE TOAST NOTIFICATION
       -------------------------------------------------------------------------- */
    const showToast = (message, iconClass = 'fa-solid fa-circle-check') => {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <i class="${iconClass}"></i>
            <span>${message}</span>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            toast.style.transition = 'all 0.4s ease';
            setTimeout(() => toast.remove(), 400);
        }, 4000);
    };

    /* --------------------------------------------------------------------------
       8. ENVIO DO FORMULÁRIO DE PROPOSTA (INTEGRAÇÃO WHATSAPP & FEEDBACK)
       -------------------------------------------------------------------------- */
    const proposalForm = document.getElementById('proposal-form');

    if (proposalForm) {
        proposalForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('form-name').value.trim();
            const phone = document.getElementById('form-phone').value.trim();
            const email = document.getElementById('form-email').value.trim();
            const service = document.getElementById('form-service').value;
            const segment = document.getElementById('form-segment').value;
            const message = document.getElementById('form-message').value.trim();
            const lgpdConsent = document.getElementById('form-lgpd');

            if (!name || !phone || !email || !service) {
                showToast('Por favor, preencha todos os campos obrigatórios (*).', 'fa-solid fa-circle-exclamation');
                return;
            }

            if (lgpdConsent && !lgpdConsent.checked) {
                showToast('Marque a opção de aceite da Política de Privacidade (LGPD) para continuar.', 'fa-solid fa-circle-exclamation');
                return;
            }

            // Monta o texto formatado para o WhatsApp da WC Contabilidade
            const textMessage = `*Nova Solicitação de Proposta - WC Contabilidade*\n\n` +
                `👤 *Nome:* ${name}\n` +
                `📱 *WhatsApp:* ${phone}\n` +
                `✉️ *E-mail:* ${email}\n` +
                `📌 *Serviço de Interesse:* ${service}\n` +
                `🏢 *Segmento:* ${segment}\n` +
                (message ? `📝 *Observação:* ${message}\n` : '') +
                `\n_Enviado através do site oficial wccontabilidade.to_`;

            const encodedMessage = encodeURIComponent(textMessage);

            // WhatsApp real da WC Contabilidade (Augustinópolis/TO)
            const whatsappNumber = '556391263748';
            const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;

            // Exibe notificação de sucesso
            showToast(`Obrigado, ${name}! Redirecionando para o WhatsApp da WC Contabilidade...`);

            // Limpa o formulário
            proposalForm.reset();

            // Abre o WhatsApp em nova aba após breve delay de 800ms
            setTimeout(() => {
                window.open(whatsappUrl, '_blank');
            }, 800);
        });
    }

    /* --------------------------------------------------------------------------
       9. TERMÔMETRO DE ECONOMIA INTERATIVO (HERO)
       -------------------------------------------------------------------------- */
    const thermoCard = document.getElementById('economy-thermometer');
    if (thermoCard) {
        const revenueSlider = document.getElementById('thermo-revenue');
        const revenueDisplay = document.getElementById('thermo-revenue-display');
        const loss5YrEl = document.getElementById('thermo-5yr-loss');
        const monthlySaveEl = document.getElementById('thermo-monthly-save');
        const meterFill = document.getElementById('thermo-meter-fill');
        const levelBadge = document.getElementById('thermo-level-badge');
        const whatsappCta = document.getElementById('thermo-whatsapp-cta');
        const segmentBtns = thermoCard.querySelectorAll('.thermo-seg-btn');

        let currentRate = 0.028;
        let currentSegment = 'Comércio / Varejo';

        const formatBRL = (value) =>
            new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                maximumFractionDigits: 0
            }).format(value);

        const updateThermometer = () => {
            const monthlyRevenue = Number(revenueSlider.value);
            const monthlyWaste = monthlyRevenue * currentRate;
            const fiveYearWaste = monthlyWaste * 60;

            revenueDisplay.textContent = `${formatBRL(monthlyRevenue)}/mês`;
            loss5YrEl.textContent = formatBRL(fiveYearWaste);
            monthlySaveEl.textContent = `${formatBRL(monthlyWaste)}/mês`;

            // Preenche a trilha do slider conforme posição atual
            const min = Number(revenueSlider.min);
            const max = Number(revenueSlider.max);
            const sliderPct = ((monthlyRevenue - min) / (max - min)) * 100;
            revenueSlider.style.background = `linear-gradient(90deg, var(--gold-primary) ${sliderPct}%, rgba(255, 255, 255, 0.1) ${sliderPct}%)`;

            // Termômetro visual proporcional à perda em 5 anos (teto visual em R$ 450 mil)
            const meterPct = Math.min(100, Math.max(18, Math.round((fiveYearWaste / 450000) * 100)));
            meterFill.style.width = `${meterPct}%`;

            // Atualiza status de risco tributário
            levelBadge.classList.remove('level-moderate', 'level-high', 'level-critical');
            if (fiveYearWaste < 70000) {
                levelBadge.textContent = 'Alerta Moderado';
                levelBadge.classList.add('level-moderate');
            } else if (fiveYearWaste < 180000) {
                levelBadge.textContent = 'Desperdício Alto';
                levelBadge.classList.add('level-high');
            } else {
                levelBadge.textContent = 'Sangria Crítica';
                levelBadge.classList.add('level-critical');
            }

            // Atualiza link do WhatsApp com a simulação feita pelo usuário
            const message =
                `Olá! Usei o Termômetro de Economia no site da WC Contabilidade:\n` +
                `• Perfil: ${currentSegment}\n` +
                `• Faturamento médio: ${formatBRL(monthlyRevenue)}/mês\n` +
                `• Estimativa de impostos pagos a maior em 5 anos: ${formatBRL(fiveYearWaste)}\n\n` +
                `Quero fazer uma análise tributária para estancar esse prejuízo!`;
            whatsappCta.href = `https://wa.me/556391263748?text=${encodeURIComponent(message)}`;
        };

        segmentBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                segmentBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentRate = parseFloat(btn.dataset.rate) || 0.028;
                currentSegment = btn.dataset.label || 'Empresa';
                updateThermometer();
            });
        });

        revenueSlider.addEventListener('input', updateThermometer);
        updateThermometer();
    }

});
