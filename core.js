(function(){
  "use strict";

  window.APP = window.APP || {
    state: {},
    services: {},
    ui: {},
    modules: {},
    initQueue: [],
    ready: false,
    diagnostics: []
  };

  window.logDiagnostic = function(tipo, detalhe){
    try{
      window.APP.diagnostics.push({
        tipo: tipo,
        detalhe: String(detalhe || ""),
        at: new Date().toISOString()
      });
      console[tipo === "error" ? "error" : "log"]("[DIAG]", tipo, detalhe);
    }catch(e){}
  };

  window.safeExecute = function(nome, fn){
    try{
      return fn();
    }catch(e){
      window.logDiagnostic("error", nome + " :: " + (e && e.message ? e.message : e));
      var box = document.getElementById("erro-app");
      if(box){
        box.style.display = "block";
        box.textContent = "Erro em " + nome + ". O sistema entrou em modo protegido.";
      }
      return null;
    }
  };

  window.registerGlobalFunction = function(nome, fn){
    try{
      if(typeof window[nome] === "undefined"){
        window[nome] = fn;
        return true;
      }
      if(window[nome] !== fn){
        window.logDiagnostic("warn", "Função global já existia: " + nome);
      }
      return false;
    }catch(e){
      window.logDiagnostic("error", "Falha ao registrar função global: " + nome);
      return false;
    }
  };

  window.runAppInit = function(){
    (window.APP.initQueue || []).forEach(function(item){
      window.safeExecute(item.nome, item.fn);
    });
    window.APP.ready = true;
  };

  window.addEventListener("error", function(e){
    window.logDiagnostic("error", e && e.message ? e.message : "erro global");
    var box = document.getElementById("erro-app");
    if(box){
      box.style.display = "block";
      box.textContent = "Erro ao carregar parte do sistema. Recarregue a página.";
    }
  });

  window.addEventListener("unhandledrejection", function(){
    window.logDiagnostic("error", "Promise rejeitada sem tratamento");
    var box = document.getElementById("erro-app");
    if(box){
      box.style.display = "block";
      box.textContent = "Erro assíncrono detectado. O sistema entrou em modo protegido.";
    }
  });
})();