/* Ascandir RP-Manager – vorinstallierte Welt „Zaubererwelt“ (Wizarding World)
   Fan-Preset für private Rollenspiele. Enthält nur Fakten (Ortsnamen, ungefähre Lage, Jahreszahlen, Einzugsgebiete der Schulen) –
   keine offiziellen Karten, Grafiken oder Texte.
   Koordinaten: Erdkugel, gespeichert als x = (Länge + 180) · 10, y = (90 − Breite) · 10  →  x 0…3600, y 0…1800.
   So funktionieren Abstände, Reiseplaner und Werkzeuge wie bei flachen Karten; der Globus rechnet das zurück. */
(function () {
  'use strict';
  const ll = (lon, lat) => ({ x: Math.round((lon + 180) * 100) / 10, y: Math.round((90 - lat) * 100) / 10 });
  const toLonLat = (x, y) => ({ lon: x / 10 - 180, lat: 90 - y / 10 });

  // ------------------------------------------------------------- Fraktionen
  const factions = [
    { id: 'wz_ministry', name: 'Zaubereiministerium', nameEn: 'Ministry of Magic', color: '#9c2b33', reach: 120, desc: 'Regierung der magischen Gemeinschaft Großbritanniens, Sitz unter London.', descEn: 'Government of the magical community of Great Britain, based beneath London.' },
    { id: 'wz_order', name: 'Orden des Phönix', nameEn: 'Order of the Phoenix', color: '#e0a83a', reach: 90, desc: 'Geheimbund gegen Voldemort, gegründet von Albus Dumbledore.', descEn: 'Secret society against Voldemort, founded by Albus Dumbledore.' },
    { id: 'wz_deatheaters', name: 'Todesser', nameEn: 'Death Eaters', color: '#3d7a4f', reach: 90, desc: 'Anhänger Lord Voldemorts.', descEn: 'Followers of Lord Voldemort.' },
    { id: 'wz_acolytes', name: 'Grindelwalds Anhänger', nameEn: "Grindelwald's Acolytes", color: '#4f6fb0', reach: 110, desc: 'Gefolgschaft Gellert Grindelwalds, vor allem in Kontinentaleuropa.', descEn: 'Followers of Gellert Grindelwald, mainly in continental Europe.' },
    { id: 'wz_macusa', name: 'MACUSA', nameEn: 'MACUSA', color: '#2f6e8f', reach: 140, desc: 'Magischer Kongress der Vereinigten Staaten von Amerika.', descEn: 'Magical Congress of the United States of America.' },
    { id: 'wz_france', name: 'Französisches Zaubereiministerium', nameEn: 'French Ministry of Magic', color: '#5a5fae', reach: 100, desc: 'Magische Regierung Frankreichs mit Sitz in Paris.', descEn: 'Magical government of France, based in Paris.' },
    { id: 'wz_icw', name: 'Internationale Zauberervereinigung', nameEn: 'International Confederation of Wizards', color: '#8a7d5c', reach: 100, desc: 'Zusammenschluss der magischen Regierungen; wacht über das Geheimhaltungsabkommen.', descEn: 'Union of magical governments; guards the Statute of Secrecy.' }
  ];

  // ------------------------------------------------------------- Orte (ungefähre Lage; geheime Orte als Vermutung gekennzeichnet)
  const P = (id, name, nameEn, type, lon, lat, desc, descEn, extra) => Object.assign({ id, name, nameEn, type, ...ll(lon, lat), desc, descEn }, extra || {});
  const objects = [
    // Schulen
    P('wz_hogwarts', 'Hogwarts', 'Hogwarts', 'school', -4.9, 57.0, 'Schule für Hexerei und Zauberei in den schottischen Highlands, gegründet um 990 von Godric Gryffindor, Helga Hufflepuff, Rowena Ravenclaw und Salazar Slytherin. Vier Häuser.', 'School of Witchcraft and Wizardry in the Scottish Highlands, founded around 990 by Godric Gryffindor, Helga Hufflepuff, Rowena Ravenclaw and Salazar Slytherin. Four houses.', { region: 'Großbritannien' }),
    P('wz_beauxbatons', 'Beauxbatons', 'Beauxbatons', 'school', 0.6, 42.7, 'Akademie der Zauberei in einem Palast in den Pyrenäen, mit Parkanlagen und Brunnen.', 'Academy of Magic in a palace in the Pyrenees, with formal gardens and fountains.', { region: 'Frankreich' }),
    P('wz_durmstrang', 'Durmstrang', 'Durmstrang', 'school', 18.0, 68.5, 'Institut im hohen Norden Europas; die genaue Lage ist geheim (hier vermutet). Burg mit vier Stockwerken an einem See, umgeben von Bergen.', 'Institute in the far north of Europe; the exact location is secret (assumed here). Four-storey castle by a lake, surrounded by mountains.', { region: 'Nordeuropa' }),
    P('wz_ilvermorny', 'Ilvermorny', 'Ilvermorny', 'school', -73.17, 42.64, 'Schule für Hexerei und Zauberei auf dem Gipfel des Mount Greylock in Massachusetts, gegründet im 17. Jahrhundert. Vier Häuser: Gehörnte Schlange, Wampus, Donnervogel, Pukwudgie.', 'School of Witchcraft and Wizardry on top of Mount Greylock in Massachusetts, founded in the 17th century. Four houses: Horned Serpent, Wampus, Thunderbird, Pukwudgie.', { region: 'Nordamerika' }),
    P('wz_castelobruxo', 'Castelobruxo', 'Castelobruxo', 'school', -62.0, -3.5, 'Schule im Regenwald des Amazonas in Brasilien; für Muggel sieht sie wie eine Ruine aus. Stark in Kräuterkunde und Magizoologie.', 'School in the Amazon rainforest in Brazil; to Muggles it looks like a ruin. Strong in Herbology and Magizoology.', { region: 'Südamerika' }),
    P('wz_mahoutokoro', 'Mahoutokoro', 'Mahoutokoro', 'school', 141.23, 24.23, 'Kleinste der großen Schulen, ein Palast auf der Vulkaninsel Minami Iwo Jima. Bekannt für Quidditch.', 'Smallest of the great schools, a palace on the volcanic island of Minami Iwo Jima. Known for Quidditch.', { region: 'Japan' }),
    P('wz_uagadou', 'Uagadou', 'Uagadou', 'school', 29.9, 0.4, 'Größte Zauberschule der Welt, in einen Berg im Mondgebirge (Uganda) gehauen. Bekannt für zauberstablose Magie und Animagi.', 'Largest wizarding school in the world, carved into a mountain in the Mountains of the Moon (Uganda). Known for wandless magic and Animagi.', { region: 'Afrika' }),
    P('wz_koldovstoretz', 'Koldovstoretz', 'Koldovstoretz', 'school', 45.0, 60.0, 'Russische Zauberschule; über Lage und Gebäude ist kaum etwas bekannt (Lage hier vermutet).', 'Russian wizarding school; little is known about its location and buildings (location assumed here).', { region: 'Russland' }),
    // Großbritannien
    P('wz_ministry_london', 'Zaubereiministerium (London)', 'Ministry of Magic (London)', 'capital', -0.13, 51.50, 'Unterirdischer Sitz des britischen Zaubereiministeriums in Whitehall; Besuchereingang durch eine rote Telefonzelle.', 'Underground seat of the British Ministry of Magic in Whitehall; visitor entrance through a red telephone box.', { region: 'Großbritannien' }),
    P('wz_diagon', 'Winkelgasse', 'Diagon Alley', 'landmark', -0.12, 51.515, 'Einkaufsstraße der Zauberer hinter dem Tropfenden Kessel, mit Gringotts, Ollivanders und vielen Läden.', 'Wizarding shopping street behind the Leaky Cauldron, with Gringotts, Ollivanders and many shops.', { region: 'Großbritannien' }),
    P('wz_hogsmeade', 'Hogsmeade', 'Hogsmeade', 'village', -4.75, 57.12, 'Einziges rein magisches Dorf Großbritanniens, nahe Hogwarts.', 'The only all-wizarding village in Britain, near Hogwarts.', { region: 'Großbritannien' }),
    P('wz_azkaban', 'Askaban', 'Azkaban', 'fortress', 2.5, 57.5, 'Zauberergefängnis auf einer Insel in der Nordsee, lange von Dementoren bewacht.', 'Wizarding prison on an island in the North Sea, long guarded by Dementors.', { region: 'Nordsee' }),
    P('wz_godrics', 'Godric’s Hollow', 'Godric’s Hollow', 'village', -2.6, 51.0, 'Dorf im Westen Englands, in dem Hexen, Zauberer und Muggel zusammen leben.', 'Village in the West Country where witches, wizards and Muggles live side by side.', { region: 'Großbritannien' }),
    P('wz_ottery', 'Ottery St Catchpole', 'Ottery St Catchpole', 'village', -3.3, 50.75, 'Dorf in Devon; in der Nähe liegt der Fuchsbau der Familie Weasley.', 'Village in Devon; the Weasley family home, the Burrow, lies nearby.', { region: 'Großbritannien' }),
    P('wz_whinging', 'Little Whinging', 'Little Whinging', 'village', -0.45, 51.33, 'Muggel-Vorort in Surrey; Ligusterweg 4.', 'Muggle suburb in Surrey; 4 Privet Drive.', { region: 'Großbritannien' }),
    // Welt
    P('wz_macusa_hq', 'MACUSA (New York)', 'MACUSA (New York)', 'capital', -74.01, 40.71, 'Sitz des Magischen Kongresses der USA im Woolworth Building.', 'Seat of the Magical Congress of the USA in the Woolworth Building.', { region: 'Nordamerika' }),
    P('wz_paris', 'Französisches Zaubereiministerium (Paris)', 'French Ministry of Magic (Paris)', 'capital', 2.35, 48.86, 'Magische Regierung Frankreichs.', 'Magical government of France.', { region: 'Frankreich' }),
    P('wz_nurmengard', 'Nurmengard', 'Nurmengard', 'fortress', 11.0, 47.2, 'Grindelwalds Festung und spätere Gefängnis; in den Bergen Mitteleuropas (Lage hier vermutet).', "Grindelwald's fortress and later his prison; in the mountains of central Europe (location assumed here).", { region: 'Mitteleuropa' })
  ];

  // ------------------------------------------------------------- Zeitalter
  const ERA = (id, year, name, nameEn, desc, descEn, control) => ({ id, year, name, nameEn, desc, descEn, control: control || {} });
  const brit = f => ({ wz_ministry_london: f, wz_diagon: f, wz_hogsmeade: f, wz_azkaban: f, wz_godrics: f, wz_ottery: f, wz_whinging: f });
  const base = { wz_macusa_hq: 'wz_macusa', wz_ilvermorny: 'wz_macusa', wz_paris: 'wz_france', wz_beauxbatons: 'wz_france' };
  const eraDefs = [
    ERA('wz_e990', 990, 'Gründung von Hogwarts', 'Founding of Hogwarts', 'Vier Gründer errichten die Schule in den Highlands.', 'Four founders build the school in the Highlands.'),
    ERA('wz_e1692', 1692, 'Geheimhaltungsabkommen', 'Statute of Secrecy', 'Das 1689 beschlossene Internationale Geheimhaltungsabkommen tritt in Kraft; die Zaubererwelt verbirgt sich vor den Muggeln.', 'The International Statute of Secrecy agreed in 1689 comes into force; the wizarding world hides from Muggles.'),
    ERA('wz_e1707', 1707, 'Das Zaubereiministerium', 'The Ministry of Magic', 'Gründung des britischen Zaubereiministeriums.', 'Founding of the British Ministry of Magic.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_ministry' })),
    ERA('wz_e1926', 1926, 'Grindelwalds Aufstieg', "Grindelwald's Rise", 'Gellert Grindelwald sammelt Anhänger in Europa; Nurmengard wird seine Festung.', 'Gellert Grindelwald gathers followers across Europe; Nurmengard becomes his stronghold.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_ministry', wz_nurmengard: 'wz_acolytes' })),
    ERA('wz_e1945', 1945, 'Grindelwalds Niederlage', "Grindelwald's Defeat", 'Albus Dumbledore besiegt Grindelwald im Duell; Grindelwald wird in Nurmengard eingesperrt.', 'Albus Dumbledore defeats Grindelwald in a duel; Grindelwald is imprisoned in Nurmengard.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_ministry', wz_nurmengard: 'wz_icw' })),
    ERA('wz_e1970', 1970, 'Erster Zaubererkrieg', 'First Wizarding War', 'Lord Voldemort und die Todesser greifen nach der Macht; der Orden des Phönix stellt sich ihnen entgegen.', 'Lord Voldemort and the Death Eaters reach for power; the Order of the Phoenix opposes them.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_order', wz_godrics: 'wz_order', wz_nurmengard: 'wz_icw' })),
    ERA('wz_e1981', 1981, 'Der Junge, der überlebte', 'The Boy Who Lived', 'In Godric’s Hollow scheitert Voldemort an Harry Potter und verschwindet; der Krieg endet.', 'In Godric’s Hollow Voldemort fails to kill Harry Potter and vanishes; the war ends.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_ministry', wz_nurmengard: 'wz_icw' })),
    ERA('wz_e1991', 1991, 'Harrys Schulzeit', "Harry's School Years", 'Harry Potter kommt nach Hogwarts.', 'Harry Potter arrives at Hogwarts.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_ministry', wz_nurmengard: 'wz_icw' })),
    ERA('wz_e1995', 1995, 'Zweiter Zaubererkrieg', 'Second Wizarding War', 'Voldemort ist zurückgekehrt; der Orden des Phönix formiert sich neu, das Ministerium leugnet die Gefahr.', 'Voldemort has returned; the Order of the Phoenix reforms while the Ministry denies the danger.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_order', wz_ottery: 'wz_order', wz_azkaban: 'wz_deatheaters', wz_nurmengard: 'wz_icw' })),
    ERA('wz_e1997', 1997, 'Das gefallene Ministerium', 'The Fallen Ministry', 'Die Todesser übernehmen das Ministerium und Hogwarts.', 'The Death Eaters take over the Ministry and Hogwarts.', Object.assign({}, base, brit('wz_deatheaters'), { wz_hogwarts: 'wz_deatheaters', wz_ottery: 'wz_order', wz_nurmengard: 'wz_icw' })),
    ERA('wz_e1998', 1998, 'Nach der Schlacht von Hogwarts', 'After the Battle of Hogwarts', 'Voldemort fällt in der Schlacht von Hogwarts; Kingsley Shacklebolt wird Zaubereiminister.', 'Voldemort falls in the Battle of Hogwarts; Kingsley Shacklebolt becomes Minister for Magic.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_ministry', wz_nurmengard: 'wz_icw' })),
    ERA('wz_e2017', 2017, 'Neunzehn Jahre später', 'Nineteen Years Later', 'Eine neue Generation fährt mit dem Hogwarts-Express.', 'A new generation boards the Hogwarts Express.', Object.assign({}, base, brit('wz_ministry'), { wz_hogwarts: 'wz_ministry' }))
  ];

  // ------------------------------------------------------------- Einzugsgebiete: aus welchen Ländern die Schulen ihre Schüler einladen
  // Länder als ISO-3166-Nummern (siehe earth.js). assumed = im Kanon nicht genau festgelegt, hier sinnvoll ergänzt.
  const AFRICA = ['012', '024', '204', '072', '854', '108', '120', '132', '140', '148', '174', '178', '180', '384', '262', '818', '226', '232', '231', '266', '270', '288', '324', '624', '404', '426', '430', '434', '450', '454', '466', '478', '480', '504', '508', '516', '562', '566', '646', '678', '686', '690', '694', '706', 'x-Somaliland', '710', '728', '729', '748', '834', '768', '788', '800', '732', '894', '716'];
  const catchmentDefs = [
    { school: 'wz_hogwarts', color: '#c0394b', countries: ['826', '372'], note: 'Großbritannien und Irland', noteEn: 'Great Britain and Ireland' },
    { school: 'wz_beauxbatons', color: '#4f8fe0', countries: ['250', '724', '620', '442', '056', '528'], note: 'Frankreich, Spanien, Portugal, Luxemburg, Belgien, Niederlande', noteEn: 'France, Spain, Portugal, Luxembourg, Belgium, the Netherlands' },
    { school: 'wz_durmstrang', color: '#9a63c9', countries: ['578', '752', '246', '208', '352', '233', '428', '440', '616', '276', '040', '203', '703', '348', '642', '100', '688', '191', '070', '499', '807', '008', 'x-Kosovo', '705'], assumed: true, note: 'Nord-, Mittel- und Osteuropa (angenommen; im Kanon u. a. Bulgarien)', noteEn: 'Northern, central and eastern Europe (assumed; canon includes Bulgaria)' },
    { school: 'wz_ilvermorny', color: '#2aa198', countries: ['840', '124', '484', '320', '084', '340', '222', '558', '188', '591', '192', '332', '214', '388', '044', '630', '780'], note: 'Nordamerika (Mittelamerika und Karibik angenommen)', noteEn: 'North America (Central America and the Caribbean assumed)' },
    { school: 'wz_castelobruxo', color: '#6cbf4a', countries: ['032', '068', '076', '152', '170', '218', '328', '600', '604', '740', '858', '862', '238'], note: 'Südamerika', noteEn: 'South America' },
    { school: 'wz_mahoutokoro', color: '#e57fa8', countries: ['392'], note: 'Japan', noteEn: 'Japan' },
    { school: 'wz_uagadou', color: '#e8a33d', countries: AFRICA, note: 'ganz Afrika', noteEn: 'all of Africa' },
    { school: 'wz_koldovstoretz', color: '#9fd0f0', countries: ['643', '112', '804', '498'], assumed: true, note: 'Russland (Belarus, Ukraine, Moldau angenommen)', noteEn: 'Russia (Belarus, Ukraine, Moldova assumed)' }
  ];
  const catchments = lang => catchmentDefs.map(c => ({ school: c.school, color: c.color, countries: c.countries.slice(), assumed: !!c.assumed, note: lang === 'en' ? c.noteEn : c.note }));

  const MONTHS = {
    de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };
  const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  function canonTimeline(lang) {
    const en = lang === 'en';
    const loc = o => { const c = Object.assign({}, o); if (en) { if (c.nameEn) c.name = c.nameEn; if (c.descEn) c.desc = c.descEn; } delete c.nameEn; delete c.descEn; return c; };
    return {
      id: 'canon-wizarding', world: 'wizarding', name: en ? 'Canon (built-in)' : 'Kanon (vorinstalliert)', readonly: true,
      factions: factions.map(loc), objects: objects.map(loc), routes: [], conflicts: [],
      eras: eraDefs.map(e => ({ id: e.id, year: e.year, name: en ? e.nameEn : e.name, desc: en ? e.descEn : e.desc, control: Object.assign({}, e.control), regionClaims: {}, zones: [] })),
      calendar: { enabled: true, preset: 'gregorian', months: MONTHS[en ? 'en' : 'de'].map((name, i) => ({ name, days: DAYS[i] })) },
      currentDate: { year: 1991, month: 9, day: 1 }
    };
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.IAM_WORLDS = root.IAM_WORLDS || {};
  root.IAM_WORLDS.wizarding = {
    id: 'wizarding', builtin: true, type: 'globe', geometry: 'globe', theme: 'wizard', canonId: 'canon-wizarding',
    name: { de: 'Zaubererwelt', en: 'Wizarding World' },
    yearFmt: { de: { neg: 'v. Chr.', pos: '' }, en: { neg: 'BC', pos: '' } },
    plainYears: true, ll, toLonLat, canonTimeline, catchments
  };
})();
