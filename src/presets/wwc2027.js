// Preset: Copa do Mundo Feminina 2027 (Brasil) — 32 seleções, 8 grupos de 4,
// 2 primeiras de cada grupo vão às oitavas.
//
// Potes OFICIAIS (FIFA, 7/12/2026, ranking FIFA/Coca-Cola de 7/12/2026).
// Sorteio final: 11/12/2026, 13h30, Museu de Arte Moderna, Rio de Janeiro.
// 29 seleções classificadas + 3 vagas da repescagem intercontinental (pote 4):
//   REP1–REP3  vencedores das chaves 1–3 da repescagem (23/2 a 6/3/2027).
//              Cada chave tem 2 seleções de confederações diferentes e a
//              restrição vale para as duas (confed: [x, y]).
//
// Regras: "Procedimentos do Sorteio da Copa do Mundo Feminina da FIFA 2027" (FIFA, 6/11/2026).
//   - Pote 1 = Brasil + 7 melhores; pote 2 = 8º–15º; pote 3 = 16º–23º; pote 4 = 24º–28º + repescagem.
//   - Brasil em A1; demais do pote 1 na posição 1; potes 2–4 seguem o Apêndice B.
//   - Máx. 1 por confederação por grupo; UEFA: mín. 1 e máx. 2 (são 11, ou 12 se a Áustria passar).
//   - 1º e 2º do ranking em chaves opostas do mata-mata; 3º e 4º também.
//   - Ordem: Brasil, resto do pote 1, potes 2, 3 e 4 (esvaziando cada pote).
//
// ⚠️ A confirmar: confrontos das chaves da repescagem (sorteadas em 10/12/2026)
// e o top 4 do ranking (fonte secundária: Espanha, Inglaterra, Alemanha, EUA).

import { maxPerConfed, minPer, oppositeHalves } from '../constraints.js';

// iso = código da bandeira (flag-icons: ISO 3166, ou gb-eng para a Inglaterra)
const t = (id, name, confed, iso) => ({ id, name, confed, iso });
const tbd = (id, name, confed) => ({ id, name, confed, placeholder: true });

export const pots = [
  [
    t('BRA', 'Brasil', 'CONMEBOL', 'br'), t('ESP', 'Espanha', 'UEFA', 'es'), t('ENG', 'Inglaterra', 'UEFA', 'gb-eng'),
    t('GER', 'Alemanha', 'UEFA', 'de'), t('USA', 'EUA', 'CONCACAF', 'us'), t('JPN', 'Japão', 'AFC', 'jp'),
    t('FRA', 'França', 'UEFA', 'fr'), t('CAN', 'Canadá', 'CONCACAF', 'ca'),
  ],
  [
    t('NED', 'Holanda', 'UEFA', 'nl'), t('SWE', 'Suécia', 'UEFA', 'se'), t('DEN', 'Dinamarca', 'UEFA', 'dk'),
    t('PRK', 'Coreia do Norte', 'AFC', 'kp'), t('NOR', 'Noruega', 'UEFA', 'no'), t('ITA', 'Itália', 'UEFA', 'it'),
    t('AUS', 'Austrália', 'AFC', 'au'), t('ISL', 'Islândia', 'UEFA', 'is'),
  ],
  [
    t('IRL', 'Irlanda', 'UEFA', 'ie'), t('CHN', 'China', 'AFC', 'cn'), t('KOR', 'Coreia do Sul', 'AFC', 'kr'),
    t('COL', 'Colômbia', 'CONMEBOL', 'co'), t('MEX', 'México', 'CONCACAF', 'mx'), t('ARG', 'Argentina', 'CONMEBOL', 'ar'),
    t('NZL', 'Nova Zelândia', 'OFC', 'nz'), t('JAM', 'Jamaica', 'CONCACAF', 'jm'),
  ],
  [
    t('PHI', 'Filipinas', 'AFC', 'ph'), t('CMR', 'Camarões', 'CAF', 'cm'), t('MAR', 'Marrocos', 'CAF', 'ma'),
    t('ALG', 'Argélia', 'CAF', 'dz'), t('MWI', 'Malawi', 'CAF', 'mw'),
    // Chaves da repescagem (a confirmar): cabeça de chave × adversária
    tbd('REP1', 'Áustria/El Salvador', ['UEFA', 'CONCACAF']),
    tbd('REP2', 'Venezuela/África do Sul', ['CONMEBOL', 'CAF']),
    tbd('REP3', 'Haiti/Gana', ['CONCACAF', 'CAF']),
  ],
];

// Apêndice A: a chave 1 do mata-mata recebe os 1º colocados de A, C, E, G; a chave 2, de B, D, F, H.
export const halves = [['A', 'C', 'E', 'G'], ['B', 'D', 'F', 'H']];

