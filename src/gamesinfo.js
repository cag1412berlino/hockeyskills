// Texte für die Seite „Spiele“ (spiele.html): Was passiert im Spiel, und was übt man dabei?
// Name, Kurzhinweis und Dauer kommen aus dem Spiel selbst (src/games/*.js).

/** Untertitel der Bereiche auf der Seite. */
export const AREAS = {
  treffen: 'Zielen, schnell sein und dabei die Kontrolle behalten.',
  fuehren: 'Den Ball eng am Schläger führen – durch Linien, Tore und Gänge.',
  wechsel: 'Vorhand und Rückhand im schnellen Wechsel.',
  stoppen: 'Den Ball genau hinlegen und ruhig halten.',
  tricks: 'Umspielbewegungen nachmachen, die ein Geisterball vormacht.',
  bande: 'Für Felder mit echter Bande: Pässe, Annehmen und Gefühl.',
  zuzweit: 'Zwei Spieler an den langen Seiten spielen sich den Ball zu.',
};

/** Je Spiel: worum es geht (text) und was man dabei übt (skill). */
export const INFO = {
  targets: {
    text: 'Leuchtende Kugeln tauchen überall im Feld auf. Wer sie schnell trifft, bekommt mehr Punkte – und Serien bringen einen Multiplikator.',
    skill: 'Schnelles Dribbeln zum Ziel und Abbremsen',
  },
  cloud: {
    text: 'Eine Kugel will getroffen werden, aber dazwischen wabert eine Gewitterwolke. Wer hineinfährt, verliert Punkte – also außen herum dribbeln.',
    skill: 'Ball um ein Hindernis herumführen',
  },
  dodge: {
    text: 'Sterne einsammeln, während Stachelbälle durchs Feld fliegen. Schild und Zeitlupe helfen, nach drei Treffern ist Schluss.',
    skill: 'Kopf hoch, Lücken sehen, Richtung wechseln',
  },
  chase: {
    text: 'Zwei bis vier Fänger jagen den Ball – jeder auf seine eigene Art. Wer Haken schlägt, entkommt. Drei Leben.',
    skill: 'Haken schlagen und Tempowechsel',
  },
  bricks: {
    text: 'Von oben rücken Klötze herunter, eine Kugel zerschlägt sie. Der Hockeyball ist das Brett: links und rechts führen, damit die Kugel wieder hochspringt.',
    skill: 'Seitliches Führen mit Vorhand und Rückhand',
  },
  line: {
    text: 'Den Ball an einer geschwungenen Linie entlangführen, während Stachelbälle pendeln. Ab „Mittel“ gibt es Stopp-Punkte für Extrapunkte.',
    skill: 'Enge Ballführung in Kurven',
  },
  slalom: {
    text: 'Durch die Tore – und jede Runde ist anders: Zickzack, quer, im Kreis, mit Countdown, mit Dreh- und Wandertoren.',
    skill: 'Richtungswechsel auf engem Raum',
  },
  run: {
    text: 'Die Bahn läuft ohne Pause durchs Feld: Kurven, harte Schnitte und Rückzieher. Wie lange hältst du durch?',
    skill: 'Ausdauer und Ballführung im Tempo',
  },
  wire: {
    text: 'Ein schmaler Gang wie beim heißen Draht. Wer die Wand berührt, muss zurück zum letzten Kontrollpunkt.',
    skill: 'Präzise, ruhige Ballführung',
  },
  eight: {
    text: 'Den Ball in einer Acht um zwei Hütchen führen – und später andersherum.',
    skill: 'Kurven mit Vorhand und Rückhand',
  },
  spotlight: {
    text: 'Ein Lichtkreis wandert durchs Feld. Der Ball muss die ganze Zeit drin bleiben.',
    skill: 'Ball eng halten und Tempo anpassen',
  },
  trace: {
    text: 'Kreis, Dreieck, Stern, Herz: Die Form genau mit dem Ball nachfahren. Gewertet wird, wie genau es war.',
    skill: 'Saubere Linien und Feingefühl',
  },
  malen: {
    text: 'Das ganze Feld ist in Kästchen geteilt. Wo der Ball hinrollt, wird ausgemalt – nach und nach kommt ein Bild zum Vorschein: Einhörner, Drachen, Fantasie-Hockey. Ist alles bunt, steht das fertige Bild kurz da, dann kommt das nächste.',
    skill: 'Ballführen über das ganze Feld, Lücken sehen und gezielt hinsteuern',
  },
  pendulum: {
    text: 'Den Ball zwischen zwei Feldern hin und her ziehen. Im Takt gibt es dreifache Punkte, und die Felder wandern immer wieder.',
    skill: 'Vorhand-Rückhand-Wechsel im Rhythmus',
  },
  taps: {
    text: 'So oft wie möglich über die Linie und zurück. Bei „Breit ziehen!“ geht es ganz weit nach außen.',
    skill: 'Schnelle Zieher, kurz und breit',
  },
  rhythm: {
    text: 'Kugeln laufen auf Bahnen herunter. Der Ball muss genau dann im richtigen Kreis liegen, wenn die Kugel ankommt.',
    skill: 'Timing und schneller Seitenwechsel',
  },
  rain: {
    text: 'Von oben fallen Steine. Unten in der Zone bleiben und ausweichen – mal nur ein Stück, mal ganz weit.',
    skill: 'Kurze und lange Zieher zur Seite',
  },
  doppel: {
    text: 'Zwei Kugeln liegen dicht nebeneinander: abwechselnd treffen, mit kurzen, schnellen Ziehern. Nach der letzten kurzen taucht weit weg eine große Kugel auf – ganz links, ganz rechts oder weit vorn. Dorthin ein langer Zieher, und dort wartet schon das nächste Paar.',
    skill: 'Kurze Vorhand-Rückhand-Zieher, dann explosiv ein langer',
  },
  stop: {
    text: 'Sterne sammeln – aber bei „Stopp!“ muss der Ball sofort still liegen. Wer weiterrollt, verliert ein Leben.',
    skill: 'Ball blitzschnell stoppen',
  },
  spot: {
    text: 'Den Ball genau in die Mitte der Zielscheibe legen und ruhig liegen lassen. Je näher an der Mitte, desto mehr Punkte.',
    skill: 'Genaues Ablegen',
  },
  roll: {
    text: 'Den Ball anschieben und loslassen, sodass er im Ziel ausrollt. Die App sagt, ob es zu kurz oder zu weit war.',
    skill: 'Passgefühl und Dosierung',
  },
  tricks: {
    text: 'Ein Geisterball zeigt eine Umspielbewegung um einen Verteidiger – Seitzieher, V-Zieher, Doppelzieher, Rückzieher und mehr. Nachmachen!',
    skill: 'Umspielen wie im Spiel',
  },
  bandtor: {
    text: 'Von hinter der Passlinie an die Bande spielen, genau ins leuchtende Tor. Ab „Mittel“ wandert es, auf „Schwer“ steht ein Torwart davor.',
    skill: 'Genaue Pässe',
  },
  bandvr: {
    text: 'Aus dem Rückhandfeld an die Bande, im Vorhandfeld annehmen – dann andersherum. Die Felder wechseln ständig.',
    skill: 'Passen und Annehmen auf beiden Seiten',
  },
  banddreieck: {
    text: 'Rückhand an die Bande, mit Vorhand annehmen und mit einem großen Vorhand-Zieher zurück – dann andersherum.',
    skill: 'Passen, Annehmen und Ziehen in einem Ablauf',
  },
  bandzieher: {
    text: 'Vom Start aus erst Vorhand und Rückhand ziehen, dann an die Bande passen, annehmen und zurück zum Start.',
    skill: 'Zieher und Pass kombinieren',
  },
  bandstopp: {
    text: 'Nach dem Abprall erscheint ein Stoppkreis. Den Ball darin ruhig hinlegen.',
    skill: 'Annehmen und Kontrolle',
  },
  bandwinkel: {
    text: 'Wie beim Billard: aus dem Startfeld schräg an die Bande, sodass der Ball im Zielfeld auf der anderen Seite ankommt.',
    skill: 'Winkel einschätzen',
  },
  bandserie: {
    text: 'So viele Pässe an die Bande wie möglich, jeder von hinter der Passlinie. Je schneller, desto mehr Punkte.',
    skill: 'Schnelles Passen und Annehmen',
  },
  banddoppel: {
    text: 'Das Annahmefeld liegt woanders: passen, loslaufen und den Ball dort annehmen – wie ein Doppelpass im Spiel.',
    skill: 'Passen und in den Raum laufen',
  },
  bandfelder: {
    text: 'Die App ruft eine Nummer, und genau dieses Feld an der Bande muss getroffen werden.',
    skill: 'Zuhören und gezielt passen',
  },
  bandhart: {
    text: 'Die App misst jeden Pass in km/h: mal so hart wie möglich, mal mit Gefühl – halb so hart wie der härteste.',
    skill: 'Passhärte dosieren',
  },
  bandduell: {
    text: 'Zu zweit: abwechselnd an die Bande spielen, der andere nimmt in seiner Hälfte an.',
    skill: 'Passen und Annehmen unter Druck',
  },
  pairtor: {
    text: 'Ein Tor wandert in der Mitte hin und her. Jeder Pass zum Partner muss genau hindurch.',
    skill: 'Genaues Zuspiel auf ein bewegtes Ziel',
  },
  pairwaechter: {
    text: 'In der Mitte patrouillieren Wächter. Spielt euch den Ball zu, ohne einen von ihnen zu berühren.',
    skill: 'Lücken sehen und flach passen',
  },
  pairansage: {
    text: 'Robin sagt an, durch welches Tor der nächste Pass muss: Stern, Herz, Kreis oder Dreieck.',
    skill: 'Zuhören, schauen, gezielt passen',
  },
  pairballons: {
    text: 'In der Mitte schweben Ballons. Jeder Pass, der einen trifft, lässt ihn platzen – räumt zusammen alles ab.',
    skill: 'Passen mit Ziel',
  },
  pairmalen: {
    text: 'Jeder Pass malt die Kästchen aus, durch die er rollt. Zusammen malt ihr das ganze Bild frei – bis zum letzten Kästchen.',
    skill: 'Pässe in verschiedene Richtungen',
  },
  pairlande: {
    text: 'Beim Partner leuchtet ein Landefeld. Spielt den Ball genau hinein – und dort annehmen.',
    skill: 'Dosierte Pässe und sauberes Annehmen',
  },
  pairrally: {
    text: 'Wie viele Pässe schafft ihr am Stück? Annehmen und schnell zurückspielen – auch direkt, ohne anzuhalten.',
    skill: 'Schnelles Hin und Her',
  },
  pairkartoffel: {
    text: 'Die Kartoffel ist heiß und die Zündschnur brennt! Spielt den Ball rüber, bevor sie abgebrannt ist.',
    skill: 'Schnell annehmen und abspielen',
  },
};
