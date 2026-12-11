<h1 align="center">🏆 chaveamento</h1>

<p align="center">
  <b>Simulador do sorteio da Copa do Mundo Feminina 2027</b><br>
  e motor genérico de sorteio de grupos com restrições + chaves de mata-mata
</p>

<p align="center">
  <img alt="JavaScript ES modules" src="https://img.shields.io/badge/JavaScript-ES%20modules-f7df1e?logo=javascript&logoColor=black">
  <img alt="Zero dependências" src="https://img.shields.io/badge/depend%C3%AAncias-zero-2ecc71">
  <img alt="Testes com node --test" src="https://img.shields.io/badge/testes-node%20--test-339933?logo=nodedotjs&logoColor=white">
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-blue">
</p>

<p align="center">
  <img src="docs/sorteio-desktop.png" alt="Sorteio completo no computador: potes, grupos, observações e mata-mata" width="720">
  &nbsp;
  <img src="docs/sorteio-celular.png" alt="Sorteio passo a passo no celular" width="220">
</p>

> [!IMPORTANT]
> **Site não oficial.** Projeto de fã, sem vínculo com a FIFA, confederações ou organizadores. Os sorteios são simulações.

---

## ✨ O que dá para fazer

- 🎲 **Sortear os grupos passo a passo**, time por time, pote inteiro ou tudo de uma vez, com a explicação de cada decisão: *"Pote 2: Dinamarca → Grupo C (C2) — pulou B (limite de UEFA)"*.
- 📋 **Seguir as regras oficiais da FIFA para 2027**: confederações, posições nos grupos e cabeças de chave em lados opostos do mata-mata.
- 📺 **Carregar o sorteio oficial** (11/12/2026) com um clique e simular só a classificação e o mata-mata.
- 🔁 **Repetir um sorteio** usando a mesma *seed*.
- 🥇 **Escolher 1º e 2º de cada grupo** clicando nos times; o mata-mata se monta na hora.
- ⚔️ **Jogar o mata-mata** clicando nos vencedores, com disputa de 3º lugar opcional e pódio no final.
- 📝 **Chave simples**: cole uma lista de nomes e gere uma chave com cabeças de chave e *byes*.
- 🌗 Tema claro/escuro, bandeiras e layout adaptado para celular.

## 🚀 Começando

Não precisa instalar nada além de um servidor estático. Os ES modules não carregam via `file://`, por isso o servidor.

```bash
python -m http.server 8000
# abra http://localhost:8000
```

Para rodar os testes, é preciso Node 18 ou mais recente:

```bash
npm test
```

<details>
<summary>📱 Testar no celular</summary>

- **No navegador do computador:** `F12` → `Ctrl+Shift+M` e escolha um aparelho (Chrome, Edge ou Firefox).
- **No seu celular, na mesma rede Wi-Fi:** rode `python -m http.server 8000 --bind 0.0.0.0` e abra `http://<IP-do-computador>:8000`. Descubra o IP com `ipconfig` no Windows. Pode ser preciso liberar o Python no firewall.

</details>

## 🌎 Copa do Mundo Feminina 2027

O preset [`src/presets/wwc2027.js`](src/presets/wwc2027.js) segue o documento *Procedimentos do Sorteio da Copa do Mundo Feminina da FIFA 2027™* (FIFA, 6/11/2026) e os **potes oficiais de 7/12/2026**.

| Regra | Como funciona |
|---|---|
| **Potes** | Pote 1 = Brasil + 7 melhores do ranking · pote 2 = 8º–15º · pote 3 = 16º–23º · pote 4 = 24º–28º + 3 vagas da repescagem |
| **País-sede** | Brasil fixo em **A1** |
| **Ordem** | Brasil → resto do pote 1 → potes 2, 3 e 4, esvaziando um pote antes do próximo |
| **Confederações** | No máximo 1 por grupo. A UEFA tem no mínimo 1 e no máximo 2 por grupo |
| **Repescagem** | Cada vaga do pote 4 é uma chave com 2 seleções e conta para as **duas** confederações |
| **Cabeças de chave** | 1º e 2º do ranking em lados opostos do mata-mata; 3º e 4º também |
| **Posições** | Pote 1 → posição 1. Potes 2–4 seguem a tabela do Apêndice B (ex.: no grupo A, o time do pote 3 é o A2) |
| **Oitavas** | Apêndice A: 1A×2B, 1C×2D, 1E×2F, 1G×2H / 1B×2A, 1D×2C, 1F×2E, 1H×2G |

> [!NOTE]
> As 3 vagas da repescagem (**REP1–REP3**: Áustria/El Salvador no grupo A, Venezuela/África do Sul no D, Haiti/Gana no E) só serão definidas entre 23/2 e 6/3/2027. Quando sair o resultado, basta trocar cada `tbd(...)` no preset pela seleção vencedora.
>
> O resultado do sorteio oficial fica em `officialDraw` no preset, e um teste confirma que ele respeita todas as regras do motor.

### Como o sorteio nunca trava

Cada time vai para o **primeiro grupo em ordem alfabética** onde ele cabe **e** onde o resto do sorteio ainda tem solução, como a FIFA faz na prática. Para responder isso rápido, o motor usa:

- **Backtracking com MRV:** testa primeiro o time com menos opções.
- **Emparelhamento por pote:** cada pote precisa conseguir preencher todos os grupos livres. Isso detecta na hora becos do tipo "3 times para 2 grupos".
- **Memória de estados sem saída:** um estado que já falhou não é explorado de novo.

Cada sorteio leva de dezenas a poucas centenas de milissegundos.

## 🧩 Usando o motor no seu projeto

