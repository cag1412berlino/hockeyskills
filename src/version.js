// Wird bei jeder Veröffentlichung hochgezählt und unten auf der Startseite angezeigt, mit Uhrzeit
// und einer kleinen Liste der letzten Änderungen. So lässt sich prüfen, ob der Browser wirklich die
// neueste Fassung geladen hat. Bei jeder neuen Version oben einen Eintrag ergänzen (Zeit: Berlin).
export const CHANGELOG = [
  { v: 202, time: '2026-12-03 08:19', text: 'Keine Ja/Nein-Frage mehr: Wir speichern nur Punktestände (Punkte, Sterne, Abzeichen) unter einem Code – nie Name, Alter oder Rückennummer. Jeder Spieler bekommt automatisch einen Code; die anonyme Statistik läuft immer.', en: 'No more yes/no question: we only store scores (points, stars, badges) under a code – never name, age or shirt number. Every player gets a code automatically; the anonymous statistics always run.' },
  { v: 201, time: '2026-12-03 08:15', text: 'Startseite: Live-Zähler, was heute und bisher insgesamt gespielt wurde (vom Vereinsserver, anonym). Neuer Abschnitt „Deine Daten – deine Wahl“: Name und Alter bleiben am Rechner, auf dem Server nur ein Code, alles jederzeit änderbar.', en: 'Welcome page: live counter of what was played today and in total (from the club server, anonymous). New section “Your data – your choice”: name and age stay on the computer, only a code on the server, everything can be changed any time.' },
  { v: 200, time: '2026-12-03 08:11', text: 'Eigener Vereinsserver mit MySQL statt Google Analytics: Statistik aller Spieler (statistik.html); beim Start wählbar „auf dem Server sichern“ – mit 6-stelligem Code zum Zurückholen, ohne Namen', en: 'Own club server instead of Google Analytics: statistics of all players; optionally save progress on the server with a 6-character code, without names' },
  { v: 199, time: '2026-12-03 07:52', text: 'Robin spricht jetzt auch Englisch: eigene englische Stimme, Aufnahmen werden automatisch erstellt', en: 'Coach Robin now speaks English too' },
  { v: 198, time: '2026-12-03 07:51', text: 'Sprachumschalter DE | EN oben auf der Startseite und in der Einrichtung', en: 'Language switch DE | EN at the top of the home page and setup' },
  { v: 197, time: '2026-12-03 00:10', text: 'Englische Version: schaltet automatisch nach der Browsersprache um (nicht Deutsch = Englisch; zum Testen ?lang=en oder ?lang=de). Auf Englisch ist Robin stumm, bis es englische Aufnahmen gibt.', en: 'English version: switches automatically by browser language. Coach Robin stays silent in English for now.' },
  { v: 196, time: '2026-12-02 23:52', text: 'Über Bande: zwei neue Übungen. „Bande-Dreieck“: Rückhand an die Bande, Vorhand annehmen, großer Vorhand-Zieher hinter der Linie zurück – nach zwei Dreiecken andersherum. „Zieher & Bande“: hinter der Linie Vorhand und Rückhand im Wechsel ziehen (V und R), dann an die Bande und annehmen.' },
  { v: 195, time: '2026-12-02 22:17', text: 'Keine Spielankündigung, wenn ein Abzeichen kommt' },
  { v: 194, time: '2026-12-02 22:14', text: 'Übungsmodus: Abzeichen und Explosion zum Ausprobieren – werden nicht gespeichert und verschwinden beim Verlassen' },
  { v: 193, time: '2026-12-02 20:06', text: 'Mehr Leben auf allen Seiten: Knöpfe federn herein, Bestenliste, Karriere-Weg, Sammlung mit Tagesaufgaben-Balken und Schatzkiste, Robin bei Training und Duell' },
  { v: 192, time: '2026-12-02 19:37', text: 'Abzeichen kommen wieder (Fehler behoben) und explodieren groß; 44 neue, leichte Abzeichen, auch je Übung für den ersten Stern; Wochenpunkte = Profilpunkte; Tagesaufgaben klarer; Statistik animiert' },
  { v: 191, time: '2026-12-02 16:48', text: 'Robins Stimme: wird beim ersten Tippen freigeschaltet; sperrt der Browser den Ton, erscheint „Ton an“ und die Ansage kommt nach' },
  { v: 190, time: '2026-12-02 12:49', text: 'Ruhebild ohne Tabellenstand: nur Vereinslogo und das nächste Hallenspiel' },
  { v: 189, time: '2026-12-02 12:48', text: 'Ruhebild zeigt das nächste Hallenspiel aus dem Spielplan statt des alten April-Termins; nicht mehr direkt nach Robins Vorstellung' },
  { v: 188, time: '2026-12-02 12:45', text: 'Nutzungsstatistik: Übungen kommen jetzt direkt in Google Analytics an (nur mit Zustimmung)' },
  { v: 187, time: '2026-12-02 12:19', text: 'Schnellstart auf der Startseite: gleich ohne Kamera und Beamer ausprobieren' },
  { v: 186, time: '2026-12-02 12:15', text: 'Beim ersten Besuch nach dem Namen fragen, Einladung zum Ausprobieren; Navigation auf der Startseite' },
  { v: 185, time: '2026-12-02 11:46', text: 'Name: TC Blau-Weiss Hockey Akademie' },
  { v: 184, time: '2026-12-02 11:42', text: 'Eigene Domain hockeyakademie.com über GitHub Pages' },
  { v: 183, time: '2026-12-02 11:22', text: 'Code aufgeräumt; Bilder, Figuren und Intro-Video in der Anleitung beschrieben' },
  { v: 182, time: '2026-12-02 10:52', text: 'Einheitliches Design: neue Kugeln, Sterne und Zielscheiben überall, auch statt Schmetterlingen & Co.' },
  { v: 181, time: '2026-12-02 10:45', text: 'Gezeichnete Spielfiguren in allen Spielen: Monster, Kugeln, Sterne, Klötze, Hindernisse, Tore, Hütchen, Wolke, Torwart' },
  { v: 180, time: '2026-12-02 10:39', text: 'Neues Abzeichen: große Freischalt-Show mit Fanfare; Sprechblase über Robins Kopf; 39 Spielfiguren gezeichnet' },
  { v: 179, time: '2026-12-02 10:24', text: 'Einstellungen: Robins Vorstellung nochmal zeigen' },
  { v: 178, time: '2026-12-02 10:21', text: 'Robin steht bei der Vorstellung in der Mitte' },
  { v: 177, time: '2026-12-02 10:13', text: 'Neuer Name überall: TC Blau-Weiss Hockey Academy' },
  { v: 176, time: '2026-12-02 09:37', text: 'Robins Vorstellung als Video (freigestellt, 0,8 MB statt 21 MB)' },
  { v: 175, time: '2026-12-02 09:35', text: '47 neue Abzeichen-Bilder im Comic-Stil (Emaille-Nadel, Blau/Silber/Gold)' },
  { v: 174, time: '2026-12-02 09:18', text: 'Symbol der Übung „Wolke“ weiß statt schwarz' },
  { v: 173, time: '2026-12-02 09:15', text: 'Ab und zu der Hinweis: Der Förderverein freut sich über eine Spende' },
  { v: 172, time: '2026-12-02 09:13', text: 'Erklärung vor einer Übung nur, wenn sie neu ist oder ein paar Tage nicht gespielt wurde' },
  { v: 171, time: '2026-12-02 09:10', text: 'Statt immer „So geht’s“: 18 wechselnde Einleitungen vor der Erklärung' },
  { v: 170, time: '2026-12-02 08:54', text: 'Spielfeld: Format und „Wo steht das Kind?“ als Bilder zum Antippen' },
  { v: 169, time: '2026-12-02 08:51', text: 'Nach einem Update lädt die Seite veraltete Dateien automatisch frisch nach' },
  { v: 168, time: '2026-12-02 08:49', text: 'Einrichtung: Feldbreite (lange Seite) mit Grafik, Bande als drei Bilder, deutlich weniger Text' },
  { v: 167, time: '2026-12-02 08:42', text: 'Nach dem Kalibrieren wird die Verzögerung automatisch gemessen und der Vorhalt eingestellt' },
  { v: 166, time: '2026-12-02 08:40', text: 'Einrichtung führt Schritt für Schritt; was ohne Kamera nicht geht, ist gesperrt und erklärt' },
  { v: 165, time: '2026-12-02 08:31', text: 'Code aufgeräumt; alte, nicht mehr gebrauchte Sprachaufnahmen entfernt' },
  { v: 164, time: '2026-12-02 08:18', text: 'Vorstellung geht weiter: „Nimm den Ball und leg ihn auf eine Übung …“' },
  { v: 163, time: '2026-12-02 08:15', text: 'Robin als Sportdirektor; bei der Vorstellung steht er groß im Bild' },
  { v: 162, time: '2026-12-02 08:13', text: 'Beim ersten Mal stellt sich Trainer Robin vor' },
  { v: 161, time: '2026-12-02 08:11', text: 'Trainer mit natürlicher Hautfarbe; Menü und Spielerwahl grüner, bei schwieriger Ballerkennung automatisch blasser' },
  { v: 160, time: '2026-12-01 22:41', text: 'Spielankündigung: kurze Ansage davor, Karte „Heimspiel“ fliegt mit Konfetti ins Bild' },
  { v: 159, time: '2026-12-01 22:36', text: 'Einladungen zu Heimspielen: „bei uns in der Halle“' },
  { v: 158, time: '2026-12-01 22:35', text: 'Spielplan Hallensaison eingetragen; Leitspruch nur noch nach jeder zehnten Übung' },
  { v: 157, time: '2026-12-01 22:09', text: 'Einladungen zu den Spielen der ersten Herren und Damen (data/spiele.csv); Leitspruch „Von Anfang bis Ende: Legende!“' },
  { v: 156, time: '2026-12-01 22:07', text: 'Ziellinie rechnet exakt wie das Spiel; Platzlinien maßstabsgetreu (Schusskreis aus zwei Viertelkreisen)' },
  { v: 155, time: '2026-12-01 21:57', text: 'Klötze: ruhige Ziellinie, Klötze mit Gesichtern, gestreiftes Brett, Kugel mit Lächeln' },
  { v: 154, time: '2026-12-01 21:50', text: 'Spielfeld wie ein Hockeyplatz (zarte Linien, Schusskreise), Logo klein in der Mitte; Fankurve wieder entfernt' },
  { v: 153, time: '2026-12-01 21:44', text: 'Fankurve: kleine Blau-Weiss-Fans am Feldrand jubeln bei Treffern und machen „Oh!“ bei Fehlern' },
  { v: 152, time: '2026-12-01 21:25', text: 'Anonyme Nutzungsstatistik (Google Tag Manager), nur nach Zustimmung' },
  { v: 151, time: '2026-12-01 21:22', text: 'Monster liebevoller: Kulleraugen, Bäckchen, frecher Grinser statt bösem Blick' },
  { v: 150, time: '2026-12-01 21:05', text: 'Neue deutsche Stimme; Abzeichen, Aufgaben und Ziele vertont; mehr Anfeuern mit Blau-Weiss' },
  { v: 149, time: '2026-12-01 18:50', text: 'Versionsanzeige mit Uhrzeit und dieser Liste der Änderungen' },
  { v: 148, time: '2026-12-01 18:47', text: 'Ballkontakte werden gezählt: im Ergebnis und in der Statistik' },
  { v: 147, time: '2026-12-01 18:40', text: 'Klötze auf Leicht: bleibt langsam, Linie zeigt, wo die Kugel landet' },
  { v: 146, time: '2026-12-01 17:47', text: 'Klötze: langsamer, leichter Start' },
  { v: 145, time: '2026-12-01 15:02', text: 'Rückennummer und Trikot (blau oder weiss) für jeden Spieler' },
  { v: 144, time: '2026-12-01 14:46', text: 'Stimme nur aus Aufnahmen, ohne Namen und Zahlen; 100 Anfeuer-Sprüche' },
  { v: 143, time: '2026-12-01 14:16', text: 'Bild-Anleitung: neue Bilder für Schritt 8 und 9' },
];

export const VERSION = CHANGELOG[0].v;

/** Zeit einer Version zum Anzeigen: "01.12.2026, 18:50 Uhr". */
export function versionTime(entry = CHANGELOG[0]) {
  const [d, t] = entry.time.split(' ');
  const [y, m, day] = d.split('-');
  return `${day}.${m}.${y}, ${t} Uhr`;
}
