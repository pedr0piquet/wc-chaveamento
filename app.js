import {
  drawGroups, groupsFromResult, createRng, shuffle, seededPairs, pairsFromGroups,
  createBracket, setWinner, podium, carryResults, wwc2027,
} from './src/index.js';

const $ = (id) => document.getElementById(id);
const label = (t) => (t == null ? '—' : typeof t === 'string' ? t : teamName(t));

// Cada aba tem sua própria chave de mata-mata; `bracket` é a da aba visível
let tab = 'copa';
let copaBracket = null;
let simpleBracket = null;
let bracket = null;

// Abas: mostram/escondem tudo que tem data-panel (seção e controles do cabeçalho)
document.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => {
  document.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  document.querySelectorAll('[data-panel]').forEach((el) => el.hidden = el.dataset.panel !== b.dataset.tab);
  tab = b.dataset.tab;
  bracket = tab === 'copa' ? copaBracket : simpleBracket;
  renderBracket();
});

// Copa — o sorteio é calculado inteiro de uma vez e revelado passo a passo pelo log
const GROUP_NAMES = [...'ABCDEFGH'.slice(0, wwc2027.config.groupCount)];
let draw = null;  // { groups, log }
let step = 0;     // quantos passos do log já foram revelados
let picks = {};   // classificação escolhida: { A: [id do 1º, id do 2º], ... } (null = em aberto)
let official = false; // true = grupos do sorteio oficial carregados (não é simulação)

const isFinished = () => draw && step === draw.log.length;

// Bandeira via flag-icons (SVG): emojis de bandeira não aparecem no Windows.
// Vaga ainda não decidida: globo do continente da confederação (ou mapa genérico).
const CONTINENT = {
  UEFA: ['🌍', 'Europa'], CAF: ['🌍', 'África'],
  CONCACAF: ['🌎', 'América do Norte, Central e Caribe'], CONMEBOL: ['🌎', 'América do Sul'],
  AFC: ['🌏', 'Ásia'], OFC: ['🌏', 'Oceania'],
};
const flag = (t) => {
  if (t.iso) return `<span class="fi fi-${t.iso}"></span>`;
  const [icon, where] = (typeof t.confed === 'string' && CONTINENT[t.confed]) || ['🗺️', 'a definir'];
  return `<span class="flag-map" title="Vaga em aberto · ${where}">${icon}</span>`;
};
const teamName = (t) => `${flag(t)}${t.placeholder ? `<i>${t.name}</i>` : t.name}`;
const confed = (t) => (t.confed == null ? 'a definir' : [].concat(t.confed).join('/'));

/** Troca o sorteio em uso (null = tela vazia); zera classificação e mata-mata. */
function loadDraw(next, { finished = false, isOfficial = false } = {}) {
  draw = next;
  step = next && finished ? next.log.length : 0;
  picks = {};
  copaBracket = null;
  official = isOfficial;
  $('btnOfficial').setAttribute('aria-pressed', isOfficial);
  if (tab === 'copa') { bracket = null; renderBracket(); }
  renderDraw();
  if (next && finished) rebuildCopaBracket();
}

$('btnDraw').onclick = () => {
  $('err').textContent = '';
  const seed = $('seed').value.trim() || Math.random().toString(36).slice(2, 8);
  try {
    loadDraw(drawGroups({ pots: wwc2027.pots, ...wwc2027.config, rng: seed }));
    $('seedInfo').textContent = `seed: ${seed} (use de novo para repetir o mesmo sorteio)`;
  } catch (e) { $('err').textContent = e.message; }
};

// Sorteio oficial: carrega os grupos reais já completos, para simular só a classificação
// e o mata-mata. Clicar de novo volta para a tela vazia.
$('btnOfficial').onclick = () => {
  $('err').textContent = '';
  if (official) {
    loadDraw(null);
    $('seedInfo').textContent = '';
    return;
  }
  const { date, source, groups } = wwc2027.officialDraw;
  loadDraw(groupsFromResult(wwc2027.pots, groups), { finished: true, isOfficial: true });
  $('seedInfo').innerHTML = `Grupos do sorteio oficial de ${date} · fonte: `
    + `<a href="${source.url}" target="_blank" rel="noopener">${source.label}</a>`;
};

$('btnNext').onclick = () => advance(step + 1);
$('btnPot').onclick = () => {
  const pot = draw.log[step].pot;
  let end = step;
  while (end < draw.log.length && draw.log[end].pot === pot) end++;
  advance(end);
};
$('btnAll').onclick = () => advance(draw.log.length);

function advance(to) {
  step = Math.min(to, draw.log.length);
  renderDraw();
  if (isFinished()) rebuildCopaBracket();
}

