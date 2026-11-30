---
name: Blau-Weiss Skill Academy
description: Sewn club patches on dark cloth, drawn for a weak projector on a floor.
colors:
  cloth: "hsl(224 70% 6%)"
  cloth-turned: "#ffffff"
  patch-blue: "hsl(214 85% 40%)"
  patch-white: "#ffffff"
  ink: "hsl(222 80% 16%)"
  thread: "hsl(150 90% 55%)"
  stitch-turned: "rgb(20 45 120)"
  reward-gold: "#ffd76a"
  bubble-ink: "#0b1d4a"
  page-bg: "#050a1a"
  card: "rgba(12, 26, 68, 0.84)"
  card-border: "rgba(160, 190, 255, 0.22)"
  line: "rgba(190, 210, 255, 0.3)"
  control: "#071233"
  control-border: "rgba(170, 200, 255, 0.45)"
  control-hover: "#16307a"
  royal: "#1848c8"
  page-ink: "#0a1a4a"
  text: "#eef3ff"
  text-2: "#dbe5fb"
  muted: "#aab9da"
  accent: "#2f6fef"
  accent-2: "#8fbaff"
  focus: "#a9c8ff"
  ok: "#6ff0a8"
  warn: "#ffcf66"
  bad: "#ff9a9a"
typography:
  floor-title:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "86px"
    fontWeight: 600
    letterSpacing: "0.015em"
  floor-label:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
  floor-caption:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    letterSpacing: "0.08em"
  display:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.1
  headline:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "0.005em"
  title:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  inner: "10px"
  control: "12px"
  tabs: "14px"
  big: "16px"
  card: "18px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  patch-blue:
    backgroundColor: "{colors.patch-blue}"
    textColor: "{colors.patch-white}"
    rounded: "{rounded.pill}"
  patch-white:
    backgroundColor: "{colors.patch-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  button:
    backgroundColor: "{colors.control}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "42px"
  button-hover:
    backgroundColor: "{colors.control-hover}"
  button-primary:
    backgroundColor: "#ffffff"
    textColor: "{colors.page-ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "#dce8ff"
  button-primary-big:
    backgroundColor: "#ffffff"
    textColor: "{colors.page-ink}"
    rounded: "{rounded.big}"
    padding: "16px 44px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "24px"
  card-hero:
    backgroundColor: "{colors.royal}"
    textColor: "#ffffff"
    rounded: "{rounded.card}"
    padding: "32px"
  tab-selected:
    backgroundColor: "#ffffff"
    textColor: "{colors.page-ink}"
    rounded: "{rounded.inner}"
    padding: "9px 18px"
  input:
    backgroundColor: "{colors.control}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "42px"
  step-number:
    backgroundColor: "{colors.royal}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    size: "32px"
---

# Design System: Blau-Weiss Skill Academy

## Overview

**Creative North Star: "Sewn Club Kit"**

The game is a piece of club kit: felt patches sewn onto a dark cloth. Every shape that matters is one flat, solid field with a hard edge and a dashed running stitch just inside it. That is a contrast decision before it is a style: the image is thrown by a projector onto a floor and read obliquely from standing height, so anything thin, pale, blurred or blended disappears. The default floor world (`club` in `src/themes.js`) paints a single near-black navy tone and one thing only on top of it, the club crest, greyed and faint, large in the middle.

The system has two surfaces that share the same cloth. The **floor game** is drawn on a canvas in field units (1000 high, 1000 to 1600 wide) and is operated only by resting the ball on round patches. The **setup pages** are an ordinary laptop interface for a parent: dark navy page, the same greyed crest fixed behind everything, cards, tabs and form controls. The patch language appears there in a quieter form: the hero card is a solid royal-blue patch with a dashed white stitch inset, and dividers inside cards are dashed.

White mode is the same cloth turned inside out: pure white floor, dark drawing, and the ball's stitch in club blue. Blue patches are the one thing that does not turn; they stay blue with white icons. The colourful "Themenwelten" (space, sea and others) remain selectable under Einstellungen as the skin "Bunt", but they are not the default and their gradients and vignette are outside this system.