// Top 4 do ranking de 7/12/2026: Espanha, Inglaterra, Alemanha, EUA.
// Pares: [1º, 2º] e [3º, 4º] ficam em chaves opostas.
export const topRanked = [['ESP', 'ENG'], ['GER', 'USA']];

// Apêndice B: posição no grupo do time de cada pote (índice = pote 1..4).
// Ex.: no grupo A, o time do pote 2 é A3 e o do pote 3 é A2.
export const positions = {
  A: [1, 3, 2, 4], B: [1, 4, 3, 2], C: [1, 2, 4, 3], D: [1, 3, 2, 4],
  E: [1, 4, 3, 2], F: [1, 2, 4, 3], G: [1, 3, 2, 4], H: [1, 4, 3, 2],
};

export const config = {
  groupCount: 8,
  fixed: { BRA: 'A' }, // país-sede em A1
  positions,
  constraints: [
    maxPerConfed({ default: 1, limits: { UEFA: 2 } }),
    // "cada grupo terá pelo menos uma e, no máximo, duas seleções da UEFA"
    // (a vaga Áustria/El Salvador conta como UEFA, como no sorteio oficial)
    minPer('confed', 'UEFA', {
      total: pots.flat().filter((t) => [].concat(t.confed).includes('UEFA')).length,
      groupSize: 4,
    }),
    oppositeHalves(topRanked, halves),
  ],
};

// Resultado do sorteio oficial (11/12/2026, MAM, Rio de Janeiro), em ordem de posição (A1..A4).
// Fonte: ESPN Brasil. A ordem bate com o Apêndice B em todos os grupos.
export const officialDraw = {
  date: '11/12/2026',
  source: { label: 'ESPN Brasil', url: 'https://www.espn.com.br/futebol/copa-do-mundo/artigo/_/id/17628392/copa-do-mundo-feminina-2027-veja-todos-os-grupos' },
  groups: {
    A: ['BRA', 'NZL', 'PRK', 'REP1'],
    B: ['ENG', 'MAR', 'COL', 'DEN'],
    C: ['ESP', 'AUS', 'MWI', 'ARG'],
    D: ['CAN', 'CHN', 'ITA', 'REP2'],
    E: ['GER', 'REP3', 'KOR', 'NOR'],
    F: ['FRA', 'ISL', 'CMR', 'JAM'],
    G: ['JPN', 'MEX', 'NED', 'ALG'],
    H: ['USA', 'PHI', 'IRL', 'SWE'],
  },
};

// Jogos que ainda definem as vagas provisórias.
export const updatedAt = '10/12/2026 (FIFA, potes de 7/12/2026)';
export const sources = [
  { label: 'Potes do sorteio (FIFA)', url: 'https://inside.fifa.com/tournament-organisation/news/pot-allocation-womens-world-cup-brazil-2027-draws-confirmed' },
  { label: 'Procedimentos do Sorteio (FIFA)', url: 'https://digitalhub.fifa.com/asset/94ee0266-0883-4c2e-9550-1adb4f671e4a/Procedimentos-do-Sorteio-da-%E2%80%A6' },
  { label: 'Repescagem intercontinental', url: 'https://en.wikipedia.org/wiki/2027_FIFA_Women%27s_World_Cup_qualification_(inter-confederation_play-offs)' },
];
export const openSlots = [
  {
    slots: ['REP1', 'REP2', 'REP3'],
    title: 'Repescagem intercontinental — fase final',
    when: '23/2 a 6/3/2027 · jogo único · local a confirmar',
    notes: [
      'Cabeças de chave: Áustria (UEFA), Venezuela (CONMEBOL) e Haiti (CONCACAF). Adversárias: África do Sul e Gana (CAF, vindas da fase 1 em Salé) e El Salvador (CONCACAF).',
      'Chaves (a confirmar — sorteio em 10/12/2026): 1) Áustria × El Salvador · 2) Venezuela × África do Sul · 3) Haiti × Gana.',
      'Os 3 vencedores vão ao pote 4. No sorteio, cada vaga conta para as duas confederações da sua chave.',
      'Se a Áustria passar, a UEFA terá 12 seleções na Copa.',
    ],
  },
];

// Apêndice A — oitavas na ordem da chave (pares vizinhos se cruzam nas quartas):
// chave 1: J49 1A×2B, J50 1C×2D → J57; J53 1E×2F, J54 1G×2H → J58; semi J61
// chave 2: J51 1B×2A, J52 1D×2C → J59; J55 1F×2E, J56 1H×2G → J60; semi J62
// J63 disputa do bronze (perdedores de J61 e J62); J64 final.
export const roundOf16 = [
  ['1A', '2B'], ['1C', '2D'], ['1E', '2F'], ['1G', '2H'],
  ['1B', '2A'], ['1D', '2C'], ['1F', '2E'], ['1H', '2G'],
];
