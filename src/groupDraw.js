import { toRng, shuffle } from './rng.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Sorteio de grupos por potes, no estilo FIFA:
 * cada time sorteado vai para o PRIMEIRO grupo (A, B, C...) onde ele cabe
 * E onde o resto do sorteio ainda tem solução. Isso garante que o sorteio
 * nunca "trava" no final por causa das restrições.
 *
 * @param {object}   opts
 * @param {Team[][]} opts.pots          Potes em ordem. Cada pote deve ter `groupCount` times.
 * @param {number}   opts.groupCount    Número de grupos.
 * @param {Function[]} [opts.constraints] Ver constraints.js.
 * @param {Object<string,string>} [opts.fixed] Times pré-alocados: { BRA: 'A' } (anfitrião).
 * @param {string[]} [opts.groupNames]  Padrão: A, B, C...
 * @param {Object<string,number[]>} [opts.positions] Posição no grupo por pote:
 *   { A: [1, 3, 2, 4], ... } = no grupo A, o time do pote 2 é A3, o do pote 3 é A2...
 *   Padrão: posição = número do pote.
 * @param {Function|number|string} [opts.rng] Função rng() ou seed.
 * @returns {{ groups: Group[], log: DrawStep[] }}
 *   groups: [{ name, teams: [{...team, pot, position}] }]  (times em ordem de posição)
 *   log:    ordem em que cada time foi sorteado (pra mostrar o sorteio passo a passo):
 *           [{ team, pot, group, position, fixed?, skipped: [{ group, reason, rule? }] }]
 *           reason: 'pot' (grupo já tem time do pote) | 'constraint' (regra `rule`)
 *                   | 'deadlock' (o resto do sorteio ficaria sem solução)
 *
 * Team = { id, name, ...qualquer atributo usado nas restrições (confed, country...) }
 */
export function drawGroups({
  pots,
  groupCount,
  constraints = [],
  fixed = {},
  groupNames,
  positions,
  rng,
}) {
  const random = toRng(rng);
  validate(pots, groupCount, fixed);

  const names = groupNames ?? [...LETTERS.slice(0, groupCount)];
  const groups = names.map((name) => ({ name, teams: [] }));
  const byName = Object.fromEntries(groups.map((g) => [g.name, g]));

  const canPlace = (item, group) => !rejectReason(item, group, constraints, groups);
  const positionOf = (item, group) => positions?.[group.name]?.[item.pot] ?? item.pot + 1;

  // Estados (composição dos grupos) já provados sem solução neste sorteio
  const failed = new Set();

  // Todos os times "a sortear", com o índice do pote
  let pending = pots.flatMap((pot, p) => pot.map((team) => ({ team, pot: p })));
  const log = [];

  // 1) Pré-alocados (ex.: país-sede em A1)
  for (const [id, groupName] of Object.entries(fixed)) {
    const item = pending.find((x) => x.team.id === id);
    const group = byName[groupName];
    if (!canPlace(item, group)) throw new Error(`Não dá para fixar ${id} em ${groupName}`);
    const position = positionOf(item, group);
    place(group, item, position);
    pending = pending.filter((x) => x !== item);
    log.push({ team: item.team, pot: item.pot, group: group.name, position, fixed: true, skipped: [] });
  }

  // 2) Pote por pote, em ordem aleatória dentro do pote
  for (let p = 0; p < pots.length; p++) {
    const drawOrder = shuffle(pending.filter((x) => x.pot === p), random);
    for (const item of drawOrder) {
      pending = pending.filter((x) => x !== item);
      const skipped = [];
      const chosen = groups.find((g) => {
        const reason = rejectReason(item, g, constraints, groups);
        if (reason) {
          skipped.push({ group: g.name, ...reason });
          return false;
        }
        place(g, item);
        const ok = solvable(pending, groups, canPlace, failed);
        unplace(g, item);
        if (!ok) skipped.push({ group: g.name, reason: 'deadlock' });
        return ok;
      });
      if (!chosen) {
        throw new Error(`Sorteio impossível com essas restrições (travou em ${item.team.id})`);
      }
      const position = positionOf(item, chosen);
      place(chosen, item, position);
      log.push({ team: item.team, pot: item.pot, group: chosen.name, position, skipped });
    }
  }

  for (const g of groups) g.teams.sort((a, b) => a.position - b.position);
  return { groups, log };
}

/**
 * Monta o mesmo formato de drawGroups a partir de um resultado conhecido
 * (ex.: o sorteio oficial), para usar a mesma tela e o mesmo mata-mata.
 * @param {Team[][]} pots
 * @param {Object<string,string[]>} result { A: [id A1, id A2, ...], ... }
 * @returns {{ groups: Group[], log: DrawStep[] }}  log em ordem de pote e grupo
 */