function renderDraw() {
  const done = draw ? draw.log.slice(0, step) : [];
  const placed = new Map(done.map((s) => [s.team.id, s]));
  const finished = isFinished();
  const current = finished ? null : done.at(-1); // ao terminar, nada fica destacado

  for (const id of ['btnNext', 'btnPot', 'btnAll']) $(id).disabled = !draw || finished;
  $('btnKO').disabled = !finished;

  $('pots').innerHTML = wwc2027.pots.map((pot, p) => `
    <div class="group"><h3>Pote ${p + 1}</h3>
      ${pot.map((t) => {
        const s = placed.get(t.id);
        const cls = !s ? '' : s === current ? 'current' : 'drawn';
        return `<div class="team ${cls}"><span>${teamName(t)}</span>
          <small ${s ? `data-to="→ ${s.group}${s.position}"` : ''}>${confed(t)}</small></div>`;
      }).join('')}
    </div>`).join('');

  $('groups').innerHTML = GROUP_NAMES.map((g) => `
    <div class="group"><h3>Grupo ${g}</h3>
      ${wwc2027.pots.map((_, i) => {
        const pos = i + 1; // posições 1..4 (o pote de cada uma vem do Apêndice B)
        const s = done.find((x) => x.group === g && x.position === pos);
        if (!s) return `<div class="team empty"><span>${g}${pos} · —</span></div>`;
        const rank = (picks[g] ?? []).indexOf(s.team.id); // 0 = 1º, 1 = 2º, -1 = não escolhido
        const cls = [s === current && 'current', finished && 'pickable', rank >= 0 && `p${rank + 1}`];
        return `<div class="team ${cls.filter(Boolean).join(' ')}" data-g="${g}" data-id="${s.team.id}"
            ${finished ? 'role="button" tabindex="0"' : ''}>
          <span>${g}${pos} · ${teamName(s.team)}</span>
          <small>${rank >= 0 ? `<b class="pick">${rank + 1}º</b>` : confed(s.team)}</small></div>`;
      }).join('')}
    </div>`).join('');

  $('step').innerHTML = !draw ? ''
    : finished && official ? `<b>Sorteio oficial (${wwc2027.officialDraw.date})</b> · clique nos times de cada grupo para escolher o 1º e o 2º colocados.`
    : finished ? `<b>Sorteio concluído</b> · clique nos times de cada grupo para escolher o 1º e o 2º colocados.`
    : current ? `<b>Passo ${step}/${draw.log.length}</b> · ${describe(current)}`
    : `Sorteio pronto. Clique em <b>Próximo time</b> para começar.`;
  $('history').innerHTML = done.map((s) => `<li>${describe(s)}</li>`).join('');
}

/** Texto de um passo: quem saiu, para onde foi e por que pulou os grupos anteriores. */
function describe(s) {
  const where = `Grupo ${s.group} (${s.group}${s.position})`;
  if (s.fixed) return `${teamName(s.team)} fixo no ${where} — país-sede`;
  const full = s.skipped.filter((x) => x.reason === 'pot').map((x) => x.group);
  const rules = s.skipped.filter((x) => x.reason !== 'pot')
    .map((x) => `${x.group} (${reasonText(x, s.team)})`);
  const why = [
    full.length && `${full.join(', ')} já ${full.length > 1 ? 'têm' : 'tem'} time do pote ${s.pot + 1}`,
    rules.length && `pulou ${rules.join(', ')}`,
  ].filter(Boolean).join('; ');
  return `Pote ${s.pot + 1}: ${teamName(s.team)} → ${where}${why ? ` <span class="mut">— ${why}</span>` : ''}`;
}

function reasonText({ reason, rule }, team) {
  if (reason === 'deadlock') return 'travaria o resto do sorteio';
  if (rule === 'maxPer(confed)') return `limite de ${confed(team)}`;
  if (rule === 'minPer(UEFA)') return 'todo grupo precisa de pelo menos uma seleção da UEFA';
  if (rule === 'oppositeHalves') return 'top 4 do ranking: tem que ficar na outra chave do mata-mata';
  return rule;
}

