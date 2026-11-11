// Chave eliminatória (mata-mata), imutável: cada ação retorna uma nova chave.
//
// Bracket = { rounds: [{ name, matches: [Match] }], thirdPlace?: Match }
// Match   = { id, a, b, winner }   (a/b = time ou null; winner = 'a' | 'b' | null)
// O vencedor do jogo i da rodada r vai para o jogo floor(i/2) da rodada r+1,
// no lado 'a' se i for par, 'b' se ímpar.
// thirdPlace (opcional): perdedores das semifinais; é atualizado sozinho.

/** Ordem clássica de cabeças de chave: 1 e 2 só se cruzam na final. */
export function seedOrder(size) {
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2 + 1;
    order = order.flatMap((s) => [s, n - s]);
  }
  return order;
}

/**
 * Lista de nomes/times (já em ordem de força) -> pares da 1ª rodada.
 * Completa com "bye" (null) até a próxima potência de 2; os melhores ganham os byes.
 */
export function seededPairs(entrants) {
  const size = nextPow2(entrants.length);
  const slots = seedOrder(size).map((s) => entrants[s - 1] ?? null);
  return chunk(slots, 2);
}

/**
 * Classificação dos grupos + tabela de cruzamentos -> pares da 1ª rodada.
 * standings: { A: [1º, 2º, ...], B: [...] }
 * mapping:   [['1A', '2C'], ['1E', '2G'], ...]  (pares vizinhos se enfrentam na rodada seguinte)
 * partial:   true = posição ainda sem time vira null (classificação em andamento)
 */
export function pairsFromGroups(standings, mapping, { partial = false } = {}) {
  const pick = (code) => {
    const pos = parseInt(code, 10);
    const group = code.replace(/^\d+/, '');
    const team = standings[group]?.[pos - 1];
    if (!team && !partial) throw new Error(`Posição inexistente: ${code}`);
    return team ?? null;
  };
  return mapping.map(([x, y]) => [pick(x), pick(y)]);
}

/**
 * @param {Array} pairs  Pares da 1ª rodada.
 * @param {object} [opts]
 * @param {string[]} [opts.roundNames]
 * @param {boolean} [opts.thirdPlace] Cria a disputa de 3º lugar (precisa de semifinal).
 * @param {boolean} [opts.byes=true] Lado vazio na 1ª rodada = o outro avança direto.
 *   Use false quando o lado vazio só significa "ainda não definido".
 */
export function createBracket(pairs, { roundNames, thirdPlace = false, byes = true } = {}) {
  if (!isPow2(pairs.length)) throw new Error('Número de jogos da 1ª rodada deve ser potência de 2');

  const rounds = [];
  let count = pairs.length;
  for (let r = 0; count >= 1; r++, count /= 2) {
    rounds.push({
      name: roundNames?.[r] ?? defaultRoundName(count),
      matches: Array.from({ length: count }, (_, i) => ({
        id: `R${r + 1}-${i + 1}`,
        a: r === 0 ? pairs[i][0] ?? null : null,
        b: r === 0 ? pairs[i][1] ?? null : null,
        winner: null,
      })),
    });
  }

  let bracket = { rounds };
  if (thirdPlace && rounds.length >= 2) {
    bracket.thirdPlace = { id: '3L', name: 'Disputa de 3º lugar', a: null, b: null, winner: null };
  }
  // Byes: só na 1ª rodada, um lado vazio = avança direto
  if (byes) rounds[0].matches.forEach((m, i) => {
    if (m.a && !m.b) bracket = setWinner(bracket, 0, i, 'a');
    else if (!m.a && m.b) bracket = setWinner(bracket, 0, i, 'b');
  });
  return bracket;
}

/**
 * Define o vencedor de um jogo e propaga. Se mudar um resultado antigo,
 * limpa os jogos seguintes que dependiam dele.
 * Para a disputa de 3º lugar use round = 'third' (index é ignorado).
 */
export function setWinner(bracket, round, index, side) {
  const next = structuredClone(bracket);
  const match = round === 'third' ? next.thirdPlace : next.rounds[round].matches[index];
  if (!match?.[side]) throw new Error(`Lado ${side} vazio em ${match?.id ?? round}`);
  match.winner = side;
  if (round !== 'third') propagate(next, round, index, match[side]);
  syncThirdPlace(next);
  return next;
}

export function champion(bracket) {
  return winnerOf(bracket.rounds.at(-1).matches[0]);
}

/**
 * Copia para `to` os vencedores de `from` que ainda fazem sentido: mesmo jogo,
 * mesmo time no lado vencedor e adversário definido. Útil para remontar a chave
 * quando a classificação dos grupos muda sem perder os resultados já marcados.
 */
export function carryResults(from, to) {
  const key = (t) => t?.id ?? t;
  const still = (old, now) =>
    old.winner && now?.a != null && now?.b != null && key(now[old.winner]) === key(old[old.winner]);
  let out = to;
  from.rounds.forEach((r, ri) => r.matches.forEach((m, mi) => {
    if (still(m, out.rounds[ri]?.matches[mi])) out = setWinner(out, ri, mi, m.winner);
  }));
  if (from.thirdPlace && still(from.thirdPlace, out.thirdPlace)) {
    out = setWinner(out, 'third', 0, from.thirdPlace.winner);
  }
  return out;
}

/** { first, second, third } — null onde ainda não há resultado. */
export function podium(bracket) {
  const final = bracket.rounds.at(-1).matches[0];
  return {
    first: winnerOf(final),
    second: loserOf(final),
    third: bracket.thirdPlace ? winnerOf(bracket.thirdPlace) : null,
  };
}

// --- internos ---------------------------------------------------------------

const other = (side) => (side === 'a' ? 'b' : 'a');
const winnerOf = (m) => (m.winner ? m[m.winner] : null);
const loserOf = (m) => (m.winner ? m[other(m.winner)] : null);

/** Leva os perdedores das semifinais para a disputa de 3º lugar. */
function syncThirdPlace(bracket) {
  const third = bracket.thirdPlace;
  if (!third) return;
  bracket.rounds.at(-2).matches.forEach((semi, i) => {
    const slot = i === 0 ? 'a' : 'b';
    const loser = loserOf(semi);
    if (third[slot] === loser) return;
    third[slot] = loser;
    if (third.winner) third.winner = null; // confronto mudou: resultado não vale mais
  });
}

function propagate(bracket, round, index, team) {
  const nextRound = bracket.rounds[round + 1];
  if (!nextRound) return;
  const nextIndex = Math.floor(index / 2);
  const slot = index % 2 === 0 ? 'a' : 'b';
  const nextMatch = nextRound.matches[nextIndex];
  const previous = nextMatch[slot];
  nextMatch[slot] = team;

  // Resultado mudou: quem avançou depois disso não vale mais
  if (nextMatch.winner === slot && previous !== team) {
    nextMatch.winner = null;
    propagate(bracket, round + 1, nextIndex, null);
  }
}

function defaultRoundName(matches) {
  return (
    { 1: 'Final', 2: 'Semifinal', 4: 'Quartas de final', 8: 'Oitavas de final', 16: '16 avos de final' }[
      matches
    ] ?? `${matches * 2} times`
  );
}

const isPow2 = (n) => n > 0 && (n & (n - 1)) === 0;
const nextPow2 = (n) => 2 ** Math.ceil(Math.log2(Math.max(n, 2)));
const chunk = (arr, n) => Array.from({ length: arr.length / n }, (_, i) => arr.slice(i * n, i * n + n));
