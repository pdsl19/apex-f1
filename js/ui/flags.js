const COUNTRY_TO_CODE = {
    australia: 'AU',
    australian: 'AU',
    austria: 'AT',
    austrian: 'AT',
    azerbaijan: 'AZ',
    bahrain: 'BH',
    belgium: 'BE',
    belgian: 'BE',
    brazil: 'BR',
    brazilian: 'BR',
    canada: 'CA',
    canadian: 'CA',
    china: 'CN',
    chinese: 'CN',
    denmark: 'DK',
    danish: 'DK',
    finland: 'FI',
    finnish: 'FI',
    france: 'FR',
    french: 'FR',
    germany: 'DE',
    german: 'DE',
    hungary: 'HU',
    hungarian: 'HU',
    italy: 'IT',
    italian: 'IT',
    japan: 'JP',
    japanese: 'JP',
    malaysia: 'MY',
    malaysian: 'MY',
    'malásia': 'MY',
    mexico: 'MX',
    mexican: 'MX',
    monaco: 'MC',
    monegasque: 'MC',
    netherlands: 'NL',
    dutch: 'NL',
    'new zealand': 'NZ',
    'new zealander': 'NZ',
    portugal: 'PT',
    portuguese: 'PT',
    turkey: 'TR',
    turkish: 'TR',
    turquia: 'TR',
    qatar: 'QA',
    'saudi arabia': 'SA',
    singapore: 'SG',
    spain: 'ES',
    spanish: 'ES',
    switzerland: 'CH',
    swiss: 'CH',
    thailand: 'TH',
    thai: 'TH',
    uae: 'AE',
    'united arab emirates': 'AE',
    uk: 'GB',
    'united kingdom': 'GB',
    'great britain': 'GB',
    british: 'GB',
    usa: 'US',
    'united states': 'US',
    american: 'US',
    argentina: 'AR',
    argentine: 'AR',
  };
  
  const FLAG_SVG_BODY = {
    AE: '<rect width="24" height="5.33" fill="#00732F"/><rect y="5.33" width="24" height="5.34" fill="#FFF"/><rect y="10.67" width="24" height="5.33" fill="#111"/><rect width="6" height="16" fill="#FF0000"/>',
    AR: '<rect width="24" height="5.33" fill="#74ACDF"/><rect y="5.33" width="24" height="5.34" fill="#FFF"/><rect y="10.67" width="24" height="5.33" fill="#74ACDF"/><circle cx="12" cy="8" r="1.7" fill="#F6B40E"/>',
    AT: '<rect width="24" height="5.33" fill="#ED2939"/><rect y="5.33" width="24" height="5.34" fill="#FFF"/><rect y="10.67" width="24" height="5.33" fill="#ED2939"/>',
    AU: '<rect width="24" height="16" fill="#012169"/><path d="M0 0h11v8H0z" fill="#012169"/><path d="M0 0l11 8M11 0L0 8" stroke="#FFF" stroke-width="1.6"/><path d="M5.5 0v8M0 4h11" stroke="#FFF" stroke-width="2.4"/><path d="M5.5 0v8M0 4h11" stroke="#C8102E" stroke-width="1.2"/><circle cx="5.5" cy="12" r="1.4" fill="#FFF"/><circle cx="18" cy="4" r="0.9" fill="#FFF"/><circle cx="20.5" cy="7.5" r="0.9" fill="#FFF"/><circle cx="17.5" cy="11.5" r="0.9" fill="#FFF"/><circle cx="15" cy="8" r="0.8" fill="#FFF"/>',
    AZ: '<rect width="24" height="5.33" fill="#00B5E2"/><rect y="5.33" width="24" height="5.34" fill="#EF3340"/><rect y="10.67" width="24" height="5.33" fill="#509E2F"/><circle cx="11.5" cy="8" r="1.8" fill="#FFF"/><circle cx="12.1" cy="8" r="1.4" fill="#EF3340"/><circle cx="13.7" cy="8" r="0.6" fill="#FFF"/>',
    BE: '<rect width="8" height="16" fill="#111"/><rect x="8" width="8" height="16" fill="#FDDA24"/><rect x="16" width="8" height="16" fill="#EF3340"/>',
    BH: '<rect width="24" height="16" fill="#DA291C"/><polygon points="0,0 7,0 9.5,2 7,4 9.5,6 7,8 9.5,10 7,12 9.5,14 7,16 0,16" fill="#FFF"/>',
    BR: '<rect width="24" height="16" fill="#009739"/><polygon points="12,2 21.5,8 12,14 2.5,8" fill="#FEDD00"/><circle cx="12" cy="8" r="3.2" fill="#012169"/><path d="M9 7.6c2-.8 4.2-.6 6 .5" stroke="#FFF" stroke-width="0.7" fill="none"/>',
    CA: '<rect width="6" height="16" fill="#D80621"/><rect x="6" width="12" height="16" fill="#FFF"/><rect x="18" width="6" height="16" fill="#D80621"/><path d="M12 4.2l1 2.2 2-.4-.8 1.8 1.5 1-2.5.7.3 1.3h-1v1.4h-1v-1.4h-1l.3-1.3-2.5-.7 1.5-1-.8-1.8 2 .4z" fill="#D80621"/>',
    CH: '<rect width="24" height="16" fill="#D52B1E"/><rect x="10.3" y="3.5" width="3.4" height="9" fill="#FFF"/><rect x="7.5" y="6.3" width="9" height="3.4" fill="#FFF"/>',
    CN: '<rect width="24" height="16" fill="#DE2910"/><circle cx="5.2" cy="4.8" r="1.8" fill="#FFDE00"/><circle cx="8.6" cy="2.6" r="0.55" fill="#FFDE00"/><circle cx="9.6" cy="4.4" r="0.55" fill="#FFDE00"/><circle cx="9.5" cy="6.4" r="0.55" fill="#FFDE00"/><circle cx="8.3" cy="7.9" r="0.55" fill="#FFDE00"/>',
    DE: '<rect width="24" height="5.33" fill="#111"/><rect y="5.33" width="24" height="5.34" fill="#DD0000"/><rect y="10.67" width="24" height="5.33" fill="#FFCE00"/>',
    DK: '<rect width="24" height="16" fill="#C60C30"/><rect x="7" width="2.8" height="16" fill="#FFF"/><rect y="6.6" width="24" height="2.8" fill="#FFF"/>',
    ES: '<rect width="24" height="4" fill="#AA151B"/><rect y="4" width="24" height="8" fill="#F1BF00"/><rect y="12" width="24" height="4" fill="#AA151B"/><rect x="5" y="6" width="2.4" height="4" rx="0.5" fill="#AA151B"/>',
    FI: '<rect width="24" height="16" fill="#FFF"/><rect x="7" width="3.5" height="16" fill="#003580"/><rect y="6.25" width="24" height="3.5" fill="#003580"/>',
    FR: '<rect width="8" height="16" fill="#002395"/><rect x="8" width="8" height="16" fill="#FFF"/><rect x="16" width="8" height="16" fill="#ED2939"/>',
    GB: '<rect width="24" height="16" fill="#012169"/><path d="M0 0l24 16M24 0L0 16" stroke="#FFF" stroke-width="3"/><path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.2"/><path d="M12 0v16M0 8h24" stroke="#FFF" stroke-width="4.4"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="2.4"/>',
    HU: '<rect width="24" height="5.33" fill="#CE2939"/><rect y="5.33" width="24" height="5.34" fill="#FFF"/><rect y="10.67" width="24" height="5.33" fill="#477050"/>',
    IT: '<rect width="8" height="16" fill="#009246"/><rect x="8" width="8" height="16" fill="#FFF"/><rect x="16" width="8" height="16" fill="#CE2B37"/>',
    JP: '<rect width="24" height="16" fill="#FFF"/><circle cx="12" cy="8" r="4.2" fill="#BC002D"/>',
    MC: '<rect width="24" height="8" fill="#CE1126"/><rect y="8" width="24" height="8" fill="#FFF"/>',
    MX: '<rect width="8" height="16" fill="#006847"/><rect x="8" width="8" height="16" fill="#FFF"/><rect x="16" width="8" height="16" fill="#CE1126"/><circle cx="12" cy="8" r="1.5" fill="#7A5230"/>',
    MY: '<rect width="24" height="16" fill="#FFF"/><rect width="24" height="1.15" fill="#CC0001"/><rect y="2.28" width="24" height="1.15" fill="#CC0001"/><rect y="4.57" width="24" height="1.15" fill="#CC0001"/><rect y="6.86" width="24" height="1.15" fill="#CC0001"/><rect y="9.14" width="24" height="1.15" fill="#CC0001"/><rect y="11.43" width="24" height="1.15" fill="#CC0001"/><rect y="13.71" width="24" height="1.15" fill="#CC0001"/><rect width="11.5" height="9.14" fill="#010066"/><circle cx="4.8" cy="4.6" r="2.6" fill="#FFCC00"/><circle cx="5.7" cy="4.6" r="2.1" fill="#010066"/><circle cx="7.9" cy="4.6" r="1.25" fill="#FFCC00"/>',
    NL: '<rect width="24" height="5.33" fill="#AE1C28"/><rect y="5.33" width="24" height="5.34" fill="#FFF"/><rect y="10.67" width="24" height="5.33" fill="#21468B"/>',
    NZ: '<rect width="24" height="16" fill="#012169"/><path d="M0 0l11 8M11 0L0 8" stroke="#FFF" stroke-width="1.6"/><path d="M5.5 0v8M0 4h11" stroke="#FFF" stroke-width="2.4"/><path d="M5.5 0v8M0 4h11" stroke="#C8102E" stroke-width="1.2"/><circle cx="18" cy="4" r="1" fill="#C8102E"/><circle cx="20.5" cy="7.5" r="1" fill="#C8102E"/><circle cx="17.5" cy="12" r="1" fill="#C8102E"/><circle cx="15" cy="7.8" r="0.9" fill="#C8102E"/>',
    PT: '<rect width="9.6" height="16" fill="#006600"/><rect x="9.6" width="14.4" height="16" fill="#FF0000"/><circle cx="9.6" cy="8" r="2.8" fill="#FFCC00"/><rect x="8.3" y="6.6" width="2.6" height="2.8" rx="0.6" fill="#FFF" stroke="#DA291C" stroke-width="0.6"/>',
    TR: '<rect width="24" height="16" fill="#E30A17"/><circle cx="9.6" cy="8" r="3.6" fill="#FFF"/><circle cx="10.7" cy="8" r="2.9" fill="#E30A17"/><circle cx="13.8" cy="8" r="1.2" fill="#FFF"/>',
    QA: '<rect width="24" height="16" fill="#8A1538"/><polygon points="0,0 7,0 9.5,1.6 7,3.2 9.5,4.8 7,6.4 9.5,8 7,9.6 9.5,11.2 7,12.8 9.5,14.4 7,16 0,16" fill="#FFF"/>',
    SA: '<rect width="24" height="16" fill="#006C35"/><rect x="5" y="6.2" width="14" height="1.5" rx="0.5" fill="#FFF"/><rect x="6" y="9.8" width="12" height="1.1" rx="0.4" fill="#FFF"/>',
    SG: '<rect width="24" height="8" fill="#EF3340"/><rect y="8" width="24" height="8" fill="#FFF"/><circle cx="5.4" cy="4" r="2.2" fill="#FFF"/><circle cx="6.2" cy="4" r="1.8" fill="#EF3340"/><circle cx="8.2" cy="2.9" r="0.45" fill="#FFF"/><circle cx="9.2" cy="4.2" r="0.45" fill="#FFF"/><circle cx="7.9" cy="5.1" r="0.45" fill="#FFF"/>',
    TH: '<rect width="24" height="2.7" fill="#A51931"/><rect y="2.7" width="24" height="2.7" fill="#FFF"/><rect y="5.4" width="24" height="5.2" fill="#2D2A4A"/><rect y="10.6" width="24" height="2.7" fill="#FFF"/><rect y="13.3" width="24" height="2.7" fill="#A51931"/>',
    US: '<rect width="24" height="16" fill="#FFF"/><rect width="24" height="1.5" fill="#B22234"/><rect y="2.9" width="24" height="1.5" fill="#B22234"/><rect y="5.8" width="24" height="1.5" fill="#B22234"/><rect y="8.7" width="24" height="1.5" fill="#B22234"/><rect y="11.6" width="24" height="1.5" fill="#B22234"/><rect y="14.5" width="24" height="1.5" fill="#B22234"/><rect width="10.5" height="8.7" fill="#3C3B6E"/>',
  };
  
  export function resolveCountryCode(countryOrLocality) {
    const raw = String(countryOrLocality || '').trim().toLowerCase();
    if (!raw) return null;
    if (COUNTRY_TO_CODE[raw]) return COUNTRY_TO_CODE[raw];
  
    const parts = raw.split(',').map((p) => p.trim());
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      if (COUNTRY_TO_CODE[parts[i]]) return COUNTRY_TO_CODE[parts[i]];
    }
    return null;
  }
  
  export function renderFlagSvg(countryOrLocality, className = 'flag-svg') {
    const code = resolveCountryCode(countryOrLocality);
    if (!code || !FLAG_SVG_BODY[code]) return '';
  
    return `<svg class="${className}" viewBox="0 0 24 16" width="22" height="15" aria-hidden="true">${FLAG_SVG_BODY[code]}</svg>`;
  }