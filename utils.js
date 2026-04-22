
(function(){
  "use strict";

  function esc(s){
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeTerm(s){
    return String(s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .trim();
  }

  function normalizarTexto(valor=""){
    return String(valor || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .trim();
  }

  function materialNumero(v){
    if(v === undefined || v === null || v === "") return null;
    const m = String(v).replace(",", ".").match(/-?\d+(\.\d+)?/);
    return m ? Number(m[0]) : null;
  }

  function normalizarCodigoMaterial(codigo){
    let c = String(codigo || "").replace(/\D/g, "");
    if(c.length === 8) c = "9" + c;
    if(c.length !== 9 || !c.startsWith("9")){
      throw new Error("Código inválido. O material deve ter 9 dígitos e iniciar com 9.");
    }
    return c;
  }

  function gerarFamiliaBusca(descricao="", categoria=""){
    const d = normalizarTexto(`${descricao} ${categoria}`);
    if(d.includes("PARAF")) return "Parafusos";
    if(d.includes("PORCA")) return "Porcas";
    if(d.includes("ARRUELA")) return "Arruelas";
    if(d.includes("ROL")) return "Rolamentos";
    if(d.includes("RETENTOR")) return "Retentores";
    if(d.includes("ORING") || d.includes("O-RING")) return "O-rings";
    if(d.includes("CORREIA")) return "Correias";
    if(d.includes("POLIA")) return "Polias";
    if(d.includes("VALV")) return "Válvulas";
    if(d.includes("SENSOR")) return "Sensores";
    if(d.includes("RELE") || d.includes("RELÉ")) return "Relés";
    if(d.includes("RESIST")) return "Resistências";
    return String(categoria || "Geral");
  }

  window.APP = window.APP || {};
  window.APP.utils = {
    esc,
    normalizeTerm,
    normalizarTexto,
    materialNumero,
    normalizarCodigoMaterial,
    gerarFamiliaBusca
  };

  // legacy globals
  window.esc = esc;
  window.normalizeTerm = normalizeTerm;
  window.normalizarTexto = normalizarTexto;
  window.materialNumero = materialNumero;
  window.normalizarCodigoMaterial = normalizarCodigoMaterial;
  window.gerarFamiliaBusca = gerarFamiliaBusca;
})();
