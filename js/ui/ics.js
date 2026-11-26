/**
 * Gerador de ficheiros .ics (RFC 5545) no browser para corridas de F1.
 * Todas as datas são exportadas em UTC (YYYYMMDDTHHMMSSZ).
 */

function toIcsUtc(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      `${date.getUTCFullYear()}` +
      `${pad(date.getUTCMonth() + 1)}` +
      `${pad(date.getUTCDate())}T` +
      `${pad(date.getUTCHours())}` +
      `${pad(date.getUTCMinutes())}` +
      `${pad(date.getUTCSeconds())}Z`
    );
  }
  
  function escapeIcsText(str) {
    return String(str ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }
  
  function buildSessionsList(race) {
    const defs = [
      { key: 'FirstPractice', label: 'Treino Livre 1', durationMin: 60 },
      { key: 'SecondPractice', label: 'Treino Livre 2', durationMin: 60 },
      { key: 'ThirdPractice', label: 'Treino Livre 3', durationMin: 60 },
      { key: 'SprintQualifying', label: 'Qualificação Sprint', durationMin: 45 },
      { key: 'Sprint', label: 'Corrida Sprint', durationMin: 60 },
      { key: 'Qualifying', label: 'Qualificação', durationMin: 60 },
    ];
  
    const sessions = [];
    for (const def of defs) {
      const slot = race?.[def.key];
      if (slot?.date && slot?.time) {
        sessions.push({
          id: def.key.toLowerCase(),
          label: def.label,
          date: slot.date,
          time: slot.time,
          durationMin: def.durationMin,
        });
      }
    }
  
    if (race?.date) {
      sessions.push({
        id: 'race',
        label: 'Corrida',
        date: race.date,
        time: race.time || '14:00:00Z',
        durationMin: 120,
      });
    }
  
    return sessions;
  }
  
  export function downloadRaceIcs(race) {
    if (!race?.date) return;
  
    const sessions = buildSessionsList(race);
    if (!sessions.length) return;
  
    const dtStamp = toIcsUtc(new Date());
    const location = escapeIcsText(
      `${race.Circuit?.circuitName || ''}, ${race.Circuit?.Location?.locality || ''}, ${race.Circuit?.Location?.country || ''}`
    );
    const season = race.season || '2026';
    const round = race.round || '0';
  
    const events = sessions
      .map((s) => {
        const start = new Date(`${s.date}T${s.time}`);
        if (Number.isNaN(start.getTime())) return '';
        const end = new Date(start.getTime() + s.durationMin * 60 * 1000);
        const uid = `apex-f1-${season}-r${round}-${s.id}@apexf1.local`;
        const summary = escapeIcsText(`${race.raceName} : ${s.label}`);
  
        return [
          'BEGIN:VEVENT',
          `UID:${uid}`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${toIcsUtc(start)}`,
          `DTEND:${toIcsUtc(end)}`,
          `SUMMARY:${summary}`,
          `LOCATION:${location}`,
          'END:VEVENT',
        ].join('\r\n');
      })
      .filter(Boolean);
  
    if (!events.length) return;
  
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//APEX F1//Calendario 2026//PT',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      ...events,
      'END:VCALENDAR',
      '',
    ].join('\r\n');
  
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (race.Circuit?.circuitId || `ronda-${round}`).toLowerCase();
    a.href = url;
    a.download = `f1-${season}-${slug}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }