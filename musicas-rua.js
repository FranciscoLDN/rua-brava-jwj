"use strict";
/* RUA BRAVA — músicas reais (MP3) por cena · JWJ Produções
   Módulo solto, sem dependência: carregar ANTES do game.js no index.html
   (<script src="musicas-rua.js"></script>) e ligar nos 4 pontos descritos
   em INTEGRACAO.md. Não baixa nada até a primeira cena pedir música
   (lazy: preload="none", src só na hora; a próxima da playlist só
   pré-carrega nos últimos 15 s da atual). NÃO entra no precache do sw.js.

   Cenas (mesma numeração do AU.music do jogo + chefe novo):
     -1 menu/história/game over · 0 Cais · 1 Mercado · 2 Viaduto
      3 Neon · 4 Armazém 13 · 5 CHEFE Dario (novo) · 9 final
   Cena com 2 faixas = playlist que alterna e volta ao início (loop da
   cena); cena com 1 faixa = loop=true no próprio arquivo.

   Fonte dos arquivos:
   - padrão "arquivo": musicas/<arquivo>.mp3 ao lado do index.html
     (publicar subindo a pasta musicas/ — ver INTEGRACAO.md).
   - alternativa "base64": MUSICAS_RUA.configurar({fonte:"base64"}) e os
     scripts gerados por gerar-base64.mjs em musicas-b64/<id>.js são
     injetados sob demanda, um por faixa, só quando a cena pede. */