**Key Characteristics:**
- Flat solid fills with hard edges; no glow anywhere (the shared glow helper sets blur to 0).
- Dashed stitch lines as the single recurring ornament: on patches, around the field, behind the ball, between rows on the setup pages.
- Blue and white carry rank by inversion: blue patch with white icon, white patch with navy icon.
- One progress colour, a green thread, sewn round a patch while the ball rests on it.
- The greyed club crest as a watermark behind both game and setup.
- Text on the floor is never thinner than weight 500 and never smaller than 22 units.

## Colors

Two dyes, royal blue and white, on near-black navy cloth; one green thread for progress; status colours only on the laptop pages.

### Primary
- **Patch Blue** (`patch-blue`): the fill of blue floor patches, computed from the palette hue at 85% saturation and 40% lightness. Focus areas and most choices are blue patches with a white edge, white stitch and white icon. Drawn in original colour in white mode too.
- **Royal** (`royal`): the setup pages' patch colour. Hero card fill and the numbered step discs.
- **Patch White** (`patch-white`): the fill of white floor patches (Karriere, Training, Heute, Duell), with stitch and icon in Ink. On setup pages, white is the primary action: primary buttons, the selected tab and the selected segment are solid white with navy text.

### Secondary
- **Thread Green** (`thread`): dwell progress only, an 11-unit round-capped arc running clockwise from the top, 14 units outside the patch. Green was chosen because it sits far from the usual ball colours (orange, pink, yellow) that the camera tracks.

### Tertiary
- **Reward Gold** (`reward-gold`): reward and standing notices on the floor: the "Goldregen" bonus label, the leader's crown, the practice-mode note at the bottom edge.

### Neutral
- **Cloth** (`cloth`): the whole floor in the club world, one tone edge to edge.
- **Turned Cloth** (`cloth-turned`): the floor in white mode.
- **Ink** (`ink`): stitch and icon colour on white patches; any white an icon draws is repainted in Ink.
- **Turned Stitch** (`stitch-turned`): the ball's running stitch in white mode.
- **Bubble Ink** (`bubble-ink`): text in the coach's speech bubble, on a near-opaque white pill.
- **Page Background** (`page-bg`), **Card** (`card`), **Card Border** (`card-border`), **Line** (`line`): the setup page ground, its card surface, and its hairlines and dashed dividers.
- **Control** (`control`), **Control Border** (`control-border`), **Control Hover** (`control-hover`): default buttons, selects, text fields and checkboxes.
- **Page Ink** (`page-ink`): text on white controls.
- **Text** (`text`), **Text 2** (`text-2`), **Muted** (`muted`): three steps of setup text: headings and emphasis, running copy, secondary notes.
- **Accent** (`accent`), **Accent 2** (`accent-2`), **Focus** (`focus`): checked checkboxes and range sliders; links, sub-headings and list markers; the focus outline.
- **OK** (`ok`), **Warn** (`warn`), **Bad** (`bad`): setup status only: completed steps and chips, camera test verdicts and readings.

### Named Rules
**The Two Dyes Rule.** A floor patch is blue with white, or white with navy. Rank is shown by inverting the pair, never by adding a third fill colour.

**The Thread Rule.** Thread Green means "the ball is resting here and time is running". It is not used for decoration, success states or text on the floor.

**The Ball Hue Rule.** Every colour drawn on the floor passes through the colour guard, which pushes saturated hues out of the tracked ball's range. Greys, white and black pass unchanged. Never bypass it for a game colour.

**The Blue Stays Blue Rule.** In white mode everything is recomputed for a white ground except blue patches, the club logo and the coach, which are drawn in their original colours.

## Typography

**Display Font:** Fredoka (with system-ui, sans-serif), self-hosted at 400, 500 and 600
**Body Font:** Fredoka (same family)

**Character:** One rounded, friendly family at every size. Hierarchy comes from size and from 600 against 400 or 500, not from a second typeface.

### Hierarchy

Floor (canvas, sizes in field units):
- **Floor Title** (600, 52 to 86, letter-spacing 1.5% of size): scene headings such as the focus area name or "Wer spielt?". Countdown numerals use the same style at up to 250.
- **Floor Label** (600, 26 to 40, scaled with patch radius): the name under a patch, solid white.
- **Floor Sub-label** (500, 24, white at 90%): the second line under a patch.
- **Floor Caption** (500, 22 minimum, uppercase, letter-spacing 8% of size): HUD labels such as "Punkte", and one-line hints.