function renderObs() {
  $('obs').innerHTML = wwc2027.openSlots.map((o) => `
    <div class="group"><h3>${o.slots.join(', ')} <small>· ${o.title}</small></h3>
      <div class="mut">${o.when}</div>
      <ul>${o.notes.map((n) => `<li>${n}</li>`).join('')}</ul>
    </div>`).join('');
  $('obsSrc').innerHTML = `Fonte: ${wwc2027.sources.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.label}</a>`).join(' · ')}
    — atualizado em ${wwc2027.updatedAt}. Confirme datas e confrontos antes de usar.`;
}

renderDraw();
renderObs();

// Classificação dos grupos: 1º clique = 1º colocado, 2º clique = 2º colocado.
// Clicar num time já escolhido desmarca; com os dois escolhidos, um novo clique troca o 2º.
function pickTeam(g, id) {
  const p = picks[g] ?? [null, null];
  const at = p.indexOf(id);
  if (at >= 0) p[at] = null;
  else if (p[0] == null) p[0] = id;
  else p[1] = id;
  picks[g] = p;
  renderDraw();
  rebuildCopaBracket();
}

$('groups').onclick = (e) => {
  const row = e.target.closest('.team.pickable');
  if (row) pickTeam(row.dataset.g, row.dataset.id);
};
$('groups').onkeydown = (e) => {
  const row = e.target.closest('.team.pickable');
  if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickTeam(row.dataset.g, row.dataset.id); }
};

// Completa ao acaso só os grupos/posições que ainda estão em aberto
$('btnKO').onclick = () => {
  const rng = createRng(Date.now());
  for (const g of draw.groups) {
    const p = picks[g.name] ?? [null, null];
    const free = shuffle(g.teams.map((t) => t.id).filter((id) => !p.includes(id)), rng);
    picks[g.name] = p.map((id) => id ?? free.shift());
  }
  renderDraw();
  rebuildCopaBracket();
};

/** Remonta o mata-mata a partir da classificação, mantendo os resultados que ainda valem. */
function rebuildCopaBracket() {
  const teamById = new Map(draw.groups.flatMap((g) => g.teams.map((t) => [t.id, t])));
  const standings = Object.fromEntries(GROUP_NAMES.map((g) =>
    [g, (picks[g] ?? []).map((id) => (id ? teamById.get(id) : null))]));
  const pairs = pairsFromGroups(standings, wwc2027.roundOf16, { partial: true });
  const fresh = createBracket(pairs, { thirdPlace: true, byes: false });
  copaBracket = copaBracket ? carryResults(copaBracket, fresh) : fresh;
  if (tab === 'copa') { bracket = copaBracket; renderBracket(); }
}

// Chave simples
$('btnSimple').onclick = () => {
  const names = $('names').value.split('\n').map((s) => s.trim()).filter(Boolean);
  if (names.length < 2) return ($('err').textContent = 'Coloque pelo menos 2 nomes');
  $('err').textContent = '';
  simpleBracket = bracket = createBracket(seededPairs(names), { thirdPlace: true });
  renderBracket();
};

// Mata-mata — a disputa de 3º lugar sempre existe na chave; o botão do cabeçalho só mostra/esconde
const showThird = () => $('optThird').getAttribute('aria-pressed') === 'true';

$('optThird').onclick = () => {
  $('optThird').setAttribute('aria-pressed', !showThird());
  renderBracket();
};

// `codes`: o que mostrar nos lados vazios (ex.: "1A" enquanto o grupo A não tem 1º escolhido)
const matchHtml = (m, r, i, codes = []) => `<div class="match">
  ${['a', 'b'].map((s, k) => `<button class="slot ${m.winner === s ? 'win' : ''}"
    data-r="${r}" data-m="${i}" data-s="${s}" ${m.a && m.b ? '' : 'disabled'}>
    ${m[s] == null && codes[k] ? `<span class="mut">${codes[k]}</span>` : label(m[s])}</button>`).join('')}
</div>`;

function renderBracket() {
  if (!bracket) { $('bracket').innerHTML = ''; $('champ').innerHTML = ''; return; }
  const third = showThird() && bracket.thirdPlace;
  const codesOf = (ri, mi) => (tab === 'copa' && ri === 0 ? wwc2027.roundOf16[mi] : []);
  $('bracket').innerHTML = bracket.rounds.map((r, ri) => `
    <div class="round"><h4>${r.name}</h4>
      ${r.matches.map((m, mi) => matchHtml(m, ri, mi, codesOf(ri, mi))).join('')}
      ${third && ri === bracket.rounds.length - 1
        ? `<h4 class="third">${bracket.thirdPlace.name}</h4>${matchHtml(bracket.thirdPlace, 'third', 0)}`
        : ''}
    </div>`).join('');
  const { first, second, third: bronze } = podium(bracket);
  $('champ').innerHTML = [
    first && `🥇 Campeã(o): <b>${label(first)}</b>`,
    second && `🥈 Vice: ${label(second)}`,
    third && bronze && `🥉 3º lugar: ${label(bronze)}`,
  ].filter(Boolean).join('<br>');
}

$('bracket').onclick = (e) => {
  const b = e.target.closest('.slot');
  if (!b || b.disabled) return;
  const round = b.dataset.r === 'third' ? 'third' : +b.dataset.r;
  bracket = setWinner(bracket, round, +b.dataset.m, b.dataset.s);
  if (tab === 'copa') copaBracket = bracket; else simpleBracket = bracket;
  renderBracket();
};
