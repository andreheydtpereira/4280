(function(){
  "use strict";
  function q(id){ return document.getElementById(id); }

  function getSelectedCategoria(prefix){
    return q(prefix + "Categoria")?.value || "TODOS";
  }

  function getTechFilters(prefix){
    return {
      tipo: q(prefix + "Tipo")?.value || "",
      sistema: q(prefix + "Sistema")?.value || "",
      modelo: q(prefix + "Modelo")?.value || "",
      rosca: q(prefix + "Rosca")?.value || "",
      saida: q(prefix + "Saida")?.value || "",
      diametro: q(prefix + "Diametro")?.value || "",
      comprimento: q(prefix + "Comprimento")?.value || "",
      diametroInterno: q(prefix + "DiametroInterno")?.value || "",
      diametroExterno: q(prefix + "DiametroExterno")?.value || "",
      largura: q(prefix + "Largura")?.value || "",
      tensao: q(prefix + "Tensao")?.value || "",
      usarClasseMaquina: !!q(prefix + "UsarClasseMaquina")?.checked
    };
  }

  function renderTechFilterFields(prefix){
    const box = q(prefix + "TechFields");
    if(!box) return;
    box.innerHTML = `
      <div class="row"><input id="${prefix}Tipo" placeholder="Tipo"><input id="${prefix}Sistema" placeholder="Sistema"></div>
      <div class="row"><input id="${prefix}Modelo" placeholder="Modelo"><input id="${prefix}Rosca" placeholder="Rosca"></div>
      <div class="row"><input id="${prefix}Diametro" placeholder="Diâmetro"><input id="${prefix}Comprimento" placeholder="Comprimento"></div>
      <div class="row"><input id="${prefix}DiametroInterno" placeholder="Diâmetro interno"><input id="${prefix}DiametroExterno" placeholder="Diâmetro externo"></div>
      <div class="row"><input id="${prefix}Largura" placeholder="Largura / espessura"><input id="${prefix}Tensao" placeholder="Tensão"></div>
      ${prefix === "p" ? `<label class="checkline"><input id="${prefix}UsarClasseMaquina" type="checkbox"> Mostrar compatíveis com a classe da máquina</label>` : ""}
    `;
    box.querySelectorAll("input,select").forEach(el => {
      el.addEventListener("input", () => window.renderMaterialResults(prefix, prefix === "p"));
      el.addEventListener("change", () => window.renderMaterialResults(prefix, prefix === "p"));
    });
  }

  function renderCategoryButtons(prefix){
    const box = q(prefix + "CategoriaChips");
    const hidden = q(prefix + "Categoria");
    if(!box || !hidden) return;
    const parsed = (window.materiais || []).map(window.parseMaterialEnhanced);
    const counts = window.getCategoriaDisplayCounts(parsed);
    const current = getSelectedCategoria(prefix);
    const items = [{nome:"TODOS", qtd: parsed.length}].concat(Object.keys(counts).filter(k => k !== "TODOS").sort().map(k => ({nome:k, qtd:counts[k]})));
    box.innerHTML = items.map(item => `
      <button class="cat-chip ${current === item.nome ? "active" : ""}" type="button" data-cat="${window.esc(item.nome)}">
        ${window.esc(item.nome)} <span>${item.qtd}</span>
      </button>
    `).join("");
    box.querySelectorAll(".cat-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        hidden.value = btn.getAttribute("data-cat");
        renderCategoryButtons(prefix);
        window.renderMaterialResults(prefix, prefix === "p");
      });
    });
  }

  function toggleFiltroTecnicoMaterial(prefix){
    const box = q("filtroTecnico" + (prefix === "p" ? "Pend" : "Mat") + "Box");
    if(box) box.classList.toggle("hidden");
  }

  function renderMaterialResults(prefix, allowAdd){
    const busca = q(prefix + "Busca")?.value || "";
    const categoria = getSelectedCategoria(prefix);
    const box = q(prefix + "Resultados");
    if(!box) return;

    let parsed = (window.materiais || []).map(window.parseMaterialEnhanced);
    if(!parsed.length){
      box.innerHTML = `<div class="list-item">Nenhum material cadastrado.</div>`;
      return;
    }

    const filtros = getTechFilters(prefix);
    const maquina = q("pMaquina")?.value || "";
    const classe = window.obterClasseMaquina(maquina);

    if(categoria && categoria !== "TODOS"){
      parsed = parsed.filter(m => window.getDisplayMaterialCategory(m) === categoria);
    }

    parsed = parsed.filter(m => window.materialMatchesTech(m, filtros));

    let results = parsed
      .map(m => ({...m, _score: window.materialScore(m, busca)}))
      .filter(m => m._score > 0)
      .sort((a,b) => b._score - a._score || String(a.codigo).localeCompare(String(b.codigo)));

    if(filtros.usarClasseMaquina && classe){
      const compativeis = results.filter(m => window.materialCompativelComClasse(m, classe));
      const gerais = results.filter(m => !Array.isArray(m.classesMaquina) || m.classesMaquina.length === 0);
      const outros = results.filter(m => !window.materialCompativelComClasse(m, classe) && Array.isArray(m.classesMaquina) && m.classesMaquina.length > 0);
      results = [].concat(compativeis, gerais, outros);
    }

    results = results.slice(0, 80);

    if(!results.length){
      box.innerHTML = `<div class="list-item">Nenhum material encontrado com os filtros atuais.</div>`;
      return;
    }

    box.innerHTML = results.map(m => {
      const compativel = classe && window.materialCompativelComClasse(m, classe);
      const geral = !Array.isArray(m.classesMaquina) || m.classesMaquina.length === 0;
      return `
        <div class="material-row ${compativel ? "selected-material-row" : ""}">
          <div class="material-code">${window.esc(m.codigo)}</div>
          <span class="material-desc">${window.esc(m.descricao)}</span>
          <div class="material-meta">
            Grupo: ${window.esc(window.getDisplayMaterialCategory(m))}
            ${m.unidade ? ` • Unidade: ${window.esc(m.unidade)}` : ""}
            ${m.tecnico?.modelo ? ` • Modelo: ${window.esc(m.tecnico.modelo)}` : ""}
            ${m.tecnico?.rosca ? ` • ${window.esc(m.tecnico.rosca)}` : ""}
            ${m.tecnico?.diametro ? ` • Ø ${window.esc(m.tecnico.diametro)}` : ""}
            ${m.tecnico?.comprimento ? ` × ${window.esc(m.tecnico.comprimento)}` : ""}
            ${m.classesMaquina?.length ? ` • Classes: ${window.esc(m.classesMaquina.join(", "))}` : " • Material geral"}
          </div>
          ${prefix === "p" && classe ? `<div class="material-meta">${compativel ? `Compatível com ${window.esc(classe)}` : geral ? "Disponível como material geral" : `Não prioritário para ${window.esc(classe)}`}</div>` : ``}
          ${allowAdd ? `<div class="row"><button class="small-btn secondary" type="button">Adicionar</button></div>` : ``}
        </div>
      `;
    }).join("");
  }

  function renderMateriais(){
    const card = q("cardCentral");
    if(!card) return;
    const classes = (window.getClassesMaquinaPermitidas ? window.getClassesMaquinaPermitidas() : []).map(c => `<option value="${window.esc(c)}">${window.esc(c)}</option>`).join("");
    card.innerHTML = `
      <div class="module-panel">
        <div class="section-title">Consulta inteligente de materiais</div>
        <div class="material-toolbar">
          <input id="matBusca" placeholder="Buscar por código, descrição ou parte do texto">
        </div>
        <div class="row">
          <select id="matClasseFiltro"><option value="">Todas as classes de máquina</option>${classes}</select>
        </div>
        <div class="hint">Categorias com quantidade de itens</div>
        <div id="matCategoriaChips" class="cat-chip-wrap"></div>
        <input type="hidden" id="matCategoria" value="TODOS">
        <div class="row material-actions-row">
          <button type="button" class="small-btn secondary filtro-toggle-btn" onclick="toggleFiltroTecnicoMaterial('mat')">Filtro técnico</button>
        </div>
        <div id="filtroTecnicoMatBox" class="hidden">
          <div id="matTechFields"></div>
        </div>
        <div class="hint">Consulta rápida com filtro por classe de máquina.</div>
        <div id="matResultados"></div>
      </div>`;
    q("matBusca")?.addEventListener("input", () => renderMaterialResults("mat", false));
    q("matClasseFiltro")?.addEventListener("change", () => {
      const classe = q("matClasseFiltro").value;
      let lista = (window.materiais || []).map(window.parseMaterialEnhanced);
      if(classe){
        lista = lista.filter(m => window.materialCompativelComClasse(m, classe));
      }
      q("matResultados").innerHTML = lista.map(m => `
        <div class="material-row">
          <div class="material-code">${window.esc(m.codigo)}</div>
          <span class="material-desc">${window.esc(m.descricao)}</span>
          <div class="material-meta">Grupo: ${window.esc(window.getDisplayMaterialCategory(m))} • Classes: ${m.classesMaquina?.length ? window.esc(m.classesMaquina.join(", ")) : "Material geral"}</div>
        </div>
      `).join("");
    });
    renderCategoryButtons("mat");
    renderTechFilterFields("mat");
    renderMaterialResults("mat", false);
  }

  function renderPendencias(){
    const card = q("cardCentral");
    if(!card) return;
    card.innerHTML = `
      <div class="module-panel">
        <div class="section-title">Pendências</div>
        <div class="section-subtitle">Busca inteligente de materiais</div>
        <div class="material-toolbar">
          <input id="pBusca" placeholder="Buscar por código, descrição ou parte do texto">
          <input id="pMaquina" placeholder="Máquina. Ex.: LCZ1">
        </div>
        <div class="hint">Categorias com quantidade de itens</div>
        <div id="pCategoriaChips" class="cat-chip-wrap"></div>
        <input type="hidden" id="pCategoria" value="TODOS">
        <div class="row material-actions-row">
          <button type="button" class="small-btn secondary filtro-toggle-btn" onclick="toggleFiltroTecnicoMaterial('p')">Filtro técnico</button>
        </div>
        <div id="filtroTecnicoPendBox" class="hidden">
          <div id="pTechFields"></div>
        </div>
        <div id="pResultados"></div>
      </div>`;
    q("pBusca")?.addEventListener("input", () => renderMaterialResults("p", true));
    q("pMaquina")?.addEventListener("input", () => renderMaterialResults("p", true));
    renderCategoryButtons("p");
    renderTechFilterFields("p");
    renderMaterialResults("p", true);
  }

  function bindNavFallback(){
    document.querySelectorAll("[data-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        const view = btn.getAttribute("data-view");
        if(view === "materiais") renderMateriais();
        if(view === "pendencias") renderPendencias();
      });
    });
  }

  window.APP.ui = { getSelectedCategoria, getTechFilters, renderTechFilterFields, renderCategoryButtons, toggleFiltroTecnicoMaterial, renderMaterialResults, renderMateriais, renderPendencias, bindNavFallback };
  window.getSelectedCategoria = getSelectedCategoria;
  window.getTechFilters = getTechFilters;
  window.renderTechFilterFields = renderTechFilterFields;
  window.renderCategoryButtons = renderCategoryButtons;
  window.toggleFiltroTecnicoMaterial = toggleFiltroTecnicoMaterial;
  window.renderMaterialResults = renderMaterialResults;
  window.renderMateriais = renderMateriais;
  window.renderPendencias = renderPendencias;
})();