#!/usr/bin/env node
// Robô de teste do YA Finanças — lançamento em lote + colar lista.
// Carrega o index.html num DOM simulado (jsdom) com Supabase FALSO (mock):
// nenhum dado real é tocado, nenhum login real é usado.
// Uso: cd testes && npm install && node robo-teste-lote.mjs
// Saída: relatorio-teste-lote.json e relatorio-teste-lote.md nesta pasta.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "..");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const checks = [];
function check(nome, ok, detalhe = "") {
  checks.push({ nome, ok: !!ok, detalhe: String(detalhe) });
  console.log(`${ok ? "✅" : "❌"} ${nome}${detalhe ? " — " + detalhe : ""}`);
}

// ---------- Supabase mock injetado antes do script principal ----------
const MOCK = `
<script>
window.__inserts = [];
window.__failInsert = false;
window.__db = {
  lancamentos: [
    { id: 1, descricao: "Padaria", valor: 18.5, categoria: "🍽️ Alimentação", tipo: "variavel",
      conta: "va", pessoa: "Yudi", data: "2026-12-20", data_vencimento: "2026-12-20",
      pago: true, data_pagamento: "2026-12-20", user_id: "robo" }
  ],
  cofres: [], cofre_movs: [], limites: [], recorrencias: [], cartoes: []
};
let __nextId = 100;
function __query(table, op, payload) {
  const q = {
    select: () => q, order: () => q, eq: () => q, gte: () => q, in: () => q,
    then: (resolve) => {
      if (op === "insert") {
        if (window.__failInsert) return resolve({ data: null, error: { message: "falha simulada do robo" } });
        const rows = (Array.isArray(payload) ? payload : [payload]).map(r => ({ id: __nextId++, ...r }));
        window.__db[table].push(...rows);
        window.__inserts.push({ table, rows: JSON.parse(JSON.stringify(rows)) });
        return resolve({ data: rows, error: null });
      }
      if (op === "select") return resolve({ data: [...(window.__db[table] || [])], error: null });
      return resolve({ data: null, error: null });
    }
  };
  return q;
}
window.supabase = {
  createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "robo", email: "robo@teste.local" } } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async () => ({ data: {}, error: null }),
      signUp: async () => ({ data: {}, error: null }),
      signOut: async () => ({ error: null }),
    },
    from: (table) => ({
      select: () => __query(table, "select"),
      insert: (rows) => __query(table, "insert", rows),
      update: (p) => __query(table, "update", p),
      delete: () => __query(table, "delete"),
      upsert: (p) => __query(table, "upsert", p),
    }),
    channel: () => { const c = { on: () => c, subscribe: () => c }; return c; },
    removeChannel: () => {},
  })
};
window.Chart = class { constructor() {} destroy() {} };
window.jspdf = { jsPDF: class {} };
HTMLCanvasElement.prototype.getContext = () => ({});
Element.prototype.scrollIntoView = () => {};
</script>
`;

let html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
html = html.replace(/<script[^>]*\bsrc=[^>]*><\/script>/gi, ""); // sem CDN: teste determinístico
html = html.replace("<head>", "<head><script>window.tailwind = {};</script>"); // stub do config do Tailwind
if (!html.includes("<!-- SCRIPT LOGIC -->")) throw new Error("âncora SCRIPT LOGIC não encontrada");
html = html.replace("<!-- SCRIPT LOGIC -->", MOCK + "\n  <!-- SCRIPT LOGIC -->");
fs.writeFileSync(path.join(aqui, "pagina-teste.html"), html);

const errosPagina = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => {
  const msg = String(e.detail?.message || e.message || e);
  if (!/Could not load|not implemented/i.test(msg)) errosPagina.push(msg);
});
vc.on("error", (...args) => errosPagina.push(args.join(" ")));

const dom = new JSDOM(html, {
  url: "https://robo.local/",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: vc,
});
const { window } = dom;
const { document } = window;
const $ = (id) => document.getElementById(id);
const linhasLote = () => [...$("lote-linhas").children];
const lerLinha = (row) => ({
  desc: row.querySelector(".lote-desc").value,
  valor: row.querySelector(".lote-valor").value,
  data: row.querySelector(".lote-data").value,
  conta: row.querySelector(".lote-conta").value,
  pessoa: row.querySelector(".lote-pessoa").value,
  categoria: row.querySelector(".lote-categoria").value,
});

await sleep(800); // auth mock + carregarDados + render

check("Página abre e card do lote monta", linhasLote().length >= 1);
check("App entra logado (mock) e mostra painel", !$("app-container").classList.contains("hidden"));
check("Começa com 1 linha vazia e Salvar desabilitado",
  linhasLote().length === 1 && $("lote-salvar").disabled, $("lote-resumo").textContent);

// ---- Colar lista do fim de semana (segunda = 2026-12-28) ----
$("lote-data").value = "2026-12-28";
$("lote-texto").value = [
  "sábado mercado 180 VA",
  "domingo iFood 65",
  "gasolina 100 VC",
  "cinema 40 casal",
].join("\n");
$("lote-parse").click();
await sleep(300);

const colado = linhasLote().map(lerLinha);
check("Colar lista cria 4 linhas", colado.length === 4, colado.map(l => l.desc).join(", "));
const [mercado, ifood, gasolina, cinema] = colado;
check("Sábado mercado 180 VA interpretado",
  mercado?.desc === "Mercado" && mercado?.valor === "180" && mercado?.data === "2026-12-26" &&
  mercado?.conta === "va" && mercado?.categoria.includes("Alimentação"), JSON.stringify(mercado));
