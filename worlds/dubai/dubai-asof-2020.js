/**
 * @file dubai-asof-2020.js
 * Historical & Geographic Truth Registry for Dubai as of February 2020
 * (Ahead of IRONMAN 70.3 Dubai — February 7, 2020).
 *
 * Follows the Bellagio `asof.py` principle:
 * - Standing landmarks completed on or before February 2020 are rendered in full.
 * - Landmarks under active construction in February 2020 (Museum of the Future,
 *   Ain Dubai, Atlantis The Royal, One Za'abeel) are rendered in their authentic
 *   February 2020 structural stage with luffing tower cranes.
 * - Post-February 2020 projects (finished Marsa Al Arab hotel, Ciel Tower superstructure,
 *   One Za'abeel cantilevered Link bridge lifted Aug 2020, Burj Azizi) are excluded.
 */

export const DUBAI_ERA = {
  asOfDate: '2020-02-07',
  event: 'IRONMAN 70.3 Dubai · 5th Edition',
  waterTempC: 21.4,
  airTempDawnC: 19.0,
  airTempMiddayC: 26.5,
  swimKm: 1.9,
  bikeKm: 90.0,
  runKm: 21.1,
  proWinners2020: 'Bart Aernouts (3:33:45) · Imogen Simmonds (3:58:37)',
};

