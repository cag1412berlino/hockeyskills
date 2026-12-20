// Feldgröße mit dem Hockeyschläger messen: Der Schläger liegt im Feld, in der Kamera werden beide
// Enden angeklickt. Aus der bekannten Schlägerlänge und dem Abstand der Enden im Feld (Feldhöhe = 1000
// Einheiten) ergibt sich, wie groß das Feld wirklich ist.

/** Übliche Schlägerlängen in Metern. */
export const STICKS = {
  adult: { m: 0.93, label: 'Erwachsene (36,5″, ca. 93 cm)' },
  youth: { m: 0.86, label: 'Jugend (34″, ca. 86 cm)' },
  kid: { m: 0.76, label: 'Kinder (30″, ca. 76 cm)' },
  mini: { m: 0.66, label: 'Mini (26″, ca. 66 cm)' },
};

/**
 * Feldhöhe in Metern aus zwei Punkten im Feld (Feldeinheiten, Höhe 1000) und der Schlägerlänge.
 * Liefert null, wenn die Punkte unbrauchbar nah beieinander liegen oder das Ergebnis unsinnig ist.
 */
export function fieldMetersFromStick(a, b, stickMeters) {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (!(d > 40)) return null;
  const m = Math.round(((1000 * stickMeters) / d) * 100) / 100;
  return m >= 0.6 && m <= 8 ? m : null;
}
