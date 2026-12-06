// ==============================
// Script compartilhado por todas as páginas
// ==============================
document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.navBar');
    const menu = document.querySelector('.nav-links');
    const burguer = document.querySelector('.burguer');

    // ---------- Menu mobile ----------
    const fecharMenu = () => {
        menu?.classList.remove('ativo');
        burguer?.setAttribute('aria-expanded', 'false');
        if (burguer) burguer.innerHTML = '<i class="fa-solid fa-bars"></i>';
    };

    burguer?.addEventListener('click', () => {
        const aberto = menu.classList.toggle('ativo');
        burguer.setAttribute('aria-expanded', String(aberto));
        burguer.innerHTML = aberto ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
    });

    menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', fecharMenu));

    // ---------- Navbar com fundo ao rolar ----------
    const atualizarNav = () => nav?.classList.toggle('scrolled', window.scrollY > 20);
    atualizarNav();
    window.addEventListener('scroll', atualizarNav, { passive: true });

    // ---------- Link ativo conforme a seção visível ----------
    const linksAncora = [...document.querySelectorAll('.nav-links a[href^="#"]:not(.nav-cta)')];
    const secoes = linksAncora
        .map(a => document.querySelector(a.getAttribute('href')))
        .filter(Boolean);

    if (secoes.length) {
        const obsSecao = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                linksAncora.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        secoes.forEach(s => obsSecao.observe(s));
    }

    // ---------- Animação de entrada ----------
    const revelar = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        revelar.forEach(el => obs.observe(el));
    } else {
        revelar.forEach(el => el.classList.add('visible'));
    }

    // ---------- Texto digitando (hero) ----------
    const typed = document.getElementById('typed');
    if (typed) {
        const palavras = JSON.parse(typed.dataset.words || '[]');
        const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (palavras.length && !reduzido) {
            let p = 0, c = palavras[0].length, apagando = true;
            const tick = () => {
                const palavra = palavras[p];
                c += apagando ? -1 : 1;
                typed.textContent = palavra.slice(0, c);
                let espera = apagando ? 45 : 90;
                if (!apagando && c === palavra.length) { apagando = true; espera = 1800; }
                else if (apagando && c === 0) { apagando = false; p = (p + 1) % palavras.length; espera = 300; }
                setTimeout(tick, espera);
            };
            setTimeout(tick, 2200);
        }
    }

    // ---------- Filtro de projetos ----------
    const filtros = document.querySelectorAll('.filter-btn');
    filtros.forEach(btn => btn.addEventListener('click', () => {
        filtros.forEach(b => b.classList.toggle('active', b === btn));
        const f = btn.dataset.filter;
        document.querySelectorAll('.project-card').forEach(card => {
            const mostrar = f === 'all' || card.dataset.cat.split(' ').includes(f);
            card.classList.toggle('hidden', !mostrar);
            if (mostrar) card.classList.add('visible');
        });
        indexarPilha();
    }));

    // ---------- Projetos entram (e saem) voando conforme a rolagem ----------
    // As posições da grade ficam em cache: durante a rolagem o JS só escreve
    // transform/opacity (nada de ler layout), e cada card persegue o alvo com
    // suavização, para não andar aos trancos com a rodinha do mouse.
    const pilha = document.querySelector('.projects-grid');
    let voadores = [];
    let rodando = false;

    function indexarPilha() {
        if (!pilha) return;
        pilha.querySelectorAll('.project-card').forEach(c => {
            c.style.removeProperty('transform');
            c.style.removeProperty('opacity');
        });
        const cards = [...pilha.querySelectorAll('.project-card:not(.project-wide):not(.hidden)')];
        const colunas = getComputedStyle(pilha).gridTemplateColumns.split(' ').length;
        const largura = pilha.clientWidth / colunas;
        const topoGrade = pilha.getBoundingClientRect().top + scrollY;
        const anteriores = new Map(voadores.map(v => [v.card, v.atual]));

        voadores = cards.map((card, n) => {
            const coluna = Math.min(colunas - 1, Math.round(card.offsetLeft / largura));
            let lado = 0; // 0 = vem de baixo
            if (colunas === 1) lado = n % 2 ? 1 : -1;
            else if (coluna === 0) lado = -1;
            else if (coluna === colunas - 1) lado = 1;
            card.classList.add('voa');
            return {
                card, lado,
                ordem: colunas === 1 ? 0 : coluna,
                topo: topoGrade + card.offsetTop,
                atual: anteriores.get(card) ?? 0
            };
        });
        animarPilha();
    }

    function alvo(v) {
        const vh = innerHeight;
        const topoNaTela = v.topo - scrollY;
        // começa quando o card aparece embaixo e encaixa perto do meio da tela;
        // cada coluna começa um pouco depois: um card de cada vez
        const p = (vh * 0.98 - topoNaTela - v.ordem * vh * 0.12) / (vh * 0.42);
        return Math.min(Math.max(p, 0), 1);
    }

    function quadro() {
        const vw = document.documentElement.clientWidth;
        const vh = innerHeight;
        let mexendo = false;

        voadores.forEach(v => {
            const meta = alvo(v);
            const dif = meta - v.atual;
            v.atual = Math.abs(dif) < 0.002 ? meta : v.atual + dif * 0.1;
            if (v.atual !== meta) mexendo = true;

            const e = 1 - Math.pow(1 - v.atual, 3); // desacelera ao encaixar
            const f = 1 - e;
            if (f === 0) {
                v.card.style.transform = 'none';
                v.card.style.opacity = '1';
                return;
            }
            const dx = v.lado * vw * 0.75 * f;
            const dy = (v.lado ? vh * 0.2 : vh * 0.45) * f;
            const rot = (v.lado ? v.lado * 22 : 6) * f;
            v.card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
            v.card.style.opacity = Math.min(1, e * 1.6).toFixed(3);
        });

        rodando = mexendo;
        if (mexendo) requestAnimationFrame(quadro);
    }

    function animarPilha() {
        if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
    }

    window.addEventListener('scroll', animarPilha, { passive: true });
    let redimensionando;
    window.addEventListener('resize', () => {
        clearTimeout(redimensionando);
        redimensionando = setTimeout(indexarPilha, 150);
    });
    window.addEventListener('load', indexarPilha); // imagens podem mudar alturas
    indexarPilha();

    // ---------- Ano atual no rodapé ----------
    document.querySelectorAll('.year').forEach(el => el.textContent = new Date().getFullYear());
});
