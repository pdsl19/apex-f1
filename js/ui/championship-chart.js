import { getTeamColor } from '../data/teams.js';
import { formatPoints } from './formatters.js';
import { updateChartA11y } from './a11y.js';

let evolutionChartInstance = null;

function buildCumulativeSeries(races, sprintRaces, mode, topStandings) {
  const rounds = races.map((r) => String(r.round));
  const roundLabels = races.map((r) => `R${r.round}`);

  const sprintByRound = new Map(sprintRaces.map((r) => [String(r.round), r.SprintResults || []]));

  const entities = topStandings.slice(0, 5).map((entry, idx) => {
    if (mode === 'constructors') {
      const id = entry.Constructor?.constructorId || '';
      return {
        id,
        label: entry.Constructor?.name || id,
        color: getTeamColor(id),
        dashed: false,
      };
    }

    const driverId = entry.Driver?.driverId || '';
    const teamId = entry.Constructors?.[0]?.constructorId || '';
    return {
      id: driverId,
      teamId,
      label: entry.Driver?.code || entry.Driver?.familyName || driverId,
      color: getTeamColor(teamId),
      dashed: false,
      idx,
    };
  });

  // Se dois pilotos do top 5 forem da mesma equipa, usa linha tracejada no segundo
  const seenColors = new Set();
  entities.forEach((ent) => {
    const key = ent.color.toLowerCase();
    if (seenColors.has(key)) {
      ent.dashed = true;
    } else {
      seenColors.add(key);
    }
  });

  const totals = new Map(entities.map((e) => [e.id, 0]));
  const series = new Map(entities.map((e) => [e.id, []]));

  for (const race of races) {
    const rKey = String(race.round);
    const raceResults = race.Results || [];
    const sprintResults = sprintByRound.get(rKey) || [];
    const combined = [...raceResults, ...sprintResults];

    for (const res of combined) {
      const pts = Number(res.points) || 0;
      const entityId =
        mode === 'constructors' ? res.Constructor?.constructorId : res.Driver?.driverId;
      if (entityId && totals.has(entityId)) {
        totals.set(entityId, totals.get(entityId) + pts);
      }
    }

    for (const ent of entities) {
      series.get(ent.id).push(totals.get(ent.id));
    }
  }

  return {
    labels: roundLabels,
    datasets: entities.map((ent) => ({
      label: ent.label,
      data: series.get(ent.id),
      borderColor: ent.color,
      backgroundColor: ent.color,
      borderWidth: 2.2,
      borderDash: ent.dashed ? [6, 4] : [],
      pointRadius: 2.5,
      pointHoverRadius: 5,
      tension: 0.2,
    })),
  };
}

export function renderChampionshipEvolution({
  canvas,
  races,
  sprintRaces,
  mode,
  driverStandings,
  constructorStandings,
}) {
  if (!canvas || typeof Chart === 'undefined') return;

  if (evolutionChartInstance) {
    evolutionChartInstance.destroy();
    evolutionChartInstance = null;
  }

  const topStandings = mode === 'constructors' ? constructorStandings : driverStandings;
  if (!races.length || !topStandings.length) return;

  const { labels, datasets } = buildCumulativeSeries(races, sprintRaces, mode, topStandings);

  evolutionChartInstance = new Chart(canvas, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          labels: {
            color: '#D0D0D2',
            font: { family: 'JetBrains Mono', size: 12 },
          },
        },
        tooltip: {
          backgroundColor: '#101017',
          borderColor: '#38383F',
          borderWidth: 1,
          titleColor: '#FFFFFF',
          bodyColor: '#D0D0D2',
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatPoints(ctx.parsed.y)} pts`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: '#949498', font: { family: 'JetBrains Mono', size: 11 } },
          grid: { color: 'rgba(56, 56, 63, 0.35)' },
        },
        y: {
          beginAtZero: true,
          ticks: { color: '#949498', font: { family: 'JetBrains Mono', size: 11 } },
          grid: { color: 'rgba(56, 56, 63, 0.35)' },
        },
      },
    },
  });

  const leader = datasets[0];
  const leaderPts = leader?.data?.[leader.data.length - 1] ?? 0;
  const modeLabel = mode === 'constructors' ? 'Construtores' : 'Pilotos';
  updateChartA11y(
    canvas,
    `Gráfico de evolução de ${modeLabel} ao longo de ${labels.length} rondas. Líder: ${leader?.label || 'N/D'} com ${formatPoints(leaderPts)} pontos.`
  );
}