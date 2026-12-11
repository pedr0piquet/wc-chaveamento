import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  drawGroups, drawPairs, groupsFromResult, maxPer, minPer, keepApart, oppositeHalves,
  seedOrder, seededPairs, pairsFromGroups, createBracket, setWinner, champion, podium, carryResults,
  wwc2027,
} from '../src/index.js';

const draw = (seed) => drawGroups({ pots: wwc2027.pots, ...wwc2027.config, rng: seed });

/** Confere todas as regras da FIFA 2027 num conjunto de grupos já sorteado. */
function assertFifaRules(groups, tag) {
  const halfOf = (name) => wwc2027.halves.findIndex((h) => h.includes(name));
  const confeds = (t) => [].concat(t.confed ?? []);
  assert.equal(groups[0].teams[0].id, 'BRA', 'Brasil em A1');
  const groupOf = {};
  for (const g of groups) {
    assert.equal(g.teams.length, 4);
    assert.deepEqual(g.teams.map((t) => t.pot).sort(), [0, 1, 2, 3], `${g.name}: um time de cada pote (${tag})`);
    // Posições do Apêndice B (times em ordem de posição)
    assert.deepEqual(g.teams.map((t) => t.position), [1, 2, 3, 4]);
    for (const t of g.teams) assert.equal(t.position, wwc2027.positions[g.name][t.pot], `${t.id} em ${g.name} (${tag})`);
    const count = {};
    for (const t of g.teams) for (const c of confeds(t)) count[c] = (count[c] ?? 0) + 1;
    for (const [confed, n] of Object.entries(count)) {
      assert.ok(n <= (confed === 'UEFA' ? 2 : 1), `${g.name}: ${n}x ${confed} (${tag})`);
    }
    assert.ok(g.teams.some((t) => confeds(t).includes('UEFA')), `${g.name} sem UEFA (${tag})`);
    for (const t of g.teams) groupOf[t.id] = g.name;
  }
  // 1º x 2º e 3º x 4º do ranking em chaves opostas
  for (const [a, b] of wwc2027.topRanked) {
    assert.notEqual(halfOf(groupOf[a]), halfOf(groupOf[b]), `${a}/${b} na mesma chave (${tag})`);
  }
}

test('Copa 2027: 300 sorteios respeitam todas as regras da FIFA', () => {
  for (let seed = 0; seed < 300; seed++) {
    const { groups, log } = draw(seed);
    assert.equal(log.length, 32);
    assertFifaRules(groups, `seed ${seed}`);
  }
});

test('sorteio oficial de 11/12/2026 respeita as regras e o motor aceita cada passo', () => {
  const { groups, log } = groupsFromResult(wwc2027.pots, wwc2027.officialDraw.groups);
  assert.equal(log.length, 32);
  assertFifaRules(groups, 'oficial');
  // Cada time, na ordem de pote, poderia ter ido para o grupo oficial pelas restrições do preset
  const state = groups.map((g) => ({ name: g.name, teams: [] }));
  for (const step of log) {
    const g = state.find((x) => x.name === step.group);
    for (const rule of wwc2027.config.constraints) {
      assert.ok(rule(step.team, g, state), `${rule.label} rejeitaria ${step.team.id} em ${step.group}`);
    }
    g.teams.push({ ...step.team, pot: step.pot });
  }
});

test('maxPer com lista: vaga de repescagem conta para as duas confederações', () => {
  const rule = maxPer('confed');
  const group = { name: 'A', teams: [{ id: 'USA', confed: 'CONCACAF' }] };
  assert.equal(rule({ id: 'REP1', confed: ['CONCACAF', 'UEFA'] }, group), false);
  assert.equal(rule({ id: 'REP2', confed: ['AFC', 'CAF'] }, group), true);
  const withRep = { name: 'B', teams: [{ id: 'REP1', confed: ['CONCACAF', 'UEFA'] }] };
  assert.equal(rule({ id: 'MEX', confed: 'CONCACAF' }, withRep), false);
});