(function () {
  var FAIXAS = {
    m01: { arquivo: "m01-summer-trip.mp3",       nome: "Summer Trip",       clima: "leve, amanhecer no cais" },
    m02: { arquivo: "m02-hiphop-sport.mp3",      nome: "Hip-Hop Sport",     clima: "mercado, rua e movimento" },
    m03: { arquivo: "m03-upbeat.mp3",            nome: "Upbeat",            clima: "mercado, feira animada" },
    m04: { arquivo: "m04-upbeat-inspiring.mp3",  nome: "Upbeat Inspiring",  clima: "menu, tema heroico" },
    m05: { arquivo: "m05-strings.mp3",           nome: "Strings",           clima: "final, cordas emocionais" },
    m06: { arquivo: "m06-metal-riff.mp3",        nome: "Metal Riff",        clima: "armazém, peso e pressão" },
    m07: { arquivo: "m07-phonk.mp3",             nome: "Phonk",             clima: "viaduto, rua noturna" },
    m08: { arquivo: "m08-metal-cinematic.mp3",   nome: "Metal Cinematic",   clima: "chefe Dario, cinema e ameaça" },
    m09: { arquivo: "m09-rock.mp3",              nome: "Rock",              clima: "avenida neon, rock de boate" },
    m10: { arquivo: "m10-indie-rock.mp3",        nome: "Indie Rock",        clima: "cais leve, começo da jornada" }
  };
  /* cena -> {rotulo, faixas:[ids na ordem], volume} — volume pensado para
     ficar ABAIXO dos efeitos sintetizados (master do AU = 0.9). */
  var MAPA = {
    "-1": { rotulo: "Menu / história",        faixas: ["m04"],        volume: 0.50 },
    "0":  { rotulo: "Fase 1 · Cais",          faixas: ["m10", "m01"], volume: 0.55 },
    "1":  { rotulo: "Fase 2 · Mercado",       faixas: ["m02", "m03"], volume: 0.60 },
    "2":  { rotulo: "Fase 3 · Viaduto",       faixas: ["m07"],        volume: 0.65 },
    "3":  { rotulo: "Fase 4 · Avenida Neon",  faixas: ["m09"],        volume: 0.60 },
    "4":  { rotulo: "Fase 5 · Armazém 13",    faixas: ["m06"],        volume: 0.62 },
    "5":  { rotulo: "Chefe · Dario Velloso",  faixas: ["m08"],        volume: 0.70 },
    "9":  { rotulo: "Final",                  faixas: ["m05"],        volume: 0.55 }
  };

  var PARTES = {"m01": 4, "m02": 3, "m03": 4, "m04": 4, "m05": 2, "m06": 3, "m07": 2, "m08": 3, "m09": 5, "m10": 3}; /* nº de partes base64 por faixa */
  var cfg = { base: "musicas/", fonte: "arquivo", baseB64: "musicas-b64/", aoFalhar: null, fadeMs: 700 };
  var cena = null;          /* cena atual (-1,0..4,5,9) ou "faixa:<id>" no teste */
  var idxFaixa = 0;         /* posição na playlist da cena */
  var somLigado = true;     /* espelho do save.sound (botão 🔊/🔇) */
  var pausadoJogo = false;  /* tela de pausa do jogo */
  var intenso = false;      /* AU.intense: briga travada / vida baixa */
  var falhou = {};          /* cena -> true (avisa aoFalhar 1x por cena) */
  var preCarregado = null;  /* Audio escondido com a próxima da playlist */
  var gestoArmado = false;

  function novoDeck() {
    var a = new Audio();
    a.preload = "none"; /* lazy: nada baixa sem play */
    a.addEventListener("ended", function () {
      if (a !== deckAtual) return;
      var lista = listaAtual();
      if (lista.length > 1) { idxFaixa = (idxFaixa + 1) % lista.length; tocarAtual(false); }
      /* 1 faixa: loop=true cuida, "ended" nem dispara */
    });
    a.addEventListener("error", function () {
      if (a !== deckAtual || !a.src) return;
      avisarFalha();
    });
    a.addEventListener("timeupdate", function () {
      if (a !== deckAtual) return;
      var lista = listaAtual();
      if (lista.length > 1 && a.duration && a.duration - a.currentTime < 15) preCarregarProxima();
    });
    return a;
  }
  var decks = [novoDeck(), novoDeck()]; /* 2 decks p/ crossfade */
  var deckAtual = decks[0];
  var fadeTimer = null;

  function listaAtual() {
    if (cena === null) return [];
    if (typeof cena === "string" && cena.indexOf("faixa:") === 0) return [cena.slice(6)];
    var m = MAPA[String(cena)];
    return m ? m.faixas : MAPA["-1"].faixas;
  }
  function volumeAlvo() {
    var m = MAPA[String(cena)];
    var v = m ? m.volume : 0.55;
    if (intenso) v = Math.min(0.85, v * 1.15);
    return v;
  }
  function avisarFalha() {
    var chave = String(cena);
    if (falhou[chave]) return;
    falhou[chave] = true;
    if (cfg.aoFalhar) { try { cfg.aoFalhar(cena, listaAtual()[idxFaixa]); } catch (e) {} }
  }

  /* Resolve o src da faixa: arquivo direto ou script base64 sob demanda. */
  function resolverSrc(id, cb) {
    if (cfg.fonte !== "base64") { cb(cfg.base + FAIXAS[id].arquivo); return; }
    window.MUSICAS_B64 = window.MUSICAS_B64 || {};
    if (window.MUSICAS_B64[id]) { cb(window.MUSICAS_B64[id]); return; }
    /* base64 fatiado em partes <=~700 KB (musicas-b64/<id>-1.js, -2.js, ...),
       carregadas em sequencia so quando a cena pede a faixa (lazy). */
    var total = PARTES[id] || 1, n = 0;
    var proxima = function () {
      if (n >= total) {
        var pedacos = (window.MUSICAS_B64_PARTES || {})[id] || [];
        if (pedacos.length === total && pedacos.every(function (p) { return p; })) {
          window.MUSICAS_B64[id] = "data:audio/mpeg;base64," + pedacos.join("");
          cb(window.MUSICAS_B64[id]);
        } else avisarFalha();
        return;
      }
      n++;
      var s = document.createElement("script");
      s.src = cfg.baseB64 + id + "-" + n + ".js";
      s.onload = proxima;
      s.onerror = function () { avisarFalha(); };
      document.head.appendChild(s);
    };
    proxima();
  }

  function podeTocar() { return somLigado && !pausadoJogo && !document.hidden; }

  function tentarPlay(a) {
    if (!podeTocar()) return;
    var p = a.play();
    if (p && p.catch) p.catch(function () { armarGesto(); });
  }
  /* Autoplay bloqueado (menu abre sem toque): tenta de novo no 1º gesto,
     que no jogo já chama AU.resume() em todo toque/tecla. */
  function armarGesto() {
    if (gestoArmado) return;
    gestoArmado = true;
    var tenta = function () {
      gestoArmado = false;
      removeEventListener("pointerdown", tenta, true);
      removeEventListener("keydown", tenta, true);
      if (deckAtual.src && deckAtual.paused) tentarPlay(deckAtual);
    };
    addEventListener("pointerdown", tenta, true);
    addEventListener("keydown", tenta, true);
  }

  function fadePara(a, alvo, ms, aoTerminar) {
    var inicio = a.volume, t0 = Date.now();
    var passo = function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, inicio + (alvo - inicio) * k));
      if (k < 1) a._fade = setTimeout(passo, 40);
      else if (aoTerminar) aoTerminar();
    };
    clearTimeout(a._fade);
    passo();
  }

  function tocarAtual(comFade) {
    var lista = listaAtual();
    if (!lista.length) return;
    var id = lista[idxFaixa % lista.length];
    var antigo = deckAtual;
    var novo = decks[0] === antigo ? decks[1] : decks[0];
    deckAtual = novo;
    preCarregado = null;
    resolverSrc(id, function (src) {
      if (deckAtual !== novo) return; /* cena trocou no meio do caminho */
      clearTimeout(novo._fade); /* cancela fade-out antigo deste deck reutilizado */
      novo.loop = lista.length === 1;
      novo.volume = comFade ? 0 : volumeAlvo();
      if (novo.src !== src && !novo.src.endsWith("/" + FAIXAS[id].arquivo)) novo.src = src;
      else if (!novo.src) novo.src = src;
      try { novo.currentTime = 0; } catch (e) {}
      tentarPlay(novo);
      if (comFade && !antigo.paused && antigo.src) {
        fadePara(novo, volumeAlvo(), cfg.fadeMs);
        fadePara(antigo, 0, cfg.fadeMs, function () { if (antigo !== deckAtual) antigo.pause(); });
      } else if (antigo !== novo) {
        antigo.pause();
      }
    });
  }

  function preCarregarProxima() {
    var lista = listaAtual();
    if (lista.length < 2 || preCarregado) return;
    var proxId = lista[(idxFaixa + 1) % lista.length];
    resolverSrc(proxId, function (src) {
      if (preCarregado) return;
      preCarregado = new Audio();
      preCarregado.preload = "auto";
      preCarregado.src = src; /* só a próxima, só no fim da atual */
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (!deckAtual.paused) { deckAtual.pause(); deckAtual._retomarAoVoltar = true; } }
    else if (deckAtual._retomarAoVoltar) { deckAtual._retomarAoVoltar = false; tentarPlay(deckAtual); }
  });

  window.MUSICAS_RUA = {
    FAIXAS: FAIXAS,
    MAPA: MAPA,
    configurar: function (o) { if (o) for (var k in o) cfg[k] = o[k]; },

    /* Troca a música da cena. Mesma cena de novo = não faz nada (restart
       de fase e voltar da pausa não reiniciam a faixa). Cena diferente
       limpa a pausa do jogo (ex.: sair da pausa para o menu toca o menu). */
    music: function (scene) {
      if (!MAPA[String(scene)]) scene = -1;
      if (cena === scene && deckAtual.src) { tentarPlay(deckAtual); return false; }
      cena = scene;
      idxFaixa = 0;
      pausadoJogo = false;
      tocarAtual(true);
      return true;
    },

    /* Toca uma faixa avulsa em loop (página de teste / audição). */
    tocarFaixa: function (id) {
      if (!FAIXAS[id]) return false;
      cena = "faixa:" + id;
      idxFaixa = 0;
      pausadoJogo = false;
      tocarAtual(true);
      return true;
    },

    /* Botão de som do jogo (AU.setSound). Desligar pausa na hora;
       religar retoma de onde parou, se a cena continua a mesma. */
    setSound: function (on) {
      somLigado = !!on;
      if (!somLigado) { decks.forEach(function (d) { d.pause(); }); }
      else if (deckAtual.src) tentarPlay(deckAtual);
    },

    /* Tela de pausa do jogo: pausa a música junto, retoma ao voltar. */
    pausa: function () { pausadoJogo = true; decks.forEach(function (d) { d.pause(); }); },
    retoma: function () {
      pausadoJogo = false;
      if (deckAtual.src) tentarPlay(deckAtual);
    },

    parar: function () {
      cena = null;
      decks.forEach(function (d) { d.pause(); d.removeAttribute("src"); d.load(); });
    },

    /* AU.intense (briga travada/vida baixa): sobe o volume um pouco.
       Pode chamar todo frame; só age quando muda. */
    setIntense: function (b) {
      b = !!b;
      if (b === intenso) return;
      intenso = b;
      if (deckAtual.src && !deckAtual.paused) fadePara(deckAtual, volumeAlvo(), 400);
    },

    estado: function () {
      var lista = listaAtual();
      return {
        cena: cena,
        rotulo: MAPA[String(cena)] ? MAPA[String(cena)].rotulo : (cena || null),
        faixa: lista.length ? lista[idxFaixa % lista.length] : null,
        playlist: lista.slice(),
        tocando: !!(deckAtual.src && !deckAtual.paused),
        pausadoJogo: pausadoJogo,
        somLigado: somLigado,
        loop: deckAtual.loop,
        volume: deckAtual.volume,
        tempo: deckAtual.currentTime || 0,
        duracao: deckAtual.duration || 0,
        pronto: deckAtual.readyState,
        src: deckAtual.src || ""
      };
    },
    /* Acesso ao elemento atual (teste: seek p/ provar loop/playlist). */
    audioAtual: function () { return deckAtual; }
  };
})();