Setup pages:
- **Display** (600, 40px, 1.1; 32px below 860px, 28px below 560px): the hero greeting.
- **Headline** (600, 28px, 1.15; 22px below 560px): the product name in the top bar.
- **Title** (600, 19px, 1.25): card headings. Sub-headings inside a card are 600, 15px in Accent 2.
- **Body** (400, 15px, 1.5, max 72ch): running copy; controls use the same 15px.
- **Label** (400, 13px, 1.5): notes, captions, chips, table headers, states.

### Named Rules
**The Standing Height Rule.** On the floor, the text helper raises any weight below 500 to 500, raises white text between 40% and 90% opacity to 90%, and the caption helper raises any size below 22 to 22. Write floor text through those helpers so the floor cannot be undercut.

**The Tabular Rule.** Numbers that change or line up (scores, ranks, camera readings, history table) use tabular figures.

## Layout

**Floor.** The logical field is 1000 units high and 1000 to 1600 wide, scaled and rotated to the projection. A dashed stitch frame sits 10 units inside the edge. Menus are rows of round patches centred across the width, five per row on the main menu, each with its label and sub-label beneath. The crest watermark is centred at 84% of field height. The coach and speech bubble sit bottom left; a small player patch sits top right. Within 2.4 ball radii of the ball no floor mark is drawn, so no projected light falls on the ball.

**Setup pages.** A single centred column, max 1120px, with 24px/20px page padding. Top bar (logo 64px, name, checklist chips, fullscreen button), a row of five tabs, then cards 16px apart. Two-column grids: Start 1.3fr/1fr, Einrichten 1fr/0.9fr with the camera preview sticky, Einstellungen two equal columns. Card padding is 24px, hero 32px; rows of controls use 10px gaps and 14px below.

**Breakpoints.** Below 860px every grid becomes one column and the camera preview moves to the top. Below 560px page padding drops to 16px, cards to 18px, the logo to 48px, the tab row spans the width and scrolls, and the fullscreen button keeps only its icon.

## Elevation & Depth

Flat. There are no drop shadows and no glow on either surface: the canvas glow helper is kept as a call site but forces blur to 0, and the club floor skips the vignette that the colourful worlds draw. Depth on the floor is only stacking order: cloth, watermark, ball stitches, scene, ball ring, stitch frame. On the setup pages a card is told from the page by its fill and a 1px border, with the watermark showing faintly through.

The only `box-shadow` values are zero-offset rings that mark state: a 1px white ring on an active toggle button, and inset rings that draw the radio dot.

### Named Rules
**The Hard Edge Rule.** Nothing on the floor is blurred, haloed or faded into the ground to look soft. If a shape needs to stand out, give it a solid fill and a white edge.

**The One Tone Rule.** The club floor is a single flat colour. Nothing but the watermark is painted on it as background.

## Shapes

Circles and stitches on the floor; soft rounded rectangles on the laptop.

- **Patches** are circles. A blue patch has a white edge (6% of radius, at least 4) and a white dashed stitch at 83% of radius. A white patch has no edge and an Ink stitch at 88% of radius. Stitch dashes are 11% of radius on, 9% off, butt caps, 3% of radius thick (at least 2.5).
- **Field frame**: 5-unit white dashed line, 26 on and 16 off, corner radius 18.
- **Ball stitch**: 34-unit strokes, 6 thick, round caps, laid in the direction of travel every 70 units (90 in white mode), fading out; white at 60% on dark cloth, club blue at 60% on white.
- **Ball ring**: a 3.5-unit white circle 13 units outside the ball with two short orbiting 5-unit arcs; it shows the camera sees the ball.
- **Icons** are line drawings in white, stroke 7% of patch radius, round caps and joins, drawn around the patch centre.
- **Setup radii**: cards 18px, controls 12px, inner elements 10px, tab rail 14px, big button 16px, chips and step discs fully round, checkboxes 6px.
- **Setup stitches**: the hero carries a 2px dashed white outline inset 10px; dividers inside cards (sub-headings, disclosure sections, player rows) are 2px dashed in Line; unfinished checklist chips have a 1px dashed border that turns solid when done.

## Components

### Patch (dwell button)
The whole floor interface. Rest the ball on a patch for one second (or click it) and it fires.
- **Blue:** Patch Blue fill, white edge, white stitch, white line icon.
- **White:** white fill, Ink stitch, Ink icon.
- **Progress:** Thread Green arc grows clockwise from the top; the patch swells by up to 4%. If the ball leaves, progress drains at twice the fill rate. A patch that appears under the ball stays inert until the ball has left it once.
- **Labels:** Floor Label 42 units below the rim, Floor Sub-label 80 below.
- **White mode:** blue patches unchanged; white patches turn dark with a light icon.

