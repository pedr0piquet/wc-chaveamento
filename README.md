# chaveamento

Motor de sorteio de grupos com restrições + chaves eliminatórias. JS puro (ES modules), sem dependências, roda no navegador e no Node.

```
src/
  rng.js            gerador com seed (sorteio reproduzível)
  constraints.js    restrições plugáveis: maxPer, maxPerConfed, minPer, keepApart, oppositeHalves, all
  groupDraw.js      drawGroups (potes → grupos) e drawPairs (sorteio de confrontos)
  knockout.js       createBracket (com 3º lugar opcional), setWinner, champion, podium, seededPairs, pairsFromGroups
  presets/wwc2027.js  Copa Feminina 2027 (potes oficiais de 7/12/2026 + 3 vagas da repescagem)
test/               node --test
index.html          página (HTML)
style.css           estilos da página
app.js              lógica da página (usa src/)
theme.js            tema claro/escuro (segue o sistema; botão salva a escolha)
```

## Rodar

```bash
npm test                     # testes
python3 -m http.server       # e abra http://localhost:8000/
```
(ES modules não carregam via `file://`, por isso o servidor local.)

## Uso

```js
import { drawGroups, maxPerConfed, keepApart, createBracket, pairsFromGroups, setWinner } from './src/index.js';

const { groups, log } = drawGroups({
  pots,                      // [[time, ...], [time, ...]] — cada pote com groupCount times
  groupCount: 8,
  fixed: { BRA: 'A' },       // anfitrião em A1
  constraints: [
    maxPerConfed({ default: 1, limits: { UEFA: 2 } }),
    keepApart(['ESP', 'NED']),
  ],
  rng: 'copa2027',           // seed opcional
});
// log = ordem do sorteio, pra animar a revelação

const standings = { A: [primeiro, segundo], B: [...] };
let bracket = createBracket(pairsFromGroups(standings, [['1A', '2C'], ['1E', '2G'] /* ... */]));
bracket = setWinner(bracket, 0, 0, 'a');   // rodada 0, jogo 0, lado 'a' vence
```

Chave simples a partir de uma lista de nomes (ordem = força; byes automáticos):

```js
createBracket(seededPairs(['Flamengo', 'Palmeiras', 'Botafogo', 'Fluminense', 'Vasco']));
```

Sorteio de confrontos com restrições (ex.: Libertadores, 1º x 2º sem repetir grupo nem país):

```js
drawPairs({ home: primeiros, away: segundos, constraints: [maxPer('group'), maxPer('country')] });
```

## Nova restrição

Qualquer função `(team, group, groups) => boolean` (true = pode entrar). O motor só aceita colocar um time num grupo se o resto do sorteio continuar tendo solução, então o sorteio nunca trava no último pote.
