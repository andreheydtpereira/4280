

function normalizarTexto(valor=""){
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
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

function normalizarCodigoMaterial(codigo){
  let c = String(codigo || "").replace(/\D/g, "");
  if(c.length === 8) c = "9" + c;
  if(c.length !== 9 || !c.startsWith("9")){
    throw new Error("Código inválido. O material deve ter 9 dígitos e iniciar com 9.");
  }
  return c;
}

function getDisplayMaterialCategory(material){
  return String(material.familiaBusca || material.categoria || "Geral");
}

function materialMatchesTech(material, filtros){
  if(!filtros) return true;
  const t = material.tecnico || {};

  const textoEq = (materialValue, filtroValue) => {
    const f = normalizeTerm(filtroValue || "");
    if(!f) return true;
    return normalizeTerm(materialValue || "").includes(f);
  };

  const numeroEq = (materialValue, filtroValue) => {
    const f = materialNumero(filtroValue);
    if(f === null) return true;
    return materialNumero(materialValue) === f;
  };

  if(!textoEq(t.tipo, filtros.tipo)) return false;
  if(!textoEq(t.sistema, filtros.sistema)) return false;
  if(!textoEq(t.modelo, filtros.modelo)) return false;
  if(!textoEq(t.rosca, filtros.rosca)) return false;
  if(!textoEq(t.saida, filtros.saida)) return false;

  if(!numeroEq(t.diametro, filtros.diametro)) return false;
  if(!numeroEq(t.comprimento, filtros.comprimento)) return false;
  if(!numeroEq(t.diametroInterno, filtros.diametroInterno)) return false;
  if(!numeroEq(t.diametroExterno, filtros.diametroExterno)) return false;
  if(!numeroEq(t.largura ?? t.espessura, filtros.largura)) return false;
  if(!numeroEq(t.tensao, filtros.tensao)) return false;

  return true;
}


function normalizarTextoBusca(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function materialMatchesTech(material, filtros) {
  if (!filtros || typeof filtros !== "object") return true;

  const descricao = normalizarTextoBusca(
    material?.descricao || material?.nome || material?.description || ""
  );
  const categoria = normalizarTextoBusca(
    material?.categoria || material?.familiaBusca || material?.grupo || ""
  );
  const codigo = String(material?.codigo ?? "");
  const unidade = normalizarTextoBusca(material?.unidade || "");

  const medidas = [
    material?.tipo,
    material?.modelo,
    material?.rosca,
    material?.diametro,
    material?.diametroInterno,
    material?.diametroExterno,
    material?.comprimento,
    material?.largura,
    material?.altura,
    material?.polegada,
    material?.milimetrico,
    material?.medida,
    material?.medidas,
    material?.observacaoTecnica,
  ]
    .map(v => normalizarTextoBusca(v))
    .filter(Boolean)
    .join(" ");

  const base = [descricao, categoria, codigo, unidade, medidas].join(" ");

  const checks = [
    filtros.tipo,
    filtros.modelo,
    filtros.rosca,
    filtros.diametro,
    filtros.diametroInterno,
    filtros.diametroExterno,
    filtros.comprimento,
    filtros.largura,
    filtros.altura,
    filtros.polegada,
    filtros.milimetrico,
    filtros.medida,
    filtros.texto,
  ]
    .map(v => normalizarTextoBusca(v))
    .filter(Boolean);

  return checks.every(v => base.includes(v));
}


import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, updateDoc, setDoc, deleteDoc, doc, query, where } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const EMPRESA_ID = "PROMETEON";
const SESSION_KEY = "prometeon_local_session_v35";
const firebaseConfig = {
  apiKey: "AIzaSyCEq8AFWDsJTlJgyGxDP0lKHlpwk-kgjqM",
  authDomain: "gestaopendencias-5a5cc.firebaseapp.com",
  projectId: "gestaopendencias-5a5cc",
  storageBucket: "gestaopendencias-5a5cc.firebasestorage.app",
  messagingSenderId: "657893063824",
  appId: "1:657893063824:web:9c5d960c3cd51011ab6c15"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let currentUser = null;
let currentTab = "inicio";
let pendencias = [];
let materiais = [];
let users = [];
let planoDia = [];
let materiaisPendencia = [];
let setores = [];
let areas = [];
let pendMaterialFiltroState = {
  categoria: "TODOS",
  mostrarFiltroTecnico: false
};
let matMaterialFiltroState = {
  categoria: "TODOS",
  mostrarFiltroTecnico: false
};
let visaoFiltros = {
  setor: "",
  area: "",
  maquina: "",
  status: "",
  busca: ""
};

const FALLBACK_SETORES = [
  { id: "UPGR", nome: "UPGR" },
  { id: "UPA", nome: "UPA" }
];

const FALLBACK_AREAS = [
  { id: "UPGR_CONFECCAO", nome: "Confecção", setorId: "UPGR", setorNome: "UPGR" },
  { id: "UPGR_CORTADEIRAS", nome: "Cortadeiras", setorId: "UPGR", setorNome: "UPGR" },
  { id: "UPGR_FRISOS", nome: "Frisos", setorId: "UPGR", setorNome: "UPGR" },
  { id: "UPA_CONFECCAO", nome: "Confecção", setorId: "UPA", setorNome: "UPA" },
  { id: "UPA_CORTADEIRAS", nome: "Cortadeiras", setorId: "UPA", setorNome: "UPA" },
  { id: "UPA_FRISOS", nome: "Frisos", setorId: "UPA", setorNome: "UPA" }
];

const topoMap = {
  inicio:"home_abertura.png",
  visao:"topo_visao_geral.png",
  pendencias:"topo_pendencias.png",
  materiais:"topo_materiais.png",
  cadastrar_materiais:"topo_cadastrar_materiais.png",
  planejamento:"topo_planejamento.png",
  equipe:"topo_equipe.png",
  gestor:"topo_configuracao.png",
  config:"topo_regras.png"
};

const menuManutentor = [
  ["inicio","Início","icon_inicio.png"],
  ["visao","Visão Geral","icon_visao_geral.png"],
  ["pendencias","Pendências","icon_pendencias.png"],
  ["materiais","Materiais","icon_materiais.png"],
  ["equipe","Equipe","icon_equipe.png"],
  ["config","Configurações","icon_regras.png"]
];

const menuGestor = [
  ["inicio","Início","icon_inicio.png"],
  ["visao","Visão Geral","icon_visao_geral.png"],
  ["pendencias","Pendências","icon_pendencias.png"],
  ["materiais","Materiais","icon_materiais.png"],
  ["cadastrar_materiais","Cadastrar Materiais","icon_cadastrar_materiais.png"],
  ["planejamento","Planejamento","icon_planejamento.png"],
  ["equipe","Equipe","icon_equipe.png"],
  ["gestor","Gestão de Usuários","icon_configuracao.png"],
  ["config","Configurações","icon_regras.png"]
];

function esc(v){ return String(v ?? "").replace(/[&<>"]/g, s => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[s])); }
function badge(v){ return `<span class="badge">${esc(v)}</span>`; }

function setMsg(t, kind="error"){
  const el = document.getElementById("authMsg");
  if(!el) return;
  if(!t){
    el.className = "muted auth-msg-box";
    el.textContent = "";
    return;
  }
  el.className = `auth-msg-box ${kind === "ok" ? "auth-ok" : kind === "loading" ? "auth-loading" : "auth-error"}`;
  el.textContent = t;
}

function setLoginBusy(isBusy, label="Entrar"){
  const btn = document.getElementById("btnLogin");
  if(!btn) return;
  btn.disabled = !!isBusy;
  btn.textContent = label;
}

window.showAuthTab = async function(tab){
  const loginPane = document.getElementById("loginPane");
  const tabLogin = document.getElementById("tabLogin");
  if(loginPane) loginPane.classList.remove("hidden");
  if(tabLogin) tabLogin.classList.add("active");
  setMsg("");
};

function saveSession(user){
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}
function clearSession(){
  localStorage.removeItem(SESSION_KEY);
}
function loadSession(){
  try{
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  }catch{
    return null;
  }
}

async function loadUsers(){
  users = [];
  const snap = await getDocs(collection(db, "users"));
  snap.forEach(d => users.push({ id: d.id, ...d.data() }));
  console.log("USERS LIDOS:", users);
}
async function loadPendencias(){
  pendencias = [];
  const snap = await getDocs(collection(db, "empresas", EMPRESA_ID, "pendencias"));
  snap.forEach(d => pendencias.push({ id: d.id, ...d.data() }));
}
async function loadMateriais(){
  materiais = [];
  const snap = await getDocs(collection(db, "materiais"));
  snap.forEach(d => materiais.push({ id: d.id, ...d.data() }));
}
async function loadSetores(){
  setores = [];
  try{
    const snap = await getDocs(collection(db, "setores"));
    snap.forEach(d => setores.push({ id: d.id, ...d.data() }));
  }catch(e){
    console.error("Falha ao carregar setores:", e);
  }
  if(!setores.length){
    setores = [...FALLBACK_SETORES];
  }
  setores.sort((a,b) => String(a.nome || a.id).localeCompare(String(b.nome || b.id)));
}
async function loadAreas(){
  areas = [];
  try{
    const snap = await getDocs(collection(db, "areas"));
    snap.forEach(d => areas.push({ id: d.id, ...d.data() }));
  }catch(e){
    console.error("Falha ao carregar áreas:", e);
  }
  if(!areas.length){
    areas = [...FALLBACK_AREAS];
  }
  areas.sort((a,b) => String(a.nome || a.id).localeCompare(String(b.nome || b.id)));
}
async function preload(){
  await Promise.all([loadUsers(), loadPendencias(), loadMateriais(), loadSetores(), loadAreas()]);
}


function nomeSetor(s){ return String(s?.nome || s?.id || ""); }
function nomeArea(a){ return String(a?.nome || a?.id || ""); }
function setorIdFromValue(v){
  const s = setores.find(x => String(x.id) === String(v) || String(x.nome) === String(v));
  return s ? s.id : String(v || "");
}
function areasDoSetor(setorVal){
  const sid = setorIdFromValue(setorVal);
  const setorObj = setores.find(s => String(s.id) === String(sid) || String(s.nome) === String(setorVal));
  const setorNome = String(setorObj?.nome || setorVal || "");
  return areas.filter(a => {
    const aSetorId = String(a.setorId || a.setor || "");
    const aSetorNome = String(a.setorNome || "");
    return aSetorId === String(sid) || aSetorId === setorNome || aSetorNome === setorNome;
  });
}
function preencherSelectSetores(selectId, selected=""){
  const el = document.getElementById(selectId);
  if(!el) return;
  el.innerHTML = '<option value="">Selecione o setor</option>' + setores.map(s => `<option value="${esc(s.id)}" ${String(selected)===String(s.id)||String(selected)===String(s.nome)?'selected':''}>${esc(nomeSetor(s))}</option>`).join("");
}
function preencherSelectAreas(selectId, setorVal, selected="", allowEmptyLabel="Selecione a área"){
  const el = document.getElementById(selectId);
  if(!el) return;
  const lista = areasDoSetor(setorVal);
  el.innerHTML = `<option value="">${allowEmptyLabel}</option>` + lista.map(a => `<option value="${esc(a.id)}" ${String(selected)===String(a.id)||String(selected)===String(a.nome)?'selected':''}>${esc(nomeArea(a))}</option>`).join("");
}
function bindCadastroEstrutura(prefix){
  const setor = document.getElementById(prefix + "Setor");
  const area = document.getElementById(prefix + "Area");
  const padrinho = document.getElementById(prefix + "Padrinho");
  if(!setor || !area || !padrinho) return;

  preencherSelectSetores(prefix + "Setor");
  preencherSelectAreas(prefix + "Area", "", "", "Selecione a área");
  preencherSelectAreas(prefix + "Padrinho", "", "", "Sem padrinho");

  setor.onchange = () => {
    preencherSelectAreas(prefix + "Area", setor.value, "", "Selecione a área");
    preencherSelectAreas(prefix + "Padrinho", setor.value, "", "Sem padrinho");
  };
}


async function garantirEstruturaBase(){
  await loadSetores();
  await loadAreas();

  const setoresDesejados = ["UPGR", "UPA"];
  const setorMap = {};

  for(const nome of setoresDesejados){
    let existente = setores.find(s => String(s.nome || s.id) === nome);
    if(!existente){
      const ref = await addDoc(collection(db, "setores"), {
        nome,
        workspaceId: "default",
        createdAt: new Date().toISOString()
      });
      existente = { id: ref.id, nome, workspaceId: "default" };
      setores.push(existente);
    }
    setorMap[nome] = existente.id;
  }

  const areasDesejadas = [
    { nome: "Confecção", setorNome: "UPGR" },
    { nome: "Cortadeiras", setorNome: "UPGR" },
    { nome: "Frisos", setorNome: "UPGR" },
    { nome: "Confecção", setorNome: "UPA" },
    { nome: "Cortadeiras", setorNome: "UPA" },
    { nome: "Frisos", setorNome: "UPA" }
  ];

  for(const item of areasDesejadas){
    const setorId = setorMap[item.setorNome];
    let existente = areas.find(a =>
      String(a.nome || a.id) === item.nome &&
      (
        String(a.setorId || a.setor || "") === String(setorId) ||
        String(a.setorNome || "") === String(item.setorNome)
      )
    );
    if(!existente){
      const ref = await addDoc(collection(db, "areas"), {
        nome: item.nome,
        setorId,
        setorNome: item.setorNome,
        workspaceId: "default",
        createdAt: new Date().toISOString()
      });
      areas.push({ id: ref.id, nome: item.nome, setorId, setorNome: item.setorNome });
    }
  }

  await loadSetores();
  await loadAreas();
}

function validarEstruturaSetorArea(){
  if(!setores.length) return "Nenhum setor cadastrado.";
  if(!areas.length) return "Nenhuma área cadastrada.";
  const algumVinculo = setores.some(s => areasDoSetor(s.id).length > 0 || areasDoSetor(s.nome).length > 0);
  if(!algumVinculo) return "As áreas não estão vinculadas corretamente aos setores.";
  return "";
}

function normalizeTerm(s){
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function inferCategoria(texto){
  const t = normalizeTerm(texto);
  if(t.includes("paraf")) return "Fixação";
  if(t.includes("rol")) return "Rolamento";
  if(t.includes("correia")) return "Transmissão";
  if(t.includes("graxa") || t.includes("lub")) return "Lubrificação";
  if(t.includes("sensor")) return "Sensor";
  if(t.includes("contator") || t.includes("fus")) return "Elétrica";
  if(t.includes("valvula") || t.includes("mangueira") || t.includes("pneu")) return "Pneumática";
  return "Geral";
}
function parseMaterialBase(raw){
  const nome = raw.nome || "";
  const parts = nome.split("—");
  const codigo = String(raw.codigo || parts[0] || "").trim();
  const descricao = String(raw.descricao || (parts.length > 1 ? parts.slice(1).join("—") : nome) || "").trim();
  const categoria = String(raw.categoria || "").trim() || inferCategoria(`${codigo} ${descricao} ${nome}`);
  const unidade = String(raw.unidade || "").trim();
  const workspaceId = String(raw.workspaceId || "").trim();
  return { ...raw, codigo, descricao, categoria, unidade, workspaceId, nome };
}

function parseMaterial(raw){
  return parseMaterialEnhanced(raw);
}

function tokenScore(text, tokens, weight){
  let score = 0;
  for(const tok of tokens){
    if(text === tok) score += weight * 4;
    else if(text.startsWith(tok)) score += weight * 3;
    else if(text.includes(tok)) score += weight * 2;
  }
  return score;
}
function materialScore(material, busca){
  const q = normalizeTerm(busca);
  if(!q) return 1;
  const tokens = q.split(/\s+/).filter(Boolean);
  const codigo = normalizeTerm(material.codigo);
  const desc = normalizeTerm(material.descricao);
  const cat = normalizeTerm(material.categoria);
  let score = 0;
  score += tokenScore(codigo, tokens, 10);
  score += tokenScore(desc, tokens, 6);
  score += tokenScore(cat, tokens, 3);
  if(codigo.includes(q)) score += 30;
  if(desc.includes(q)) score += 20;
  if(cat.includes(q)) score += 10;
  return score;
}
function categoriasDisponiveis(){
  return getMaterialCategoryOptions("pend").map(x => x.nome);
}
function getMaterialFilterState(prefix){
  return prefix === "pend" ? pendMaterialFiltroState : matMaterialFiltroState;
}
function getMaterialCategoryOptions(prefix){
  const lista = materiais.map(parseMaterialEnhanced);
  const counts = getCategoriaDisplayCounts(lista);
  const options = [{nome:"TODOS", total:lista.length}].concat(
    Object.keys(counts).sort((a,b)=>a.localeCompare(b)).map(nome => ({nome, total: counts[nome]}))
  );
  const state = getMaterialFilterState(prefix);
  if(!options.find(opt => opt.nome === state.categoria)) state.categoria = "TODOS";
  return options;
}
function getSelectedCategoria(prefix){
  return getMaterialFilterState(prefix).categoria || "TODOS";
}
function getTechFilters(prefix){
  return {
    tipo: document.getElementById(`${prefix}TechTipo`)?.value || "",
    diametro: document.getElementById(`${prefix}TechDiametro`)?.value || "",
    comprimento: document.getElementById(`${prefix}TechComprimento`)?.value || "",
    sistema: document.getElementById(`${prefix}TechSistema`)?.value || "",
    modelo: document.getElementById(`${prefix}TechModelo`)?.value || "",
    diametroInterno: document.getElementById(`${prefix}TechDiametroInterno`)?.value || "",
    diametroExterno: document.getElementById(`${prefix}TechDiametroExterno`)?.value || "",
    largura: document.getElementById(`${prefix}TechLargura`)?.value || "",
    tensao: document.getElementById(`${prefix}TechTensao`)?.value || "",
    rosca: document.getElementById(`${prefix}TechRosca`)?.value || "",
    saida: document.getElementById(`${prefix}TechSaida`)?.value || "",
    usarClasseMaquina: prefix === "pend" ? !!document.getElementById("pendUsarClasseMaquina")?.checked : false
  };
}
function renderCategoryButtons(prefix){
  const box = document.getElementById(`${prefix}CategoriaChips`);
  if(!box) return;
  const options = getMaterialCategoryOptions(prefix);
  const state = getMaterialFilterState(prefix);
  box.innerHTML = options.map(opt => `
    <button type="button" class="cat-chip ${state.categoria===opt.nome ? "active" : ""}" onclick="setMaterialCategoria('${prefix}','${esc(opt.nome)}')">
      ${esc(opt.nome)} <span>${opt.total}</span>
    </button>
  `).join("");
  const hidden = document.getElementById(`${prefix}Categoria`);
  if(hidden) hidden.value = state.categoria;
}
window.setMaterialCategoria = function(prefix, categoria){
  const state = getMaterialFilterState(prefix);
  state.categoria = categoria || "TODOS";
  renderCategoryButtons(prefix);
  renderTechFilterFields(prefix);
  renderMaterialResults(prefix, prefix === "pend");
};
window.toggleFiltroTecnicoMaterial = function(prefix){
  const state = getMaterialFilterState(prefix);
  state.mostrarFiltroTecnico = !state.mostrarFiltroTecnico;
  const suffix = prefix === "pend" ? "Pend" : "Mat";
  const box = document.getElementById(`filtroTecnico${suffix}Box`);
  if(box) box.classList.toggle("hidden", !state.mostrarFiltroTecnico);
  renderTechFilterFields(prefix);
};
function renderTechFilterFields(prefix){
  const box = document.getElementById(`${prefix}TechFields`);
  if(!box) return;
  const categoria = getSelectedCategoria(prefix);
  if(categoria === "TODOS"){
    box.innerHTML = `<div class="hint">Escolha uma categoria para abrir filtros técnicos específicos.</div>`;
    return;
  }
  const makeInput = (id, label, placeholder="") => `
    <div class="filter-field">
      <label>${label}</label>
      <input id="${id}" placeholder="${placeholder}">
    </div>
  `;
  const makeSelect = (id, label, values) => `
    <div class="filter-field">
      <label>${label}</label>
      <select id="${id}">
        <option value="">Todos</option>
        ${values.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join("")}
      </select>
    </div>
  `;
  let html = `<div class="dashboard-filter-grid compact-tech-grid">`;
  const catN = normalizeTerm(categoria);
  if(catN.includes("paraf") || catN.includes("porca") || catN.includes("arruela")){
    html += makeSelect(`${prefix}TechTipo`, "Tipo", ["allen","sextavado","frances"]);
    html += makeInput(`${prefix}TechRosca`, "Rosca", "Ex: M8");
    html += makeInput(`${prefix}TechDiametro`, "Diâmetro", "Ex: 8");
    html += makeInput(`${prefix}TechComprimento`, "Comprimento", "Ex: 40");
    html += makeSelect(`${prefix}TechSistema`, "Sistema", ["mm","pol"]);
  } else if(catN.includes("rol")){
    html += makeInput(`${prefix}TechModelo`, "Modelo", "Ex: 6205");
    html += makeInput(`${prefix}TechDiametroInterno`, "Diâm. interno", "Ex: 25");
    html += makeInput(`${prefix}TechDiametroExterno`, "Diâm. externo", "Ex: 52");
    html += makeInput(`${prefix}TechLargura`, "Largura", "Ex: 15");
  } else if(catN.includes("retentor") || catN.includes("o-ring") || catN.includes("oring")){
    html += makeInput(`${prefix}TechDiametroInterno`, "Diâm. interno", "Ex: 35");
    html += makeInput(`${prefix}TechDiametroExterno`, "Diâm. externo", "Ex: 52");
    html += makeInput(`${prefix}TechLargura`, "Espessura", "Ex: 7");
  } else if(catN.includes("sensor")){
    html += makeSelect(`${prefix}TechTipo`, "Tipo", ["sensor","indutivo","capacitivo","fotoeletrico"]);
    html += makeInput(`${prefix}TechTensao`, "Tensão", "Ex: 24");
    html += makeInput(`${prefix}TechRosca`, "Rosca", "Ex: M12");
    html += makeSelect(`${prefix}TechSaida`, "Saída", ["PNP","NPN"]);
  } else if(catN.includes("valvula") || catN.includes("pneumat") || catN.includes("hidraul")){
    html += makeSelect(`${prefix}TechTipo`, "Tipo", ["valvula","pneumatica","hidraulica"]);
    html += makeInput(`${prefix}TechTensao`, "Tensão", "Ex: 24");
    html += makeInput(`${prefix}TechModelo`, "Modelo", "Ex: 5/2");
  } else if(catN.includes("correia") || catN.includes("polia")){
    html += makeInput(`${prefix}TechModelo`, "Perfil / modelo", "Ex: A42");
    html += makeInput(`${prefix}TechComprimento`, "Comprimento", "Ex: 42");
  } else {
    html += makeInput(`${prefix}TechModelo`, "Modelo", "Modelo técnico");
  }
  if(prefix === "pend"){
    html += `
      <div class="filter-field filter-wide">
        <label><input type="checkbox" id="pendUsarClasseMaquina"> Itens da classe da máquina</label>
      </div>`;
  }
  html += `</div>`;
  box.innerHTML = html;
  box.querySelectorAll("input,select").forEach(el => {
    el.addEventListener("input", () => renderMaterialResults(prefix, prefix === "pend"));
    el.addEventListener("change", () => renderMaterialResults(prefix, prefix === "pend"));
  });
}
function renderMaterialResults(prefix, allowAdd){
  const busca = document.getElementById(`${prefix}Busca`)?.value || "";
  const categoria = getSelectedCategoria(prefix);
  const box = document.getElementById(`${prefix}Resultados`);
  if(!box) return;

  let parsed = materiais.map(parseMaterialEnhanced);
  if(!parsed.length){
    box.innerHTML = `<div class="list-item">Nenhum material cadastrado.</div>`;
    return;
  }

  const filtros = getTechFilters(prefix);
  if(filtros.usarClasseMaquina){
    const maquina = document.getElementById("pMaquina")?.value || "";
    const classe = obterClasseMaquina(maquina);
    if(classe){
      parsed = parsed.filter(m => !m.classesMaquina.length || m.classesMaquina.includes(classe));
    }
  }

  if(categoria && categoria !== "TODOS"){
    parsed = parsed.filter(m => getDisplayMaterialCategory(m) === categoria);
  }

  parsed = parsed.filter(m => materialMatchesTech(m, filtros));
  const results = parsed
    .map(m => ({...m, _score: materialScore(m, busca)}))
    .filter(m => m._score > 0)
    .sort((a,b) => b._score - a._score || String(a.codigo).localeCompare(String(b.codigo)))
    .slice(0, 80);

  if(!results.length){
    box.innerHTML = `<div class="list-item">Nenhum material encontrado para esta busca/filtro.</div>`;
    return;
  }

  box.innerHTML = results.map(m => {
    const jaTem = materialJaAdicionado(m.id) >= 0;
    return `
      <div class="material-row ${jaTem ? "selected-material-row" : ""}">
        <div class="material-code">${esc(m.codigo)}</div>
        <span class="material-desc">${esc(m.descricao)}</span>
        <div class="material-meta">
          Grupo: ${esc(getDisplayMaterialCategory(m))}
          ${m.unidade ? ` • Unidade: ${esc(m.unidade)}` : ""}
          ${m.tecnico?.modelo ? ` • Modelo: ${esc(m.tecnico.modelo)}` : ""}
          ${m.tecnico?.rosca ? ` • ${esc(m.tecnico.rosca)}` : ""}
          ${m.tecnico?.diametro ? ` • Ø ${esc(m.tecnico.diametro)}` : ""}
          ${m.tecnico?.comprimento ? ` × ${esc(m.tecnico.comprimento)}` : ""}
          ${m.tecnico?.sistema ? ` ${esc(m.tecnico.sistema)}` : ""}
        </div>
        ${allowAdd ? `<div class="row"><button class="small-btn secondary" onclick="adicionarMaterialPend('${esc(m.id)}')">${jaTem ? "Somar quantidade" : "Adicionar"}</button></div>` : ``}
      </div>
    `;
  }).join("");
}
function materialJaAdicionado(id){ return materiaisPendencia.findIndex(x => x.id === id); }
window.adicionarMaterialPend = function(id){
  const qtd = Math.max(1, Number(document.getElementById("pendQtd")?.value || 1));
  const m = materiais.map(parseMaterial).find(x => x.id === id);
  if(!m) return alert("Material não encontrado.");
  const idx = materialJaAdicionado(id);
  if(idx >= 0){
    materiaisPendencia[idx].quantidade += qtd;
  }else{
    materiaisPendencia.push({ id:m.id, codigo:m.codigo, descricao:m.descricao, categoria:m.categoria, unidade:m.unidade || "", quantidade:qtd });
  }
  renderListaMateriaisPendencia();
  renderMaterialResults("pend", true);
};
window.alterarQtdPend = function(i, delta){
  materiaisPendencia[i].quantidade = Math.max(1, Number(materiaisPendencia[i].quantidade || 1) + delta);
  renderListaMateriaisPendencia();
};
window.remMatPend = function(i){
  materiaisPendencia.splice(i,1);
  renderListaMateriaisPendencia();
  renderMaterialResults("pend", true);
};

function userCanManage(){
  return currentUser && (currentUser.role === "gestor" || currentUser.role === "gestor_global");
}

async function existeCartaoPonto(cartao, ignoreId=""){
  const alvo = String(cartao || "").trim();
  return users.some(u => String(u.cartaoPonto || "").trim() === alvo && String(u.id || "") !== String(ignoreId || ""));
}

window.loginInterno = async function(){
  try{
    const cartao = document.getElementById("loginCartao")?.value.trim() || "";
    const senha = document.getElementById("loginSenha")?.value.trim() || "";

    if(!cartao || !senha){
      alert("Preencha cartão ponto e senha.");
      return;
    }
    if(!/^\d+$/.test(cartao)){
      alert("Cartão ponto deve conter apenas números.");
      return;
    }
    if(!/^\d+$/.test(senha)){
      alert("Senha deve conter apenas números.");
      return;
    }

    setLoginBusy(true, "Entrando...");
    await loadUsers();

    const matchCartao = users.filter(u => String(u.cartaoPonto || "").trim() === cartao);
    const matchSenha = users.filter(u => String(u.senhaNumerica || "").trim() === senha);
    const matchEmpresa = users.filter(u => String(u.empresaId || "").trim() === "PROMETEON");

    const user = users.find(u =>
      String(u.cartaoPonto || "").trim() === cartao &&
      String(u.senhaNumerica || "").trim() === senha &&
      String(u.empresaId || "").trim() === "PROMETEON" &&
      u.ativo !== false
    );

    if(!user){
      alert(
        "Login não encontrado.\n\n" +
        "Usuários carregados: " + users.length + "\n" +
        "Cartão compatível: " + matchCartao.length + "\n" +
        "Senha compatível: " + matchSenha.length + "\n" +
        "Empresa compatível: " + matchEmpresa.length
      );
      setLoginBusy(false, "Entrar");
      return;
    }

    currentUser = user;
    saveSession(user);
    document.getElementById("authView").classList.add("hidden");
    document.getElementById("appView").classList.remove("hidden");
    buildMenu();
    await Promise.all([loadPendencias(), loadMateriais()]);
    render();
    setTimeout(centerActiveMenu, 80);
    setLoginBusy(false, "Entrar");
  }catch(e){
    console.error("ERRO LOGIN:", e);
    alert("Erro no login: " + (e.message || e));
    setLoginBusy(false, "Entrar");
  }
};

window.cadastrarInterno = async function(){
  setMsg("Cadastro inicial desativado. Solicite ao gestor global a criação do usuário.", "error");
};

function updateHeaderMetaVisibility(){
  const meta = document.querySelector(".header-meta");
  if(!meta) return;
  const cleanTabs = ["inicio","visao","pendencias","materiais","planejamento","equipe","cadastrar_materiais"];
  meta.classList.toggle("home-clean", cleanTabs.includes(currentTab));
}
function centerActiveMenu(){
  const active = document.querySelector("#menuCarousel .item.active");
  if(active) active.scrollIntoView({behavior:"smooth", inline:"center", block:"nearest"});
}
function buildMenu(){
  const items = userCanManage() ? menuGestor : menuManutentor;
  const menu = document.getElementById("menuCarousel");
  if(!menu) return;
  menu.className = "bottom-nav premium-nav";
  menu.innerHTML = items.map(([key,label,icon]) =>
    `<div class="item ${key===currentTab ? "active" : ""}" onclick="openTab('${key}')" title="${label}">
      <img src="${icon}" alt="${label}">
    </div>`
  ).join("");
  setTimeout(() => {
    centerActiveMenu();
    syncCarouselActiveByCenter();
    updateFixedLayoutSpacing();
  }, 50);
}
window.openTab = function(tab){
  if(currentTab === tab){
    setTimeout(() => {
      centerActiveMenu();
      syncCarouselActiveByCenter();
    }, 40);
    return;
  }
  currentTab = tab;
  buildMenu();
  renderWithTransition();
  setTimeout(() => {
    centerActiveMenu();
    syncCarouselActiveByCenter();
    updateFixedLayoutSpacing();
  }, 80);
};
window.logout = function(){
  clearSession();
  currentUser = null;
  document.getElementById("authView").classList.remove("hidden");
  document.getElementById("appView").classList.add("hidden");
  showAuthTab("login");
};

function criticidadePeso(v){ if(v==="alta") return 3; if(v==="media") return 2; return 1; }
function tipoPeso(v){ if(v==="seguranca") return 6; if(v==="qualidade") return 5; if(v==="producao") return 4; return 0; }
function esforcoPeso(v){ if(v==="pesado") return 1.5; if(v==="medio") return 1.2; return 1; }
function statusSafe(v){ const map={aberta:"Aberta",aguardando_material:"Aguardando material",em_atendimento:"Em atendimento",aguardando_parada:"Aguardando parada",maquina_parada:"Máquina parada",nao_iniciada:"Não iniciada",em_andamento:"Em andamento",concluido:"Concluído"}; return map[v] || v || "-"; }
function statusBloqueado(v){ return ["aguardando_material","aguardando_parada"].includes(v); }
function tempoReal(p){ const exec=Number(p.tempoExec||1); const prep=Number(p.tempoPrep||0); return (exec+prep) * esforcoPeso(p.esforco || "leve"); }
function prioridadeTotal(p){ let x = criticidadePeso(p.criticidade || "baixa") + tipoPeso(p.tipo || ""); if(p.maquinaParada || p.status==="maquina_parada") x += 10; return x; }

function maquinaOptionsFromPendencias(lista){
  const map = new Map();
  lista.forEach(p => {
    const val = String(p.maquina || "").trim();
    if(val) map.set(val.toUpperCase(), val);
  });
  return Array.from(map.values()).sort((a,b)=>String(a).localeCompare(String(b)));
}
function getVisaoListaBase(){
  return pendenciasPorPerfil();
}
function getVisaoListaFiltrada(){
  const listaBase = getVisaoListaBase();
  return listaBase.filter(p => {
    const setor = String(p.setor || "");
    const area = String(p.area || "");
    const maquina = String(p.maquina || "");
    const status = String(p.status || "");
    const texto = `${p.titulo || ""} ${p.descricao || ""} ${p.maquina || ""} ${p.setor || ""} ${p.area || ""}`.toLowerCase();

    const okSetor = !visaoFiltros.setor || setor === visaoFiltros.setor;
    const okArea = !visaoFiltros.area || area === visaoFiltros.area || String(p.areaId || "") === visaoFiltros.area;
    const okMaquina = !visaoFiltros.maquina || maquina.toLowerCase().includes(visaoFiltros.maquina.toLowerCase());
    const okStatus = !visaoFiltros.status || status === visaoFiltros.status;
    const okBusca = !visaoFiltros.busca || texto.includes(visaoFiltros.busca.toLowerCase());

    return okSetor && okArea && okMaquina && okStatus && okBusca;
  });
}
function contarStatusVisao(lista, status){
  return lista.filter(p => String(p.status || "") === status).length;
}
window.aplicarFiltroStatusVisao = function(status){
  visaoFiltros.status = String(status || "");
  renderVisao();
};
window.atualizarFiltroVisao = function(chave, valor){
  visaoFiltros[chave] = String(valor || "");
  if(chave === "setor"){
    visaoFiltros.area = "";
  }
  renderVisao();
};
window.limparFiltrosVisao = function(){
  visaoFiltros = { setor:"", area:"", maquina:"", status:"", busca:"" };
  renderVisao();
};

function pendenciasPorPerfil(){
  if(userCanManage()) return pendencias;
  return pendencias.filter(p => (!currentUser.setor || p.setor === currentUser.setor) && (!currentUser.area || p.area === currentUser.area));
}

function render(){
  const topImage = document.getElementById("topImage");
  document.body.classList.toggle("inicio-fixo", currentTab === "inicio");
  document.body.classList.toggle("app-premium-ui", true);

  if(currentTab === "inicio"){
    if(topImage) topImage.style.display = "none";
    updateHeaderMetaVisibility();
    return renderInicio();
  }

  if(topImage){
    topImage.style.display = "block";
    const nextSrc = topoMap[currentTab] || "topo_visao_geral.png";
    if(topImage.getAttribute("src") !== nextSrc){
      topImage.src = nextSrc;
    }
  }

  updateHeaderMetaVisibility();
  if(currentTab==="visao") return renderVisao();
  if(currentTab==="pendencias") return renderPendencias();
  if(currentTab==="materiais") return renderMateriais();
  if(currentTab==="cadastrar_materiais") return renderCadastrarMateriais();
  if(currentTab==="planejamento") return renderPlanejamento();
  if(currentTab==="equipe") return renderEquipe();
  if(currentTab==="gestor") return renderGestor();
  if(currentTab==="config") return renderConfig();
}

function renderInicio(){
  document.getElementById("cardCentral").innerHTML = `
    <section class="opening-screen premium-opening">
      <div class="opening-frame">
        <img src="home_abertura.png" alt="Manutenção Prometeon" class="opening-image premium-image">
      </div>
    </section>`;
}


function renderVisao(){
  const listaBase = getVisaoListaBase();
  const lista = getVisaoListaFiltrada();

  const total = listaBase.length;
  const abertas = contarStatusVisao(listaBase, "aberta");
  const emAtendimento = contarStatusVisao(listaBase, "em_atendimento");
  const aguardandoMaterial = contarStatusVisao(listaBase, "aguardando_material");
  const aguardandoParada = contarStatusVisao(listaBase, "aguardando_parada");
  const maquinaParada = contarStatusVisao(listaBase, "maquina_parada");
  const concluidas = contarStatusVisao(listaBase, "concluido");

  const maqOptions = maquinaOptionsFromPendencias(listaBase);
  const areasFiltradas = visaoFiltros.setor ? areasDoSetor(visaoFiltros.setor) : areas;

  document.getElementById("cardCentral").innerHTML = `
    <div class="dashboard-kpis">
      <button class="kpi-card ${!visaoFiltros.status ? "active" : ""}" onclick="aplicarFiltroStatusVisao('')">
        <span class="kpi-label">Total</span>
        <strong class="kpi-num">${total}</strong>
      </button>
      <button class="kpi-card ${visaoFiltros.status==='aberta' ? "active" : ""}" onclick="aplicarFiltroStatusVisao('aberta')">
        <span class="kpi-label">Abertas</span>
        <strong class="kpi-num">${abertas}</strong>
      </button>
      <button class="kpi-card ${visaoFiltros.status==='em_atendimento' ? "active" : ""}" onclick="aplicarFiltroStatusVisao('em_atendimento')">
        <span class="kpi-label">Em atendimento</span>
        <strong class="kpi-num">${emAtendimento}</strong>
      </button>
      <button class="kpi-card ${visaoFiltros.status==='aguardando_material' ? "active" : ""}" onclick="aplicarFiltroStatusVisao('aguardando_material')">
        <span class="kpi-label">Aguard. material</span>
        <strong class="kpi-num">${aguardandoMaterial}</strong>
      </button>
      <button class="kpi-card ${visaoFiltros.status==='aguardando_parada' ? "active" : ""}" onclick="aplicarFiltroStatusVisao('aguardando_parada')">
        <span class="kpi-label">Aguard. parada</span>
        <strong class="kpi-num">${aguardandoParada}</strong>
      </button>
      <button class="kpi-card ${visaoFiltros.status==='maquina_parada' ? "active" : ""}" onclick="aplicarFiltroStatusVisao('maquina_parada')">
        <span class="kpi-label">Máquina parada</span>
        <strong class="kpi-num">${maquinaParada}</strong>
      </button>
      <button class="kpi-card ${visaoFiltros.status==='concluido' ? "active" : ""}" onclick="aplicarFiltroStatusVisao('concluido')">
        <span class="kpi-label">Concluídas</span>
        <strong class="kpi-num">${concluidas}</strong>
      </button>
    </div>

    <div class="module-panel dashboard-panel">
      <div class="section-title">Filtros da Visão Geral</div>
      <div class="dashboard-filter-grid">
        <div class="filter-field">
          <label>Setor</label>
          <select id="fSetorVisao" onchange="atualizarFiltroVisao('setor', this.value)">
            <option value="">Todos os setores</option>
            ${setores.map(s => `<option value="${esc(s.id)}" ${String(visaoFiltros.setor)===String(s.id)||String(visaoFiltros.setor)===String(s.nome) ? 'selected' : ''}>${esc(nomeSetor(s))}</option>`).join("")}
          </select>
        </div>

        <div class="filter-field">
          <label>Área</label>
          <select id="fAreaVisao" onchange="atualizarFiltroVisao('area', this.value)">
            <option value="">Todas as áreas</option>
            ${areasFiltradas.map(a => `<option value="${esc(a.id || a.nome)}" ${String(visaoFiltros.area)===String(a.id)||String(visaoFiltros.area)===String(a.nome) ? 'selected' : ''}>${esc(nomeArea(a))}</option>`).join("")}
          </select>
        </div>

        <div class="filter-field">
          <label>Máquina</label>
          <input id="fMaquinaVisao" placeholder="Ex: CTB1, LCG2, MONO2" value="${esc(visaoFiltros.maquina)}" oninput="atualizarFiltroVisao('maquina', this.value)">
        </div>

        <div class="filter-field">
          <label>Status</label>
          <select id="fStatusVisao" onchange="atualizarFiltroVisao('status', this.value)">
            <option value="">Todos os status</option>
            <option value="aberta" ${visaoFiltros.status==='aberta' ? 'selected' : ''}>Aberta</option>
            <option value="em_atendimento" ${visaoFiltros.status==='em_atendimento' ? 'selected' : ''}>Em atendimento</option>
            <option value="aguardando_material" ${visaoFiltros.status==='aguardando_material' ? 'selected' : ''}>Aguardando material</option>
            <option value="aguardando_parada" ${visaoFiltros.status==='aguardando_parada' ? 'selected' : ''}>Aguardando parada</option>
            <option value="maquina_parada" ${visaoFiltros.status==='maquina_parada' ? 'selected' : ''}>Máquina parada</option>
            <option value="concluido" ${visaoFiltros.status==='concluido' ? 'selected' : ''}>Concluído</option>
          </select>
        </div>

        <div class="filter-field filter-wide">
          <label>Busca</label>
          <input id="fBuscaVisao" placeholder="Buscar por título, descrição ou máquina" value="${esc(visaoFiltros.busca)}" oninput="atualizarFiltroVisao('busca', this.value)">
        </div>

        <div class="filter-actions">
          <button class="small-btn secondary clear-filter-btn" onclick="limparFiltrosVisao()">Limpar filtros</button>
        </div>
      </div>
    </div>

    <div class="module-panel dashboard-panel">
      <div class="section-title">Pendências encontradas: ${lista.length}</div>
      <div class="dashboard-list">
        ${lista.length ? lista.map(p => `
          <div class="dashboard-card">
            <div class="dashboard-card-head">
              <strong>${esc(p.titulo || "-")}</strong>
              <span class="status-chip status-${esc(p.status || "aberta")}">${esc(statusSafe(p.status))}</span>
            </div>
            <div class="dashboard-meta-grid">
              <div><span class="meta-label">Setor</span><span class="meta-value">${esc(p.setor || "-")}</span></div>
              <div><span class="meta-label">Área</span><span class="meta-value">${esc(p.area || "-")}</span></div>
              <div><span class="meta-label">Máquina</span><span class="meta-value">${esc(p.maquina || "-")}</span></div>
              <div><span class="meta-label">Criticidade</span><span class="meta-value">${esc(p.criticidade || "-")}</span></div>
              <div><span class="meta-label">Tipo</span><span class="meta-value">${esc(p.tipo || "-")}</span></div>
              <div><span class="meta-label">Execução</span><span class="meta-value">${esc(p.tempoExec || 0)}h</span></div>
              <div><span class="meta-label">Preparação</span><span class="meta-value">${esc(p.tempoPrep || 0)}h</span></div>
              <div><span class="meta-label">Esforço</span><span class="meta-value">${esc(p.esforco || "-")}</span></div>
            </div>
            <div class="dashboard-desc">${esc(p.descricao || "Sem descrição.")}</div>
            <div class="dashboard-footer">
              <span class="footer-pill">Materiais: ${Array.isArray(p.materiais) ? p.materiais.length : 0}</span>
              <span class="footer-pill">Criado em: ${esc(String(p.createdAt || "").slice(0,10) || "-")}</span>
            </div>
          </div>
        `).join("") : `<div class="list-item">Nenhuma pendência encontrada com os filtros atuais.</div>`}
      </div>
    </div>
  `;
  applyCardCascade();
  updateFixedLayoutSpacing();
}
function renderListaMateriaisPendencia(){
  const box=document.getElementById("listaMateriaisPendencia");
  if(!box) return;
  if(!materiaisPendencia.length){
    box.innerHTML = `<div class="list-item">Nenhum material adicionado.</div>`;
    return;
  }
  box.innerHTML = `
    <div class="materials-mini-summary">
      <span>Total de itens: <strong>${materiaisPendencia.length}</strong></span>
    </div>
    ${materiaisPendencia.map((m,i)=>`<div class="material-added"><div class="material-code">${esc(m.codigo)} • Qtd: ${esc(m.quantidade)}${m.unidade ? ` ${esc(m.unidade)}` : ""}</div><span class="material-desc">${esc(m.descricao)}</span><div class="material-meta">Categoria: ${esc(m.categoria)}</div><div class="row"><button class="small-btn" onclick="alterarQtdPend(${i}, -1)">-1</button><button class="small-btn" onclick="alterarQtdPend(${i}, 1)">+1</button><button class="small-btn secondary" onclick="remMatPend(${i})">Remover</button></div></div>`).join("")}
  `;
}
function renderPendencias(){
  materiaisPendencia=[];
  pendMaterialFiltroState = { categoria: "TODOS", mostrarFiltroTecnico: false };

  document.getElementById("cardCentral").innerHTML = `
    <div class="step-card">
      <div class="step-head"><div class="step-num">1</div><strong>Local da atividade</strong></div>
      <select id="pSetor"><option value="">Selecione o setor</option><option value="UPA">UPA</option><option value="UPGR">UPGR</option></select>
      <div class="hint">Escolha o setor onde a atividade será realizada.</div>
      <select id="pArea"><option value="">Selecione a área</option><option value="Confecção">Confecção</option><option value="Cortadeiras">Cortadeiras</option><option value="Frisos">Frisos</option></select>
      <div class="hint">Escolha a área responsável pela execução.</div>
      <input id="pMaquina" placeholder="Ex: CTB1, LCG2, MONO2">
      <div class="hint">Informe a máquina ou equipamento onde está a pendência.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">2</div><strong>Atividade</strong></div>
      <input id="pTitulo" placeholder="Ex: Troca de rolamento da CTB1">
      <div class="hint">Use um nome curto e objetivo para identificar a atividade.</div>
      <textarea id="pDesc" placeholder="Descreva o problema encontrado e o que precisa ser executado."></textarea>
      <div class="hint">Detalhe técnico da atividade.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">3</div><strong>Prioridade</strong></div>
      <select id="pCriticidade"><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select>
      <div class="hint">Defina o impacto da pendência no processo.</div>
      <select id="pTipo"><option value="seguranca">Segurança</option><option value="qualidade">Qualidade</option><option value="producao">Produção</option><option value="outra">Outra</option></select>
      <div class="hint">Classifique a pendência conforme o motivo principal.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">4</div><strong>Execução</strong></div>
      <input id="pTempoExec" placeholder="Ex: 2">
      <div class="hint">Horas de execução.</div>
      <input id="pTempoPrep" placeholder="Ex: 0.5">
      <div class="hint">Tempo de preparação.</div>
      <select id="pEsforco"><option value="leve">Leve</option><option value="medio">Médio</option><option value="pesado">Pesado</option></select>
      <div class="hint">Esforço físico da atividade.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">5</div><strong>Status inicial</strong></div>
      <select id="pStatus"><option value="aberta">Aberta</option><option value="aguardando_material">Aguardando material</option><option value="em_atendimento">Em atendimento</option><option value="aguardando_parada">Aguardando parada</option><option value="maquina_parada">Máquina parada</option></select>
      <div class="hint">Situação atual da atividade.</div>
    </div>

    <div class="step-card">
      <div class="step-head"><div class="step-num">6</div><strong>Materiais</strong></div>
      <div class="section-title">Busca inteligente de materiais</div>

      <div class="material-toolbar">
        <input id="pendBusca" placeholder="Buscar por código, descrição ou termo técnico">
        <input id="pendQtd" class="qty-box" type="number" min="1" step="1" value="1" placeholder="Qtd">
      </div>

      <div class="hint">Categorias com quantidade de itens</div>
      <div id="pendCategoriaChips" class="cat-chip-wrap"></div>
      <input type="hidden" id="pendCategoria" value="TODOS">

      <div class="row material-actions-row">
        <button type="button" class="small-btn secondary filtro-toggle-btn" onclick="toggleFiltroTecnicoMaterial('pend')">Filtro técnico</button>
      </div>

      <div id="filtroTecnicoPendBox" class="hidden">
        <div id="pendTechFields"></div>
      </div>

      <div class="hint">A busca aceita código, descrição, modelo e medidas técnicas.</div>
      <div id="pendResultados"></div>

      <div class="section-title">Materiais vinculados à pendência</div>
      <div id="listaMateriaisPendencia"></div>
    </div>

    <div class="module-panel"><button id="btnSalvarPendencia">Salvar pendência</button></div>`;

  document.getElementById("pendBusca").addEventListener("input", () => renderMaterialResults("pend", true));
  document.getElementById("pMaquina").addEventListener("input", () => renderMaterialResults("pend", true));
  document.getElementById("btnSalvarPendencia").addEventListener("click", salvarPendencia);

  renderCategoryButtons("pend");
  renderTechFilterFields("pend");
  renderMaterialResults("pend", true);
  renderListaMateriaisPendencia();
}
async function salvarPendencia(){
  const maquinaNome = document.getElementById("pMaquina").value.trim();
  const payload = {
    titulo:document.getElementById("pTitulo").value.trim(),
    maquina:maquinaNome,
    maquinaNome,
    classeMaquina:obterClasseMaquina(maquinaNome),
    setor:document.getElementById("pSetor").value,
    area:document.getElementById("pArea").value,
    criticidade:document.getElementById("pCriticidade").value,
    tipo:document.getElementById("pTipo").value,
    tempoExec:Number(document.getElementById("pTempoExec").value || 1),
    tempoPrep:Number(document.getElementById("pTempoPrep").value || 0),
    esforco:document.getElementById("pEsforco").value,
    status:document.getElementById("pStatus").value,
    maquinaParada:document.getElementById("pStatus").value === "maquina_parada",
    descricao:document.getElementById("pDesc").value.trim(),
    materiais:materiaisPendencia.map(m => ({ id:m.id, codigo:m.codigo, descricao:m.descricao, categoria:m.categoria, unidade:m.unidade || "", quantidade:m.quantidade })),
    execucao:"nao_iniciada",
    createdBy:currentUser.id || "",
    createdAt:new Date().toISOString()
  };
  if(!payload.setor || !payload.area || !payload.maquina || !payload.titulo) return alert("Preencha setor, área, máquina e título.");
  await addDoc(collection(db, "empresas", EMPRESA_ID, "pendencias"), payload);
  await loadPendencias();
  currentTab = "visao";
  buildMenu();
  render();
}
function renderMateriais(){
  matMaterialFiltroState = { categoria: "TODOS", mostrarFiltroTecnico: false };
  document.getElementById("cardCentral").innerHTML = `
    <div class="module-panel">
      <div class="section-title">Consulta inteligente de materiais</div>
      <div class="material-toolbar">
        <input id="matBusca" placeholder="Buscar por código, descrição ou parte do texto">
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
      <div class="hint">Mesma busca da Pendência, mas apenas para consulta rápida.</div>
      <div id="matResultados"></div>
    </div>`;
  document.getElementById("matBusca").addEventListener("input", () => renderMaterialResults("mat", false));
  renderCategoryButtons("mat");
  renderTechFilterFields("mat");
  renderMaterialResults("mat", false);
}
function renderCadastrarMateriais(){
  if(!userCanManage()){
    document.getElementById("cardCentral").innerHTML = `<div class="module-panel"><div class="muted">Acesso restrito.</div></div>`;
    return;
  }
  document.getElementById("cardCentral").innerHTML = `
    <div class="module-panel">
      <div class="section-title">Cadastrar material por texto</div>
      <input id="novoCodigo" placeholder="Código. Ex: PAR-M8X30">
      <input id="novoDescricao" placeholder="Descrição. Ex: Parafuso sextavado M8 x 30">
      <input id="novaCategoria" placeholder="Categoria. Ex: Fixação">
      <input id="novaUnidade" placeholder="Unidade. Ex: PC">
      <button id="btnNovoMaterial">Cadastrar material</button>
    </div>
    <div class="module-panel">
      <div class="section-title">Cadastro por CSV</div>
      <textarea id="csvMateriais" placeholder="codigo,descricao,categoria,unidade\nPAR-M8X30,Parafuso sextavado M8 x 30,Fixação,PC"></textarea>
      <button id="btnImportarCSV">Importar CSV</button>
      <div class="hint">Formato: codigo, descricao, categoria, unidade.</div>
    </div>`;
  document.getElementById("btnNovoMaterial").addEventListener("click", salvarMaterial);
  document.getElementById("btnImportarCSV").addEventListener("click", importarCSV);
}
async function salvarMaterial(){
  let codigo=document.getElementById("novoCodigo")?.value.trim() || "";
  const descricao=document.getElementById("novoDescricao")?.value.trim() || "";
  const categoria=(document.getElementById("novaCategoria")?.value.trim() || "") || inferCategoria(`${codigo} ${descricao}`);
  const unidade=document.getElementById("novaUnidade")?.value.trim() || "";
  if(!codigo || !descricao) return alert("Informe código e descrição.");
  try{
    codigo = normalizarCodigoMaterial(codigo);
  }catch(e){
    return alert(e.message || "Código inválido.");
  }
  if(materiais.some(m => String(parseMaterialEnhanced(m).codigo) === codigo)){
    return alert("Já existe material com esse código.");
  }
  const familiaBusca = gerarFamiliaBusca(descricao, categoria);
  await addDoc(collection(db,"materiais"), {
    nome:`${codigo} — ${descricao}`,
    codigo,
    descricao,
    categoria,
    familiaBusca,
    unidade,
    workspaceId:"default",
    createdAt:new Date().toISOString()
  });
  await loadMateriais();
  renderCadastrarMateriais();
}
async function importarCSV(){
  const raw = (document.getElementById("csvMateriais")?.value || "").trim();
  if(!raw) return alert("Cole o conteúdo CSV.");
  const linhas = raw.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if(linhas.length < 2) return alert("Informe cabeçalho e ao menos uma linha.");
  let count = 0;
  for(const linha of linhas.slice(1)){
    const cols = linha.split(",").map(x => x.trim());
    let codigo = cols[0] || "";
    const descricao = cols[1] || "";
    const categoria = cols[2] || inferCategoria(`${codigo} ${descricao}`);
    const unidade = cols[3] || "";
    if(!codigo || !descricao) continue;
    try{
      codigo = normalizarCodigoMaterial(codigo);
    }catch(e){
      continue;
    }
    await addDoc(collection(db,"materiais"), {
      nome:`${codigo} — ${descricao}`,
      codigo,
      descricao,
      categoria,
      familiaBusca: gerarFamiliaBusca(descricao, categoria),
      unidade,
      workspaceId:"default",
      createdAt:new Date().toISOString()
    });
    count++;
  }
  await loadMateriais();
  alert(`Importação concluída. Materiais importados: ${count}.`);
  renderCadastrarMateriais();
}

function gerarPlano(){
  const tarefas=[...pendencias].filter(p=>!statusBloqueado(p.status)).sort((a,b)=>prioridadeTotal(b)-prioridadeTotal(a));
  const manutentores = users.filter(u=>u.role==="manutentor" && u.ativo !== false);
  const base=(manutentores.length ? manutentores : []).map(u=>({nome:u.nome,setor:u.setor,area:u.area,horas:0,tarefas:[]}));
  tarefas.forEach(t=>{
    const needed=Number(t.quantidadeManutentores || 1);
    const horas=tempoReal(t);
    const candidatos=base.filter(b=>b.setor===t.setor && b.area===t.area).sort((a,b)=>a.horas-b.horas);
    for(let i=0;i<needed;i++){
      const alvo=candidatos[i] || candidatos[0];
      if(!alvo) continue;
      if(alvo.horas + horas <= 8){
        alvo.tarefas.push({titulo:t.titulo,horas,prioridade:prioridadeTotal(t),status:t.status});
        alvo.horas += horas;
      }
    }
  });
  planoDia=base;
}
function renderPlanejamento(){
  gerarPlano();
  document.getElementById("cardCentral").innerHTML = `<div class="module-panel">${planoDia.length ? planoDia.map(p=>`<div class="list-item"><strong>${esc(p.nome)}</strong><br>${badge(p.setor)} ${badge(p.area)}<div class="muted">Carga: ${p.horas.toFixed(1)}h / 8h</div><div style="margin-top:8px">${p.tarefas.length ? p.tarefas.map(t=>`${esc(t.titulo)} • ${t.horas.toFixed(1)}h • prioridade ${t.prioridade}`).join("<br>") : "Sem tarefas"}</div></div>`).join("") : `<div class="list-item">Sem programação.</div>`}</div>`;
}
function renderEquipe(){
  if(!planoDia.length) gerarPlano();
  const minha = userCanManage() ? planoDia : planoDia.filter(p=>p.nome===currentUser.nome);
  document.getElementById("cardCentral").innerHTML = `<div class="module-panel">${minha.length ? minha.map(p=>`<div class="list-item"><strong>${esc(p.nome)}</strong><br>${badge(p.setor || "-")} ${badge(p.area || "-")}<div class="muted">Carga atual: ${p.horas.toFixed(1)}h</div><div style="margin-top:8px">${p.tarefas.length ? p.tarefas.map(t=>`${esc(t.titulo)} • ${t.horas.toFixed(1)}h`).join("<br>") : "Sem tarefas"}</div></div>`).join("") : `<div class="list-item">Sem programação.</div>`}</div>`;
}


window.cadastrarUsuarioGestao = async function(){
  if(!currentUser || currentUser.role !== "gestor_global"){ alert("Acesso permitido somente para gestor global."); return; }
  try{
    const nome = document.getElementById("guNome").value.trim();
    const cartao = document.getElementById("guCartao").value.trim();
    const senha = document.getElementById("guSenha").value.trim();
    const role = document.getElementById("guRole").value;
    const setorVal = document.getElementById("guSetor").value;
    const areaVal = document.getElementById("guArea").value;
    const padrinhoVal = document.getElementById("guPadrinho").value;

    if(!nome || !cartao || !senha) throw new Error("Preencha nome, cartão ponto e senha.");
    if(!/^\d+$/.test(cartao)) throw new Error("Cartão ponto deve conter apenas números.");
    if(!/^\d+$/.test(senha)) throw new Error("Senha deve conter apenas números.");
    if(!setorVal || !areaVal) throw new Error("Selecione setor e área.");
    if(await existeCartaoPonto(cartao)) throw new Error("Já existe usuário com esse cartão ponto.");

    const setorObj = setores.find(s => String(s.id) === String(setorVal));
    const areaObj = areas.find(a => String(a.id) === String(areaVal));
    const padrinhoObj = areas.find(a => String(a.id) === String(padrinhoVal));

    await addDoc(collection(db, "users"), {
      nome, cartaoPonto: cartao, senhaNumerica: senha, role,
      setorId: setorObj?.id || "", setor: setorObj?.nome || setorObj?.id || "",
      areaId: areaObj?.id || "", area: areaObj?.nome || areaObj?.id || "",
      areaPadrinhoId: padrinhoObj?.id || "", areaPadrinho: padrinhoObj?.nome || "",
      empresaId: EMPRESA_ID, ativo: true, createdAt: new Date().toISOString()
    });
    await loadUsers();
    renderGestor();
    alert("Usuário cadastrado com sucesso.");
  }catch(e){
    alert(e.message || "Falha ao cadastrar usuário.");
  }
};
window.editarUsuarioPrompt = async function(userId){
  if(!currentUser || currentUser.role !== "gestor_global"){ alert("Acesso permitido somente para gestor global."); return; }
  const u = users.find(x => String(x.id) === String(userId));
  if(!u) return alert("Usuário não encontrado.");
  const nome = prompt("Nome", u.nome || ""); if(nome === null) return;
  const cartao = prompt("Cartão ponto", u.cartaoPonto || ""); if(cartao === null) return;
  const senha = prompt("Senha numérica", u.senhaNumerica || ""); if(senha === null) return;
  const setor = prompt("Setor", u.setor || ""); if(setor === null) return;
  const area = prompt("Área", u.area || ""); if(area === null) return;
  const padrinho = prompt("Área padrinho", u.areaPadrinho || ""); if(padrinho === null) return;
  const role = prompt("Perfil (manutentor, gestor, gestor_global)", u.role || "manutentor"); if(role === null) return;
  if(!/^\d+$/.test(String(cartao).trim())) return alert("Cartão ponto deve conter apenas números.");
  if(!/^\d+$/.test(String(senha).trim())) return alert("Senha deve conter apenas números.");
  if(await existeCartaoPonto(cartao, userId)) return alert("Já existe usuário com esse cartão ponto.");
  await updateDoc(doc(db, "users", userId), {
    nome: String(nome).trim(),
    cartaoPonto: String(cartao).trim(),
    senhaNumerica: String(senha).trim(),
    setor: String(setor).trim(),
    area: String(area).trim(),
    areaPadrinho: String(padrinho).trim(),
    role: String(role).trim()
  });
  await loadUsers();
  renderGestor();
};
window.alternarStatusUsuario = async function(userId, ativoNovo){
  if(!currentUser || currentUser.role !== "gestor_global"){ alert("Acesso permitido somente para gestor global."); return; }
  await updateDoc(doc(db, "users", userId), { ativo: !!ativoNovo });
  await loadUsers();
  renderGestor();
};
function renderGestor(){
  if(!userCanManage()){
    document.getElementById("cardCentral").innerHTML = `<div class="module-panel"><div class="muted">Acesso restrito.</div></div>`;
    return;
  }
  const manutentores=users.filter(u=>u.role==="manutentor").length;
  const gestores=users.filter(u=>u.role==="gestor").length;
  const globais=users.filter(u=>u.role==="gestor_global").length;
  const podeCadastrar = currentUser && currentUser.role === "gestor_global";

  document.getElementById("cardCentral").innerHTML = `
    <div class="kpis">
      <div class="kpi"><div class="num">${users.length}</div><div>Usuários</div></div>
      <div class="kpi"><div class="num">${manutentores}</div><div>Manutentores</div></div>
      <div class="kpi"><div class="num">${gestores}</div><div>Gestores</div></div>
      <div class="kpi"><div class="num">${globais}</div><div>Gestor Global</div></div>
    </div>

    ${podeCadastrar ? `
    <div class="module-panel">
      <div class="section-title">Cadastro de usuários — gestor global</div>
      <div class="inline-form">
        <input id="guNome" placeholder="Nome completo">
        <input id="guCartao" placeholder="Cartão ponto">
        <input id="guSenha" placeholder="Senha numérica">
        <select id="guRole">
          <option value="manutentor">Manutentor</option>
          <option value="gestor">Gestor</option>
          <option value="gestor_global">Gestor Global</option>
        </select>
        <select id="guSetor"><option value="">Selecione o setor</option></select>
        <select id="guArea"><option value="">Selecione a área</option></select>
        <select id="guPadrinho"><option value="">Sem padrinho</option></select>
      </div>
      <button id="btnCadastrarUsuarioGestao">Cadastrar usuário</button>
      <div class="hint">Criação manual controlada pelo gestor global.</div>
    </div>` : `
    <div class="module-panel">
      <div class="section-title">Cadastro de usuários</div>
      <div class="muted">Somente o gestor global pode criar, editar, ativar ou inativar usuários.</div>
    </div>`}

    <div class="module-panel">
      <div class="section-title">Lista de usuários</div>
      <div class="user-grid">
        ${users.map(u=>`
          <div class="user-card">
            <strong>${esc(u.nome || "-")}</strong>
            <div class="user-meta">Cartão: ${esc(u.cartaoPonto || "-")}</div>
            <div class="user-meta">Perfil: ${esc(u.role || "-")}</div>
            <div class="user-meta">Setor: ${esc(u.setor || "-")} • Área: ${esc(u.area || "-")}</div>
            <div class="user-meta">Padrinho: ${esc(u.areaPadrinho || "") || "não"}</div>
            <div class="user-meta">Status: ${(u.ativo === false) ? "inativo" : "ativo"}</div>
            ${podeCadastrar ? `<div class="row">
              <button class="small-btn" onclick="editarUsuarioPrompt('${esc(u.id)}')">Editar</button>
              <button class="small-btn secondary" onclick="alternarStatusUsuario('${esc(u.id)}', ${u.ativo === false ? 'true' : 'false'})">${u.ativo === false ? "Ativar" : "Inativar"}</button>
            </div>` : ``}
          </div>`).join("")}
      </div>
    </div>`;
  if(podeCadastrar){
    bindCadastroEstrutura("gu");
    document.getElementById("btnCadastrarUsuarioGestao").addEventListener("click", cadastrarUsuarioGestao);
  }
}
function renderConfig(){
  const totalUsers = users.length;
  const manutentores = users.filter(u => u.role === "manutentor").length;
  const gestores = users.filter(u => u.role === "gestor").length;
  const globais = users.filter(u => u.role === "gestor_global").length;
  document.getElementById("cardCentral").innerHTML = `
    <div class="config-grid">
      <div class="config-card">
        <div class="section-title">Perfil do usuário (somente em Configurações)</div>
        <div class="list-item"><strong>Empresa:</strong> ${esc(currentUser?.empresaId || "PROMETEON")}</div>
        <div class="list-item"><strong>Nome:</strong> ${esc(currentUser?.nome || "-")}</div>
        <div class="list-item"><strong>Cartão ponto:</strong> ${esc(currentUser?.cartaoPonto || "-")}</div>
        <div class="list-item"><strong>Perfil:</strong> ${esc(currentUser?.role || "-")}</div>
        <div class="list-item"><strong>Setor:</strong> ${esc(currentUser?.setor || "-")}</div>
        <div class="list-item"><strong>Área:</strong> ${esc(currentUser?.area || "-")}</div>
        <div class="list-item"><strong>Padrinho:</strong> ${esc(currentUser?.areaPadrinho || "não")}</div>
      </div>
      <div class="config-card">
        <div class="section-title">Resumo organizacional</div>
        <div class="list-item"><strong>Usuários:</strong> ${totalUsers}</div>
        <div class="list-item"><strong>Manutentores:</strong> ${manutentores}</div>
        <div class="list-item"><strong>Gestores:</strong> ${gestores}</div>
        <div class="list-item"><strong>Gestor Global:</strong> ${globais}</div>
      </div>
      <div class="config-card">
        <div class="section-title">Ações de sistema</div>
        <button class="small-btn action-danger" onclick="logout()">Sair do sistema</button>
      </div>
    </div>`;
}

(function bootstrap(){
  const session = loadSession();
  if(session){
    currentUser = session;
    document.getElementById("authView").classList.add("hidden");
    document.getElementById("appView").classList.remove("hidden");
    preload().then(() => {
      const refreshed = users.find(u => u.id === session.id || u.cartaoPonto === session.cartaoPonto) || session;
      currentUser = refreshed;
      saveSession(currentUser);
      buildMenu();
      render();
      setTimeout(centerActiveMenu, 80);
    }).catch(() => {
      clearSession();
      currentUser = null;
      document.getElementById("authView").classList.remove("hidden");
      document.getElementById("appView").classList.add("hidden");
    });
  }else{
    document.getElementById("authView").classList.remove("hidden");
    document.getElementById("appView").classList.add("hidden");
    loadSetores()
      .then(() => loadAreas())
      .then(() => bindCadastroEstrutura("cad"))
      .catch((e) => {
        console.error("Erro no bootstrap de setores/áreas:", e);
        setMsg("Não foi possível carregar a estrutura de cadastro.", "error");
      });
  }
})();


window.criarEstruturaBase = async function(){
  setMsg("Estrutura base disponível apenas para gestor global.", "error");
  return;

  try{
    setMsg("Criando estrutura base...", "loading");
    await garantirEstruturaBase();
    bindCadastroEstrutura("cad");
    setMsg("Estrutura base criada com sucesso. Agora selecione setor e área.", "ok");
  }catch(e){
    console.error(e);
    setMsg("Falha ao criar estrutura base.", "error");
  }
};


document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("btnLogin");
  if(btn){
    btn.onclick = null;
    btn.addEventListener("click", loginInterno);
  }
});


function updateCarouselActiveByScroll(){
  const menu = document.getElementById("menuCarousel");
  if(!menu) return;
  const items = Array.from(menu.querySelectorAll(".item"));
  if(!items.length) return;
  const menuRect = menu.getBoundingClientRect();
  const center = menuRect.left + menuRect.width / 2;
  let best = null;
  let bestDist = Infinity;
  items.forEach(item => {
    const r = item.getBoundingClientRect();
    const itemCenter = r.left + r.width / 2;
    const dist = Math.abs(itemCenter - center);
    item.classList.remove("near-active");
    if(dist < bestDist){
      bestDist = dist;
      best = item;
    }
  });
  if(best){
    items.forEach(i => i.classList.remove("scroll-active"));
    best.classList.add("scroll-active");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const menu = document.getElementById("menuCarousel");
  if(menu){
    menu.addEventListener("scroll", () => {
      window.clearTimeout(window.__menuSnapTimer);
      window.__menuSnapTimer = setTimeout(updateCarouselActiveByScroll, 40);
    }, { passive: true });
    setTimeout(updateCarouselActiveByScroll, 250);
  }
});


function renderWithTransition(){
  const card = document.getElementById("cardCentral");
  if(!card){ return render(); }
  card.classList.add("content-fade-out");
  setTimeout(() => {
    card.classList.remove("content-fade-out");
    render();
    applyCardCascade();
    updateFixedLayoutSpacing();
  }, 120);
}

function applyCardCascade(){
  const root = document.getElementById("cardCentral");
  if(!root) return;
  const els = root.querySelectorAll(".module-panel, .list-item, .step-card, .config-card, .user-card, .kpi, .material-row, .material-added");
  els.forEach((el, i) => {
    el.classList.remove("enter-cascade");
    void el.offsetWidth;
    el.style.animationDelay = `${Math.min(i * 0.04, 0.28)}s`;
    el.classList.add("enter-cascade");
  });
}

function syncCarouselActiveByCenter(){
  const menu = document.getElementById("menuCarousel");
  if(!menu) return;
  const items = Array.from(menu.querySelectorAll(".item"));
  if(!items.length) return;
  items.forEach(item => item.classList.remove("focus-near"));
  const rect = menu.getBoundingClientRect();
  const center = rect.left + rect.width / 2;
  let bestItem = null;
  let bestDist = Infinity;
  items.forEach(item => {
    const r = item.getBoundingClientRect();
    const c = r.left + r.width / 2;
    const d = Math.abs(c - center);
    if(d < bestDist){
      bestDist = d;
      bestItem = item;
    }
  });
  if(bestItem && !bestItem.classList.contains("active")){
    items.forEach(i => i.classList.remove("active"));
    bestItem.classList.add("active");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const menu = document.getElementById("menuCarousel");
  if(menu){
    menu.addEventListener("scroll", () => {
      clearTimeout(window.__premiumMenuTimer);
      window.__premiumMenuTimer = setTimeout(syncCarouselActiveByCenter, 60);
    }, { passive: true });
  }

  document.addEventListener("click", (ev) => {
    const item = ev.target.closest("#menuCarousel .item");
    if(item && navigator.vibrate){
      navigator.vibrate(8);
    }
  });

  setTimeout(() => {
    applyCardCascade();
    syncCarouselActiveByCenter();
  }, 250);
});


function updateFixedLayoutSpacing(){
  const topo = document.getElementById("topo");
  const card = document.getElementById("cardCentral");
  const wrap = document.querySelector(".carousel-wrap");
  if(!card) return;

  const topH = (document.body.classList.contains("inicio-fixo") || !topo || getComputedStyle(topo).display === "none")
    ? 0
    : Math.ceil(topo.getBoundingClientRect().height || 0);

  const bottomH = wrap ? Math.ceil(wrap.getBoundingClientRect().height || 0) : 0;

  if(document.body.classList.contains("inicio-fixo")){
    card.style.paddingTop = "0px";
    card.style.paddingBottom = bottomH + "px";
    card.style.minHeight = "calc(100vh - " + bottomH + "px)";
  }else{
    card.style.paddingTop = topH + "px";
    card.style.paddingBottom = bottomH + "px";
  }
}

window.addEventListener("resize", updateFixedLayoutSpacing);
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(updateFixedLayoutSpacing, 120);
  setTimeout(updateFixedLayoutSpacing, 400);
});


function materialNumero(v){
  if(v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function extractTechFromDescription(descricao, categoria=""){
  const d = normalizeTerm(descricao);
  const cat = normalizeTerm(categoria);

  const tech = {
    tipo: "",
    modelo: "",
    diametro: null,
    comprimento: null,
    sistema: d.includes("pol") || d.includes('"') ? "pol" : "mm",
    diametroInterno: null,
    diametroExterno: null,
    largura: null,
    espessura: null,
    tensao: null,
    saida: "",
    rosca: "",
    perfil: "",
    vias: "",
    posicoes: ""
  };

  const mBolt = d.match(/m\s*(\d+(?:[\.,]\d+)?)\s*[x×]\s*(\d+(?:[\.,]\d+)?)/i);
  if(mBolt){
    tech.diametro = materialNumero(mBolt[1]);
    tech.comprimento = materialNumero(mBolt[2]);
    tech.rosca = `M${mBolt[1].replace(",", ".")}`;
  }

  const dim3 = d.match(/(\d+(?:[\.,]\d+)?)\s*[x×]\s*(\d+(?:[\.,]\d+)?)\s*[x×]\s*(\d+(?:[\.,]\d+)?)/);
  if(dim3){
    if(cat.includes("rol") || cat.includes("retentor") || cat.includes("oring") || cat.includes("o-ring")){
      tech.diametroInterno = materialNumero(dim3[1]);
      tech.diametroExterno = materialNumero(dim3[2]);
      tech.largura = materialNumero(dim3[3]);
      tech.espessura = materialNumero(dim3[3]);
    }
  }

  const modelBearing = d.match(/\b(6\d{3}|62\d{2}|63\d{2}|64\d{2}|nu\d+|nj\d+)\b/i);
  if(modelBearing) tech.modelo = modelBearing[1].toUpperCase();

  const tensao = d.match(/(\d+)\s*v\b/i);
  if(tensao) tech.tensao = materialNumero(tensao[1]);

  if(d.includes("allen")) tech.tipo = "allen";
  else if(d.includes("sext")) tech.tipo = "sextavado";
  else if(d.includes("frances")) tech.tipo = "frances";
  else if(d.includes("sensor")) tech.tipo = "sensor";
  else if(cat.includes("rol")) tech.tipo = "rolamento";
  else if(cat.includes("retentor")) tech.tipo = "retentor";
  else if(cat.includes("paraf")) tech.tipo = "parafuso";

  if(d.includes("pnp")) tech.saida = "PNP";
  else if(d.includes("npn")) tech.saida = "NPN";

  const rosca = d.match(/\bm\s*(\d+(?:[\.,]\d+)?)\b/i);
  if(!tech.rosca && rosca) tech.rosca = `M${rosca[1].replace(",", ".")}`;

  const perfil = d.match(/\b([abcxpz]{1,3})[-\s]?(\d{1,3})\b/i);
  if(perfil && (cat.includes("correia") || cat.includes("polia"))){
    tech.perfil = perfil[1].toUpperCase();
    if(!tech.comprimento) tech.comprimento = materialNumero(perfil[2]);
  }

  const valvula = d.match(/\b(\d\/\d)\b/);
  if(valvula){
    const partes = valvula[1].split("/");
    tech.vias = partes[0];
    tech.posicoes = partes[1];
  }

  const m12 = d.match(/\bm\s*(12|8|18|30)\b/i);
  if((cat.includes("sensor") || d.includes("sensor")) && m12){
    tech.rosca = `M${m12[1]}`;
  }

  return tech;
}

function parseMaterialEnhanced(raw){
  const base = parseMaterialBase(raw);
  const tech = extractTechFromDescription(base.descricao, base.categoria);
  const classeList = Array.isArray(raw.classesMaquina) ? raw.classesMaquina : (
    typeof raw.classeMaquina === "string" && raw.classeMaquina.trim() ? [raw.classeMaquina.trim().toUpperCase()] : []
  );
  let codigoNormalizado = base.codigo;
  try{
    codigoNormalizado = normalizarCodigoMaterial(base.codigo);
  }catch(e){
    codigoNormalizado = String(base.codigo || "");
  }
  return {
    ...base,
    codigo: codigoNormalizado,
    familiaBusca: String(raw.familiaBusca || gerarFamiliaBusca(base.descricao, base.categoria)),
    tecnico: {
      ...tech,
      ...(raw.tecnico || {})
    },
    classesMaquina: classeList
  };
}

function getCategoriaDisplayCounts(lista){
  const counts = {};
  lista.forEach(m => {
    const c = getDisplayMaterialCategory(m);
    counts[c] = (counts[c] || 0) + 1;
  });
  return counts;
}

