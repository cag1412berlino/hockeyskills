// Warnungen und Schritt-für-Schritt-Hilfen: falscher Browser, zu dunkles oder zu helles Kamerabild,
// zu wenige Kamerabilder pro Sekunde, Weichzeichner des Betriebssystems. Je nach Rechner (Mac oder
// Windows) und Kamera (Logitech oder andere) gibt es die passenden Handgriffe.
// Reine Funktionen ohne DOM, damit sie sich testen lassen.

/**
 * Welcher Browser? { chrome, chromium, name, ios }.
 * chrome = Google Chrome am Rechner (dafür ist die App gebaut und getestet).
 * chromium = gleiche Technik wie Chrome (Edge, Opera, Brave …) – läuft meist, aber nicht getestet.
 * Auf iPad und iPhone stecken in allen Browsern Safari-Technik, auch in „Chrome“.
 */
export function browserInfo(ua = '', brands = null) {
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && /Mobile\//.test(ua));
  const names = (brands || []).map((b) => b.brand || '');
  const has = (re) => names.some((n) => re.test(n));
  let name = 'ein anderer Browser';
  if (/Firefox|FxiOS/.test(ua)) name = 'Firefox';
  else if (/Edg\//.test(ua) || has(/Edge/)) name = 'Microsoft Edge';
  else if (/OPR\/|Opera/.test(ua) || has(/Opera/)) name = 'Opera';
  else if (has(/Brave/)) name = 'Brave';
  else if (/CriOS/.test(ua)) name = 'Chrome auf iPad/iPhone';
  else if (/Chrome\//.test(ua) || has(/Google Chrome|Chromium/)) name = 'Chrome';
  else if (/Safari\//.test(ua)) name = 'Safari';
  const chromium = !ios && name !== 'Firefox' && name !== 'Safari' && (/Chrome\//.test(ua) || has(/Chromium/));
  const chrome = chromium && name === 'Chrome';
  return { chrome, chromium, name, ios };
}

/** Text der Browser-Warnung (oder null in Chrome). „%s“ im Text steht für den Namen des Browsers. */
export function browserWarning(info) {
  if (info.chrome) return null;
  if (info.ios) return 'Achtung: Auf iPad und iPhone läuft die App nur eingeschränkt – Kamera und Beamer werden nicht zuverlässig unterstützt. Bitte einen Laptop mit Google Chrome nehmen.';
  if (info.chromium) return 'Achtung: Du benutzt %s. Die App ist für Google Chrome gebaut und nur dort getestet. Meist läuft sie auch hier – wenn Kamera, Ton oder Ballerkennung Probleme machen, bitte Chrome nehmen.';
  return 'Achtung: Du benutzt %s. Die App funktioniert nur in Google Chrome richtig – Kamera, Ballerkennung und Ton können hier fehlen oder hängen. Bitte die Seite in Chrome öffnen.';
}

/** Läuft das auf einem Mac (Rechner, nicht iPad)? */
export function isMac(ua = '', platform = '') {
  return (/Mac/.test(platform) || /Macintosh|Mac OS X/.test(ua)) && !/Mobile\//.test(ua);
}

/** Ist das eine Logitech-Kamera? (Name des Geräts, z. B. „HD Pro Webcam C920“ oder „Logitech BRIO“) */
export function isLogitech(label = '') {
  return /logi|c9[0-9]{2}|c27[0-9]|c31[0-9]|c5[0-9]{2}|brio|streamcam|mx brio/i.test(label);
}

/** Helligkeit eines Kamerabilds: { mean 0..255, dark Anteil fast schwarz, clipped Anteil fast weiß }. */
export function brightness(data, step = 4) {
  let sum = 0, n = 0, dark = 0, clipped = 0;
  for (let i = 0; i < data.length; i += 4 * step) {
    const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sum += y; n++;
    if (y < 18) dark++;
    if (y > 248) clipped++;
  }
  return n ? { mean: sum / n, dark: dark / n, clipped: clipped / n } : { mean: 0, dark: 0, clipped: 0 };
}

/**
 * Was stimmt mit dem Kamerabild nicht? Liefert eine Liste von Hinweisen
 * { id, title, text, steps: [[Kurz, Beschreibung], …] }, die wichtigsten zuerst. Leer = alles gut.
 * cam: { fps, asked, light: brightness(), blurred, sharpMode, mac, windows, logi }
 */
export function cameraAdvice(cam) {
  const out = [];
  const { mac, logi } = cam;
  const logiSteps = (what) => [
    ['Logi Options+ öffnen', 'Das Programm „Logi Options+“ (oder „Logi Tune“) starten – falls nicht da: kostenlos auf logitech.com laden. Kamera anklicken, dann „Einstellungen ändern“.'],
    ...what,
    ['Zurück zur App', 'Logi Options+ schließen. Die Werte unter dem Kamerabild prüfen und einmal auf den Ball klicken.'],
  ];
  const macEffects = ['Videoeffekte am Mac', 'Oben rechts in der Menüleiste auf das grüne Kamerasymbol klicken (oder Kontrollzentrum → Videoeffekte) und „Porträt“, „Studiolicht“ und „Reaktionen“ ausschalten.'];

  if (cam.blurred) {
    out.push({
      id: 'blur', title: 'Kamerabild ist weichgezeichnet',
      text: 'Das Betriebssystem zeichnet das Kamerabild weich (Videoeffekt „Porträt“ bzw. Hintergrundunschärfe). Ohne Person im Bild wird alles unscharf – der Ball wird schlecht erkannt.',
      steps: mac ? [macEffects, ['Ball neu lernen', 'Danach einmal im Kamerabild auf den Ball klicken.']]
        : [['Windows-Einstellungen', 'Start → Einstellungen → Bluetooth und Geräte → Kameras → Kamera wählen → „Hintergrundeffekte“ bzw. „Hintergrundunschärfe“ ausschalten.'], ['Ball neu lernen', 'Danach einmal im Kamerabild auf den Ball klicken.']],
    });
  }

  const light = cam.light;
  const dark = light && light.mean < 45;
  const bright = light && (light.clipped > 0.25 || light.mean > 215);
  const slow = cam.fps > 0 && cam.fps < 25;

  if (dark) {
    out.push({
      id: 'dark', title: 'Kamerabild zu dunkel',
      text: 'Die Kamera sieht sehr wenig Licht. Dann belichtet sie jedes Bild länger – das macht sie langsam, und der Ball verschmiert.',
      steps: [
        ['Beamer heller', 'Am Beamer die Helligkeit ganz hoch, Eco- bzw. Energiesparmodus aus.'],
        ['Etwas Licht an', 'Ein wenig Raumlicht hilft der Kamera – aber kein helles Licht direkt aufs Feld.'],
        ...(logi ? logiSteps([['Belichtung', 'Reiter BELICHTUNG: Automatik aus und den Regler etwas heller stellen, bis das Feld gut zu sehen ist.']]) : []),
        ...(mac && !logi ? [macEffects] : []),
      ],
    });
  } else if (bright) {
    out.push({
      id: 'bright', title: 'Kamerabild zu hell',
      text: 'Große Teile des Kamerabilds sind reines Weiß. Dort kann die App keine Farben unterscheiden – auch nicht den Ball.',
      steps: [
        ['Licht aus', 'Sonne oder Deckenlicht vom Feld fernhalten, Raum etwas abdunkeln.'],
        ['Projektion abdunkeln', 'Einrichten → Ball → „Projektion abdunkeln“ etwas hochschieben.'],
        ...(logi ? logiSteps([['Belichtung', 'Reiter BELICHTUNG: Automatik aus und den Regler dunkler stellen, bis das Weiß auf dem Boden nicht mehr „ausfrisst“.'], ['HDR / RightLight aus', 'Low-Light-Kompensation (RightLight) und HDR ausschalten.']]) : []),
        ...(mac && !logi ? [macEffects] : []),
      ],
    });
  }

  if (slow) {
    const asked = cam.asked >= 25 ? ` statt ${cam.asked}` : '';
    const steps = [];
    if (logi) {
      steps.push(...logiSteps([
        ['RightLight und HDR aus', 'Low-Light-Kompensation (RightLight) und HDR ausschalten – sie halbieren die Bilder pro Sekunde, sobald es etwas dunkler ist.'],
        ['Belichtung von Hand', 'Reiter BELICHTUNG: Automatik aus, Belichtung etwas kürzer (weiter links) stellen.'],
        ['Autofokus aus', 'Reiter FOKUS: Voreinstellung „Manuell“, Autofokus aus und den Ball scharf stellen.'],
      ]));
    } else {
      steps.push(['Kamera-Software', 'Hat die Kamera ein eigenes Programm, dort Belichtungsautomatik, Low-Light- bzw. Nachtmodus und HDR ausschalten.']);
    }
    if (mac) steps.push(macEffects);
    if (cam.sharpMode) steps.push(['Modus „Schnell“', 'Einrichten → Kamera → Modus „Schnell (60 Bilder/s)“ wählen.']);
    steps.push(['USB direkt', 'Die Kamera direkt an den Laptop stecken (USB 3, blauer Stecker oder USB-C), nicht über einen Hub oder eine Monitor-Buchse.']);
    steps.push(['Laptop am Strom', 'Netzteil anstecken und andere Programme schließen.']);
    out.push({
      id: 'slow', title: `Kamera zu langsam: ${cam.fps}${asked} Bilder pro Sekunde`,
      text: 'Für flüssiges Spielen braucht die App mindestens 25 Bilder pro Sekunde. Fast immer liegt es an der Belichtungs-Automatik der Kamera, nicht am Rechner.',
      steps,
    });
  }

  // Logitech am Mac, alles in Ordnung: einmal daran erinnern, die Kamera richtig einzustellen
  if (!out.length && logi && cam.fps >= 25 && cam.reminder) {
    out.push({
      id: 'logi', title: 'Logitech-Kamera erkannt – einmal einstellen',
      text: 'Damit die Ballfarbe gleich bleibt und das Bild scharf ist, die Automatiken der Kamera einmal ausschalten.',
      steps: logiSteps([
        ['Autofokus aus', 'Reiter FOKUS: Voreinstellung „Manuell“, Autofokus aus, Ball scharf stellen.'],
        ['Belichtung fest', 'Reiter BELICHTUNG: Automatik aus, RightLight und HDR aus.'],
        ...(mac ? [macEffects] : []),
      ]),
    });
  }
  return out;
}