export function groupsFromResult(pots, result) {
  const potOf = new Map(pots.flatMap((pot, p) => pot.map((team) => [team.id, { team, pot: p }])));
  const groups = Object.entries(result).map(([name, ids]) => ({
    name,
    teams: ids.map((id, i) => {
      const found = potOf.get(id);
      if (!found) throw new Error(`Time do resultado não está nos potes: ${id}`);
      return { ...found.team, pot: found.pot, position: i + 1 };
    }),
  }));
  const log = groups
    .flatMap((g) => g.teams.map((t) => ({ team: pots[t.pot].find((x) => x.id === t.id), pot: t.pot, group: g.name, position: t.position, skipped: [] })))
    .sort((a, b) => a.pot - b.pot || a.group.localeCompare(b.group));
  return { groups, log };
}

/**
 * Sorteio de confrontos (ex.: oitavas da Libertadores: 1º colocados x 2º colocados,
 * sem repetir grupo nem país). É um sorteio de "grupos de 2" com 2 potes.
 * Retorna [[a, b], ...] na ordem do sorteio.
 */
export function drawPairs({ home, away, constraints = [], rng }) {
  const { groups } = drawGroups({
    pots: [home, away],
    groupCount: home.length,
    groupNames: home.map((_, i) => `M${i + 1}`),
    constraints,
    rng,
  });
  return groups.map((g) => g.teams.map(stripMeta));
}

// --- internos ---------------------------------------------------------------

function place(group, item, position = item.pot + 1) {
  group.teams.push({ ...item.team, pot: item.pot, position });
}

function unplace(group, item) {
  const i = group.teams.findIndex((t) => t.id === item.team.id);
  group.teams.splice(i, 1);
}

/** Por que `item` não pode entrar em `group` agora (null = pode). */
function rejectReason(item, group, constraints, groups) {
  if (group.teams.some((t) => t.pot === item.pot)) return { reason: 'pot' };
  const broken = constraints.find((c) => !c(item.team, group, groups));
  return broken ? { reason: 'constraint', rule: broken.label ?? 'restrição' } : null;
}

function stripMeta({ pot, position, ...team }) {
  return team;
}

/**
 * Backtracking: existe alguma forma de alocar `remaining`?
 * - MRV: ramifica primeiro o time com menos grupos possíveis.
 * - Emparelhamento por pote: cada pote precisa conseguir preencher todos os
 *   grupos que ainda não têm time dele. Isso pega cedo becos do tipo
 *   "3 times para 2 grupos", que sem esse teste só estouram lá no fundo
 *   da busca e deixam o sorteio exponencialmente lento.
 * - `failed`: estados já provados sem solução não são explorados de novo
 *   (as restrições só dependem da composição dos grupos).
 */
function solvable(remaining, groups, canPlace, failed) {
  if (remaining.length === 0) return true;
  const key = groups.map((g) => g.teams.map((t) => t.id).sort().join(',')).join('|');
  if (failed.has(key)) return false;
  const fail = () => (failed.add(key), false);

  const options = new Map();
  for (const item of remaining) {
    const opts = groups.filter((g) => canPlace(item, g));
    if (opts.length === 0) return fail();
    options.set(item, opts);
  }

  const byPot = new Map();
  for (const item of remaining) byPot.set(item.pot, [...(byPot.get(item.pot) ?? []), item]);
  for (const items of byPot.values()) {
    if (!perfectMatching(items, options)) return fail();
  }

  let best = remaining[0];
  for (const item of remaining) {
    if (options.get(item).length < options.get(best).length) best = item;
  }

  const rest = remaining.filter((x) => x !== best);
  for (const g of options.get(best)) {
    place(g, best);
    const ok = solvable(rest, groups, canPlace, failed);
    unplace(g, best);
    if (ok) return true;
  }
  return fail();
}

/** Todos os `items` cabem em grupos diferentes? (caminhos aumentantes de Kuhn) */
function perfectMatching(items, options) {
  const owner = new Map(); // grupo -> item
  const tryItem = (item, seen) => {
    for (const g of options.get(item)) {
      if (seen.has(g)) continue;
      seen.add(g);
      if (!owner.has(g) || tryItem(owner.get(g), seen)) {
        owner.set(g, item);
        return true;
      }
    }
    return false;
  };
  return items.every((item) => tryItem(item, new Set()));
}

function validate(pots, groupCount, fixed) {
  const ids = pots.flat().map((t) => t.id);
  const dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error(`Time repetido: ${dup}`);
  pots.forEach((pot, p) => {
    if (pot.length !== groupCount) {
      throw new Error(`Pote ${p + 1} tem ${pot.length} times; esperado ${groupCount}`);
    }
  });
  for (const id of Object.keys(fixed)) {
    if (!ids.includes(id)) throw new Error(`Time fixo não está nos potes: ${id}`);
  }
}