export const DUBAI_PLACES = {
  swim_bay: {
    label: 'Umm Suqeim Beach · Swim Start (1.9 km)',
    description:
      'February 7, 2020 · Rolling start into the calm 21.4 °C turquoise Persian Gulf lagoon directly between Burj Al Arab and Jumeirah Beach Hotel.',
    lat: 25.1438,
    lon: 55.1895,
    kind: 'race-hub',
    metrics: [
      ['1.9 km', 'SWIM LOOP'],
      ['21.4 °C', 'GULF WATER'],
      ['06:30', 'WAVE START'],
      ['321 m', 'SAIL BACKDROP'],
    ],
    insight: 'Single-loop triangular course framed by eight yellow & orange IRONMAN turn buoys.',
  },
  burj_al_arab: {
    label: 'Burj Al Arab Jumeirah (321 m)',
    description:
      'Iconic 1999 Tom Wright sail silhouette on its private island with the 212 m cantilevered helipad and 2016 North Deck pool terrace.',
    lat: 25.1412,
    lon: 55.1852,
    kind: 'landmark',
    metrics: [
      ['321 m', 'PEAK SPIRE'],
      ['212 m', 'HELIPAD DECK'],
      ['1999', 'INAUGURATED'],
      ['2016', 'NORTH TERRACE'],
    ],
    insight: 'In Feb 2020, neighbouring Marsa Al Arab was only an early marine seawall reclamation.',
  },
  t1_t2_village: {
    label: 'Jumeirah Public Beach · T1 / T2 & Finish',
    description:
      'Umm Suqeim Park transition racks (2,500+ tri-bikes racked Feb 6, 2020), Expo Village, and the red-carpet IRONMAN 70.3 Dubai finish arch.',
    lat: 25.1465,
    lon: 55.1932,
    kind: 'race-hub',
    metrics: [
      ['2,500+', 'RACKED BIKES'],
      ['420 m', 'TRANSITION'],
      ['70.3 mi', 'TOTAL RACE'],
      ['FEB 2020', 'RACE EVE'],
    ],
    insight: 'Central athlete hub connecting the beach swim exit, D63 bike mount line, and coastal run.',
  },
  jumeirah_wave: {
    label: 'Jumeirah Beach Hotel & Madinat Jumeirah',
    description:
      'The 104 m breaking-wave blue glass resort (1997) alongside the traditional barjeel wind towers and canals of Madinat Jumeirah & Al Naseem (2016).',
    lat: 25.1417,
    lon: 55.1912,
    kind: 'landmark',
    metrics: [
      ['104 m', 'WAVE CREST'],
      ['275 m', 'CURVED FAÇADE'],
      ['1997', 'COMPLETED'],
      ['40+', 'WIND TOWERS'],
    ],
    insight: 'Forms the southern architectural amphitheatre overlooking the 70.3 swim lagoon.',
  },
  kite_beach: {
    label: 'Kite Beach · 21.1 km Run Boardwalk',
    description:
      'Flat, fast two-lap coastal run course along the rubberized Jumeirah track with Gulf breeze, aid stations, and uninterrupted Burj Al Arab views.',
    lat: 25.1653,
    lon: 55.2081,
    kind: 'race-course',
    metrics: [
      ['21.1 km', '2-LAP RUN'],
      ['+18 m', 'ELEVATION'],
      ['1.8 km', 'AID INTERVAL'],
      ['100%', 'COASTAL PATH'],
    ],
    insight: 'Athletes run two flat coastal loops between Umm Suqeim and Dubai Water Canal.',
  },
  water_canal: {
    label: 'Dubai Water Canal · Run Turnaround',
    description:
      'Opened November 2016: the twisted pedestrian suspension bridge and waterfall gateway where the 70.3 run course turns back toward Jumeirah.',
    lat: 25.1842,
    lon: 55.2285,
    kind: 'race-course',
    metrics: [
      ['3.2 km', 'CANAL CUT'],
      ['2016', 'INAUGURATED'],
      ['10.5 km', 'NORTH TURN'],
      ['3', 'ARCH BRIDGES'],
    ],
    insight: 'Connects Business Bay to the Persian Gulf, turning Jumeirah into an urban island.',
  },
  burj_khalifa: {
    label: 'Burj Khalifa (828 m) & Downtown Dubai',
    description:
      'World’s tallest structure (2010) with its 18-tier Y-plan setback spire rising above Burj Lake, Dubai Fountain, Dubai Mall, and Address Downtown.',
    lat: 25.1972,
    lon: 55.2744,
    kind: 'landmark',
    metrics: [
      ['828 m', 'TIP HEIGHT'],
      ['163', 'FLOORS'],
      ['2010', 'COMPLETED'],
      ['150 m', 'FOUNTAIN JET'],
    ],
    insight: 'Dominates the northeastern horizon from every point on the Jumeirah swim and run course.',
  },
  museum_future_2020: {
    label: 'Museum of the Future · Feb 2020 Cranes',
    description:
      'As of February 2020: Killa Design’s 77 m stainless-steel calligraphic torus was nearing final panel closure with active luffing cranes beside Emirates Towers.',
    lat: 25.2192,
    lon: 55.2819,
    kind: 'asof-2020',
    metrics: [
      ['77 m', 'TORUS HEIGHT'],
      ['89%', 'FEB 2020 CLAD'],
      ['1,024', 'STEEL PANELS'],
      ['2022', 'LATER OPENED'],
    ],
    insight: 'Authentic Feb 2020 snapshot: upper diagrid steel exposed with two active tower cranes.',
  },
  dubai_frame: {
    label: 'Dubai Frame (150 m) & One Za’abeel (2020)',
    description:
      'Zabeel Park’s 150 m golden picture frame (opened Jan 2018) near One Za’abeel’s twin cores prior to the Aug 2020 skybridge lift.',
    lat: 25.2355,
    lon: 55.3003,
    kind: 'landmark',
    metrics: [
      ['150 m', 'FRAME HEIGHT'],
      ['93 m', 'SKYBRIDGE'],
      ['JAN 2018', 'OPENED'],
      ['PRE-LINK', 'ZA’ABEEL 2020'],
    ],
    insight: 'In Feb 2020, One Za’abeel’s 230 m Link cantilever had not yet been lifted into place.',
  },
  palm_atlantis: {
    label: 'Palm Jumeirah & Atlantis (Feb 2020)',
    description:
      'The 5 km sixteen-frond artificial archipelago crowned by Atlantis The Palm (2008) and the Feb 2020 concrete superstructure of Atlantis The Royal.',
    lat: 25.1304,
    lon: 55.1171,
    kind: 'landmark',
    metrics: [
      ['5.0 km', 'PALM DIAMETER'],
      ['16', 'FROND ARMS'],
      ['2008', 'ATLANTIS PALM'],
      ['CRANES', 'ROYAL IN 2020'],
    ],
    insight: 'Atlantis The Royal on the eastern crescent is shown in its Feb 2020 mid-rise crane phase.',
  },
  marina_ain_2020: {
    label: 'Dubai Marina Supertalls & Ain Dubai (2020)',
    description:
      'The supertall residential canyon (Princess Tower 413 m, 23 Marina 392 m, Cayan helical tower 306 m) facing Ain Dubai’s 250 m wheel rim on Bluewaters.',
    lat: 25.0845,
    lon: 55.1385,
    kind: 'asof-2020',
    metrics: [
      ['413 m', 'PRINCESS TWR'],
      ['90°', 'CAYAN TWIST'],
      ['250 m', 'AIN DUBAI RIM'],
      ['FEB 2020', 'PRE-CAPSULES'],
    ],
    insight: 'In Feb 2020, Ain Dubai stood as a completed white rim with temporary tension spokes.',
  },
  ski_dubai_d63: {
    label: 'Mall of the Emirates · Ski Dubai & D63 Bike',
    description:
      'The 85 m silver insulated indoor alpine ski slope overlooking the Umm Suqeim Road (D63) overpass where athletes accelerate toward the desert.',
    lat: 25.1181,
    lon: 55.2006,
    kind: 'race-course',
    metrics: [
      ['85 m', 'SKI DOME'],
      ['400 m', 'INDOOR SLOPE'],
      ['KM 8', 'BIKE CORRIDOR'],
      ['D63', 'DESERT EXIT'],
    ],
    insight: 'Triathletes pass directly beneath the silver Ski Dubai slope heading inland on D63.',
  },
  al_qudra_dunes: {
    label: 'Al Qudra Desert Cycling Oasis · 45 km Turn',
    description:
      'Saih Al Salam desert conservation reserve: rolling terracotta barchan dunes, solar-roofed cycling stop, Arabian Oryx, and the 90 km bike turnaround.',
    lat: 25.038,
    lon: 55.265,
    kind: 'race-course',
    metrics: [
      ['90 km', 'AERO DESERT'],
      ['+185 m', 'TOTAL GAIN'],
      ['44 km/h', 'PRO AVG SPEED'],
      ['SOLAR', 'AL QUDRA HUB'],
    ],
    insight: 'Smooth desert tarmac cutting through golden dunes gives Dubai one of the fastest 70.3 bike splits on Earth.',
  },
};

