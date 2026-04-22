
(function(){
"use strict";

function normalizar(texto=""){
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const equivalencias = {
  "conexao": ["conector","engate","plug"],
  "pneumatica": ["ar","pneumatico"],
  "parafuso": ["fixador","rosca"],
  "mangueira": ["tubo","linha"]
};

function expandirBusca(termo){
  const palavras = normalizar(termo).split(" ");
  let exp = [...palavras];
  palavras.forEach(p=>{
    if(equivalencias[p]){
      exp.push(...equivalencias[p]);
    }
  });
  return exp.join(" ");
}

function gerarTextoBusca(m){
  return normalizar(
    (m.descricao||"") + " " +
    (m.categoria||"") + " " +
    (m.subcategoria||"") + " " +
    ((m.sinonimos||[]).join(" "))
  );
}

function buscarMaterial(m, termo){
  const t = expandirBusca(termo);
  const texto = gerarTextoBusca(m);
  return t.split(" ").every(p => texto.includes(p));
}

window.APP = window.APP || {};
window.APP.search = {
  buscarMaterial,
  expandirBusca,
  normalizar
};

window.buscarMaterial = buscarMaterial;

})();