Tudo é exportado por [`src/index.js`](src/index.js). Não há dependências, e o motor roda no navegador e no Node.

### Sorteio de grupos

```js
import { drawGroups, maxPerConfed, keepApart } from './src/index.js';

const { groups, log } = drawGroups({
  pots,                        // [[time, ...], [time, ...]], cada pote com groupCount times
  groupCount: 8,
  fixed: { BRA: 'A' },         // anfitrião em A1
  constraints: [
    maxPerConfed({ default: 1, limits: { UEFA: 2 } }),
    keepApart(['RUS', 'UKR']),
  ],
  rng: 'copa2027',             // seed opcional: mesma seed = mesmo sorteio
});

// groups: [{ name: 'A', teams: [{ ...time, pot, position }] }, ...]
// log:    cada passo, com os grupos pulados e o motivo, para mostrar o sorteio ao vivo
```

Um time é qualquer objeto com `id`. Os outros atributos (`confed`, `country`...) ficam disponíveis para as restrições.

### Mata-mata

```js
import { createBracket, pairsFromGroups, setWinner, podium } from './src/index.js';

const standings = { A: [primeiroA, segundoA], B: [primeiroB, segundoB] /* ... */ };
let bracket = createBracket(
  pairsFromGroups(standings, [['1A', '2B'], ['1C', '2D'] /* ... */]),
  { thirdPlace: true },
);

bracket = setWinner(bracket, 0, 0, 'a');       // rodada 0, jogo 0: lado 'a' vence
bracket = setWinner(bracket, 'third', 0, 'b'); // disputa de 3º lugar
podium(bracket);                               // { first, second, third }
```

A chave é imutável: cada `setWinner` devolve uma nova. Se você muda um resultado antigo, os jogos que dependiam dele são limpos.

### Outros usos

```js
// Chave a partir de uma lista (ordem = força); faltando para 4/8/16..., os melhores ganham bye
createBracket(seededPairs(['Flamengo', 'Palmeiras', 'Botafogo', 'Fluminense', 'Vasco']));

// Sorteio de confrontos, ex.: oitavas da Libertadores (1º × 2º sem repetir grupo nem país)
drawPairs({ home: primeiros, away: segundos, constraints: [maxPer('group'), maxPer('country')] });
```

<details>
<summary>📚 Referência da API</summary>

**Sorteio**

| Função | O que faz |
|---|---|
| `drawGroups({ pots, groupCount, constraints?, fixed?, groupNames?, positions?, rng? })` | Sorteio de potes → grupos. Retorna `{ groups, log }` |
| `drawPairs({ home, away, constraints?, rng? })` | Sorteio de confrontos `[[a, b], ...]` |
| `groupsFromResult(pots, { A: [ids...], ... })` | Monta `{ groups, log }` a partir de um resultado conhecido (ex.: o sorteio oficial) |
| `createRng(seed)` / `shuffle(arr, rng)` | Gerador com seed (mulberry32) e embaralhamento |

**Restrições**

| Função | Regra |
|---|---|
| `maxPer(attr, { default, limits })` | No máximo N por grupo com o mesmo valor. Aceita lista: `confed: ['UEFA', 'CONCACAF']` |
| `maxPerConfed(opts)` | Atalho para `maxPer('confed', ...)` |
| `minPer(attr, value, { total, groupSize })` | Todo grupo termina com pelo menos um (vaga com lista que inclui o valor também conta) |
| `keepApart(ids)` | Esses times nunca no mesmo grupo |
| `oppositeHalves(pairs, halves)` | Cada par em metades opostas do mata-mata |
| `all(...constraints)` | Combina várias restrições |

**Mata-mata**

| Função | O que faz |
|---|---|
| `createBracket(pairs, { roundNames?, thirdPlace?, byes? })` | Monta a chave (nº de jogos da 1ª rodada = potência de 2) |
| `setWinner(bracket, round \| 'third', index, 'a' \| 'b')` | Define o vencedor e propaga |
| `champion(bracket)` / `podium(bracket)` | Campeão / `{ first, second, third }` |
| `pairsFromGroups(standings, mapping, { partial? })` | Classificação + cruzamentos → pares da 1ª rodada |
| `seededPairs(list)` / `seedOrder(n)` | Chave com cabeças de chave e byes |
| `carryResults(old, new)` | Leva para uma chave nova os resultados que continuam válidos |

</details>

### Criando uma restrição

Uma restrição é qualquer função `(team, group, groups) => boolean`, onde `true` significa que o time pode entrar nesse grupo. Não é preciso se preocupar com becos sem saída: o motor só aceita uma posição se o resto do sorteio continuar tendo solução.

```js
// Ex.: no máximo um time da casa por grupo
const umDaCasa = (team, group) => !team.home || !group.teams.some((t) => t.home);
umDaCasa.label = 'umDaCasa'; // nome mostrado no log quando a regra faz pular um grupo
```

## 📁 Estrutura

```
src/
├── index.js            exporta tudo
├── rng.js              gerador com seed
├── constraints.js      restrições plugáveis
├── groupDraw.js        drawGroups, drawPairs e o solucionador
├── knockout.js         mata-mata, 3º lugar, pódio
└── presets/
    └── wwc2027.js      Copa Feminina 2027: potes, regras, oitavas, observações
test/                   testes (node --test)
index.html · app.js     página do simulador
style.css · theme.js    estilos e tema claro/escuro
docs/                   imagens deste README
REQUISITOS.md           requisitos e status de cada funcionalidade
```

## 📄 Licença

MIT. Nomes de seleções e competições pertencem aos seus respectivos titulares.
