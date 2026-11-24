/* =====================================================
   O LIVRO DA REVOLTA DA VACINA — historia.js
   Livro digital interativo (sem dependências).
   Cada <section.spread> do HTML vira um par de páginas
   (desktop) ou duas páginas sequenciais (celular).
===================================================== */
(function () {
    'use strict';

    var fonte = document.getElementById('fonte');
    var livro = document.getElementById('livro');
    if (!fonte || !livro) { return; }

    var spreadEl = document.getElementById('livro-spread');
    var slotEsq = document.getElementById('slot-esq');
    var slotDir = document.getElementById('slot-dir');
    var tituloEl = document.getElementById('livro-titulo');
    var barraEl = document.getElementById('progresso-barra');
    var progressoEl = document.getElementById('progresso');
    var progTexto = document.getElementById('progresso-texto');
    var btnPrev = document.getElementById('btn-prev');
    var btnNext = document.getElementById('btn-next');
    var btnInicio = document.getElementById('btn-inicio');
    var btnSumario = document.getElementById('btn-sumario');
    var painel = document.getElementById('painel-sumario');
    var listaSumario = document.getElementById('lista-sumario');
    var dobra = document.getElementById('dobra');
    var anuncio = document.getElementById('anuncio');

    var mqSingle = window.matchMedia('(max-width: 900px)');
    var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---------- 1. Coleta das páginas ---------- */

    var spreads = Array.prototype.slice.call(fonte.querySelectorAll('.spread'));
    var pages = [];          // { el, spread }
    var capPrimeira = {};    // id do capítulo -> índice da primeira página
    var capRotulos = [];     // para o painel de sumário

    spreads.forEach(function (s, si) {
        var cap = s.getAttribute('data-cap');
        var filhos = Array.prototype.slice.call(s.children).filter(function (c) {
            return c.classList.contains('pagina');
        });
        filhos.forEach(function (p) {
            pages.push({ el: p, spread: si });
        });
        if (cap && capPrimeira[cap] === undefined) {
            capPrimeira[cap] = pages.length - filhos.length;
        }
    });

    // garante número par de páginas (livro sempre tem pares)
    var total = pages.length;
    if (total % 2 !== 0) { total -= 1; }

    // rodapés com número de página (nas páginas de origem)
    pages.forEach(function (pg, i) {
        var cap = spreads[pg.spread].getAttribute('data-titulo') || '';
        var rod = document.createElement('div');
        rod.className = 'pg-rodape';
        rod.setAttribute('aria-hidden', 'true');
        var a = document.createElement('span');
        a.textContent = cap.split('—')[0].trim();
        var b = document.createElement('span');
        b.className = 'pg-num';
        b.textContent = String(i + 1);
        rod.appendChild(a);
        rod.appendChild(b);

        // o texto rola dentro de .pg-corpo; o rodapé fica sempre visível
        var corpo = document.createElement('div');
        corpo.className = 'pg-corpo';
        while (pg.el.firstChild) { corpo.appendChild(pg.el.firstChild); }
        pg.el.appendChild(corpo);
        pg.el.appendChild(rod);
    });

    // números de página no sumário
    Array.prototype.forEach.call(fonte.querySelectorAll('[data-pg-de]'), function (el) {
        var k = el.getAttribute('data-pg-de');
        if (capPrimeira[k] !== undefined) {
            el.textContent = 'p. ' + (capPrimeira[k] + 1);
        }
    });

    // painel de sumário (menu suspenso)
    var itens = [
        ['cap1', 'I', 'Uma cidade em transformação'],
        ['cap2', 'II', 'O medo das epidemias'],
        ['cap3', 'III', 'A vacinação obrigatória'],
        ['cap4', 'IV', 'A cidade se revolta'],
        ['cap5', 'V', 'Repressão e consequências'],
        ['cap6', 'VI', 'O que a história nos ensina?'],
        ['fontes', '✦', 'Fontes e referências'],
        ['fim', '✦', 'Encerramento']
    ];
    itens.forEach(function (it) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-ir', it[0]);
        b.innerHTML = '<span class="sum-num"></span><span class="sum-tit"></span><span class="sum-pg"></span>';
        b.children[0].textContent = it[1];
        b.children[1].textContent = it[2];
        b.children[2].textContent = 'p. ' + (capPrimeira[it[0]] + 1);
        li.appendChild(b);
        listaSumario.appendChild(li);
        capRotulos.push({ id: it[0], btn: b });
    });

    /* ---------- 2. Estado ---------- */

    var idx = 0;            // índice da página atual (desktop: página esquerda)
    var animando = false;
    var finalizarAnim = null;

    function unica() { return mqSingle.matches; }
    function esquerda(i) { return unica() ? i : i - (i % 2); }
    function passo() { return unica() ? 1 : 2; }
    function ultimo() { return unica() ? total - 1 : total - 2; }
    function clamp(i) { return Math.max(0, Math.min(i, ultimo())); }

    function clonar(i) {
        var c = pages[i].el.cloneNode(true);
        c.removeAttribute('hidden');
        return c;
    }

    function preencher(slot, i) {
        slot.innerHTML = '';
        if (i >= 0 && i < total) { slot.appendChild(clonar(i)); }
    }

    /* ---------- 3. Renderização ---------- */

    function desenhar() {
        if (unica()) {
            livro.classList.add('unica');
            preencher(slotEsq, -1);
            preencher(slotDir, idx);
        } else {
            livro.classList.remove('unica');
            preencher(slotEsq, idx);
            preencher(slotDir, idx + 1);
        }
    }

    function atualizarUI() {
        var visiveis = unica() ? [idx] : [idx, idx + 1];
        var ultimaVisivel = visiveis[visiveis.length - 1];
        var pg = pages[idx];
        var titulo = spreads[pg.spread].getAttribute('data-titulo') || '';
        var capId = spreads[pg.spread].getAttribute('data-cap');

        tituloEl.textContent = titulo;

        var pct = Math.round(((ultimaVisivel + 1) / total) * 100);
        barraEl.style.width = pct + '%';
        progressoEl.setAttribute('aria-valuenow', String(pct));
        progressoEl.setAttribute('aria-valuetext', 'Página ' + (ultimaVisivel + 1) + ' de ' + total);
        progTexto.textContent = unica()
            ? 'Página ' + (idx + 1) + ' de ' + total
            : 'Páginas ' + (idx + 1) + '–' + (idx + 2) + ' de ' + total;

        btnPrev.disabled = idx <= 0;
        btnNext.disabled = idx >= ultimo();
        btnInicio.disabled = idx === 0;
        dobra.classList.toggle('some', idx >= ultimo() || unica());

        capRotulos.forEach(function (c) {
            if (c.id === capId) { c.btn.setAttribute('aria-current', 'true'); }
            else { c.btn.removeAttribute('aria-current'); }
        });

        anuncio.textContent = titulo + '. ' + progTexto.textContent + '.';

        try {
            history.replaceState(null, '', '#p' + (idx + 1));
        } catch (e) { /* ambientes sem history API: ignora */ }
    }

    /* ---------- 4. Navegação ---------- */

    function concluirAnimacao() {
        if (finalizarAnim) { finalizarAnim(); }
    }

    function virar(novo, dir) {
        // virada de página 3D (somente desktop, passo de 1 par)
        animando = true;
        var antigo = idx;
        idx = novo;

        var folha = document.createElement('div');
        folha.className = 'folha ' + (dir > 0 ? 'avancar' : 'voltar');
        folha.setAttribute('aria-hidden', 'true');
        var frente = document.createElement('div');
        frente.className = 'face frente';
        var verso = document.createElement('div');
        verso.className = 'face verso';

        if (dir > 0) {
            frente.appendChild(clonar(antigo + 1));
            verso.appendChild(clonar(novo));
            preencher(slotDir, novo + 1);       // por baixo da folha
        } else {
            frente.appendChild(clonar(antigo));
            verso.appendChild(clonar(novo + 1));
            preencher(slotEsq, novo);           // por baixo da folha
        }
        folha.appendChild(frente);
        folha.appendChild(verso);
        spreadEl.appendChild(folha);

        atualizarUI();

        var feito = false;
        function fim() {
            if (feito) { return; }
            feito = true;
            if (dir > 0) { preencher(slotEsq, novo); }
            else { preencher(slotDir, novo + 1); }
            if (folha.parentNode) { folha.parentNode.removeChild(folha); }
            animando = false;
            finalizarAnim = null;
        }
        finalizarAnim = fim;

        // força o navegador a registrar o estado inicial antes de animar
        void folha.offsetWidth;
        folha.classList.add('virando');

        folha.addEventListener('transitionend', function (e) {
            if (e.target === folha && e.propertyName === 'transform') { fim(); }
        });
        window.setTimeout(fim, 1000);
    }

    function trocar(novo) {
        // transição suave (usada em saltos entre capítulos e sem animação 3D)
        idx = novo;
        desenhar();
        atualizarUI();
        if (!mqReduce.matches) {
            spreadEl.classList.remove('troca');
            void spreadEl.offsetWidth;
            spreadEl.classList.add('troca');
        }
    }

    function ir(alvo, forcarFade) {
        concluirAnimacao();
        var novo = clamp(esquerda(alvo));
        if (novo === idx) { return; }

        var vizinha = Math.abs(novo - idx) === 2 && !unica();
        if (vizinha && !forcarFade && !mqReduce.matches) {
            virar(novo, novo > idx ? 1 : -1);
        } else {
            trocar(novo);
        }
        devolverFoco();
    }

    function devolverFoco() {
        var ativo = document.activeElement;
        // se o botão clicado estava dentro de uma página (que foi redesenhada), recoloca o foco no livro
        if (!ativo || ativo === document.body || ativo.disabled || spreadEl.contains(ativo)) {
            try { spreadEl.focus({ preventScroll: true }); } catch (e) { spreadEl.focus(); }
        }
    }

    function proxima() { ir(idx + passo(), false); }
    function anterior() { ir(idx - passo(), false); }

    function irParaCapitulo(id) {
        if (id === 'sumario') { ir(unica() ? 1 : 0, true); return; }   // página do sumário
        if (id === 'inicio') { ir(0, true); return; }
        if (capPrimeira[id] !== undefined) { ir(capPrimeira[id], true); }
    }

    /* ---------- 5. Eventos ---------- */

    btnNext.addEventListener('click', proxima);
    btnPrev.addEventListener('click', anterior);
    btnInicio.addEventListener('click', function () { ir(0, true); fecharPainel(); });
    dobra.addEventListener('click', proxima);

    // botões data-ir (sumário, painel e encerramento) — delegação, pois as páginas são clonadas
    livro.addEventListener('click', function (e) {
        var alvo = e.target.closest ? e.target.closest('[data-ir]') : null;
        if (!alvo || !livro.contains(alvo)) { return; }
        var id = alvo.getAttribute('data-ir');
        fecharPainel();
        irParaCapitulo(id);
    });

    function abrirPainel() {
        painel.hidden = false;
        btnSumario.setAttribute('aria-expanded', 'true');
        var atual = painel.querySelector('[aria-current="true"]') || painel.querySelector('button');
        if (atual) { atual.focus(); }
    }

    function fecharPainel(devolver) {
        if (painel.hidden) { return; }
        painel.hidden = true;
        btnSumario.setAttribute('aria-expanded', 'false');
        if (devolver) { btnSumario.focus(); }
    }

    btnSumario.addEventListener('click', function () {
        if (painel.hidden) { abrirPainel(); } else { fecharPainel(true); }
    });

    document.addEventListener('click', function (e) {
        if (!painel.hidden && !painel.contains(e.target) && e.target !== btnSumario && !btnSumario.contains(e.target)) {
            fecharPainel();
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey) { return; }
        var t = e.target;
        var tag = t && t.tagName ? t.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') { return; }

        if (!painel.hidden && e.key !== 'Escape' && !/^[1-6]$/.test(e.key)) { return; }

        switch (e.key) {
            case 'ArrowRight':
                e.preventDefault(); proxima(); break;
            case 'ArrowLeft':
                e.preventDefault(); anterior(); break;
            case 'Home':
                if (tag === 'button' || tag === 'a') { return; }
                e.preventDefault(); ir(0, true); break;
            case 'End':
                if (tag === 'button' || tag === 'a') { return; }
                e.preventDefault(); ir(ultimo(), true); break;
            case 'Escape':
                fecharPainel(true); break;
            default:
                if (/^[1-6]$/.test(e.key)) {
                    e.preventDefault();
                    irParaCapitulo('cap' + e.key);
                }
        }
    });

    // gesto de deslizar (toque)
    var toque = null;
    spreadEl.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) { toque = null; return; }
        toque = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });

    spreadEl.addEventListener('touchend', function (e) {
        if (!toque) { return; }
        var t = e.changedTouches[0];
        var dx = t.clientX - toque.x;
        var dy = t.clientY - toque.y;
        toque = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
            if (dx < 0) { proxima(); } else { anterior(); }
        }
    }, { passive: true });

    // mudança de tamanho de tela (muda entre 1 e 2 páginas)
    function aoMudarTela() {
        concluirAnimacao();
        idx = clamp(esquerda(idx));
        desenhar();
        atualizarUI();
    }
    if (mqSingle.addEventListener) { mqSingle.addEventListener('change', aoMudarTela); }
    else if (mqSingle.addListener) { mqSingle.addListener(aoMudarTela); }

    // links diretos (#p5, #cap3, #fontes, #fim)
    function lerHash() {
        var h = window.location.hash || '';
        var m;
        if ((m = /^#p(\d+)$/.exec(h))) {
            return clamp(esquerda(parseInt(m[1], 10) - 1));
        }
        if ((m = /^#(cap[1-6]|fontes|fim)$/.exec(h)) && capPrimeira[m[1]] !== undefined) {
            return clamp(esquerda(capPrimeira[m[1]]));
        }
        return null;
    }

    window.addEventListener('hashchange', function () {
        var alvo = lerHash();
        if (alvo !== null && alvo !== idx) { concluirAnimacao(); trocar(alvo); }
    });

    livro.addEventListener('animationend', function (e) {
        if (e.target === livro) { livro.classList.remove('abrindo'); }
    });

    /* ---------- 6. Início ---------- */

    var inicial = lerHash();
    idx = inicial === null ? 0 : inicial;
    desenhar();
    atualizarUI();
})();
