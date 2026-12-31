/* The categories on the movie and TV pages, by country of origin */
export type Region = 'cn' | 'tw' | 'kr' | 'jp' | 'us' | 'other';

/* TMDB can only include countries, so "Other" lists all the remaining ones
   (from its /configuration/countries). */
const OTHER_COUNTRIES = `
  AD AE AF AG AI AL AM AN AO AQ AR AS AT AU AW AZ BA BB
  BD BE BF BG BH BI BJ BM BN BO BR BS BT BU BV BW BY BZ
  CA CC CD CF CG CH CI CK CL CM CO CR CS CU CV CX CY CZ
  DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO
  FR GA GB GD GE GF GH GI GL GM GN GP GQ GR GS GT GU GW
  GY HK HM HN HR HT HU ID IE IL IN IO IQ IR IS IT JM JO
  KE KG KH KI KM KN KP KW KY KZ LA LB LC LI LK LR LS LT
  LU LV LY MA MC MD ME MG MH MK ML MM MN MO MP MQ MR MS
  MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU
  NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE
  RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO
  SR SS ST SU SV SY SZ TC TD TF TG TH TJ TK TL TM TN TO
  TP TR TT TV TZ UA UG UM UY UZ VA VC VE VG VI VN VU WF
  WS XC XG XI XK YE YT YU ZA ZM ZR ZW
`;

interface RegionInfo {
  label: string;
  countries: string; // for TMDB: codes with | between them
  minVotes: number; // TMDB has few votes for titles from Asia
}

export const REGIONS: Record<Region, RegionInfo> = {
  cn: { label: 'Mainland China', countries: 'CN', minVotes: 10 },
  tw: { label: 'Taiwan', countries: 'TW', minVotes: 10 },
  kr: { label: 'Korea', countries: 'KR', minVotes: 10 },
  jp: { label: 'Japan', countries: 'JP', minVotes: 10 },
  us: { label: 'America', countries: 'US', minVotes: 50 },
  other: {
    label: 'Other',
    countries: OTHER_COUNTRIES.trim().split(/\s+/).join('|'),
    minVotes: 50,
  },
};

/* undefined for anything that is not a region, like a mistyped url */
export const toRegion = (text: string | null): Region | undefined =>
  text && Object.hasOwn(REGIONS, text) ? (text as Region) : undefined;
