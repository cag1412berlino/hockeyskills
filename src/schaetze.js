/**
 * Die Schatzkammer: alle Sammelstücke aus den Schatzkisten, in Serien (Alben) geordnet.
 * Jedes Stück hat eine Seltenheit (1 gewöhnlich … 4 legendär) und ein Bild im Stil der Abzeichen
 * (assets/sammlung/<id>.webp, gezeichnet von tools/sammlung.js).
 * Die Serie „Ausrüstung“ sind die alten Sammelstücke, die man auch anlegen kann
 * (Ballschweif oder Kopfbedeckung des Trainers) – ihre IDs bleiben, damit alte Spielstände passen.
 * Dieses Modul kennt weder Bildschirm noch Speicher.
 */

export const RARITY = [
  null,
  { id: 1, name: 'Gewöhnlich', short: 'gewöhnlich' },
  { id: 2, name: 'Selten', short: 'selten' },
  { id: 3, name: 'Episch', short: 'episch' },
  { id: 4, name: 'Legendär', short: 'legendär' },
];

/** Die Serien in der Reihenfolge der Schatzkammer. */
export const SETS = [
  { id: 'hockey', name: 'Hockey' },
  { id: 'tiere', name: 'Tiere' },
  { id: 'weltraum', name: 'Weltraum' },
  { id: 'ozean', name: 'Ozean' },
  { id: 'ritter', name: 'Ritter' },
  { id: 'dinos', name: 'Dinos' },
  { id: 'zauber', name: 'Zauberwelt' },
  { id: 'fahrzeuge', name: 'Fahrzeuge' },
  { id: 'naschen', name: 'Naschkram' },
  { id: 'wetter', name: 'Wetter' },
  { id: 'musik', name: 'Musik' },
  { id: 'schaetze', name: 'Schätze' },
  { id: 'ausruestung', name: 'Ausrüstung' },
];