### Buttons (setup)
- **Shape:** 12px radius, 42px minimum height, 10px 16px padding, 1px border.
- **Default:** Control fill, Control Border, white text. Hover lifts the fill to Control Hover and brightens the border; active moves down 1px; disabled is 45% opacity.
- **Primary:** solid white, Page Ink text, weight 600; hover `#dce8ff`. The big variant is 22px text, 16px 44px padding, 16px radius, used once for "Spielen".
- **Ghost:** transparent fill with the same border; hover is white at 6%.
- **Link:** no border, Accent 2 text, 1px underline offset 4px; hover white.
- **Danger:** transparent, soft red border and text.
- **Active (toggle):** white border plus a 1px white ring.
- **Focus:** 2px Focus outline, 2px offset, on every interactive element.

### Cards
- **Corner Style:** 18px.
- **Background:** Card fill with a 1px Card Border; no shadow.
- **Internal Padding:** 24px (18px below 560px).
- **Hero:** Royal fill and border, 32px padding, dashed white stitch inset 10px, all text white, ghost buttons with a white border.

### Tabs and segmented control
A rail (white at 4%, 1px Line border, 4px padding) holding text buttons in Muted. The selected item is a solid white tile with Page Ink text at weight 500. The tab rail scrolls sideways on narrow screens.

### Inputs / Fields
- **Text, number, select:** Control fill, 1px Control Border, 12px radius, 42px minimum height; select carries a chevron at the right. Hover brightens the border.
- **Checkbox / radio:** 20px, 1.5px border; checked checkbox fills with Accent and a white tick; checked radio shows an Accent 2 dot.
- **Range:** native slider tinted with Accent.

### Checklist chips and steps
- **Chip:** 13px pill with a leading 8px dot. Open: dashed border, Muted text. Done: solid green-tinted border and fill, OK dot.
- **Step disc:** 32px Royal circle with a 2px white border and a white numeral; when the step is done it turns OK green with a dark tick.

### Speech bubble
The coach's line: a fully rounded white pill (94% opaque) with a tail to the bottom left, text 600 in Bubble Ink.

### Watermark
The club logo converted to greyscale and drawn large and faint behind everything: 13% opacity on dark cloth, 7% on white, 10% on the setup page (sized to 78% of the shorter viewport side).

### Motion
Scenes change with a cut: a dark overlay that clears in under a tenth of a second. Setup controls transition colour and border in 0.15s; the disclosure chevron rotates in 0.2s on `cubic-bezier(0.22, 1, 0.36, 1)`. Reduced-motion preference removes transitions.

## Do's and Don'ts

### Do:
- **Do** build every floor choice as a round patch: solid fill, hard edge, dashed stitch, one line icon, label beneath.
- **Do** keep to the two dyes on the floor: blue patch with white, white patch with Ink.
- **Do** show dwell progress only as the Thread Green arc outside the patch.
- **Do** draw floor text through the shared text and caption helpers so the 500 weight, 90% opacity and 22-unit minimums hold.
- **Do** route every floor colour through the colour guard, and leave 2.4 ball radii around the ball free of marks.
- **Do** keep the greyed crest as the only background image, at the recorded opacities.
- **Do** keep blue patches, the logo and the coach in original colours in white mode.
- **Do** use dashed lines for stitches and dividers, and solid white for the primary action on setup pages.
- **Do** give pre-readers an icon on every patch; the label is secondary.

### Don't:
- **Don't** add glow, blur, drop shadows or gradients to the club world, on the floor or on the setup pages.
- **Don't** paint anything on the club floor as background besides the single cloth tone and the watermark.
- **Don't** draw floor text thinner than 500, smaller than 22 units, or paler than 90% white.
- **Don't** use thin outlined rings as buttons on the floor; a choice is a filled patch.
- **Don't** use Thread Green for anything but dwell progress on the floor.
- **Don't** fade or drift between scenes; cut.
- **Don't** project saturated colour near the ball's hue or onto the ball.
- **Don't** carry the colourful Themenwelten's gradients, vignette or particles into the club world; they belong to the optional "Bunt" skin only.
