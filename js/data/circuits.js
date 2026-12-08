/**
 * Metadados dos circuitos da época 2026, fins de semana Sprint
 * e rondas canceladas (Sakhir e Jeddah).
 */

export const SPRINT_CIRCUITS = new Set([
    'shanghai',
    'miami',
    'villeneuve',
    'silverstone',
    'zandvoort',
    'marina_bay',
  ]);
  
  export const CANCELLED_ROUNDS_2026 = [
    {
      round: 'BHR',
      circuitId: 'bahrain',
      raceName: 'Grande Prémio do Bahrain',
      circuitName: 'Bahrain International Circuit (Sakhir)',
      locality: 'Sakhir, Barém',
      date: '2026-04-12',
      reason: 'Cancelado: conflito no Médio Oriente (abril 2026)',
    },
    {
      round: 'KSA',
      circuitId: 'jeddah',
      raceName: 'Grande Prémio da Arábia Saudita',
      circuitName: 'Jeddah Corniche Circuit (Jeddah)',
      locality: 'Jeddah, Arábia Saudita',
      date: '2026-04-19',
      reason: 'Cancelado: conflito no Médio Oriente (abril 2026)',
    },
  ];
  
  export const CIRCUITS_DB = {
    albert_park: { file: 'au-1953', name: 'Albert Park Circuit', country: 'Austrália', locality: 'Melbourne', length: '5.278 km', laps: 58, corners: 14, drsZones: 4, lapRecord: '1:19.813 (Charles Leclerc, 2024)' },
    shanghai: { file: 'cn-2004', name: 'Shanghai International Circuit', country: 'China', locality: 'Xangai', length: '5.451 km', laps: 56, corners: 16, drsZones: 4, lapRecord: '1:32.238 (Michael Schumacher, 2004)' },
    suzuka: { file: 'jp-1962', name: 'Suzuka International Racing Course', country: 'Japão', locality: 'Suzuka', length: '5.807 km', laps: 53, corners: 18, drsZones: 2, lapRecord: '1:30.983 (Lewis Hamilton, 2019)' },
    bahrain: { file: 'bh-2002', name: 'Bahrain International Circuit', country: 'Barém', locality: 'Sakhir', length: '5.412 km', laps: 57, corners: 15, drsZones: 4, lapRecord: '1:31.447 (Pedro de la Rosa, 2005)' },
    jeddah: { file: 'sa-2021', name: 'Jeddah Corniche Circuit', country: 'Arábia Saudita', locality: 'Jeddah', length: '6.174 km', laps: 50, corners: 27, drsZones: 3, lapRecord: '1:30.734 (Lewis Hamilton, 2021)' },
    miami: { file: 'us-2022', name: 'Miami International Autodrome', country: 'Estados Unidos', locality: 'Miami', length: '5.412 km', laps: 57, corners: 19, drsZones: 3, lapRecord: '1:29.708 (Max Verstappen, 2023)' },
    imola: { file: 'it-1953', name: 'Autodromo Enzo e Dino Ferrari', country: 'Itália', locality: 'Imola', length: '4.909 km', laps: 63, corners: 19, drsZones: 1, lapRecord: '1:15.484 (Lewis Hamilton, 2020)' },
    monaco: { file: 'mc-1929', name: 'Circuit de Monaco', country: 'Mónaco', locality: 'Monte Carlo', length: '3.337 km', laps: 78, corners: 19, drsZones: 0, lapRecord: '1:12.909 (Lewis Hamilton, 2021)' },
    catalunya: { file: 'es-1991', name: 'Circuit de Barcelona-Catalunya', country: 'Espanha', locality: 'Barcelona', length: '4.657 km', laps: 66, corners: 14, drsZones: 4, lapRecord: '1:16.330 (Max Verstappen, 2023)' },
    villeneuve: { file: 'ca-1978', name: 'Circuit Gilles-Villeneuve', country: 'Canadá', locality: 'Montreal', length: '4.361 km', laps: 70, corners: 14, drsZones: 3, lapRecord: '1:13.078 (Valtteri Bottas, 2019)' },
    red_bull_ring: { file: 'at-1969', name: 'Red Bull Ring', country: 'Áustria', locality: 'Spielberg', length: '4.318 km', laps: 71, corners: 10, drsZones: 4, lapRecord: '1:05.619 (Carlos Sainz, 2020)' },
    silverstone: { file: 'gb-1948', name: 'Silverstone Circuit', country: 'Reino Unido', locality: 'Silverstone', length: '5.891 km', laps: 52, corners: 18, drsZones: 4, lapRecord: '1:27.097 (Max Verstappen, 2020)' },
    hungaroring: { file: 'hu-1986', name: 'Hungaroring', country: 'Hungria', locality: 'Budapeste', length: '4.381 km', laps: 70, corners: 14, drsZones: 4, lapRecord: '1:16.627 (Lewis Hamilton, 2020)' },
    spa: { file: 'be-1925', name: 'Circuit de Spa-Francorchamps', country: 'Bélgica', locality: 'Spa', length: '7.004 km', laps: 44, corners: 19, drsZones: 5, lapRecord: '1:44.701 (Sergio Perez, 2024)' },
    zandvoort: { file: 'nl-1948', name: 'Circuit Zandvoort', country: 'Países Baixos', locality: 'Zandvoort', length: '4.259 km', laps: 72, corners: 14, drsZones: 2, lapRecord: '1:11.097 (Lewis Hamilton, 2021)' },
    monza: { file: 'it-1922', name: 'Autodromo Nazionale Monza', country: 'Itália', locality: 'Monza', length: '5.793 km', laps: 53, corners: 11, drsZones: 4, lapRecord: '1:21.046 (Rubens Barrichello, 2004)' },
    baku: { file: 'az-2016', name: 'Baku City Circuit', country: 'Azerbaijão', locality: 'Baku', length: '6.003 km', laps: 51, corners: 20, drsZones: 2, lapRecord: '1:43.009 (Charles Leclerc, 2019)' },
    marina_bay: { file: 'sg-2008', name: 'Marina Bay Street Circuit', country: 'Singapura', locality: 'Singapura', length: '4.940 km', laps: 62, corners: 19, drsZones: 5, lapRecord: '1:34.486 (Daniel Ricciardo, 2024)' },
    americas: { file: 'us-2012', name: 'Circuit of the Americas', country: 'Estados Unidos', locality: 'Austin', length: '5.513 km', laps: 56, corners: 20, drsZones: 2, lapRecord: '1:36.169 (Charles Leclerc, 2019)' },
    rodriguez: { file: 'mx-1962', name: 'Autódromo Hermanos Rodríguez', country: 'México', locality: 'Cidade do México', length: '4.304 km', laps: 71, corners: 17, drsZones: 3, lapRecord: '1:17.774 (Valtteri Bottas, 2021)' },
    interlagos: { file: 'br-1940', name: 'Autódromo José Carlos Pace', country: 'Brasil', locality: 'São Paulo', length: '4.309 km', laps: 71, corners: 15, drsZones: 2, lapRecord: '1:10.540 (Valtteri Bottas, 2018)' },
    vegas: { file: 'us-2023', name: 'Las Vegas Strip Circuit', country: 'Estados Unidos', locality: 'Las Vegas', length: '6.201 km', laps: 50, corners: 17, drsZones: 3, lapRecord: '1:34.876 (Lando Norris, 2024)' },
    losail: { file: 'qa-2004', name: 'Lusail International Circuit', country: 'Qatar', locality: 'Lusail', length: '5.419 km', laps: 57, corners: 16, drsZones: 4, lapRecord: '1:24.319 (Max Verstappen, 2023)' },
    yas_marina: { file: 'ae-2009', name: 'Yas Marina Circuit', country: 'Emirados Árabes Unidos', locality: 'Abu Dhabi', length: '5.281 km', laps: 58, corners: 16, drsZones: 4, lapRecord: '1:25.637 (Kevin Magnussen, 2024)' },
    sepang: { file: 'my-1999', name: 'Sepang International Circuit', country: 'Malásia', locality: 'Kuala Lumpur', length: '5.543 km', laps: 56, corners: 15, drsZones: 2, lapRecord: '1:34.080 (Sebastian Vettel, 2017)' },
    portimao: { file: 'pt-2008', name: 'Autódromo Internacional do Algarve', country: 'Portugal', locality: 'Portimão', length: '4.653 km', laps: 66, corners: 15, drsZones: 2, lapRecord: '1:18.750 (Lewis Hamilton, 2020)' },
    istanbul: { file: 'tr-2005', name: 'Intercity Istanbul Park', country: 'Turquia', locality: 'Istambul', length: '5.338 km', laps: 58, corners: 14, drsZones: 2, lapRecord: '1:24.770 (Juan Pablo Montoya, 2005)' },
    madring: {
      file: 'es-2026',
      name: 'MADRING (IFEMA Madrid)',
      country: 'Espanha',
      locality: 'Madrid',
      length: '5.474 km',
      laps: 57,
      corners: 22,
      drsZones: 2,
      lapRecord: 'Estreia em 2026',
      fallbackPath: 'M 70 190 L 175 190 L 205 160 L 265 165 Q 325 170 335 125 Q 345 75 295 60 L 220 55 L 195 85 L 135 75 Q 85 70 75 110 L 95 140 L 60 165 Q 45 190 70 190 Z',
    },
  };
  
  CIRCUITS_DB.madrid = CIRCUITS_DB.madring;
  
  export function getCircuitInfo(circuitId) {
    const key = (circuitId || '').toLowerCase();
    if (CIRCUITS_DB[key]) {
      return CIRCUITS_DB[key];
    }
  
    return {
      file: null,
      name: key ? key.replace(/_/g, ' ').toUpperCase() : 'Circuito F1',
      country: 'F1 World Championship',
      locality: 'Traçado Oficial',
      length: '-- km',
      laps: '--',
      corners: '--',
      drsZones: '--',
      lapRecord: 'A atualizar',
    };
  }
  
  export function isSprintRace(race) {
    if (race?.Sprint && Object.keys(race.Sprint).length > 0) return true;
    const circuitId = (race?.Circuit?.circuitId || '').toLowerCase();
    const circuitName = (race?.Circuit?.circuitName || '').toLowerCase();
    return (
      SPRINT_CIRCUITS.has(circuitId) ||
      circuitName.includes('shanghai') ||
      circuitName.includes('miami') ||
      circuitName.includes('villeneuve') ||
      circuitName.includes('silverstone') ||
      circuitName.includes('zandvoort') ||
      circuitName.includes('marina bay')
    );
  }

  export const SCHEDULE_2027_FALLBACK = [
    { season: '2027', round: '1', raceName: 'Bahrain Grand Prix', date: '2027-03-14', time: '15:00:00Z', Sprint: { date: '2027-03-13' }, Circuit: { circuitId: 'bahrain', circuitName: 'Bahrain International Circuit', Location: { locality: 'Sakhir', country: 'Bahrain' } } },
    { season: '2027', round: '2', raceName: 'Saudi Arabian Grand Prix', date: '2027-03-21', time: '17:00:00Z', Circuit: { circuitId: 'jeddah', circuitName: 'Jeddah Corniche Circuit', Location: { locality: 'Jeddah', country: 'Saudi Arabia' } } },
    { season: '2027', round: '3', raceName: 'Australian Grand Prix', date: '2027-04-04', time: '05:00:00Z', Sprint: { date: '2027-04-03' }, Circuit: { circuitId: 'albert_park', circuitName: 'Albert Park Circuit', Location: { locality: 'Melbourne', country: 'Australia' } } },
    { season: '2027', round: '4', raceName: 'Japanese Grand Prix', date: '2027-04-11', time: '05:00:00Z', Sprint: { date: '2027-04-10' }, Circuit: { circuitId: 'suzuka', circuitName: 'Suzuka International Racing Course', Location: { locality: 'Suzuka', country: 'Japan' } } },
    { season: '2027', round: '5', raceName: 'Chinese Grand Prix', date: '2027-04-18', time: '07:00:00Z', Circuit: { circuitId: 'shanghai', circuitName: 'Shanghai International Circuit', Location: { locality: 'Shanghai', country: 'China' } } },
    { season: '2027', round: '6', raceName: 'Miami Grand Prix', date: '2027-05-02', time: '20:00:00Z', Circuit: { circuitId: 'miami', circuitName: 'Miami International Autodrome', Location: { locality: 'Miami', country: 'USA' } } },
    { season: '2027', round: '7', raceName: 'Canadian Grand Prix', date: '2027-05-23', time: '18:00:00Z', Sprint: { date: '2027-05-22' }, Circuit: { circuitId: 'villeneuve', circuitName: 'Circuit Gilles-Villeneuve', Location: { locality: 'Montreal', country: 'Canada' } } },
    { season: '2027', round: '8', raceName: 'Monaco Grand Prix', date: '2027-06-06', time: '13:00:00Z', Sprint: { date: '2027-06-05' }, Circuit: { circuitId: 'monaco', circuitName: 'Circuit de Monaco', Location: { locality: 'Monte Carlo', country: 'Monaco' } } },
    { season: '2027', round: '9', raceName: 'Portuguese Grand Prix', date: '2027-06-20', time: '14:00:00Z', Circuit: { circuitId: 'portimao', circuitName: 'Autódromo Internacional do Algarve', Location: { locality: 'Portimão', country: 'Portugal' } } },
    { season: '2027', round: '10', raceName: 'British Grand Prix', date: '2027-07-04', time: '14:00:00Z', Sprint: { date: '2027-07-03' }, Circuit: { circuitId: 'silverstone', circuitName: 'Silverstone Circuit', Location: { locality: 'Silverstone', country: 'UK' } } },
    { season: '2027', round: '11', raceName: 'Austrian Grand Prix', date: '2027-07-11', time: '13:00:00Z', Circuit: { circuitId: 'red_bull_ring', circuitName: 'Red Bull Ring', Location: { locality: 'Spielberg', country: 'Austria' } } },
    { season: '2027', round: '12', raceName: 'Belgian Grand Prix', date: '2027-07-25', time: '13:00:00Z', Circuit: { circuitId: 'spa', circuitName: 'Circuit de Spa-Francorchamps', Location: { locality: 'Spa', country: 'Belgium' } } },
    { season: '2027', round: '13', raceName: 'Hungarian Grand Prix', date: '2027-08-01', time: '13:00:00Z', Circuit: { circuitId: 'hungaroring', circuitName: 'Hungaroring', Location: { locality: 'Budapest', country: 'Hungary' } } },
    { season: '2027', round: '14', raceName: 'Italian Grand Prix', date: '2027-09-05', time: '13:00:00Z', Sprint: { date: '2027-09-04' }, Circuit: { circuitId: 'monza', circuitName: 'Autodromo Nazionale Monza', Location: { locality: 'Monza', country: 'Italy' } } },
    { season: '2027', round: '15', raceName: 'Spanish Grand Prix', date: '2027-09-12', time: '13:00:00Z', Circuit: { circuitId: 'madring', circuitName: 'MADRING (IFEMA Madrid)', Location: { locality: 'Madrid', country: 'Spain' } } },
    { season: '2027', round: '16', raceName: 'Azerbaijan Grand Prix', date: '2027-09-26', time: '11:00:00Z', Circuit: { circuitId: 'baku', circuitName: 'Baku City Circuit', Location: { locality: 'Baku', country: 'Azerbaijan' } } },
    { season: '2027', round: '17', raceName: 'Turkish Grand Prix', date: '2027-10-03', time: '12:00:00Z', Circuit: { circuitId: 'istanbul', circuitName: 'Intercity Istanbul Park', Location: { locality: 'Istanbul', country: 'Turkey' } } },
    { season: '2027', round: '18', raceName: 'Singapore Grand Prix', date: '2027-10-10', time: '12:00:00Z', Circuit: { circuitId: 'marina_bay', circuitName: 'Marina Bay Street Circuit', Location: { locality: 'Singapore', country: 'Singapore' } } },
    { season: '2027', round: '19', raceName: 'United States Grand Prix', date: '2027-10-24', time: '19:00:00Z', Circuit: { circuitId: 'americas', circuitName: 'Circuit of the Americas', Location: { locality: 'Austin', country: 'USA' } } },
    { season: '2027', round: '20', raceName: 'Mexico City Grand Prix', date: '2027-10-31', time: '20:00:00Z', Circuit: { circuitId: 'rodriguez', circuitName: 'Autódromo Hermanos Rodríguez', Location: { locality: 'Mexico City', country: 'Mexico' } } },
    { season: '2027', round: '21', raceName: 'São Paulo Grand Prix', date: '2027-11-07', time: '17:00:00Z', Sprint: { date: '2027-11-06' }, Circuit: { circuitId: 'interlagos', circuitName: 'Autódromo José Carlos Pace', Location: { locality: 'São Paulo', country: 'Brazil' } } },
    { season: '2027', round: '22', raceName: 'Las Vegas Grand Prix', date: '2027-11-20', time: '04:00:00Z', Circuit: { circuitId: 'vegas', circuitName: 'Las Vegas Strip Circuit', Location: { locality: 'Las Vegas', country: 'USA' } } },
    { season: '2027', round: '23', raceName: 'Qatar Grand Prix', date: '2027-12-05', time: '16:00:00Z', Sprint: { date: '2027-12-04' }, Circuit: { circuitId: 'losail', circuitName: 'Lusail International Circuit', Location: { locality: 'Lusail', country: 'Qatar' } } },
    { season: '2027', round: '24', raceName: 'Abu Dhabi Grand Prix', date: '2027-12-12', time: '13:00:00Z', Sprint: { date: '2027-12-11' }, Circuit: { circuitId: 'yas_marina', circuitName: 'Yas Marina Circuit', Location: { locality: 'Abu Dhabi', country: 'UAE' } } },
  ];