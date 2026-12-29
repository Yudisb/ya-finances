# Robô de teste — lançamento em lote + colar lista

Rodado em 2026-12-29T18:52:42.001Z · **22/22 checks passaram**

- ✅ Página abre e card do lote monta
- ✅ App entra logado (mock) e mostra painel
- ✅ Começa com 1 linha vazia e Salvar desabilitado — Nenhuma linha pronta ainda. Preenche descrição e valor.
- ✅ Colar lista cria 4 linhas — Mercado, IFood, Gasolina, Cinema
- ✅ Sábado mercado 180 VA interpretado — {"desc":"Mercado","valor":"180","data":"2026-12-26","conta":"va","pessoa":"Yudi","categoria":"🍽️ Alimentação"}
- ✅ Domingo iFood 65 interpretado — {"desc":"IFood","valor":"65","data":"2026-12-27","conta":"salario","pessoa":"Yudi","categoria":"🍽️ Alimentação"}
- ✅ Gasolina 100 VC vira Transporte — {"desc":"Gasolina","valor":"100","data":"2026-12-28","conta":"vc","pessoa":"Yudi","categoria":"🚗 Transporte"}
- ✅ Cinema 40 casal vira Casal/Lazer — {"desc":"Cinema","valor":"40","data":"2026-12-28","conta":"salario","pessoa":"Casal","categoria":"🍦 Lazer"}
- ✅ Resumo mostra 4 lançamentos e total R$ 385 — 4 lançamentos prontos · Gastos R$ 385,00
- ✅ Salvar todos faz 1 insert com 4 linhas — inserts=1
- ✅ Linhas salvas com user_id, pago e datas certas — {"id":100,"descricao":"Mercado","valor":180,"categoria":"🍽️ Alimentação","tipo":"variavel","conta":"va","pessoa":"Yudi","data":"2026-12-26","data_vencimento":"2026-12-26","pago":true,"data_pagamento":"2026-12-29","user_id":"robo"}
- ✅ Depois de salvar volta pra 1 linha vazia
- ✅ Toast de sucesso aparece — 4 linhas criadasConfere e clica em Salvar todos.Tudo lançado! 🎉4 lançamentos salvos de uma vez.
- ✅ Banco mock ficou com seed + 4 — total=5
- ✅ Enter na descrição vai pro valor
- ✅ Histórico preenche categoria/carteira (Padaria → Alimentação/VA) — 🍽️ Alimentação / va
- ✅ Enter no valor abre próxima linha com foco — 1 lançamento pronto · Gastos R$ 25,50
- ✅ Aviso de duplicado aparece pra lançamento igual
- ✅ Se o Supabase falhar, linhas não somem — 2 → 2
- ✅ Erro mostra toast de falha — 4 linhas criadasConfere e clica em Salvar todos.Tudo lançado! 🎉4 lançamentos salvos de uma vez.1 linha criadaConfere e 
- ✅ Limpar volta pra 1 linha vazia
- ✅ Sem erros de JavaScript na página

> Teste com Supabase falso (mock) em DOM simulado (jsdom). Nenhum dado real foi tocado.
