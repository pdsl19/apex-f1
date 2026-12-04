import { escapeHtml } from './formatters.js';

const RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export function initChampionshipSimulator({ container, drivers, schedule }) {
  if (!container) return;

  if (!drivers || !drivers.length) {
    container.innerHTML = `<p class="section-subtitle">Sem dados de classificação disponíveis para simular.</p>`;
    return;
  }

  const now = Date.now();
  const remainingRaces = (schedule || []).filter((r) => {
    const dt = Date.parse(`${r.date}T${r.time || '14:00:00Z'}`);
    return Number.isFinite(dt) && dt > now;
  });

  const baseDrivers = drivers.map((d, idx) => ({
    id: d.Driver?.driverId || `d-${idx}`,
    code: d.Driver?.code || d.Driver?.familyName?.slice(0, 3).toUpperCase() || '---',
    name: `${d.Driver?.givenName || ''} ${d.Driver?.familyName || ''}`.trim(),
    team: d.Constructors?.[0]?.name || '—',
    basePoints: Number(d.points) || 0,
    basePos: Number(d.position) || idx + 1,
  }));

  const simState = {
    extraPoints: new Map(baseDrivers.map((d) => [d.id, 0])),
    appliedRounds: 0,
    picks: Array(10).fill(''),
  };

  // Pré-preencher o Top 10 com a ordem atual para facilitar ajustes rápidos
  for (let i = 0; i < 10 && i < baseDrivers.length; i += 1) {
    simState.picks[i] = baseDrivers[i].id;
  }

  function getRemainingAfterSim() {
    const left = remainingRaces.slice(simState.appliedRounds);
    const racesLeft = left.length;
    const sprintsLeft = left.filter((r) => Boolean(r.Sprint)).length;
    const maxPts = racesLeft * 25 + sprintsLeft * 8;
    const nextRace = left[0] || null;
    return { racesLeft, sprintsLeft, maxPts, nextRace };
  }

  function getComputedStandings() {
    return baseDrivers
      .map((d) => ({
        ...d,
        simPoints: d.basePoints + (simState.extraPoints.get(d.id) || 0),
      }))
      .sort((a, b) => b.simPoints - a.simPoints || a.basePos - b.basePos)
      .map((d, idx) => ({
        ...d,
        simPos: idx + 1,
        posDelta: d.basePos - (idx + 1),
      }));
  }

  function render() {
    const { racesLeft, sprintsLeft, maxPts, nextRace } = getRemainingAfterSim();
    const standings = getComputedStandings();
    const leaderPts = standings[0]?.simPoints || 0;
    const secondPts = standings[1]?.simPoints || 0;
    const contendersCount = standings.filter((d) => d.simPoints + maxPts >= leaderPts).length;
    const isClinched = maxPts === 0 || leaderPts - secondPts > maxPts;

    const nextRaceLabel = nextRace
      ? `Ronda ${escapeHtml(nextRace.round)} — ${escapeHtml(nextRace.raceName)}`
      : `Corrida Hipotética #${simState.appliedRounds + 1}`;

    const driverOptions = baseDrivers
      .map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.code)} · ${escapeHtml(d.name)}</option>`)
      .join('');

    const pickerHtml = RACE_POINTS.map((pts, idx) => {
      const selectedId = simState.picks[idx] || '';
      return `
        <div class="sim-pick-row">
          <span class="sim-pick-pos">P${idx + 1}</span>
          <select class="control-select sim-pick-select" data-slot="${idx}" aria-label="Piloto em P${idx + 1}">
            <option value="">— Nenhum —</option>
            ${driverOptions.replace(
              `value="${escapeHtml(selectedId)}"`,
              `value="${escapeHtml(selectedId)}" selected`
            )}
          </select>
          <span class="sim-pick-pts">+${pts}</span>
        </div>
      `;
    }).join('');

    const rowsHtml = standings
      .map((d) => {
        const diffToLeader = d.simPoints - leaderPts;
        const canWin = d.simPoints + maxPts >= leaderPts;
        const deltaHtml =
          d.posDelta > 0
            ? `<span class="sim-delta sim-delta--up">▲${d.posDelta}</span>`
            : d.posDelta < 0
              ? `<span class="sim-delta sim-delta--down">▼${Math.abs(d.posDelta)}</span>`
              : `<span class="sim-delta">—</span>`;

        let statusBadge = `<span class="sim-badge sim-badge--out">Eliminado</span>`;
        if (d.simPos === 1 && isClinched) {
          statusBadge = `<span class="sim-badge sim-badge--champ">Campeão</span>`;
        } else if (canWin) {
          statusBadge = `<span class="sim-badge sim-badge--in">Na Luta</span>`;
        }

        const gained = simState.extraPoints.get(d.id) || 0;

        return `
          <tr>
            <td class="mono">${d.simPos} ${deltaHtml}</td>
            <td><strong>${escapeHtml(d.code)}</strong> <span class="text-muted">${escapeHtml(d.name)}</span></td>
            <td class="text-muted">${escapeHtml(d.team)}</td>
            <td class="mono"><strong>${d.simPoints}</strong>${gained > 0 ? ` <span class="sim-gained">(+${gained})</span>` : ''}</td>
            <td class="mono text-muted">${diffToLeader === 0 ? 'Líder' : diffToLeader}</td>
            <td>${statusBadge}</td>
          </tr>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="sim-summary-grid">
        <div class="sim-stat-card">
          <span class="sim-stat-label">Corridas Restantes</span>
          <strong class="sim-stat-value">${racesLeft}${sprintsLeft ? ` <small>(+${sprintsLeft} Sprint)</small>` : ''}</strong>
        </div>
        <div class="sim-stat-card">
          <span class="sim-stat-label">Máx. Pontos em Jogo</span>
          <strong class="sim-stat-value">${maxPts} pts</strong>
        </div>
        <div class="sim-stat-card">
          <span class="sim-stat-label">Pilotos na Luta</span>
          <strong class="sim-stat-value">${contendersCount}</strong>
        </div>
        <div class="sim-stat-card">
          <span class="sim-stat-label">Rondas Simuladas</span>
          <strong class="sim-stat-value">${simState.appliedRounds}</strong>
        </div>
      </div>

      <div class="sim-layout">
        <div class="sim-builder">
          <div class="sim-builder-head">
            <span class="section-kicker">Simular Resultado</span>
            <h3 class="sim-builder-title">${nextRaceLabel}</h3>
          </div>
          <div class="sim-picks-list">${pickerHtml}</div>
          <div class="sim-actions">
            <button id="sim-apply-btn" type="button" class="btn-primary">Aplicar Corrida</button>
            <button id="sim-reset-btn" type="button" class="btn-secondary">Repor</button>
          </div>
        </div>

        <div class="sim-table-wrap">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Pos</th>
                  <th>Piloto</th>
                  <th>Equipa</th>
                  <th>Pontos</th>
                  <th>Dif.</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('.sim-pick-select').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const slot = Number(e.target.dataset.slot);
        const val = e.target.value;
        // Evitar piloto duplicado no mesmo Top 10
        if (val) {
          const prevSlot = simState.picks.indexOf(val);
          if (prevSlot !== -1 && prevSlot !== slot) {
            simState.picks[prevSlot] = '';
          }
        }
        simState.picks[slot] = val;
        render();
      });
    });

    container.querySelector('#sim-apply-btn')?.addEventListener('click', () => {
      simState.picks.forEach((driverId, idx) => {
        if (!driverId) return;
        const current = simState.extraPoints.get(driverId) || 0;
        simState.extraPoints.set(driverId, current + RACE_POINTS[idx]);
      });
      simState.appliedRounds += 1;
      render();
    });

    container.querySelector('#sim-reset-btn')?.addEventListener('click', () => {
      simState.extraPoints = new Map(baseDrivers.map((d) => [d.id, 0]));
      simState.appliedRounds = 0;
      render();
    });
  }

  render();
}