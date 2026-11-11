// Preset: Copa do Mundo Feminina 2027 (Brasil) — 32 seleções, 8 grupos de 4,
// 2 primeiras de cada grupo vão às oitavas.
//
// Classificadas até 13/10/2026: 18 seleções. As 14 vagas abertas usam siglas
// provisórias (placeholder: true):
//   UEF1–UEF7  repescagem da UEFA (termina em 5/12/2026)
//   CCF1–CCF4  CONCACAF W Championship (27/11 a 5/12/2026)
//   REP1–REP3  vencedores das chaves 1–3 da repescagem intercontinental
//              (23/2 a 6/3/2027). Cada chave tem 2 seleções de confederações
//              diferentes e a restrição vale para as duas: quando as chaves
//              forem definidas, use confed: ['CONCACAF', 'UEFA'] etc. Até lá,
//              confed: null (restrição de confederação não se aplica).
//
// Regras: "Procedimentos do Sorteio da Copa do Mundo Feminina da FIFA 2027" (FIFA, 6/11/2026).
//   - Potes pelo ranking FIFA de 7/12/2026: pote 1 = Brasil + 7 melhores; pote 2 = 8º–15º;
//     pote 3 = 16º–23º; pote 4 = 24º–28º + 3 vagas da repescagem.
//   - Brasil em A1; demais do pote 1 na posição 1; potes 2–4 seguem o Apêndice B.
//   - Máx. 1 por confederação por grupo (UEFA: 1 a 2).
//   - 1º e 2º do ranking em chaves opostas do mata-mata; 3º e 4º também.
//   - Ordem: Brasil, resto do pote 1, potes 2, 3 e 4 (esvaziando cada pote).
//
// ⚠️ A divisão em potes e o top 4 do ranking são ESTIMADOS. Troque quando sair o oficial.

import { maxPerConfed, oppositeHalves } from '../constraints.js';

// iso = código ISO 3166 do país (bandeira na página)
const t = (id, name, confed, iso) => ({ id, name, confed, iso });
const tbd = (id, name, confed) => ({ id, name, confed, placeholder: true });

export const pots = [
  [
    t('BRA', 'Brasil', 'CONMEBOL', 'br'), t('ESP', 'Espanha', 'UEFA', 'es'), t('GER', 'Alemanha', 'UEFA', 'de'),
    t('FRA', 'França', 'UEFA', 'fr'), t('JPN', 'Japão', 'AFC', 'jp'),
    tbd('UEF1', 'Uefa 1', 'UEFA'), tbd('UEF2', 'Uefa 2', 'UEFA'), tbd('CCF1', 'Concacaf 1', 'CONCACAF'),
  ],
  [
    t('PRK', 'Coreia do Norte', 'AFC', 'kp'), t('DEN', 'Dinamarca', 'UEFA', 'dk'), t('AUS', 'Austrália', 'AFC', 'au'),
    t('CHN', 'China', 'AFC', 'cn'), t('KOR', 'Coreia do Sul', 'AFC', 'kr'), t('COL', 'Colômbia', 'CONMEBOL', 'co'),
    tbd('UEF3', 'Uefa 3', 'UEFA'), tbd('CCF2', 'Concacaf 2', 'CONCACAF'),
  ],
  [
    t('ARG', 'Argentina', 'CONMEBOL', 'ar'), t('NZL', 'Nova Zelândia', 'OFC', 'nz'), t('PHI', 'Filipinas', 'AFC', 'ph'),
    tbd('UEF4', 'Uefa 4', 'UEFA'), tbd('UEF5', 'Uefa 5', 'UEFA'), tbd('UEF6', 'Uefa 6', 'UEFA'),
    tbd('UEF7', 'Uefa 7', 'UEFA'), tbd('CCF3', 'Concacaf 3', 'CONCACAF'),
  ],
  [
    t('MAR', 'Marrocos', 'CAF', 'ma'), t('ALG', 'Argélia', 'CAF', 'dz'), t('CMR', 'Camarões', 'CAF', 'cm'),
    t('MWI', 'Malawi', 'CAF', 'mw'), tbd('CCF4', 'Concacaf 4', 'CONCACAF'),
    tbd('REP1', 'Repescagem 1', null), tbd('REP2', 'Repescagem 2', null), tbd('REP3', 'Repescagem 3', null),
  ],
];

// Apêndice A: a chave 1 do mata-mata recebe os 1º colocados de A, C, E, G; a chave 2, de B, D, F, H.
export const halves = [['A', 'C', 'E', 'G'], ['B', 'D', 'F', 'H']];

