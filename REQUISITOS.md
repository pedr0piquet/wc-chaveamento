# Requisitos — chaveamento

Levantados a partir do código atual (`src/`, `test/`, `index.html`). Status: ✅ implementado e coberto por teste · 🟡 implementado sem teste · ⬜ pendente.

## 1. Objetivo

Biblioteca JavaScript para (a) sortear grupos a partir de potes respeitando restrições e (b) montar e conduzir chaves eliminatórias. Caso de uso principal: Copa do Mundo Feminina 2027 (Brasil). Também deve servir para torneios genéricos (lista de nomes, Libertadores etc.).

## 2. Requisitos funcionais

### 2.1 Aleatoriedade (`rng.js`)

| ID | Requisito | Status |
|---|---|---|
| RF-01 | O sorteio aceita uma seed (número ou texto); mesma seed ⇒ mesmo resultado. | ✅ |
| RF-02 | Sem seed, usa `Date.now()`. Também aceita uma função `rng()` externa. | 🟡 |
| RF-03 | Embaralhamento uniforme (Fisher–Yates) sem alterar o array original. | 🟡 |

### 2.2 Restrições (`constraints.js`)

| ID | Requisito | Status |
|---|---|---|
| RF-10 | Restrição = função `(team, group) => boolean` (true = pode entrar). Qualquer função nesse formato é aceita. | ✅ |
| RF-11 | `maxPer(attr, { default, limits })`: no máximo N times com o mesmo valor de atributo por grupo; limite por valor configurável. Time sem o atributo é livre. | ✅ |
| RF-12 | `maxPerConfed()`: regra FIFA — 1 por confederação, UEFA até 2 (padrão). | ✅ |
| RF-13 | `keepApart(ids)`: os times listados nunca caem no mesmo grupo. | ✅ |
| RF-14 | `all(...)`: combina restrições. | 🟡 |
| RF-15 | Restrições recebem também todos os grupos (`(team, group, groups)`), para regras entre grupos. | ✅ |
| RF-16 | `maxPer` aceita lista de valores (vaga de repescagem com 2 confederações conta para as duas). | ✅ |
| RF-17 | `oppositeHalves(pares, metades)`: 1º×2º e 3º×4º do ranking em chaves opostas do mata-mata. | ✅ |
| RF-18 | `minPer(attr, valor, { total, groupSize })`: todo grupo termina com pelo menos um; vaga de repescagem cuja lista inclui o valor conta (como a FIFA fez no grupo A de 2027). | ✅ |

### 2.3 Sorteio de grupos (`drawGroups`)

| ID | Requisito | Status |
|---|---|---|
| RF-20 | Entrada: potes ordenados; cada pote tem exatamente `groupCount` times. | ✅ |
| RF-21 | Cada grupo recebe exatamente um time de cada pote. Posição no grupo configurável por grupo/pote (`positions`, Apêndice B da FIFA); padrão = número do pote. | ✅ |
| RF-22 | Times pré-fixados (`fixed: { BRA: 'A' }`) são alocados antes do sorteio (anfitrião em A1). | ✅ |
| RF-23 | Sorteio pote a pote, ordem aleatória dentro do pote; cada time vai para o **primeiro** grupo (A, B, C...) válido — estilo FIFA. | ✅ |
| RF-24 | Um grupo só é válido se o restante do sorteio ainda tiver solução (backtracking com MRV, emparelhamento perfeito por pote e memória de estados sem solução). O sorteio nunca trava no último pote e leva milissegundos. | ✅ |
| RF-25 | Se não houver solução, erro claro ("Sorteio impossível... travou em X"). | ✅ |
| RF-26 | Validações de entrada: time repetido, pote com tamanho errado, time fixo fora dos potes, time fixo que viola restrição. | 🟡 |
| RF-27 | Nomes de grupo customizáveis (`groupNames`); padrão A, B, C... | 🟡 |
| RF-28 | Retorna `log` com a ordem do sorteio (time, pote, grupo, fixo?) para revelar passo a passo. | ✅ |
| RF-29 | Cada passo do `log` traz os grupos pulados e o motivo: já tem time do pote, regra violada ou travaria o resto do sorteio. | ✅ |