check("Domingo iFood 65 interpretado",
  ifood?.desc === "IFood" && ifood?.data === "2026-12-27" && ifood?.categoria.includes("Alimentação"), JSON.stringify(ifood));
check("Gasolina 100 VC vira Transporte",
  gasolina?.conta === "vc" && gasolina?.categoria.includes("Transporte"), JSON.stringify(gasolina));
check("Cinema 40 casal vira Casal/Lazer",
  cinema?.pessoa === "Casal" && cinema?.categoria.includes("Lazer"), JSON.stringify(cinema));
check("Resumo mostra 4 lançamentos e total R$ 385",
  $("lote-resumo").textContent.includes("4") && $("lote-resumo").textContent.includes("385") && !$("lote-salvar").disabled,
  $("lote-resumo").textContent);

// ---- Salvar todos ----
$("lote-salvar").click();
await sleep(800);
const loteSalvo = window.__inserts.find(i => i.table === "lancamentos");
check("Salvar todos faz 1 insert com 4 linhas", !!loteSalvo && loteSalvo.rows.length === 4,
  `inserts=${window.__inserts.length}`);
check("Linhas salvas com user_id, pago e datas certas",
  loteSalvo?.rows.every(r => r.user_id === "robo" && r.pago === true && r.data_pagamento) &&
  loteSalvo?.rows[0].descricao === "Mercado" && loteSalvo?.rows[0].valor === 180 && loteSalvo?.rows[0].conta === "va",
  JSON.stringify(loteSalvo?.rows?.[0]));
check("Depois de salvar volta pra 1 linha vazia", linhasLote().length === 1);
check("Toast de sucesso aparece", /Tudo lançado/.test($("toasts").textContent),
  $("toasts").textContent.trim().slice(0, 120));
check("Banco mock ficou com seed + 4", window.__db.lancamentos.length === 5,
  `total=${window.__db.lancamentos.length}`);

// ---- Lançamento manual em lote com Enter + histórico ----
const row = linhasLote()[0];
const desc = row.querySelector(".lote-desc");
desc.focus();
desc.value = "Padaria";
desc.dispatchEvent(new window.Event("change", { bubbles: true }));
desc.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
check("Enter na descrição vai pro valor", document.activeElement === row.querySelector(".lote-valor"));
check("Histórico preenche categoria/carteira (Padaria → Alimentação/VA)",
  row.querySelector(".lote-categoria").value.includes("Alimentação") && row.querySelector(".lote-conta").value === "va",
  `${row.querySelector(".lote-categoria").value} / ${row.querySelector(".lote-conta").value}`);
const valor = row.querySelector(".lote-valor");
valor.value = "25,50";
valor.dispatchEvent(new window.Event("input", { bubbles: true }));
valor.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
await sleep(200);
check("Enter no valor abre próxima linha com foco",
  linhasLote().length === 2 && document.activeElement?.classList?.contains("lote-desc"),
  $("lote-resumo").textContent);

// ---- Aviso de duplicado ----
$("lote-texto").value = "sábado mercado 180 VA";
$("lote-parse").click();
await sleep(300);
const ultima = linhasLote().at(-1);
check("Aviso de duplicado aparece pra lançamento igual",
  !ultima.querySelector(".lote-aviso").classList.contains("hidden") &&
  ultima.querySelector(".lote-desc").value === "Mercado");

// ---- Erro ao salvar preserva as linhas ----
window.__failInsert = true;
const antes = linhasLote().length;
$("lote-salvar").click();
await sleep(800);
check("Se o Supabase falhar, linhas não somem", linhasLote().length === antes && antes > 0,
  `${antes} → ${linhasLote().length}`);
check("Erro mostra toast de falha", /Erro ao salvar/.test($("toasts").textContent),
  $("toasts").textContent.trim().slice(0, 120));
window.__failInsert = false;

// ---- Limpar ----
$("lote-limpar").click();
await sleep(200);
check("Limpar volta pra 1 linha vazia",
  linhasLote().length === 1 && document.querySelector(".lote-desc").value === "");

check("Sem erros de JavaScript na página", errosPagina.length === 0,
  errosPagina.join(" | ").slice(0, 300));

const passou = checks.filter(c => c.ok).length;
const relatorio = {
  quando: new Date().toISOString(),
  arquivo: "index.html (cópia local, Supabase mock em jsdom — nenhum dado real)",
  total: checks.length, passou, falhou: checks.length - passou,
  checks, errosPagina,
};
fs.writeFileSync(path.join(aqui, "relatorio-teste-lote.json"), JSON.stringify(relatorio, null, 2));
fs.writeFileSync(path.join(aqui, "relatorio-teste-lote.md"),
  `# Robô de teste — lançamento em lote + colar lista\n\n` +
  `Rodado em ${relatorio.quando} · **${passou}/${checks.length} checks passaram**\n\n` +
  checks.map(c => `- ${c.ok ? "✅" : "❌"} ${c.nome}${c.detalhe ? ` — ${c.detalhe}` : ""}`).join("\n") +
  `\n\n> Teste com Supabase falso (mock) em DOM simulado (jsdom). Nenhum dado real foi tocado.\n`);

console.log(`\n🤖 Robô terminou: ${passou}/${checks.length} checks passaram.`);
window.close();
process.exit(passou === checks.length ? 0 : 1);