// [id, Name, Seltenheit] je Serie (IDs ohne Serie, sie bekommen sie unten davor)
const LIST = {
  hockey: [
    ['schlaeger', 'Hockeyschläger', 1], ['ball', 'Hockeyball', 1], ['pfeife', 'Trillerpfeife', 1], ['huetchen', 'Hütchen', 1],
    ['tor', 'Hockeytor', 1], ['schoner', 'Schienbeinschoner', 1], ['trikot', 'Trikot', 1], ['schuhe', 'Hallenschuhe', 1],
    ['flasche', 'Trinkflasche', 1], ['handschuh', 'Hockeyhandschuh', 1],
    ['tasche', 'Schlägertasche', 2], ['helm', 'Torwarthelm', 2], ['stoppuhr', 'Stoppuhr', 2], ['medaille', 'Medaille', 2],
    ['taktik', 'Taktiktafel', 2], ['binde', 'Kapitänsbinde', 2],
    ['feuerball', 'Feuerball', 3], ['pokal', 'Pokal', 3], ['goldschlaeger', 'Goldener Schläger', 3],
    ['weltpokal', 'Weltmeisterpokal', 4],
  ],
  tiere: [
    ['fuchs', 'Fuchs', 1], ['hase', 'Hase', 1], ['igel', 'Igel', 1], ['maus', 'Maus', 1], ['eichhoernchen', 'Eichhörnchen', 1],
    ['dachs', 'Dachs', 1], ['frosch', 'Frosch', 1], ['schildkroete', 'Schildkröte', 1], ['pinguin', 'Pinguin', 1], ['waschbaer', 'Waschbär', 1],
    ['baer', 'Bär', 2], ['eule', 'Eule', 2], ['wolf', 'Wolf', 2], ['koala', 'Koala', 2], ['panda', 'Panda', 2], ['reh', 'Reh', 2],
    ['loewe', 'Löwe', 3], ['tiger', 'Tiger', 3], ['adler', 'Adler', 3],
    ['schneeleopard', 'Schneeleopard', 4],
  ],
  weltraum: [
    ['mond', 'Mond', 1], ['stern', 'Stern', 1], ['ringplanet', 'Ringplanet', 1], ['komet', 'Komet', 1], ['rakete', 'Rakete', 1],
    ['satellit', 'Satellit', 1], ['sternschnuppe', 'Sternschnuppe', 1], ['asteroid', 'Asteroid', 1], ['teleskop', 'Teleskop', 1], ['erde', 'Erde', 1],
    ['ufo', 'Ufo', 2], ['astronaut', 'Astronaut', 2], ['raumstation', 'Raumstation', 2], ['mondauto', 'Mondauto', 2], ['alien', 'Alien', 2], ['sternbild', 'Sternbild', 2],
    ['galaxie', 'Galaxie', 3], ['schwarzesloch', 'Schwarzes Loch', 3], ['raumschiff', 'Raumschiff', 3],
    ['supernova', 'Supernova', 4],
  ],
  ozean: [
    ['fisch', 'Fisch', 1], ['muschel', 'Muschel', 1], ['seestern', 'Seestern', 1], ['krabbe', 'Krabbe', 1], ['qualle', 'Qualle', 1],
    ['seepferdchen', 'Seepferdchen', 1], ['anker', 'Anker', 1], ['welle', 'Welle', 1], ['perle', 'Perle', 1], ['flaschenpost', 'Flaschenpost', 1],
    ['delfin', 'Delfin', 2], ['rochen', 'Rochen', 2], ['oktopus', 'Oktopus', 2], ['kugelfisch', 'Kugelfisch', 2], ['segelschiff', 'Segelschiff', 2], ['leuchtturm', 'Leuchtturm', 2],
    ['wal', 'Wal', 3], ['hai', 'Hai', 3], ['uboot', 'U-Boot', 3],
    ['dreizack', 'Dreizack des Meeres', 4],
  ],
  ritter: [
    ['schwert', 'Schwert', 1], ['schild', 'Ritterschild', 1], ['helm', 'Ritterhelm', 1], ['bogen', 'Pfeil und Bogen', 1], ['fahne', 'Burgfahne', 1],
    ['turm', 'Burgturm', 1], ['kelch', 'Kelch', 1], ['horn', 'Signalhorn', 1], ['laterne', 'Laterne', 1], ['hufeisen', 'Hufeisen', 1],
    ['burg', 'Burg', 2], ['pferd', 'Ritterpferd', 2], ['katapult', 'Katapult', 2], ['ruestung', 'Rüstung', 2], ['krone', 'Krone', 2], ['drachenei', 'Drachenei', 2],
    ['drache', 'Drache', 3], ['greif', 'Greif', 3], ['thron', 'Thron', 3],
    ['golddrache', 'Goldener Drache', 4],
  ],
  dinos: [
    ['ei', 'Dino-Ei', 1], ['spur', 'Dino-Fußspur', 1], ['knochen', 'Knochen', 1], ['ammonit', 'Ammonit', 1], ['vulkan', 'Vulkan', 1],
    ['baby', 'Dino-Baby', 1], ['zahn', 'Dino-Zahn', 1], ['farn', 'Urzeit-Farn', 1], ['meteor', 'Meteor', 1], ['libelle', 'Urzeit-Libelle', 1],
    ['langhals', 'Langhals', 2], ['stego', 'Stegosaurus', 2], ['triceratops', 'Triceratops', 2], ['ankylo', 'Ankylosaurus', 2], ['raptor', 'Raptor', 2], ['flugsaurier', 'Flugsaurier', 2],
    ['trex', 'T-Rex', 3], ['spino', 'Spinosaurus', 3], ['skelett', 'Dino-Skelett', 3],
    ['urzeitkoenig', 'Urzeit-König', 4],
  ],
  zauber: [
    ['stab', 'Zauberstab', 1], ['hut', 'Zauberhut', 1], ['trank', 'Zaubertrank', 1], ['kugel', 'Kristallkugel', 1], ['buch', 'Zauberbuch', 1],
    ['besen', 'Hexenbesen', 1], ['kessel', 'Zauberkessel', 1], ['amulett', 'Amulett', 1], ['rolle', 'Schriftrolle', 1], ['kerze', 'Zauberkerze', 1],
    ['rabe', 'Zauberrabe', 2], ['teppich', 'Fliegender Teppich', 2], ['einhorn', 'Einhorn', 2], ['spiegel', 'Zauberspiegel', 2], ['kristall', 'Kristall', 2], ['fee', 'Fee', 2],
    ['phoenix', 'Phönix', 3], ['magier', 'Magier', 3], ['portal', 'Zauberportal', 3],
    ['mondeinhorn', 'Mond-Einhorn', 4],
  ],
  fahrzeuge: [
    ['auto', 'Auto', 1], ['bus', 'Bus', 1], ['fahrrad', 'Fahrrad', 1], ['roller', 'Roller', 1], ['zug', 'Zug', 1],
    ['traktor', 'Traktor', 1], ['boot', 'Motorboot', 1], ['flugzeug', 'Flugzeug', 1], ['hubschrauber', 'Hubschrauber', 1], ['ballon', 'Heißluftballon', 1],
    ['rennwagen', 'Rennwagen', 2], ['feuerwehr', 'Feuerwehrauto', 2], ['monstertruck', 'Monstertruck', 2], ['dampflok', 'Dampflok', 2], ['motorrad', 'Motorrad', 2], ['bagger', 'Bagger', 2],
    ['jet', 'Düsenjet', 3], ['zeppelin', 'Zeppelin', 3], ['rennboot', 'Rennboot', 3],
    ['raketenauto', 'Raketenauto', 4],
  ],
  naschen: [
    ['donut', 'Donut', 1], ['eis', 'Eistüte', 1], ['keks', 'Keks', 1], ['lolli', 'Lolli', 1], ['bonbon', 'Bonbon', 1],
    ['muffin', 'Muffin', 1], ['brezel', 'Brezel', 1], ['popcorn', 'Popcorn', 1], ['schokolade', 'Schokolade', 1], ['waffel', 'Waffel', 1],
    ['torte', 'Torte', 2], ['pfannkuchen', 'Pfannkuchen-Turm', 2], ['pizza', 'Pizza', 2], ['zuckerwatte', 'Zuckerwatte', 2], ['shake', 'Milchshake', 2], ['eisbecher', 'Eisbecher', 2],
    ['lebkuchenhaus', 'Lebkuchenhaus', 3], ['schokobrunnen', 'Schokobrunnen', 3], ['rieseneis', 'Riesen-Eis', 3],
    ['golddonut', 'Goldener Donut', 4],
  ],
  wetter: [
    ['wolke', 'Wolke', 1], ['tropfen', 'Regentropfen', 1], ['flocke', 'Schneeflocke', 1], ['schirm', 'Regenschirm', 1], ['blitz', 'Blitz', 1],
    ['wind', 'Wind', 1], ['regenbogen', 'Regenbogen', 1], ['sonne', 'Sonne', 1], ['schneemann', 'Schneemann', 1], ['thermometer', 'Thermometer', 1],
    ['gewitter', 'Gewitterwolke', 2], ['tornado', 'Tornado', 2], ['polarlicht', 'Polarlicht', 2], ['eiskristall', 'Eiskristall', 2], ['sternennacht', 'Sternennacht', 2], ['windrad', 'Windrad', 2],
    ['regenbogenbruecke', 'Regenbogen-Brücke', 3], ['eisberg', 'Eisberg', 3], ['finsternis', 'Sonnenfinsternis', 3],
    ['polarstern', 'Polarstern', 4],
  ],
  musik: [
    ['note', 'Musiknote', 1], ['trommel', 'Trommel', 1], ['gitarre', 'Gitarre', 1], ['trompete', 'Trompete', 1], ['mikrofon', 'Mikrofon', 1],
    ['kopfhoerer', 'Kopfhörer', 1], ['rassel', 'Rassel', 1], ['xylophon', 'Xylophon', 1], ['floete', 'Flöte', 1], ['glocke', 'Glocke', 1],
    ['klavier', 'Klavier', 2], ['schlagzeug', 'Schlagzeug', 2], ['egitarre', 'E-Gitarre', 2], ['geige', 'Geige', 2], ['saxophon', 'Saxophon', 2], ['lautsprecher', 'Lautsprecher', 2],
    ['diskokugel', 'Diskokugel', 3], ['harfe', 'Harfe', 3], ['djpult', 'DJ-Pult', 3],
    ['goldplatte', 'Goldene Schallplatte', 4],
  ],
  schaetze: [
    ['muenze', 'Goldmünze', 1], ['saphir', 'Saphir', 1], ['schluessel', 'Schatzschlüssel', 1], ['ring', 'Ring', 1], ['kompass', 'Kompass', 1],
    ['karte', 'Schatzkarte', 1], ['sanduhr', 'Sanduhr', 1], ['barren', 'Goldbarren', 1], ['beutel', 'Münzbeutel', 1], ['fernrohr', 'Fernrohr', 1],
    ['diamant', 'Diamant', 2], ['zepter', 'Zepter', 2], ['truhe', 'Schatztruhe', 2], ['juwelenei', 'Juwelen-Ei', 2], ['kette', 'Perlenkette', 2], ['amethyst', 'Amethyst', 2],
    ['piratenschiff', 'Piratenschiff', 3], ['maske', 'Goldene Maske', 3], ['hort', 'Drachenhort', 3],
    ['kronjuwelen', 'Kronjuwelen', 4],
  ],
};

