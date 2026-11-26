/**
 * Mapa único de cores das equipas (preservado exatamente do código original)
 * e cores oficiais dos compostos de pneus Pirelli.
 */
export const TEAM_COLORS = {
    mclaren: '#FF8000',
    ferrari: '#E8002D',
    red_bull: '#3671C6',
    mercedes: '#27F4D2',
    aston_martin: '#229971',
    alpine: '#0093CC',
    williams: '#64C4FF',
    rb: '#6692FF',
    haas: '#B6BABD',
    audi: '#F50537',
    cadillac: '#D4AF37',
  };
  
  export const COMPOUND_COLORS = {
    SOFT: '#E10600',
    MEDIUM: '#F5C518',
    HARD: '#E5E7EB',
    INTERMEDIATE: '#00D26A',
    WET: '#38BDF8',
    UNKNOWN: '#949498',
  };
  
  export function getTeamColor(constructorId) {
    if (!constructorId) return '#949498';
    return TEAM_COLORS[constructorId.toLowerCase()] || '#949498';
  }
  
  export function getCompoundColor(compound) {
    const key = (compound || 'UNKNOWN').toUpperCase();
    return COMPOUND_COLORS[key] || COMPOUND_COLORS.UNKNOWN;
  }