export const ASOF_2020_LEDGER = [
  {
    name: 'Burj Al Arab & North Terrace',
    year: '1999 / 2016',
    status: 'STANDING',
    note: 'Full 321 m sail, 212 m helipad, and 2016 luxury pool deck. Neighbouring Marsa Al Arab shown only as early marine reclamation.',
  },
  {
    name: 'Museum of the Future',
    year: 'Feb 2020 (Under Construction)',
    status: '2020 CRANES',
    note: 'Torus structural diagrid 89% clad in Arabic calligraphy panels; 2 active luffing tower cranes on site (opened Feb 2022).',
  },
  {
    name: 'Ain Dubai (Bluewaters Island)',
    year: 'Feb 2020 (Under Construction)',
    status: '2020 RIM ONLY',
    note: '250 m white steel A-frame legs and outer wheel rim erected with temporary cable spokes prior to final capsule commissioning.',
  },
  {
    name: 'Atlantis The Royal (Palm East)',
    year: 'Feb 2020 (Under Construction)',
    status: '2020 CRANES',
    note: 'Stepped sky-court concrete-and-steel superstructure with 3 active tower cranes (opened Jan 2023).',
  },
  {
    name: 'One Za’abeel (Zabeel)',
    year: 'Feb 2020 (Under Construction)',
    status: 'PRE-LINK BRIDGE',
    note: 'Twin tower cores rising; the 230 m cantilevered Link skybridge was lifted in Aug–Sep 2020 and is omitted for Feb 2020 accuracy.',
  },
  {
    name: 'Ciel Tower / Burj Azizi / Finished Marsa Al Arab',
    year: '2024–2028',
    status: 'EXCLUDED (>2020)',
    note: 'Strictly filtered out by the `asof_2020_02` historical filter.',
  },
];
