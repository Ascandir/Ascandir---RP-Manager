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

  // ------------------------------------------------------------- Schulkarten (eigene Entwürfe; Bilder: tools/schoolmaps.js → worlds/wizarding/maps/*.svg)
  // Raum: R(id, Name, englisch, [[x,y,w,h],…], Farbe, Beschreibung, englisch, Zeichenstil für die Karte)
  const R = (id, name, nameEn, rects, color, desc, descEn, art) => ({ id, name, nameEn, rects, color, desc, descEn, art: art || 'room' });
  const D = (id, name, nameEn, cols, rows, unit, rooms, bg) => ({ id, name, nameEn, cols, rows, unit, rooms, bg: bg || 'void' });
  const C = { stone: '#a9b0bd', hall: '#d6c27a', green: '#9fc9a0', water: '#8fb4d6', wood: '#7f9c6a', red: '#d1a3a3', gold: '#e0c27a', blue: '#9fb8c9', yellow: '#e6d58a', violet: '#c2a9d1', brown: '#c9a77a', dark: '#8a8f99' };
  const plans = [
    { id: 'wz_hs_hogwarts', place: 'wz_hogwarts', name: 'Hogwarts', nameEn: 'Hogwarts',
      desc: 'Eigene, schematische Karte nach den Beschreibungen in den Büchern – keine offizielle Karte. Die Treppen bewegen sich, Räume verstecken sich: Lage und Größen sind Annäherungen. Die oberen Stockwerke sind auf einer Karte zusammengefasst; das Stockwerk steht jeweils in der Beschreibung.',
      descEn: 'Own schematic map based on descriptions in the books – not an official map. Staircases move and rooms hide: positions and sizes are approximations. The upper floors are combined on one map; each room’s description names its floor.',
      decks: [
        D('g', 'Ländereien', 'Grounds', 64, 44, '≈ 25 m', [
          R('castle', 'Schloss', 'Castle', [[20, 4, 23, 15]], C.stone, 'Das Schloss mit seinen Türmen auf einem Felsen über dem See. Haupteingang an der Südseite.', 'The castle and its towers on a cliff above the lake. Main entrance on the south side.', 'castle'),
          R('lake', 'Der Große See', 'The Great Lake', [[8, 26, 36, 16]], C.water, 'Heimat des Riesenkraken und des Wassermenschendorfs; Erstklässler überqueren ihn in Booten.', 'Home of the giant squid and the merpeople; first-years cross it by boat.', 'lake'),
          R('forest', 'Verbotener Wald', 'Forbidden Forest', [[47, 0, 17, 44]], C.wood, 'Für Schüler verboten: Zentauren, Acromantulas, Thestrale und Einhörner.', 'Out of bounds for students: centaurs, acromantulas, thestrals and unicorns.', 'forest'),
          R('hagrid', 'Hagrids Hütte', "Hagrid's Hut", [[42, 21, 3, 3]], C.brown, 'Holzhütte des Wildhüters am Waldrand.', "The gamekeeper's wooden hut at the edge of the forest.", 'hut'),
          R('patch', 'Kürbisbeet', 'Pumpkin Patch', [[42, 24, 4, 2]], C.yellow, 'Riesenkürbisse für das Halloween-Fest.', 'Giant pumpkins for the Halloween feast.', 'patch'),
          R('pitch', 'Quidditch-Feld', 'Quidditch Pitch', [[2, 3, 16, 11]], C.green, 'Spielfeld mit je drei Torringen und Tribünen in den Hausfarben.', 'Pitch with three goal hoops at each end and stands in the house colours.', 'pitch'),
          R('greenh', 'Gewächshäuser', 'Greenhouses', [[26, 21, 10, 3]], C.green, 'Kräuterkunde; Gewächshaus drei für gefährlichere Pflanzen.', 'Herbology; greenhouse three for more dangerous plants.', 'greenhouses'),
          R('willow', 'Peitschende Weide', 'Whomping Willow', [[15, 19, 3, 3]], C.wood, 'Schlägt um sich; darunter führt ein Geheimgang zur Heulenden Hütte in Hogsmeade.', 'Lashes out; beneath it a secret passage leads to the Shrieking Shack in Hogsmeade.', 'willow'),
          R('boat', 'Bootshaus', 'Boathouse', [[21, 23, 4, 2]], C.brown, 'Anlegestelle der Erstklässler-Boote unter dem Felsen.', "Landing for the first-years' boats below the cliff.", 'boathouse'),
          R('gate', 'Tor mit geflügelten Ebern', 'Gates with Winged Boars', [[43, 0, 3, 3]], C.stone, 'Schmiedeeisernes Tor; dahinter der Weg nach Hogsmeade.', 'Wrought-iron gates; beyond them the road to Hogsmeade.', 'gate'),
          R('tomb', 'Weißes Grabmal', 'White Tomb', [[45, 27, 2, 2]], '#eeeeee', 'Grabmal am Seeufer (ab 1997).', 'Tomb on the lakeshore (from 1997).', 'tomb'),
          R('beech', 'Buche am See', 'Beech Tree by the Lake', [[4, 22, 3, 3]], C.wood, 'Beliebter Platz der Schüler im Schatten am Ufer.', 'Popular shady spot for students on the shore.', 'tree')
        ], 'grass'),
        D('d', 'Kerker', 'Dungeons', 64, 44, '≈ 3 m', [
          R('stairs', 'Treppe zur Eingangshalle', 'Stairs to the Entrance Hall', [[21, 4, 4, 5]], C.stone, 'Steintreppe hinauf in die Eingangshalle.', 'Stone stairs up to the Entrance Hall.', 'stairs'),
          R('spine', 'Kerkergang', 'Dungeon Passage', [[21, 9, 4, 30]], C.stone, 'Feuchter Steingang, Fackeln an den Wänden. Es ist kalt hier unten.', 'Damp stone passage lit by torches. It is cold down here.', 'corridor'),
          R('cross', 'Querkorridor', 'Cross Passage', [[25, 22, 22, 3]], C.stone, 'Führt zu den Klassenzimmern und zum Gemeinschaftsraum unter dem See.', 'Leads to the classrooms and the common room beneath the lake.', 'corridor'),
          R('kitchen', 'Küche', 'Kitchens', [[6, 12, 15, 18]], C.hall, 'Direkt unter der Großen Halle, mit fünf langen Tischen wie oben. Hauselfen kochen hier. Zugang durch das Kitzeln einer Birne auf einem Obstgemälde.', 'Directly beneath the Great Hall, with five long tables like the ones above. House-elves cook here. Entered by tickling a pear in a fruit painting.', 'kitchen'),
          R('huff', 'Hufflepuff-Gemeinschaftsraum', 'Hufflepuff Common Room', [[6, 32, 15, 9]], C.yellow, 'Gemütlicher, runder Raum mit niedriger Decke, viele Pflanzen. Zugang über einen Stapel Fässer nahe der Küche.', 'Cosy, round room with a low ceiling and many plants. Entered through a stack of barrels near the kitchens.', 'commonH'),
          R('potions', 'Zaubertränke-Klassenzimmer', 'Potions Classroom', [[25, 10, 13, 10]], C.green, 'Kalter Kellerraum mit Kesseln und Regalen voller Zutaten in Gläsern.', 'Cold cellar room with cauldrons and shelves of ingredients in jars.', 'potions'),
          R('office', 'Büro des Zaubertränkemeisters', "Potions Master's Office", [[38, 10, 6, 6]], C.dark, 'Kleines, dunkles Büro.', 'Small, dark office.', 'office'),
          R('store', 'Zutatenlager', 'Ingredient Store', [[38, 16, 6, 4]], C.brown, 'Vorratsraum mit seltenen Zutaten.', 'Store room with rare ingredients.', 'store'),
          R('slyth', 'Slytherin-Gemeinschaftsraum', 'Slytherin Common Room', [[25, 25, 20, 13]], C.green, 'Langer, niedriger Raum unter dem See; grünliches Licht fällt durch die Fenster ins Wasser. Eingang hinter einer kahlen Steinwand mit Passwort.', 'Long, low room beneath the lake; greenish light through windows into the water. Entrance behind a bare stone wall with a password.', 'commonS'),
          R('chamber', 'Kammer des Schreckens', 'Chamber of Secrets', [[51, 6, 11, 34]], C.dark, 'Tief unter der Schule: lange Halle mit Schlangensäulen und einer riesigen Statue. Zugang über ein Waschbecken im Mädchenklo im 2. Stock.', "Deep beneath the school: a long hall with serpent pillars and a huge statue. Reached through a sink in a girls' bathroom on the second floor.", 'chamber'),
          R('pipe', 'Rohr zur Kammer', 'Pipe to the Chamber', [[54, 1, 5, 4]], C.dark, 'Schleimige Röhre und Tunnel voller Knochen.', 'Slimy pipe and a tunnel full of bones.', 'tunnel')
        ], 'rock'),
        D('e', 'Erdgeschoss', 'Ground Floor', 64, 44, '≈ 3 m', [
          R('hall', 'Große Halle', 'Great Hall', [[5, 12, 15, 20]], C.hall, 'Vier lange Haustische, der Lehrertisch an der Stirnseite; die verzauberte Decke zeigt den Himmel draußen.', 'Four long house tables with the staff table at the end; the enchanted ceiling shows the sky outside.', 'hall'),
          R('side', 'Kammer neben der Halle', 'Chamber off the Hall', [[5, 7, 7, 5]], C.brown, 'Kleiner Raum mit Kamin, erreichbar von der Großen Halle.', 'Small room with a fireplace, reached from the Great Hall.', 'parlour'),
          R('entr', 'Eingangshalle', 'Entrance Hall', [[20, 15, 13, 12]], C.stone, 'Große Halle aus Stein mit den Stundengläsern der vier Häuser.', 'Large stone hall with the hourglasses of the four houses.', 'entrance'),
          R('marble', 'Marmortreppe', 'Marble Staircase', [[24, 9, 6, 6]], C.stone, 'Führt in die oberen Stockwerke.', 'Leads to the upper floors.', 'stairs'),
          R('portal', 'Portal und Freitreppe', 'Front Doors and Steps', [[24, 27, 6, 5]], C.stone, 'Eichentüren hinaus auf die Ländereien.', 'Oak doors out onto the grounds.', 'steps'),
          R('down', 'Treppe zu den Kerkern', 'Stairs to the Dungeons', [[21, 27, 3, 4]], C.dark, 'Führt hinab in die Kerker.', 'Leads down to the dungeons.', 'stairs'),
          R('broom', 'Besenkammer', 'Broom Cupboard', [[33, 24, 3, 3]], C.brown, 'Enger Abstellraum.', 'Cramped store room.', 'store'),
          R('corr', 'Ostkorridor', 'East Corridor', [[33, 15, 4, 8]], C.stone, 'Verbindet die Eingangshalle mit dem Innenhof.', 'Connects the Entrance Hall with the courtyard.', 'corridor'),
          R('court', 'Innenhof', 'Courtyard', [[37, 9, 15, 15]], C.green, 'Hof mit Arkaden und Brunnen.', 'Courtyard with arcades and a fountain.', 'court'),
          R('c11', 'Klassenzimmer 11', 'Classroom Eleven', [[37, 24, 8, 7]], C.wood, 'Für Zentaurenunterricht in einen Wald verzaubert.', 'Enchanted into a forest for centaur lessons.', 'forestroom'),
          R('staff', 'Lehrerzimmer', 'Staff Room', [[45, 24, 7, 7]], C.brown, 'Lange, getäfelte Stube mit alten Sesseln.', 'Long, panelled room with old armchairs.', 'parlour')
        ], 'void'),
        D('u', 'Obere Stockwerke', 'Upper Floors', 64, 44, '≈ 3 m', [
          R('wing', 'Krankenflügel (1. Stock)', 'Hospital Wing (1st floor)', [[3, 3, 15, 10]], '#e6e6e6', 'Reihen von Betten mit Vorhängen; Madam Pomfrey heilt hier fast alles.', 'Rows of curtained beds; Madam Pomfrey heals almost anything here.', 'ward'),
          R('dada', 'Verteidigung gegen die dunklen Künste (1. Stock)', 'Defence Against the Dark Arts (1st floor)', [[20, 3, 13, 9]], C.red, 'Klassenzimmer mit dem Büro der Lehrkraft darüber – die Stelle wechselt jedes Jahr.', "Classroom with the teacher's office above – the post changes every year.", 'classroom'),
          R('lib', 'Bibliothek', 'Library', [[37, 3, 17, 12]], C.brown, 'Lange Regalreihen; die Bibliothekarin wacht streng über die Bücher.', 'Long rows of shelves; the librarian watches over the books sternly.', 'library'),
          R('restr', 'Verbotene Abteilung', 'Restricted Section', [[37, 15, 17, 4]], C.dark, 'Hinter einem Seil; nur mit Erlaubnis einer Lehrkraft.', "Behind a rope; only with a teacher's permission.", 'restricted'),
          R('myrtle', 'Mädchenklo der Maulenden Myrte (2. Stock)', "Moaning Myrtle's Bathroom (2nd floor)", [[3, 16, 9, 8]], C.blue, 'Außer Betrieb, von einem Geist bewohnt. Ein Waschbecken verbirgt den Eingang zur Kammer.', 'Out of order and haunted. One sink hides the entrance to the Chamber.', 'bath'),
          R('trophy', 'Pokalzimmer (3. Stock)', 'Trophy Room (3rd floor)', [[14, 16, 11, 7]], C.gold, 'Vitrinen mit Pokalen, Medaillen und Auszeichnungen.', 'Cabinets of cups, medals and awards.', 'trophy'),
          R('forbid', 'Verbotener Korridor (3. Stock)', 'Forbidden Corridor (3rd floor)', [[3, 27, 22, 4]], C.dark, 'Im Schuljahr 1991/92 gesperrt; hinter einer Tür wacht ein dreiköpfiger Hund über eine Falltür.', 'Out of bounds in 1991/92; behind a door a three-headed dog guards a trapdoor.', 'forbidden'),
          R('charms', 'Zauberkunst', 'Charms', [[3, 33, 13, 8]], C.violet, 'Klassenzimmer mit einem Bücherstapel als Pult für den kleinen Professor.', 'Classroom with a pile of books as a desk for the small professor.', 'classroom'),
          R('moving', 'Bewegliche Treppen', 'Moving Staircases', [[27, 14, 8, 18]], C.stone, 'Treppenhaus über alle Etagen; die Treppen wechseln ihre Richtung, manche Stufen verschwinden.', 'Stairwell spanning every floor; the staircases change direction and some steps vanish.', 'grandstairs'),
          R('transf', 'Verwandlung', 'Transfiguration', [[37, 22, 14, 9]], C.blue, 'Klassenzimmer der Hauslehrerin von Gryffindor.', "Classroom of Gryffindor's head of house.", 'classroom'),
          R('hist', 'Geschichte der Zauberei', 'History of Magic', [[18, 34, 14, 7]], C.brown, 'Unterricht bei einem Geist, der eines Tages einfach weiterunterrichtete.', 'Taught by a ghost who one day simply carried on teaching.', 'classroom'),
          R('gallery', 'Galerie', 'Gallery', [[35, 33, 26, 4]], C.stone, 'Langer Korridor voller lebender Porträts.', 'Long corridor full of living portraits.', 'corridor')
        ], 'void'),
        D('t', 'Türme und 7. Stock', 'Towers and Seventh Floor', 64, 44, '≈ 3 m', [
          R('gryf', 'Gryffindor-Turm', 'Gryffindor Tower', [[2, 2, 14, 14]], C.red, 'Runder Gemeinschaftsraum in Rot und Gold mit Kamin und Sesseln; Wendeltreppen zu den Schlafsälen.', 'Round common room in red and gold with a fireplace and armchairs; spiral stairs to the dormitories.', 'towerG'),
          R('ladyc', 'Korridor der Fetten Dame (7. Stock)', 'Fat Lady Corridor (7th floor)', [[16, 7, 9, 4]], C.stone, 'Das Porträt der Fetten Dame schwingt nur mit dem richtigen Passwort auf.', 'The portrait of the Fat Lady only swings open with the right password.', 'corridor'),
          R('rr', 'Raum der Wünsche (7. Stock)', 'Room of Requirement (7th floor)', [[25, 3, 13, 10]], C.violet, 'Erscheint nur, wer ihn wirklich braucht – dreimal an der Wand gegenüber dem Wandteppich vorbeigehen.', 'Appears only to those in real need – walk past the wall opposite the tapestry three times.', 'rr'),
          R('raven', 'Ravenclaw-Turm', 'Ravenclaw Tower', [[46, 2, 15, 15]], C.blue, 'Luftiger runder Raum in Blau und Bronze mit gewölbter Sternendecke; der Türklopfer stellt ein Rätsel.', 'Airy round room in blue and bronze with a domed starry ceiling; the door knocker asks a riddle.', 'towerR'),
          R('head', 'Schulleiterbüro', "Headmaster's Office", [[2, 22, 13, 13]], C.gold, 'Rundes Turmzimmer voller silberner Instrumente und Porträts früherer Schulleiter; Zugang über eine Wendeltreppe hinter einem Wasserspeier.', 'Round tower room full of silver instruments and portraits of former heads; reached by a spiral staircase behind a gargoyle.', 'towerHead'),
          R('garg', 'Wasserspeier', 'Gargoyle', [[15, 27, 4, 3]], C.stone, 'Springt mit dem Passwort zur Seite.', 'Leaps aside at the password.', 'corridor'),
          R('astro', 'Astronomieturm', 'Astronomy Tower', [[22, 17, 12, 12]], C.violet, 'Höchster Turm; Astronomie um Mitternacht.', 'Tallest tower; astronomy at midnight.', 'towerAstro'),
          R('div', 'Wahrsageturm (Nordturm)', 'Divination (North Tower)', [[37, 21, 11, 11]], C.violet, 'Warmes, nach Parfüm duftendes Zimmer; Einstieg über eine Falltür und eine Silberleiter.', 'Warm, perfumed room; entered through a trapdoor and a silver ladder.', 'towerDiv'),
          R('owl', 'Eulerei (Westturm)', 'Owlery (West Tower)', [[50, 24, 11, 11]], C.brown, 'Runder Steinraum ohne Glasfenster, voller Eulen.', 'Round stone room without glass windows, full of owls.', 'towerOwl')
        ], 'night')
      ] },
    { id: 'wz_hs_beauxbatons', place: 'wz_beauxbatons', name: 'Beauxbatons', nameEn: 'Beauxbatons',
      desc: 'Eigener, schematischer Entwurf: Palast in den Pyrenäen mit Parkanlagen.', descEn: 'Own schematic design: palace in the Pyrenees with formal gardens.',
      decks: [D('p', 'Palast und Gärten', 'Palace and Gardens', 56, 40, '≈ 5 m', [
        R('palace', 'Hauptpalast', 'Main Palace', [[18, 3, 20, 7]], C.stone, 'Schloss im Stil eines französischen Palasts mit hohen Fenstern und Kuppel.', 'French-style palace with tall windows and a dome.', 'palace'),
        R('dining', 'Speisesaal', 'Dining Hall', [[18, 10, 10, 6]], C.hall, 'Festlicher Saal; die Eisskulpturen zu Weihnachten schmelzen nicht.', 'Festive hall; the Christmas ice sculptures never melt.', 'hallSmall'),
        R('class', 'Unterrichtsflügel', 'Classroom Wing', [[28, 10, 10, 6]], C.blue, 'Helle Klassenzimmer.', 'Bright classrooms.', 'classroom'),
        R('dormw', 'Schlafsäle West', 'West Dormitories', [[6, 3, 12, 8]], C.violet, 'Wohnflügel der Schülerinnen und Schüler.', 'Student residence wing.', 'dorm'),
        R('dorme', 'Schlafsäle Ost', 'East Dormitories', [[38, 3, 12, 8]], C.violet, 'Wohnflügel der Schülerinnen und Schüler.', 'Student residence wing.', 'dorm'),
        R('garden', 'Parkanlage', 'Formal Gardens', [[8, 19, 18, 18], [30, 19, 18, 18], [26, 19, 4, 6], [26, 31, 4, 6]], C.green, 'Gezirkelte Beete, Hecken und Kieswege.', 'Neat flower beds, hedges and gravel paths.', 'parterre'),
        R('fount', 'Brunnen', 'Fountain', [[26, 25, 4, 6]], C.water, 'Brunnen im Park, dem heilende Kräfte nachgesagt werden.', 'Fountain in the gardens, said to have healing powers.', 'fountain'),
        R('stable', 'Stallungen der Abraxaner', 'Abraxan Stables', [[48, 26, 7, 9]], C.brown, 'Für die riesigen geflügelten Pferde, die die blaue Kutsche ziehen.', 'For the giant winged horses that pull the blue carriage.', 'stable')
      ], 'garden')] },
    { id: 'wz_hs_durmstrang', place: 'wz_durmstrang', name: 'Durmstrang', nameEn: 'Durmstrang',
      desc: 'Eigener, schematischer Entwurf: Burg mit vier Stockwerken an einem See zwischen Bergen. Die echte Lage ist geheim.', descEn: 'Own schematic design: four-storey castle by a lake among mountains. The real location is secret.',
      decks: [D('c', 'Burg und See', 'Castle and Lake', 56, 40, '≈ 5 m', [
        R('hall', 'Große Halle', 'Great Hall', [[20, 4, 16, 5]], C.hall, 'Die Kamine brennen nur, wenn sie für Magie gebraucht werden.', 'The fires are only lit when needed for magic.', 'hallSmall'),
        R('court', 'Burghof', 'Castle Courtyard', [[20, 9, 16, 8]], C.stone, 'Kalter, gepflasterter Innenhof zwischen den Burgflügeln.', 'Cold paved courtyard between the castle wings.', 'yard'),
        R('westw', 'Westflügel (Unterricht)', 'West Wing (Classes)', [[12, 4, 8, 13]], C.dark, 'Unterrichtsräume – auch für die dunklen Künste.', 'Classrooms – the Dark Arts included.', 'classroom'),
        R('eastw', 'Ostflügel (Schlafräume)', 'East Wing (Dormitories)', [[36, 4, 8, 13]], C.red, 'Schlafräume der Schüler.', 'Student dormitories.', 'dorm'),
        R('lake', 'See', 'Lake', [[6, 22, 44, 15]], C.water, 'Aus dem See taucht das Schulschiff auf.', 'The school ship rises from the lake.', 'lakeCold'),
        R('pier', 'Schiffsanleger', 'Ship Landing', [[25, 18, 6, 4]], C.brown, 'Steg und Anlegestelle des Schiffs.', "Jetty and the ship's landing.", 'pier'),
        R('yard', 'Übungsplatz', 'Training Ground', [[46, 4, 8, 13]], C.green, 'Freifläche zwischen Burg und Bergen, für Duelle und Flugübungen.', 'Open ground between castle and mountains, for duels and flying practice.', 'training')
      ], 'snow')] },
    { id: 'wz_hs_ilvermorny', place: 'wz_ilvermorny', name: 'Ilvermorny', nameEn: 'Ilvermorny',
      desc: 'Eigener, schematischer Entwurf: Schule auf dem Gipfel des Mount Greylock mit vier Häusern.', descEn: 'Own schematic design: school on top of Mount Greylock with four houses.',
      decks: [D('m', 'Hauptgebäude', 'Main Building', 48, 40, '≈ 4 m', [
        R('entr', 'Runde Eingangshalle', 'Circular Entrance Hall', [[17, 13, 14, 14]], C.stone, 'Hier werden neue Schüler auf die vier Häuser verteilt; die Häuser sind in die Balustraden geschnitzt.', 'New students are sorted into the four houses here; the houses are carved into the balustrades.', 'rotunda'),
        R('serp', 'Gehörnte Schlange', 'Horned Serpent', [[3, 3, 13, 9]], '#9fc9bd', 'Haus des Geistes – bevorzugt Gelehrte.', 'House of the mind – favours scholars.', 'houseSerp'),
        R('wampus', 'Wampus', 'Wampus', [[32, 3, 13, 9]], C.brown, 'Haus des Körpers – bevorzugt Kämpfer.', 'House of the body – favours warriors.', 'houseWampus'),
        R('thunder', 'Donnervogel', 'Thunderbird', [[3, 28, 13, 9]], C.red, 'Haus der Seele – bevorzugt Abenteurer.', 'House of the soul – favours adventurers.', 'houseThunder'),
        R('puk', 'Pukwudgie', 'Pukwudgie', [[32, 28, 13, 9]], C.violet, 'Haus des Herzens – bevorzugt Heiler.', 'House of the heart – favours healers.', 'housePuk'),
        R('hall', 'Speisesaal', 'Dining Hall', [[17, 3, 14, 9]], C.hall, 'Gemeinsamer Saal aller Häuser.', 'Shared hall of all houses.', 'hallSmall'),
        R('class', 'Unterrichtsräume', 'Classrooms', [[17, 28, 14, 9]], C.blue, 'Klassenzimmer.', 'Classrooms.', 'classroom'),
        R('corrw', 'Westgang', 'West Passage', [[3, 13, 13, 14]], C.stone, 'Gänge zu den Häusern im Westen.', 'Passages to the western houses.', 'corridor'),
        R('corre', 'Ostgang', 'East Passage', [[32, 13, 13, 14]], C.stone, 'Gänge zu den Häusern im Osten.', 'Passages to the eastern houses.', 'corridor')
      ], 'mountain')] },
    { id: 'wz_hs_castelobruxo', place: 'wz_castelobruxo', name: 'Castelobruxo', nameEn: 'Castelobruxo',
      desc: 'Eigener, schematischer Entwurf: Tempelbau aus goldenem Stein im Regenwald; für Muggel eine Ruine.', descEn: 'Own schematic design: temple-like building of golden stone in the rainforest; a ruin to Muggles.',
      decks: [D('t', 'Tempelanlage', 'Temple Grounds', 56, 40, '≈ 5 m', [
        R('temple', 'Goldener Tempel', 'Golden Temple', [[20, 10, 16, 16]], C.gold, 'Mächtiges, gestuftes Gebäude aus goldenem Stein, Herz der Schule.', 'Massive stepped building of golden stone, the heart of the school.', 'pyramid'),
        R('terr', 'Unterrichtsterrassen', 'Teaching Terraces', [[14, 4, 28, 6]], C.stone, 'Stufen und Plattformen rund um den Tempel.', 'Steps and platforms around the temple.', 'terrace'),
        R('dorm', 'Schlafhäuser', 'Sleeping Houses', [[38, 11, 9, 14]], C.violet, 'Wohnhäuser am Rand des Platzes.', 'Living houses at the edge of the plaza.', 'huts'),
        R('herb', 'Lehrgärten', 'Teaching Gardens', [[9, 11, 9, 14]], C.green, 'Seltene Pflanzen des Regenwalds – Kräuterkunde ist hier besonders stark.', 'Rare rainforest plants – Herbology is a speciality.', 'herbgarden'),
        R('zoo', 'Gehege der Tierwesen', 'Creature Enclosures', [[12, 29, 32, 8]], C.wood, 'Magizoologie im Freien.', 'Magizoology in the open.', 'enclosures'),
        R('forest', 'Regenwald', 'Rainforest', [[0, 0, 7, 40], [49, 0, 7, 40]], '#6f9a5c', 'Dichter Wald; kleine Waldgeister (Caipora) bewachen das Gelände.', 'Dense forest; small forest spirits (Caipora) guard the grounds.', 'jungle')
      ], 'jungleFloor')] },
    { id: 'wz_hs_mahoutokoro', place: 'wz_mahoutokoro', name: 'Mahoutokoro', nameEn: 'Mahoutokoro',
      desc: 'Eigener, schematischer Entwurf: Palast aus Jade auf einer Vulkaninsel.', descEn: 'Own schematic design: palace of jade on a volcanic island.',
      decks: [D('i', 'Palast und Insel', 'Palace and Island', 56, 40, '≈ 5 m', [
        R('palace', 'Jadepalast', 'Jade Palace', [[20, 8, 16, 4], [20, 17, 16, 3], [20, 12, 4, 5], [32, 12, 4, 5]], '#9fc9a6', 'Prächtiger Palast aus Jade mit geschwungenen Dächern.', 'Magnificent palace of jade with curved roofs.', 'jade'),
        R('hall', 'Große Halle', 'Great Hall', [[24, 12, 8, 5]], C.hall, 'Festsaal im Herzen des Palasts.', 'Banquet hall at the heart of the palace.', 'hallSmall'),
        R('pitch', 'Quidditch-Feld am Meer', 'Seaside Quidditch Pitch', [[6, 24, 16, 9]], C.green, 'Gespielt wird auch bei Sturm über dem Meer.', 'Matches are played over the sea, even in storms.', 'pitch'),
        R('cliff', 'Ankunftsklippe', 'Arrival Cliff', [[38, 4, 9, 6]], C.stone, 'Jüngere Schüler werden täglich von riesigen Sturmvögeln heimgebracht.', 'Younger students are flown home daily by giant storm petrels.', 'cliff'),
        R('dorm', 'Schlafsäle', 'Dormitories', [[37, 12, 8, 9]], C.violet, 'Für ältere Schüler, die auf der Insel wohnen.', 'For older students who board on the island.', 'dorm'),
        R('class', 'Unterrichtshallen', 'Teaching Halls', [[10, 10, 9, 10]], C.blue, 'Die Schuluniform wächst mit und verfärbt sich mit dem Können.', 'The robes grow with the wearer and change colour with their skill.', 'classroom'),
        R('crater', 'Vulkankrater', 'Volcanic Crater', [[28, 24, 12, 9]], C.dark, 'Erloschener Krater der Insel.', "The island's dormant crater.", 'crater')
      ], 'sea')] },
    { id: 'wz_hs_uagadou', place: 'wz_uagadou', name: 'Uagadou', nameEn: 'Uagadou',
      desc: 'Eigener, schematischer Entwurf: Schule im Berg des Mondgebirges, die aus dem Nebel aufragt.', descEn: 'Own schematic design: school carved into a mountain of the Mountains of the Moon, rising out of the mist.',
      decks: [D('m', 'Im Berg', 'Inside the Mountain', 56, 40, '≈ 5 m', [
        R('hall', 'Felsenhalle', 'Rock Hall', [[18, 12, 20, 13]], C.stone, 'Riesige Halle, direkt aus dem Berg gehauen.', 'Vast hall carved straight from the mountain.', 'rockhall'),
        R('terr', 'Nebelterrassen', 'Mist Terraces', [[6, 28, 44, 8]], C.blue, 'Terrassen an der Bergflanke über dem Nebel.', 'Terraces on the mountainside above the mist.', 'terraceMist'),
        R('obs', 'Observatorium', 'Observatory', [[21, 2, 14, 8]], C.violet, 'Astronomie und Alchemie gehören zu den Stärken der Schule.', 'Astronomy and alchemy are among the school’s strengths.', 'observatory'),
        R('anim', 'Hof der Verwandlung', 'Transformation Court', [[40, 12, 11, 13]], C.green, 'Übungsort für Animagi und zauberstablose Magie.', 'Practice ground for Animagi and wandless magic.', 'training'),
        R('dorm', 'Schlafkammern', 'Sleeping Chambers', [[5, 12, 11, 13]], C.brown, 'In den Fels gehauene Wohnkammern.', 'Living chambers carved into the rock.', 'cells')
      ], 'rockWarm')] },
    { id: 'wz_hs_koldovstoretz', place: 'wz_koldovstoretz', name: 'Koldovstoretz', nameEn: 'Koldovstoretz',
      desc: 'Freier Entwurf – über diese Schule ist im Kanon fast nichts bekannt. Gut als Ausgangspunkt für eigene Ideen.', descEn: 'Free design – almost nothing about this school is known in canon. A good starting point for your own ideas.',
      decks: [D('m', 'Schulgelände', 'School Grounds', 48, 36, '≈ 5 m', [
        R('main', 'Hauptgebäude', 'Main Building', [[14, 8, 20, 11]], C.brown, 'Platzhalter für ein großes Holzgebäude mit Zwiebeltürmen.', 'Placeholder for a large wooden building with onion domes.', 'wooden'),
        R('field', 'Spielfeld', 'Playing Field', [[8, 23, 32, 9]], C.green, 'Freifläche für Spiele und Flugübungen.', 'Open ground for games and flying practice.', 'fieldSnow'),
        R('forest', 'Taiga', 'Taiga', [[0, 0, 48, 5]], C.wood, 'Endlose Nadelwälder rund um die Schule.', 'Endless coniferous forest around the school.', 'taiga')
      ], 'snow')] }
  ];

  const MAP_DIR = 'worlds/wizarding/maps/';
  function housingFor(lang) {
    const en = lang === 'en';
    return plans.map(h => ({
      id: h.id, name: en ? h.nameEn : h.name, kind: 'school', owners: [], place: h.place, description: en ? h.descEn : h.desc,
      decks: h.decks.map(d => ({ id: h.id + '_' + d.id, name: en ? d.nameEn : d.name, cols: d.cols, rows: d.rows, unit: d.unit, style: 'map', imageOpacity: 1,
        image: { src: MAP_DIR + h.id.replace('wz_hs_', '') + '_' + d.id + '.svg', w: d.cols * 32, h: d.rows * 32 },
        rooms: d.rooms.map(r => ({ id: h.id + '_' + d.id + '_' + r.id, name: en ? r.nameEn : r.name, color: r.color, rects: r.rects.map(q => q.slice()), pin: null,
          description: en ? r.descEn : r.desc, furnishing: '', items: [], notes: '' })) })),
      created: 0, updated: 0
    }));
  }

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
    plainYears: true, ll, toLonLat, canonTimeline, catchments, _plans: plans
  };
})();
