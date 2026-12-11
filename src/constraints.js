// Restrições de sorteio.
// Uma restrição é uma função (team, group, groups) => boolean:
//   true  = o time PODE entrar nesse grupo (no estado atual do sorteio)
//   false = proibido
// group = { name, teams: [...] }; groups = todos os grupos (para regras entre grupos).
// O motor cuida de "um time por pote".

/** Valores de um atributo como lista (aceita valor único, lista ou nada). */
const valuesOf = (team, attr) => [].concat(team[attr] ?? []);

/**
 * No máximo N times com o mesmo valor de `attr` por grupo.
 * Ex.: maxPer('confed', { default: 1, limits: { UEFA: 2 } })
 *      maxPer('country')   // Libertadores: sem clubes do mesmo país
 *      maxPer('group')     // oitavas: não reencontrar time do mesmo grupo
 *
 * O atributo pode ser uma lista: uma vaga de repescagem disputada por
 * CONCACAF e UEFA tem confed: ['CONCACAF', 'UEFA'] e conta para as duas.
 */
export function maxPer(attr, { default: def = 1, limits = {} } = {}) {
  const fn = (team, group) =>
    valuesOf(team, attr).every((value) => {
      const limit = limits[value] ?? def;
      const count = group.teams.filter((t) => valuesOf(t, attr).includes(value)).length;
      return count < limit;
    });
  fn.label = `maxPer(${attr})`;
  return fn;
}

/** Regra FIFA padrão: 1 por confederação, exceto as listadas em `limits`. */
export const maxPerConfed = (opts = { default: 1, limits: { UEFA: 2 } }) =>
  maxPer('confed', opts);

/**
 * Todo grupo termina com pelo menos um time cujo `attr` é (ou inclui) `value`.
 * Ex.: minPer('confed', 'UEFA', { total: 12, groupSize: 4 }) — regra FIFA 2027.
 * Uma vaga de repescagem ['UEFA', 'CONCACAF'] conta como desse valor, como a FIFA
 * fez em 2027: o grupo A (Brasil, Nova Zelândia, Coreia do Norte, Áustria/El Salvador)
 * só tem europeia se a Áustria passar.
 * @param {number} total     Quantos times (ou vagas) com esse valor existem no sorteio.
 * @param {number} groupSize Tamanho final de cada grupo.
 */
export function minPer(attr, value, { total, groupSize }) {
  const is = (t) => valuesOf(t, attr).includes(value);
  const has = (g) => g.teams.some(is);
  const fn = (team, group, groups = []) => {
    if (has(group)) {
      if (!is(team)) return true;
      // Mais um aqui: os que sobram ainda cobrem os grupos que não têm nenhum?
      const placed = groups.reduce((n, g) => n + g.teams.filter(is).length, 0);
      return total - placed - 1 >= groups.filter((g) => !has(g)).length;
    }
    // Grupo ainda sem nenhum: a última vaga fica reservada para um deles
    return is(team) || group.teams.length < groupSize - 1;
  };
  fn.label = `minPer(${value})`;
  return fn;
}

/** Times (por id) que não podem cair no mesmo grupo. Ex.: keepApart(['RUS', 'UKR']) */
export function keepApart(ids) {
  const set = new Set(ids);
  const fn = (team, group) =>
    !set.has(team.id) || !group.teams.some((t) => set.has(t.id));
  fn.label = `keepApart(${ids.join(',')})`;
  return fn;
}

/**
 * Cada par de times cai em metades opostas do mata-mata.
 * Ex.: oppositeHalves([['ESP', 'USA'], ['ENG', 'GER']], [['A','C','E','G'], ['B','D','F','H']])
 * = 1º e 2º do ranking só se cruzam na final; 3º e 4º também.
 */
export function oppositeHalves(pairs, halves) {
  const halfOf = (groupName) => halves.findIndex((h) => h.includes(groupName));
  const partnerOf = new Map(pairs.flatMap(([a, b]) => [[a, b], [b, a]]));
  const fn = (team, group, groups = []) => {
    const partner = partnerOf.get(team.id);
    if (!partner) return true;
    const where = groups.find((g) => g.teams.some((t) => t.id === partner));
    return !where || halfOf(where.name) !== halfOf(group.name);
  };
  fn.label = 'oppositeHalves';
  return fn;
}

/** Combina várias restrições numa só. */
export const all = (...constraints) => (team, group, groups) =>
  constraints.every((c) => c(team, group, groups));
