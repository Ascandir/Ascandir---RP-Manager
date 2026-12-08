/* Ascandir RP-Manager – vorinstallierte Welt „Zaubererwelt“ (Wizarding World)
   Fan-Preset für private Rollenspiele. Enthält nur Fakten (Ortsnamen, ungefähre Lage, Jahreszahlen) und eigene,
   schematische Grundrisse nach Beschreibungen in den Büchern – keine offiziellen Karten, Grafiken oder Texte.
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

  // ------------------------------------------------------------- Schematische Grundrisse (eigene Entwürfe, Rasterfelder)
  // R(name, nameEn, [[x,y,w,h],…], Farbe, Beschreibung, englisch)
  const R = (id, name, nameEn, rects, color, desc, descEn) => ({ id, name, nameEn, rects, color, desc, descEn });
  const D = (id, name, nameEn, cols, rows, unit, rooms) => ({ id, name, nameEn, cols, rows, unit, rooms });
  const C = { stone: '#a9b0bd', hall: '#d6c27a', green: '#9fc9a0', water: '#8fb4d6', wood: '#7f9c6a', red: '#d1a3a3', gold: '#e0c27a', blue: '#9fb8c9', yellow: '#e6d58a', violet: '#c2a9d1', brown: '#c9a77a', dark: '#8a8f99' };
  const plans = [
    { id: 'wz_hs_hogwarts', place: 'wz_hogwarts', name: 'Hogwarts', nameEn: 'Hogwarts',
      desc: 'Schematischer Grundriss nach den Beschreibungen in den Büchern – keine offizielle Karte. Die Treppen bewegen sich, Räume verstecken sich: Lage und Größen sind Annäherungen.',
      descEn: 'Schematic floor plan based on descriptions in the books – not an official map. Staircases move and rooms hide: positions and sizes are approximations.',
      decks: [
        D('g', 'Ländereien', 'Grounds', 60, 44, '≈ 25 m', [
          R('castle', 'Schloss', 'Castle', [[20, 8, 18, 14]], C.stone, 'Das Schloss mit seinen Türmen auf einem Felsen über dem See.', 'The castle and its towers on a cliff above the lake.'),
          R('lake', 'Der Große See', 'The Great Lake', [[14, 26, 26, 14]], C.water, 'Heimat des Riesenkraken und des Wassermenschendorfs; Erstklässler überqueren ihn in Booten.', 'Home of the giant squid and the merpeople; first-years cross it by boat.'),
          R('forest', 'Verbotener Wald', 'Forbidden Forest', [[44, 4, 15, 30]], C.wood, 'Für Schüler verboten: Zentauren, Acromantulas, Thestrale und Einhörner.', 'Out of bounds for students: centaurs, acromantulas, thestrals and unicorns.'),
          R('hagrid', 'Hagrids Hütte', "Hagrid's Hut", [[40, 22, 3, 3]], C.brown, 'Holzhütte des Wildhüters am Waldrand, mit Kürbisbeet.', "The gamekeeper's wooden hut at the edge of the forest, with a pumpkin patch."),
          R('pitch', 'Quidditch-Feld', 'Quidditch Pitch', [[3, 6, 13, 8]], C.green, 'Spielfeld mit Torringen und Zuschauertribünen in den Hausfarben.', 'Pitch with goal hoops and stands in the house colours.'),
          R('greenh', 'Gewächshäuser', 'Greenhouses', [[26, 23, 8, 2]], C.green, 'Kräuterkunde bei Professor Sprout; Gewächshaus drei für gefährlichere Pflanzen.', 'Herbology with Professor Sprout; greenhouse three for more dangerous plants.'),
          R('willow', 'Peitschende Weide', 'Whomping Willow', [[16, 22, 2, 2]], C.wood, 'Schlägt um sich; darunter führt ein Geheimgang zur Heulenden Hütte.', 'Lashes out; beneath it a secret passage leads to the Shrieking Shack.'),
          R('boat', 'Bootshaus', 'Boathouse', [[21, 24, 3, 2]], C.brown, 'Anlegestelle der Erstklässler-Boote unter dem Schloss.', "Landing for the first-years' boats below the castle."),
          R('gate', 'Tor und Weg nach Hogsmeade', 'Gates and road to Hogsmeade', [[36, 0, 4, 8]], C.stone, 'Schmiedeeisernes Tor mit geflügelten Ebern; dahinter der Weg ins Dorf.', 'Wrought-iron gates with winged boars; beyond them the road to the village.'),
          R('tomb', 'Weißes Grabmal', 'White Tomb', [[41, 27, 2, 2]], '#eeeeee', 'Grabmal am Seeufer (ab 1997).', 'Tomb on the lakeshore (from 1997).')
        ]),
        D('d', 'Kerker', 'Dungeons', 40, 28, '≈ 3 m', [
          R('potions', 'Zaubertränke-Klassenzimmer', 'Potions Classroom', [[6, 6, 10, 7]], C.green, 'Kalter Kellerraum mit Kesseln, Regalen voller Zutaten in Gläsern.', 'Cold cellar room with cauldrons and shelves of ingredients in jars.'),
          R('snape', 'Büro des Zaubertränkemeisters', "Potions Master's Office", [[16, 6, 4, 4]], C.dark, 'Kleines, dunkles Büro mit Vorratsschrank.', 'Small, dark office with a store cupboard.'),
          R('corr', 'Kerkergang', 'Dungeon Corridor', [[20, 6, 4, 18]], C.stone, 'Feuchter Steingang, Fackeln an den Wänden.', 'Damp stone corridor lit by torches.'),
          R('slyth', 'Slytherin-Gemeinschaftsraum', 'Slytherin Common Room', [[6, 15, 14, 8]], C.green, 'Langer, niedriger Raum unter dem See; grünliches Licht durch die Fenster. Eingang hinter einer kahlen Steinwand mit Passwort.', 'Long, low room beneath the lake; greenish light through the windows. Entrance behind a bare stone wall with a password.'),
          R('kitchen', 'Küche', 'Kitchens', [[24, 6, 10, 8]], C.hall, 'Direkt unter der Großen Halle; Hauselfen kochen hier. Zugang durch das Kitzeln einer Birne auf einem Obstgemälde.', 'Directly beneath the Great Hall; house-elves cook here. Entered by tickling a pear in a fruit painting.'),
          R('huff', 'Hufflepuff-Gemeinschaftsraum', 'Hufflepuff Common Room', [[24, 16, 10, 7]], C.yellow, 'Gemütlicher, runder Raum nahe der Küche; Zugang über einen Stapel Fässer.', 'Cosy, round room near the kitchens; entered through a stack of barrels.'),
          R('chamber', 'Kammer des Schreckens', 'Chamber of Secrets', [[35, 3, 4, 22]], C.dark, 'Tief unter der Schule; Zugang über ein Waschbecken in einem Mädchenklo im zweiten Stock.', "Deep beneath the school; reached through a sink in a girls' bathroom on the second floor.")
        ]),
        D('e', 'Erdgeschoss', 'Ground Floor', 40, 28, '≈ 3 m', [
          R('hall', 'Große Halle', 'Great Hall', [[4, 4, 12, 18]], C.hall, 'Vier lange Haustische, der Lehrertisch an der Stirnseite; die Decke zeigt den Himmel draußen.', "Four long house tables with the staff table at the end; the ceiling shows the sky outside."),
          R('side', 'Kammer neben der Halle', 'Chamber off the Hall', [[16, 5, 4, 4]], C.brown, 'Kleiner Raum mit Kamin, erreichbar von der Großen Halle.', 'Small room with a fireplace, reached from the Great Hall.'),
          R('entr', 'Eingangshalle', 'Entrance Hall', [[16, 10, 8, 8]], C.stone, 'Große Halle aus Stein mit den Stundengläsern der Häuser.', 'Large stone hall with the house-point hourglasses.'),
          R('stairs', 'Marmortreppe', 'Marble Staircase', [[24, 12, 3, 4]], C.stone, 'Führt in die oberen Stockwerke.', 'Leads to the upper floors.'),
          R('broom', 'Besenkammer', 'Broom Cupboard', [[24, 16, 2, 2]], C.brown, 'Enger Abstellraum.', 'Cramped store room.'),
          R('c11', 'Klassenzimmer 11', 'Classroom Eleven', [[27, 16, 6, 5]], C.wood, 'Für Zentaurenunterricht in einen Wald verzaubert.', 'Enchanted into a forest for centaur lessons.'),
          R('court', 'Innenhof', 'Courtyard', [[28, 4, 10, 10]], C.green, 'Hof mit Arkaden und Brunnen.', 'Courtyard with arcades and a fountain.'),
          R('portal', 'Portal und Freitreppe', 'Front Doors and Steps', [[17, 18, 6, 3]], C.stone, 'Eichentüren hinaus auf die Ländereien.', 'Oak doors out onto the grounds.')
        ]),
        D('u', 'Obere Stockwerke', 'Upper Floors', 40, 28, '≈ 3 m', [
          R('wing', 'Krankenflügel', 'Hospital Wing', [[2, 2, 10, 7]], '#e6e6e6', 'Reihen von Betten; hier heilt Madam Pomfrey fast alles (1. Stock).', 'Rows of beds; Madam Pomfrey heals almost anything here (first floor).'),
          R('dada', 'Verteidigung gegen die dunklen Künste', 'Defence Against the Dark Arts', [[14, 2, 10, 7]], C.red, 'Klassenzimmer mit Büro des jeweiligen Lehrers – die Stelle wechselt jedes Jahr.', "Classroom with the teacher's office – the post changes every year."),
          R('lib', 'Bibliothek', 'Library', [[26, 2, 12, 10]], C.brown, 'Lange Regalreihen, Madam Pince wacht über die Bücher.', 'Long rows of shelves; Madam Pince guards the books.'),
          R('restr', 'Verbotene Abteilung', 'Restricted Section', [[26, 12, 12, 4]], C.dark, 'Nur mit Erlaubnis eines Lehrers.', "Only with a teacher's permission."),
          R('myrtle', 'Mädchenklo (Maulende Myrte)', "Girls' Bathroom (Moaning Myrtle)", [[2, 11, 6, 5]], C.blue, 'Außer Betrieb, von einem Geist bewohnt (2. Stock). Ein Waschbecken verbirgt den Eingang zur Kammer.', 'Out of order and haunted (second floor). One sink hides the entrance to the Chamber.'),
          R('trophy', 'Pokalzimmer', 'Trophy Room', [[10, 11, 8, 5]], C.gold, 'Vitrinen mit Pokalen, Medaillen und Auszeichnungen (3. Stock).', 'Cabinets of cups, medals and awards (third floor).'),
          R('forbid', 'Verbotener Korridor', 'Forbidden Corridor', [[2, 18, 16, 3]], C.dark, 'Im Schuljahr 1991/92 gesperrt (3. Stock).', 'Out of bounds in the 1991/92 school year (third floor).'),
          R('moving', 'Bewegliche Treppen', 'Moving Staircases', [[20, 11, 5, 15]], C.stone, 'Treppenhaus über viele Etagen; die Treppen wechseln ihre Richtung.', 'Stairwell spanning many floors; the staircases change direction.'),
          R('transf', 'Verwandlung', 'Transfiguration', [[27, 18, 10, 7]], C.blue, 'Klassenzimmer von Professor McGonagall.', "Professor McGonagall's classroom.")
        ]),
        D('t', 'Türme und 7. Stock', 'Towers and Seventh Floor', 40, 28, '≈ 3 m', [
          R('gryf', 'Gryffindor-Turm', 'Gryffindor Tower', [[2, 2, 10, 10]], C.red, 'Runder Gemeinschaftsraum in Rot und Gold, Schlafsäle oben im Turm. Eingang hinter dem Porträt der Fetten Dame (7. Stock).', 'Round common room in red and gold, dormitories up in the tower. Entrance behind the portrait of the Fat Lady (seventh floor).'),
          R('rr', 'Raum der Wünsche', 'Room of Requirement', [[14, 4, 8, 6]], C.violet, 'Erscheint nur, wer ihn wirklich braucht – dreimal an der Wand vorbeigehen (7. Stock).', 'Appears only to those in real need – walk past the wall three times (seventh floor).'),
          R('raven', 'Ravenclaw-Turm', 'Ravenclaw Tower', [[28, 2, 10, 10]], C.blue, 'Luftiger runder Raum in Blau und Bronze; der Türklopfer verlangt die Antwort auf ein Rätsel.', 'Airy round room in blue and bronze; the door knocker asks a riddle.'),
          R('head', 'Schulleiterbüro', "Headmaster's Office", [[2, 15, 8, 8]], C.gold, 'Rundes Turmzimmer voller Instrumente und Porträts früherer Schulleiter; Zugang über eine Wendeltreppe hinter einem Wasserspeier.', 'Round tower room full of instruments and portraits of former heads; reached by a spiral staircase behind a gargoyle.'),
          R('astro', 'Astronomieturm', 'Astronomy Tower', [[15, 14, 6, 6]], C.violet, 'Höchster Turm; Astronomie um Mitternacht.', 'Tallest tower; astronomy at midnight.'),
          R('div', 'Wahrsageturm (Nordturm)', 'Divination (North Tower)', [[25, 15, 6, 6]], C.violet, 'Warmes, nach Parfüm duftendes Zimmer; Einstieg über eine Falltür und eine Silberleiter.', 'Warm, perfumed room; entered through a trapdoor and a silver ladder.'),
          R('owl', 'Eulerei (Westturm)', 'Owlery (West Tower)', [[33, 15, 5, 6]], C.brown, 'Runder Steinraum ohne Glasfenster, voller Schuleulen.', 'Round stone room without glass windows, full of school owls.')
        ])
      ] },
    { id: 'wz_hs_beauxbatons', place: 'wz_beauxbatons', name: 'Beauxbatons', nameEn: 'Beauxbatons',
      desc: 'Schematischer Entwurf: Palast in den Pyrenäen mit Parkanlagen.', descEn: 'Schematic design: palace in the Pyrenees with formal gardens.',
      decks: [D('p', 'Palast und Gärten', 'Palace and Gardens', 48, 32, '≈ 5 m', [
        R('palace', 'Hauptpalast', 'Main Palace', [[14, 3, 20, 8]], C.stone, 'Schloss im Stil eines französischen Palasts mit hohen Fenstern.', 'French-style palace with tall windows.'),
        R('dining', 'Speisesaal', 'Dining Hall', [[14, 11, 10, 5]], C.hall, 'Festlicher Saal; die Eisskulpturen zu Weihnachten schmelzen nicht.', 'Festive hall; the Christmas ice sculptures never melt.'),
        R('class', 'Unterrichtsflügel', 'Classroom Wing', [[24, 11, 10, 5]], C.blue, 'Helle Klassenzimmer.', 'Bright classrooms.'),
        R('dormw', 'Schlafsäle West', 'West Dormitories', [[4, 3, 10, 8]], C.violet, 'Wohnflügel der Schülerinnen und Schüler.', 'Student residence wing.'),
        R('dorme', 'Schlafsäle Ost', 'East Dormitories', [[34, 3, 10, 8]], C.violet, 'Wohnflügel der Schülerinnen und Schüler.', 'Student residence wing.'),
        R('garden', 'Parkanlage', 'Formal Gardens', [[8, 18, 14, 10], [26, 18, 14, 10], [22, 18, 4, 3], [22, 25, 4, 3]], C.green, 'Gezirkelte Beete, Hecken und Wege.', 'Neat flower beds, hedges and paths.'),
        R('fount', 'Brunnen', 'Fountain', [[22, 21, 4, 4]], C.water, 'Brunnen im Park, dem heilende Kräfte nachgesagt werden.', 'Fountain in the gardens, said to have healing powers.'),
        R('stable', 'Stallungen der Abraxaner', 'Abraxan Stables', [[40, 18, 6, 6]], C.brown, 'Für die riesigen geflügelten Pferde, die die Kutsche ziehen.', 'For the giant winged horses that pull the carriage.')
      ])] },
    { id: 'wz_hs_durmstrang', place: 'wz_durmstrang', name: 'Durmstrang', nameEn: 'Durmstrang',
      desc: 'Schematischer Entwurf: Burg mit vier Stockwerken an einem See zwischen Bergen. Die echte Lage ist geheim.', descEn: 'Schematic design: four-storey castle by a lake among mountains. The real location is secret.',
      decks: [D('c', 'Burg und See', 'Castle and Lake', 44, 32, '≈ 5 m', [
        R('court', 'Burghof', 'Castle Courtyard', [[16, 6, 12, 8]], C.stone, 'Kalter Innenhof zwischen den Burgflügeln.', 'Cold courtyard between the castle wings.'),
        R('hall', 'Große Halle', 'Great Hall', [[16, 2, 12, 4]], C.hall, 'Die Kamine brennen nur, wenn sie für Magie gebraucht werden.', 'The fires are only lit when needed for magic.'),
        R('westw', 'Westflügel (Unterricht)', 'West Wing (Classes)', [[8, 2, 8, 12]], C.dark, 'Unterrichtsräume – auch für die dunklen Künste.', 'Classrooms – the Dark Arts included.'),
        R('eastw', 'Ostflügel (Schlafräume)', 'East Wing (Dormitories)', [[28, 2, 8, 12]], C.red, 'Schlafräume der Schüler.', 'Student dormitories.'),
        R('lake', 'See', 'Lake', [[6, 18, 32, 10]], C.water, 'Aus dem See taucht das Schulschiff auf.', 'The school ship rises from the lake.'),
        R('pier', 'Schiffsanleger', 'Ship Landing', [[20, 15, 4, 3]], C.brown, 'Anlegestelle des Schiffs.', "The ship's landing."),
        R('yard', 'Übungsplatz', 'Training Ground', [[37, 4, 6, 10]], C.green, 'Freifläche zwischen Burg und Bergen.', 'Open ground between castle and mountains.')
      ])] },
    { id: 'wz_hs_ilvermorny', place: 'wz_ilvermorny', name: 'Ilvermorny', nameEn: 'Ilvermorny',
      desc: 'Schematischer Entwurf: Schule auf dem Gipfel des Mount Greylock mit vier Häusern.', descEn: 'Schematic design: school on top of Mount Greylock with four houses.',
      decks: [D('m', 'Hauptgebäude', 'Main Building', 40, 30, '≈ 4 m', [
        R('entr', 'Runde Eingangshalle', 'Circular Entrance Hall', [[15, 10, 10, 10]], C.stone, 'Hier werden die neuen Schüler auf die vier Häuser verteilt; die Häuser sind in die Balustraden geschnitzt.', 'New students are sorted into the four houses here; the houses are carved into the balustrades.'),
        R('serp', 'Gehörnte Schlange', 'Horned Serpent', [[2, 2, 12, 7]], '#9fc9bd', 'Haus des Geistes – Gelehrte.', 'House of the mind – scholars.'),
        R('wampus', 'Wampus', 'Wampus', [[26, 2, 12, 7]], C.brown, 'Haus des Körpers – Krieger.', 'House of the body – warriors.'),
        R('thunder', 'Donnervogel', 'Thunderbird', [[2, 21, 12, 7]], C.red, 'Haus der Seele – Abenteurer.', 'House of the soul – adventurers.'),
        R('puk', 'Pukwudgie', 'Pukwudgie', [[26, 21, 12, 7]], C.violet, 'Haus des Herzens – Heiler.', 'House of the heart – healers.'),
        R('hall', 'Speisesaal', 'Dining Hall', [[15, 2, 10, 7]], C.hall, 'Gemeinsamer Saal aller Häuser.', 'Shared hall of all houses.'),
        R('class', 'Unterrichtsräume', 'Classrooms', [[15, 21, 10, 7]], C.blue, 'Klassenzimmer.', 'Classrooms.')
      ])] },
    { id: 'wz_hs_castelobruxo', place: 'wz_castelobruxo', name: 'Castelobruxo', nameEn: 'Castelobruxo',
      desc: 'Schematischer Entwurf: Tempelbau aus goldenem Stein im Regenwald; für Muggel eine Ruine.', descEn: 'Schematic design: temple-like building of golden stone in the rainforest; a ruin to Muggles.',
      decks: [D('t', 'Tempelanlage', 'Temple Grounds', 44, 32, '≈ 5 m', [
        R('temple', 'Goldener Tempel', 'Golden Temple', [[16, 8, 12, 12]], C.gold, 'Mächtiges Gebäude aus goldenem Stein, Herz der Schule.', 'Massive building of golden stone, the heart of the school.'),
        R('terr', 'Unterrichtsterrassen', 'Teaching Terraces', [[10, 4, 24, 4]], C.stone, 'Stufen und Plattformen rund um den Tempel.', 'Steps and platforms around the temple.'),
        R('dorm', 'Schlafräume', 'Dormitories', [[29, 9, 8, 10]], C.violet, 'Wohnräume im Seitenbau.', 'Living quarters in the side building.'),
        R('herb', 'Lehrgärten', 'Teaching Gardens', [[7, 9, 8, 10]], C.green, 'Seltene Pflanzen des Regenwalds – Kräuterkunde ist hier besonders stark.', 'Rare rainforest plants – Herbology is a speciality.'),
        R('zoo', 'Gehege der Tierwesen', 'Creature Enclosures', [[10, 22, 24, 6]], C.wood, 'Magizoologie im Freien.', 'Magizoology in the open.'),
        R('forest', 'Regenwald', 'Rainforest', [[0, 0, 6, 32], [38, 0, 6, 32]], '#6f9a5c', 'Dichter Wald; kleine Waldgeister (Caipora) bewachen das Gelände.', 'Dense forest; small forest spirits (Caipora) guard the grounds.')
      ])] },
    { id: 'wz_hs_mahoutokoro', place: 'wz_mahoutokoro', name: 'Mahoutokoro', nameEn: 'Mahoutokoro',
      desc: 'Schematischer Entwurf: Palast aus Jade auf einer Vulkaninsel.', descEn: 'Schematic design: palace of jade on a volcanic island.',
      decks: [D('i', 'Palast und Insel', 'Palace and Island', 40, 30, '≈ 5 m', [
        R('palace', 'Jadepalast', 'Jade Palace', [[13, 8, 14, 3], [13, 15, 14, 3], [13, 11, 3, 4], [24, 11, 3, 4]], '#9fc9a6', 'Prächtiger Palast aus Jade.', 'Magnificent palace of jade.'),
        R('hall', 'Große Halle', 'Great Hall', [[16, 11, 8, 4]], C.hall, 'Festsaal im Herzen des Palasts.', 'Banquet hall at the heart of the palace.'),
        R('pitch', 'Quidditch-Feld am Meer', 'Seaside Quidditch Pitch', [[4, 20, 14, 7]], C.green, 'Gespielt wird auch bei Sturm über dem Meer.', 'Matches are played over the sea, even in storms.'),
        R('cliff', 'Ankunftsklippe', 'Arrival Cliff', [[30, 2, 8, 5]], C.stone, 'Jüngere Schüler werden täglich von riesigen Sturmvögeln heimgebracht.', 'Younger students are flown home daily by giant storm petrels.'),
        R('dorm', 'Schlafsäle', 'Dormitories', [[28, 10, 8, 8]], C.violet, 'Für ältere Schüler, die auf der Insel wohnen.', 'For older students who board on the island.'),
        R('class', 'Unterrichtshallen', 'Teaching Halls', [[4, 8, 9, 10]], C.blue, 'Klassenzimmer; die Schuluniform wächst mit und verfärbt sich mit dem Können.', 'Classrooms; the robes grow with the wearer and change colour with their skill.'),
        R('crater', 'Vulkankrater', 'Volcanic Crater', [[22, 21, 10, 6]], C.dark, 'Erloschener Krater der Insel.', "The island's dormant crater.")
      ])] },
    { id: 'wz_hs_uagadou', place: 'wz_uagadou', name: 'Uagadou', nameEn: 'Uagadou',
      desc: 'Schematischer Entwurf: Schule im Berg des Mondgebirges, die aus dem Nebel aufragt.', descEn: 'Schematic design: school carved into a mountain of the Mountains of the Moon, rising out of the mist.',
      decks: [D('m', 'Im Berg', 'Inside the Mountain', 40, 30, '≈ 5 m', [
        R('hall', 'Felsenhalle', 'Rock Hall', [[13, 10, 14, 10]], C.stone, 'Riesige Halle, direkt aus dem Berg gehauen.', 'Vast hall carved straight from the mountain.'),
        R('terr', 'Nebelterrassen', 'Mist Terraces', [[4, 22, 32, 6]], C.blue, 'Terrassen an der Bergflanke über dem Nebel.', 'Terraces on the mountainside above the mist.'),
        R('obs', 'Observatorium', 'Observatory', [[15, 2, 10, 6]], C.violet, 'Astronomie und Alchemie gehören zu den Stärken der Schule.', 'Astronomy and alchemy are among the school’s strengths.'),
        R('anim', 'Hof der Verwandlung', 'Transformation Court', [[29, 10, 8, 10]], C.green, 'Übungsort für Animagi und zauberstablose Magie.', 'Practice ground for Animagi and wandless magic.'),
        R('dorm', 'Schlafkammern', 'Sleeping Chambers', [[3, 10, 8, 10]], C.brown, 'In den Fels gehauene Wohnkammern.', 'Living chambers carved into the rock.')
      ])] },
    { id: 'wz_hs_koldovstoretz', place: 'wz_koldovstoretz', name: 'Koldovstoretz', nameEn: 'Koldovstoretz',
      desc: 'Freier Entwurf – über diese Schule ist im Kanon fast nichts bekannt. Gut als Ausgangspunkt für eigene Ideen.', descEn: 'Free design – almost nothing about this school is known in canon. A good starting point for your own ideas.',
      decks: [D('m', 'Schulgelände', 'School Grounds', 40, 30, '≈ 5 m', [
        R('main', 'Hauptgebäude', 'Main Building', [[12, 6, 16, 10]], C.brown, 'Platzhalter für das Schulgebäude.', 'Placeholder for the school building.'),
        R('field', 'Spielfeld', 'Playing Field', [[6, 19, 28, 8]], C.green, 'Freifläche für Spiele und Flugübungen.', 'Open ground for games and flying practice.'),
        R('forest', 'Taiga', 'Taiga', [[0, 0, 40, 4]], C.wood, 'Endlose Nadelwälder rund um die Schule.', 'Endless coniferous forest around the school.')
      ])] }
  ];
  function housingFor(lang) {
    const en = lang === 'en';
    return plans.map(h => ({
      id: h.id, name: en ? h.nameEn : h.name, kind: 'school', owners: [], place: h.place, description: en ? h.descEn : h.desc,
      decks: h.decks.map(d => ({ id: h.id + '_' + d.id, name: en ? d.nameEn : d.name, cols: d.cols, rows: d.rows, unit: d.unit, image: null, imageOpacity: 0.85,
        rooms: d.rooms.map(r => ({ id: h.id + '_' + d.id + '_' + r.id, name: en ? r.nameEn : r.name, color: r.color, rects: r.rects.map(q => q.slice()), pin: null,
          description: en ? r.descEn : r.desc, furnishing: '', items: [], notes: '' })) })),
      created: 0, updated: 0
    }));
  }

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
      currentDate: { year: 1991, month: 9, day: 1 },
      housing: housingFor(lang)
    };
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.IAM_WORLDS = root.IAM_WORLDS || {};
  root.IAM_WORLDS.wizarding = {
    id: 'wizarding', builtin: true, type: 'globe', geometry: 'globe', theme: 'wizard', canonId: 'canon-wizarding',
    name: { de: 'Zaubererwelt', en: 'Wizarding World' },
    yearFmt: { de: { neg: 'v. Chr.', pos: '' }, en: { neg: 'BC', pos: '' } },
    plainYears: true, ll, toLonLat, canonTimeline
  };
})();