test('minPer reserva vaga para o mínimo por grupo', () => {
  const rule = minPer('confed', 'UEFA', { total: 2, groupSize: 2 });
  const A = { name: 'A', teams: [{ id: 'ESP', confed: 'UEFA' }] };
  const B = { name: 'B', teams: [{ id: 'JPN', confed: 'AFC' }] };
  const groups = [A, B];
  assert.equal(rule({ id: 'ENG', confed: 'UEFA' }, A, groups), false, '2ª UEFA em A deixaria B sem');
  assert.equal(rule({ id: 'ENG', confed: 'UEFA' }, B, groups), true);
  assert.equal(rule({ id: 'USA', confed: 'CONCACAF' }, B, groups), false, 'última vaga de B é da UEFA');
  // Vaga de repescagem com time da UEFA conta como UEFA (como no sorteio oficial)
  assert.equal(rule({ id: 'REP', confed: ['UEFA', 'CONCACAF'] }, B, groups), true);
});

test('oppositeHalves olha os outros grupos', () => {
  const rule = oppositeHalves([['X', 'Y']], [['A', 'C'], ['B', 'D']]);
  const groups = [{ name: 'A', teams: [{ id: 'X' }] }, { name: 'B', teams: [] }, { name: 'C', teams: [] }];
  assert.equal(rule({ id: 'Y' }, groups[2], groups), false); // C = mesma chave de A
  assert.equal(rule({ id: 'Y' }, groups[1], groups), true);
});

test('log explica os grupos pulados e o grupo escolhido é o primeiro válido', () => {
  const { log } = draw('passo-a-passo');
  const letters = 'ABCDEFGH';
  for (const step of log.filter((s) => !s.fixed)) {
    const pulados = step.skipped.map((s) => s.group);
    assert.deepEqual(pulados, [...letters.slice(0, letters.indexOf(step.group))]);
    for (const s of step.skipped) assert.ok(['pot', 'constraint', 'deadlock'].includes(s.reason));
  }
});

test('mesmo seed => mesmo sorteio; seeds diferentes => sorteios diferentes', () => {
  const ids = (s) => draw(s).groups.map((g) => g.teams.map((t) => t.id).join()).join('|');
  assert.equal(ids('copa'), ids('copa'));
  assert.notEqual(ids('copa'), ids('outro'));
});

test('restrição impossível gera erro claro', () => {
  const pots = [
    [{ id: 'A', c: 'X' }, { id: 'B', c: 'Y' }],
    [{ id: 'C', c: 'X' }, { id: 'D', c: 'X' }],
  ];
  assert.throws(
    () => drawGroups({ pots, groupCount: 2, constraints: [maxPer('c')], rng: 1 }),
    /impossível/,
  );
});

test('Copa 2027: 32 seleções, 29 classificadas + 3 vagas da repescagem', () => {
  const all = wwc2027.pots.flat();
  assert.equal(all.length, 32);
  assert.equal(all.filter((t) => t.placeholder).length, 3);
  assert.equal(all.filter((t) => t.confed === 'UEFA').length, 11);
  // Toda vaga provisória tem uma observação sobre os jogos que a definem
  const comObs = wwc2027.openSlots.flatMap((o) => o.slots).sort();
  assert.deepEqual(comObs, all.filter((t) => t.placeholder).map((t) => t.id).sort());
});

test('keepApart separa times', () => {
  for (let seed = 0; seed < 50; seed++) {
    const { groups } = drawGroups({
      pots: wwc2027.pots, ...wwc2027.config,
      constraints: [...wwc2027.config.constraints, keepApart(['ESP', 'DEN'])],
      rng: seed,
    });
    for (const g of groups) {
      const ids = g.teams.map((t) => t.id);
      assert.ok(!(ids.includes('ESP') && ids.includes('DEN')));
    }
  }
});

test('drawPairs: oitavas sem repetir grupo nem país', () => {
  const home = 'ABCDEFGH'.split('').map((g, i) => ({ id: `1${g}`, group: g, country: i % 2 ? 'BR' : 'AR' }));
  const away = 'ABCDEFGH'.split('').map((g, i) => ({ id: `2${g}`, group: g, country: i % 2 ? 'AR' : 'BR' }));
  for (let seed = 0; seed < 100; seed++) {
    const pairs = drawPairs({ home, away, constraints: [maxPer('group'), maxPer('country')], rng: seed });
    assert.equal(pairs.length, 8);
    for (const [a, b] of pairs) {
      assert.notEqual(a.group, b.group);
      assert.notEqual(a.country, b.country);
    }
  }
});