// Top 4 do ranking (ESTIMADO: Espanha, EUA = CCF1, Alemanha, Inglaterra = UEF1).
// Pares: [1º, 2º] e [3º, 4º] ficam em chaves opostas.
export const topRanked = [['ESP', 'CCF1'], ['GER', 'UEF1']];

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
    oppositeHalves(topRanked, halves),
  ],
};

// Jogos que ainda definem as vagas provisórias (horários locais).
export const updatedAt = '11/11/2026 (Wikipedia, com dados até 13/10/2026)';
export const sources = [
  { label: 'Procedimentos do Sorteio (FIFA)', url: 'https://digitalhub.fifa.com/asset/94ee0266-0883-4c2e-9550-1adb4f671e4a/Procedimentos-do-Sorteio-da-%E2%80%A6' },
  { label: 'Repescagem UEFA', url: 'https://en.wikipedia.org/wiki/2027_FIFA_Women%27s_World_Cup_qualification_%E2%80%93_UEFA_play-offs' },
  { label: 'CONCACAF W Championship', url: 'https://en.wikipedia.org/wiki/2026_CONCACAF_W_Championship' },
  { label: 'Repescagem intercontinental', url: 'https://en.wikipedia.org/wiki/2027_FIFA_Women%27s_World_Cup_qualification_(inter-confederation_play-offs)' },
];
export const openSlots = [
  {
    slots: ['UEF1', 'UEF2', 'UEF3', 'UEF4', 'UEF5', 'UEF6', 'UEF7'],
    title: 'Repescagem da UEFA — 2ª fase',
    when: '26/11 a 5/12/2026 · ida e volta',
    notes: [
      '16 seleções, 8 confrontos. Os 7 vencedores mais bem ranqueados vão à Copa; o pior vencedor vai para a repescagem intercontinental.',
      'Confrontos (a confirmar): Ucrânia × Inglaterra, Finlândia × Itália, Portugal × Islândia, País de Gales × Noruega, Suíça × Áustria, Escócia × Suécia, Polônia × Irlanda, Eslovênia × Holanda.',
      '1ª fase (9 e 13/10) já jogada: avançaram Suécia, Noruega, Inglaterra, Islândia, Irlanda, Áustria, Holanda, Itália, País de Gales, Eslovênia, Ucrânia, Suíça, Polônia, Escócia, Portugal e Finlândia.',
    ],
  },
  {
    slots: ['CCF1', 'CCF2', 'CCF3', 'CCF4'],
    title: 'CONCACAF W Championship',
    when: '27/11 a 5/12/2026 · Mansfield e Houston (EUA)',
    notes: [
      'Os 4 vencedores das quartas vão à Copa. Os perdedores jogam o play-in (2/12) por 2 vagas na repescagem intercontinental.',
      '27/11 — Jamaica × Costa Rica (16h) · EUA × El Salvador (19h30)',
      '28/11 — Canadá × Panamá (12h) · México × Haiti (15h30)',
      'Semifinais em 1/12; 3º lugar e final em 5/12 (Houston) — não mudam quem vai à Copa.',
    ],
  },
  {
    slots: ['REP1', 'REP2', 'REP3'],
    title: 'Repescagem intercontinental',
    when: 'Fase 1: 28/11 a 5/12/2026 em Salé (Marrocos) · Fase final: 23/2 a 6/3/2027',
    notes: [
      'Fase 1: Taipé Chinesa e Uzbequistão (AFC), África do Sul e Gana (CAF), Papua-Nova Guiné (OFC), Equador (CONMEBOL). 3 jogos cada; as 2 melhores avançam.',
      '28/11 — Taipé Chinesa × África do Sul · Uzbequistão × Papua-Nova Guiné · Gana × Equador',
      '1/12 — Papua-Nova Guiné × Taipé Chinesa · Uzbequistão × Gana · África do Sul × Equador',
      '5/12 — Taipé Chinesa × Equador · Papua-Nova Guiné × Gana · África do Sul × Uzbequistão',
      'Fase final (23/2 a 6/3/2027): as 2 da fase 1 + Venezuela + 2 da CONCACAF + 1 da UEFA, em 3 chaves de jogo único (cabeça de chave × seleção, sempre de confederações diferentes). Os 3 vencedores vão à Copa (pote 4).',
      'No sorteio, cada vaga REP conta para as duas confederações da sua chave.',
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
