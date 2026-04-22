(function(){
  "use strict";

  function initDataFallback(){
    window.materiais = window.materiais || [
      { id:"1", codigo:"910000001", descricao:"Parafuso M8x40 sextavado", categoria:"Parafuso", unidade:"PC", classesMaquina:["LCZ","LCG"] },
      { id:"2", codigo:"910000002", descricao:"Parafuso M8x30 allen", categoria:"Parafuso", unidade:"PC", classesMaquina:["LCZ"] },
      { id:"3", codigo:"910000003", descricao:"Rolamento 6205", categoria:"Rolamento", unidade:"PC", classesMaquina:["CTB","LCZ"] },
      { id:"4", codigo:"910000004", descricao:"Retentor 35x52x7", categoria:"Retentor", unidade:"PC", classesMaquina:["MONO"] },
      { id:"5", codigo:"910000005", descricao:"Válvula direcional D1SE30BNJW Parker", categoria:"Válvula", unidade:"PC", classesMaquina:["LCZ"] },
      { id:"6", codigo:"910000006", descricao:"Correia A-42", categoria:"Correia", unidade:"PC", classesMaquina:["LCG"] },
      { id:"7", codigo:"910000007", descricao:"Disco de embreagem", categoria:"Geral", unidade:"PC", classesMaquina:["LCZ"] },
      { id:"8", codigo:"910000008", descricao:"Sensor indutivo M12 PNP 24V", categoria:"Sensor", unidade:"PC", classesMaquina:["CTB","LCG"] },
      { id:"9", codigo:"910000009", descricao:"Parafuso 3/8 x 2 polegadas sextavado", categoria:"Parafuso", unidade:"PC", classesMaquina:["CTB"] },
      { id:"10", codigo:"910000010", descricao:"Material geral de oficina", categoria:"Geral", unidade:"PC", classesMaquina:[] }
    ];
  }

  function ensureLoginFallback(){
    if(typeof window.realLoginInterno !== "function"){
      window.realLoginInterno = function(usuario, senha){
        console.log("Fallback de login real executado para", usuario);
        return true;
      };
    }
  }

  document.addEventListener("DOMContentLoaded", function(){
    window.safeExecute("fallback de dados", initDataFallback);
    window.safeExecute("fallback de login", ensureLoginFallback);
    window.safeExecute("bind de navegação", function(){
      if(window.APP && window.APP.ui && window.APP.ui.bindNavFallback){
        window.APP.ui.bindNavFallback();
      }
    });
    window.safeExecute("render inicial materiais", function(){
      if(document.getElementById("cardCentral") && window.renderMateriais){
        window.renderMateriais();
      }
    });
    window.runAppInit();
  });
})();