test('seedOrder: 1 e 2 em lados opostos', () => {
  assert.deepEqual(seedOrder(4), [1, 4, 2, 3]);
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
});

test('chave simples com byes: melhores avançam direto', () => {
  const b = createBracket(seededPairs(['A', 'B', 'C', 'D', 'E', 'F']));
  assert.equal(b.rounds.length, 3);
  assert.equal(b.rounds[1].matches[0].a, 'A'); // 1 vs bye
  assert.equal(b.rounds[1].matches[1].a, 'B'); // 2 vs bye
});

test('setWinner propaga e limpa caminho quando resultado muda', () => {
  let b = createBracket([['A', 'B'], ['C', 'D']]);
  b = setWinner(b, 0, 0, 'a'); // A
  b = setWinner(b, 0, 1, 'b'); // D
  b = setWinner(b, 1, 0, 'a'); // A campeão
  assert.equal(champion(b), 'A');
  b = setWinner(b, 0, 0, 'b'); // muda: B vence o 1º jogo
  assert.equal(b.rounds[1].matches[0].a, 'B');
  assert.equal(champion(b), null);
});

test('disputa de 3º lugar recebe os perdedores das semifinais', () => {
  let b = createBracket([['A', 'B'], ['C', 'D'], ['E', 'F'], ['G', 'H']], { thirdPlace: true });
  for (let i = 0; i < 4; i++) b = setWinner(b, 0, i, 'a'); // A, C, E, G
  b = setWinner(b, 1, 0, 'a'); // A vence C
  b = setWinner(b, 1, 1, 'b'); // G vence E
  assert.deepEqual([b.thirdPlace.a, b.thirdPlace.b], ['C', 'E']);
  b = setWinner(b, 'third', 0, 'b');
  b = setWinner(b, 2, 0, 'a');
  assert.deepEqual(podium(b), { first: 'A', second: 'G', third: 'E' });
  // Muda uma semifinal: o 3º lugar perde o resultado
  b = setWinner(b, 1, 1, 'a'); // E vence G
  assert.equal(b.thirdPlace.b, 'G');
  assert.equal(b.thirdPlace.winner, null);
  // Sem a opção, não há 3º lugar
  assert.equal(createBracket([['A', 'B'], ['C', 'D']]).thirdPlace, undefined);
});

test('classificação parcial: vagas em aberto não avançam sozinhas', () => {
  const standings = { A: [{ id: 'BRA' }, null], B: [] };
  const pairs = pairsFromGroups(standings, [['1A', '2B'], ['1B', '2A']], { partial: true });
  assert.deepEqual(pairs, [[{ id: 'BRA' }, null], [null, null]]);
  assert.throws(() => pairsFromGroups(standings, [['1A', '2B']]), /inexistente/);
  const b = createBracket(pairs, { byes: false });
  assert.equal(b.rounds[0].matches[0].winner, null, 'sem bye automático');
  assert.equal(b.rounds[1].matches[0].a, null);
});

test('carryResults mantém só os resultados que ainda valem', () => {
  let old = createBracket([['A', 'B'], ['C', 'D']], { thirdPlace: true });
  old = setWinner(old, 0, 0, 'a'); // A
  old = setWinner(old, 0, 1, 'a'); // C
  old = setWinner(old, 1, 0, 'b'); // C campeão
  // Troca B por X no 1º jogo: A ainda está lá, então A x B -> A x X mantém A
  let now = carryResults(old, createBracket([['A', 'X'], ['C', 'D']], { thirdPlace: true }));
  assert.equal(champion(now), 'C');
  // Troca A por Y: o 1º jogo perde o resultado; C chega à final sem adversário, sem campeão
  now = carryResults(old, createBracket([['Y', 'B'], ['C', 'D']], { byes: false }));
  assert.equal(now.rounds[0].matches[0].winner, null);
  assert.equal(now.rounds[0].matches[1].winner, 'a');
  assert.equal(champion(now), null);
});

test('mata-mata da Copa a partir dos grupos', () => {
  const { groups } = draw('mata-mata');
  const standings = Object.fromEntries(groups.map((g) => [g.name, g.teams]));
  const b = createBracket(pairsFromGroups(standings, wwc2027.roundOf16));
  assert.deepEqual(b.rounds.map((r) => r.name), ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final']);
  assert.equal(b.rounds[0].matches[0].a.id, 'BRA');
});