### 2.4 Sorteio de confrontos (`drawPairs`)

| ID | Requisito | Status |
|---|---|---|
| RF-30 | Sorteia pares mandante × visitante (ex.: 1º × 2º colocados) com restrições (ex.: não repetir grupo nem país). | ✅ |
| RF-31 | Retorna `[[a, b], ...]` sem os metadados internos (`pot`, `position`). | 🟡 |

### 2.5 Mata-mata (`knockout.js`)

| ID | Requisito | Status |
|---|---|---|
| RF-40 | `seedOrder(n)`: ordem clássica de cabeças de chave (1 e 2 só se cruzam na final). | ✅ |
| RF-41 | `seededPairs(lista)`: lista em ordem de força → 1ª rodada; completa com *bye* até a próxima potência de 2; melhores recebem os byes. | ✅ |
| RF-42 | `pairsFromGroups(classificação, tabela)`: monta a 1ª rodada a partir de códigos `'1A'`, `'2C'`...; erro se a posição não existe. | ✅ |
| RF-43 | `createBracket(pares)`: exige potência de 2 jogos; cria todas as rodadas com nomes padrão (Oitavas, Quartas, Semifinal, Final) ou customizados. | ✅ |
| RF-44 | Byes da 1ª rodada avançam automaticamente. | ✅ |
| RF-45 | `setWinner` é imutável (retorna nova chave), avança o vencedor para o jogo `floor(i/2)` da rodada seguinte. | ✅ |
| RF-46 | Alterar um resultado antigo limpa em cascata os resultados que dependiam dele. | ✅ |
| RF-47 | `champion(chave)` retorna o campeão ou `null`; `podium(chave)` retorna 1º, 2º e 3º. | ✅ |
| RF-49b | `pairsFromGroups(..., { partial: true })`, `createBracket(..., { byes: false })` e `carryResults(antiga, nova)` para classificação em andamento. | ✅ |
| RF-49 | Disputa de 3º lugar opcional (`thirdPlace: true`) com os perdedores das semifinais; mudar uma semifinal limpa o resultado do 3º lugar. | ✅ |
| RF-48 | Erro ao declarar vencedor um lado vazio. | 🟡 |

### 2.6 Preset Copa Feminina 2027 (`presets/wwc2027.js`)

| ID | Requisito | Status |
|---|---|---|
| RF-50 | 32 seleções, 4 potes, 8 grupos de 4; Brasil fixo em A1; regras do documento "Procedimentos do Sorteio" da FIFA (6/11/2026): confederação, posições do Apêndice B, top 4 em chaves opostas. | ✅ |
| RF-51 | Tabela de oitavas do Apêndice A (J49 1A×2B ... J56 1H×2G), bronze J63, final J64. | ✅ |
| RF-52 | Potes oficiais (FIFA, 7/12/2026, ranking de 7/12/2026): 29 classificadas + 3 vagas da repescagem (REP1–3, cada uma com as 2 confederações da sua chave). | ✅ |
| RF-52b | Trocar REP1–3 pelas vencedoras da repescagem (23/2 a 6/3/2027). | ⬜ |
| RF-53 | Top 4 e chaves da repescagem confirmados pelo resultado do sorteio oficial (Espanha×Inglaterra e Alemanha×EUA em chaves opostas; Áustria/El Salvador em A, Venezuela/África do Sul em D, Haiti/Gana em E). | ✅ |

### 2.7 Página de demonstração (`index.html`)

