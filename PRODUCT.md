# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Children playing at home** (confirmed primary scene): a child with a hockey stick and ball on a projected floor field in a cellar, garage or living room. They stand on or beside the image, look down at it from 1–2 m, and control everything by rolling the ball; they never touch mouse or keyboard. Some cannot read confidently yet.
- **Parents** set the system up once on a laptop (camera, ball colour, field, calibration), manage player profiles and settings, and troubleshoot. They are not technicians.

## Product Purpose

Turns hockey stick-and-ball drills into floor video games: a projector throws the field onto the floor, a webcam watches it, the app tracks the ball. Success is a child practising real technique (hitting, guiding, switching sides, stopping, tricks, board passes) voluntarily and repeatedly, and a parent getting from "unpacked" to "playing" in a few minutes.

## Positioning

The ball is the only controller. Every button is a circle you rest the ball on for a second; every game is a real hockey movement, not a screen game with a hockey skin. Everything runs locally in the browser; nothing leaves the device.

## Operating Context

- Projector image on a floor (2–3 m field), often dim or washed out, viewed obliquely from standing height. Room usually darkened.
- The camera finds the ball by colour. Projected colours near the ball's hue are forbidden around the ball; all game colours pass through a hue-safety function (`safeHue` in `src/themes.js`).
- Two display modes exist and must remain: dark floor with light drawing, and "Weißer Modus" (white floor, dark drawing) for dark floors.
- Laptop pages (Start, Einrichten, Spieler, Einstellungen, Hilfe) are used at a desk or on the floor next to the projector, occasionally on a phone.
- Language: German, informal, short sentences. Voice announcements read results aloud.

## Capabilities and Constraints

- Plain static HTML/CSS/ES modules, no build step, no dependencies; game screens are drawn on one `<canvas>`.
- 27 exercises in six focus areas (Treffen, Führen, Wechsel, Stoppen, Tricks, Über Bande) plus Karriere, Training, Heute, Duell; profiles with ranks and 47 badges.
- Logical field is 1000 units high, 1000–1600 wide; rotation in 90° steps.
- Performance budget: must hold frame rate on an ordinary laptop while tracking the camera; glow effects are already throttled when frames drop.
- Open: whether the colourful "Themenwelten" (space, sea, …) survive the redesign. The user asked only that the club design and the mascot stay.

## Brand Commitments

- Name: **Blau-Weiss Hockey Akademie**; club: **TC Blau-Weiss 1899** (logo `assets/logo.svg`, royal blue and white, diagonal split disc).
- The user's stated problem with the previous look: it does not look like the club, and it is too busy and hard to read on the floor.
- Must stay: the club design (blue and white with logo) and the coach mascot with speech bubble.

## Evidence on Hand

- Club logo `assets/logo.svg`; Fredoka font files in `assets/fonts/`; Logi Options+ screenshot `assets/logi-fokus.webp`.
- All exercise names, rules and help copy in `README.md`, `index.html` and `src/games/`.
- No photography, no club imagery beyond the logo, no testimonials. Do not invent any.

## Product Principles

1. The floor is the screen: anything a child cannot read from standing height in a dim room does not belong in the game.
2. Light on the floor is a cost: projected decoration competes with the ball for the camera and for the child's attention.
3. It belongs to the club: a child should recognise their club's colours and crest, not a generic game world.
4. One second of ball on a circle is the whole interface; nothing may require a parent mid-game.
5. Setup is a short errand for a non-technical parent, not a control panel.

## Accessibility & Inclusion

- Pre-readers: icons and voice must carry every choice; text is secondary in the game.
- Left-handed players are supported (mirrored forehand/backhand).
- Laptop pages: keyboard-operable, visible focus, WCAG AA contrast.