/** Die alten Sammelstücke: kind 'trail' = Ballschweif, 'hat' = Kopfbedeckung des Trainers. */
const GEAR = [
  { id: 'trail_rainbow', kind: 'trail', name: 'Regenbogen-Schweif', rarity: 2 },
  { id: 'hat_cap', kind: 'hat', name: 'Kappe', rarity: 1 },
  { id: 'trail_fire', kind: 'trail', name: 'Feuer-Schweif', rarity: 2 },
  { id: 'hat_beanie', kind: 'hat', name: 'Bommelmütze', rarity: 1 },
  { id: 'trail_ice', kind: 'trail', name: 'Eis-Schweif', rarity: 2 },
  { id: 'hat_party', kind: 'hat', name: 'Partyhut', rarity: 1 },
  { id: 'trail_stars', kind: 'trail', name: 'Sternen-Schweif', rarity: 3 },
  { id: 'hat_wizard', kind: 'hat', name: 'Zauberhut', rarity: 3 },
  { id: 'trail_gold', kind: 'trail', name: 'Gold-Schweif', rarity: 3 },
  { id: 'hat_tophat', kind: 'hat', name: 'Zylinder', rarity: 2 },
];

/** Alle Sammelstücke: { id, set, name, rarity, kind? } */
export const TREASURES = [
  ...Object.entries(LIST).flatMap(([set, list]) => list.map(([id, name, rarity]) => ({ id: `${set}_${id}`, set, name, rarity }))),
  ...GEAR.map((g) => ({ ...g, set: 'ausruestung' })),
];

export const TREASURE_BY_ID = Object.fromEntries(TREASURES.map((t) => [t.id, t]));

/** Die Stücke einer Serie, gewöhnliche zuerst. */
export const setItems = (set) => TREASURES.filter((t) => t.set === set);

/** Die Serie eines Stücks. */
export const setOf = (item) => SETS.find((s) => s.id === item.set);