| ID | Requisito | Status |
|---|---|---|
| RF-60 | Aba "Copa": campo de seed (vazio = aleatória), botão de sorteio, exibe a seed usada para repetir. | 🟡 |
| RF-61 | Sorteio passo a passo: próximo time, completar pote, até o fim. | 🟡 |
| RF-61b | Mostra os potes (time sorteado esmaecido com destino, ex. "→ C2") e os grupos com posições vazias até serem preenchidas. | 🟡 |
| RF-61c | Explica cada passo ("Pote 2: Dinamarca → Grupo C; pulou B (limite de UEFA)") e mantém histórico. | 🟡 |
| RF-61d | Seção "Obs" com os jogos/repescagens que definem as vagas provisórias (dados em `wwc2027.openSlots`). | 🟡 |
| RF-61e | Animação da revelação. | ⬜ (depois) |
| RF-62 | Após o sorteio, clicar nos times de cada grupo escolhe 1º e 2º (clicar de novo desmarca; com os dois escolhidos, troca o 2º). O mata-mata se monta na hora, mostra "1A", "2B"... nas vagas em aberto e mantém os resultados que continuam válidos. Botão "Completar classificação" sorteia só o que falta. | 🟡 |
| RF-63 | Aba "Chave simples": um nome por linha, mínimo 2, monta chave com byes. | 🟡 |
| RF-64 | Clicar num time avança-o; mostra o campeão. | 🟡 |
| RF-65 | Erros do motor aparecem na tela. | 🟡 |
| RF-66 | Cabeçalho fixo (não some ao rolar) com abas, controles do sorteio e o passo atual; no celular os controles rolam na horizontal. | 🟡 |
| RF-67 | Rodapé com aviso de site não oficial, sem vínculo com FIFA/confederações, e dados sujeitos a mudança. | 🟡 |
| RF-68 | Página separada em `index.html` (estrutura), `style.css` e `app.js`. | 🟡 |
| RF-69 | Tema claro e escuro: segue o sistema por padrão; botão no cabeçalho alterna e lembra a escolha (localStorage). | 🟡 |
| RF-71 | Botão "3º lugar" no cabeçalho (ligado por padrão) mostra/esconde a disputa de 3º lugar e o bronze no pódio. | 🟡 |
| RF-70 | Bandeira ao lado do nome de cada seleção (flag-icons, SVG — emoji de bandeira não funciona no Windows); vaga provisória mostra o globo do continente da confederação (🌍 UEFA/CAF, 🌎 CONCACAF/CONMEBOL, 🌏 AFC/OFC) ou 🗺️ se indefinida. | 🟡 |
| RF-72 | Ao fim do sorteio nenhum time fica destacado e o cabeçalho mostra "Sorteio concluído". | 🟡 |
| RF-73 | Botão "📺 Sorteio oficial" no cabeçalho (desligado por padrão) carrega os grupos do sorteio de 11/12/2026 (`officialDraw`, fonte ESPN) já completos, para simular classificação e mata-mata; clicar de novo limpa. | ✅ |

## 3. Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF-01 | JavaScript puro, ES modules, **zero dependências** no motor (`src/`). A página carrega só o CSS das bandeiras (flag-icons) via CDN. |
| RNF-02 | Roda no navegador e no Node (precisa de `structuredClone`: Node 17+ / navegadores atuais). |
| RNF-03 | Testes com `node --test` (`npm test`). Sem Node instalado: `ELECTRON_RUN_AS_NODE=1` + executável do VS Code. |
| RNF-04 | Demo servida por HTTP local (ES modules não carregam via `file://`). |
| RNF-05 | Sorteio reproduzível e auditável via seed. |
| RNF-06 | Mensagens de erro e textos em português. |

## 4. Lacunas e pontos a decidir

1. **Desempenho**: o backtracking é exponencial no pior caso. Bem para 8×4; não testado em formatos maiores (ex.: 12 grupos de 4 da Copa masculina 2026, 48 times).
2. **Validações ausentes**: `groupNames` com tamanho diferente de `groupCount`; `drawPairs` com `home` e `away` de tamanhos diferentes; `fixed` apontando para grupo inexistente (gera erro genérico em vez de mensagem clara).
3. **Demo usa `innerHTML`** com os nomes digitados pelo usuário, sem escapar HTML.
4. **Classificação real dos grupos** não existe: a demo só embaralha. Falta registrar resultados/pontos para gerar a classificação.
5. **Melhores terceiros** (formatos de 24 ou 48 times) não são suportados.
6. **Instruções de execução divergentes**: o README sugere `python3 -m http.server`; o `package.json` tem `npm run demo` com `npx serve`.
7. Testes não foram executados nesta máquina (Node não instalado).
