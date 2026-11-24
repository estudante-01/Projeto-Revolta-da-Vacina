/* =====================================================
   PLATAFORMA BASE44 — plataforma.js
   Entrada suave ao rolar, destaque da seção atual,
   botão de topo e pausa do cenário. Sem dependências.
===================================================== */
(function () {
    'use strict';

    var body = document.body;
    var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Entrada suave dos blocos ---------- */
    var itens = Array.prototype.slice.call(document.querySelectorAll('.revelar'));

    function mostrarTodos() {
        itens.forEach(function (el) { el.classList.add('visivel'); });
    }

    if (reduz || !('IntersectionObserver' in window)) {
        mostrarTodos();
    } else {
        var obsRevelar = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (e) {
                if (e.isIntersecting) {
                    e.target.classList.add('visivel');
                    obsRevelar.unobserve(e.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        itens.forEach(function (el, i) {
            // pequeno escalonamento dentro de uma mesma grade
            el.style.transitionDelay = (i % 4) * 70 + 'ms';
            obsRevelar.observe(el);
        });

        // segurança: se algo não aparecer, mostra após 2,5 s
        window.setTimeout(mostrarTodos, 2500);
    }

    /* ---------- Destaque da seção atual no menu ---------- */
    var links = Array.prototype.slice.call(
        document.querySelectorAll('.desktop-nav a, .plat-subnav a')
    );
    var secoes = ['conhecendo', 'recursos', 'no-projeto', 'balanco', 'fontes']
        .map(function (id) { return document.getElementById(id); })
        .filter(Boolean);

    function marcar(id) {
        links.forEach(function (a) {
            if (id && a.getAttribute('href') === '#' + id) {
                a.setAttribute('aria-current', 'true');
            } else {
                a.removeAttribute('aria-current');
            }
        });
    }

    function atualizarSecao() {
        var meio = window.innerHeight * 0.35;
        var atual = null;
        secoes.forEach(function (s) {
            var r = s.getBoundingClientRect();
            if (r.top <= meio && r.bottom > meio) { atual = s.id; }
        });
        marcar(atual);
    }

    /* ---------- Botão de topo ---------- */
    var topo = document.getElementById('btn-topo');

    function atualizarTopo() {
        if (!topo) { return; }
        topo.classList.toggle('mostrar', window.scrollY > 700);
    }

    var agendado = false;
    window.addEventListener('scroll', function () {
        if (agendado) { return; }
        agendado = true;
        window.requestAnimationFrame(function () {
            atualizarSecao();
            atualizarTopo();
            agendado = false;
        });
    }, { passive: true });

    atualizarSecao();
    atualizarTopo();

    // mantém o menu da versão móvel com a seção atual visível
    var subnav = document.querySelector('.plat-subnav');
    if (subnav) {
        new MutationObserver(function () {
            var ativo = subnav.querySelector('[aria-current="true"]');
            if (ativo && ativo.scrollIntoView) {
                var alvo = ativo.offsetLeft - subnav.clientWidth / 2 + ativo.offsetWidth / 2;
                subnav.scrollTo({ left: alvo, behavior: reduz ? 'auto' : 'smooth' });
            }
        }).observe(subnav, { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
    }

    /* ---------- Pausar / retomar o cenário ---------- */
    var btn = document.getElementById('btn-fundo');
    var txt = document.getElementById('btn-fundo-txt');

    if (btn) {
        btn.addEventListener('click', function () {
            var pausado = body.classList.toggle('pausado');
            btn.setAttribute('aria-pressed', pausado ? 'true' : 'false');
            btn.firstElementChild.textContent = pausado ? '▶' : '⏸';
            if (txt) { txt.textContent = pausado ? 'Retomar fundo' : 'Pausar fundo'; }
            btn.setAttribute('aria-label', pausado ? 'Retomar animações do cenário de fundo' : 'Pausar animações do cenário de fundo');
        });
    }
})();
