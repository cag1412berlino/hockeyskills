---
name: TC Blau-Weiss Hockey Akademie
description: Flat club patches on dark cloth, drawn for a weak projector on a floor.
colors:
  cloth: "hsl(224 70% 6%)"
  cloth-turned: "#ffffff"
  patch-blue: "hsl(222 85% 40%)"
  patch-white: "#ffffff"
  ink: "hsl(222 80% 16%)"
  thread: "hsl(150 90% 55%)"
  thread-turned: "hsl(150 90% 28%)"
  reward-gold: "#ffd76a"
  bubble-ink: "#0b1d4a"
  backdrop-shade: "rgba(4, 9, 26, 0.66)"
  backdrop-shade-turned: "rgba(255, 255, 255, 0.72)"
  page-bg: "#050a1a"
  welcome-bg: "#0d1c4a"
  card: "rgba(12, 26, 68, 0.84)"
  card-border: "rgba(160, 190, 255, 0.22)"
  line: "rgba(190, 210, 255, 0.22)"
  inset: "rgba(255, 255, 255, 0.04)"
  control: "#071233"
  control-border: "rgba(170, 200, 255, 0.45)"
  control-hover: "#16307a"
  royal: "#1848c8"
  page-ink: "#0a1a4a"
  primary-hover: "#dce8ff"
  text: "#eef3ff"
  text-2: "#dbe5fb"
  muted: "#aab9da"
  accent: "#2f6fef"
  accent-2: "#8fbaff"
  focus: "#a9c8ff"
  heat-1: "#2a4fae"
  heat-2: "#4f7ff2"
  heat-3: "#b4cdff"
  ok: "#6ff0a8"
  warn: "#ffcf66"
  bad: "#ff9a9a"
typography:
  floor-title:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "86px"
    fontWeight: 600
    letterSpacing: "0.015em"
  floor-numeral:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "86px"
    fontWeight: 600
  floor-label:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
  floor-caption:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    letterSpacing: "0.08em"
  welcome-display:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "clamp(44px, 9vw, 92px)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.01em"
  welcome-headline:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "clamp(28px, 3.4vw, 40px)"
    fontWeight: 600
    lineHeight: 1.15
  welcome-lead:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.7vw, 21px)"
    fontWeight: 400
    lineHeight: 1.5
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
  patch-blue-resting:
    backgroundColor: "{colors.patch-white}"
    textColor: "{colors.ink}"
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
    backgroundColor: "{colors.primary-hover}"
  button-primary-big:
    backgroundColor: "#ffffff"
    textColor: "{colors.page-ink}"
    rounded: "{rounded.big}"
    padding: "16px 44px"
  button-welcome:
    backgroundColor: "#ffffff"
    textColor: "{colors.page-ink}"
    rounded: "{rounded.big}"
    padding: "16px 36px"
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
  band-donate:
    backgroundColor: "{colors.royal}"
    textColor: "#ffffff"
    padding: "76px 0"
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
  stat-tile:
    backgroundColor: "{colors.inset}"
    textColor: "#ffffff"
    rounded: "{rounded.inner}"
    padding: "7px 10px"
  heat-cell:
    backgroundColor: "{colors.heat-2}"
    rounded: "5px"
    size: "18px"
---

# Design System: TC Blau-Weiss Hockey Akademie

## Overview

**Creative North Star: "Flat Club Patches"**

The game is club kit reduced to its two colours: round patches laid on a dark cloth. Every shape that matters is one flat, solid field with a hard edge and nothing else on it but a line icon. That is a contrast decision before it is a style: the image is thrown by a projector onto a floor and read obliquely from standing height, so anything thin, pale, blurred or blended disappears. The dashed stitch lines the system started with were removed for the same reason; a patch is now a flat fill with a solid white edge, the field has no frame, and the rolling ball leaves nothing behind it.

The system has three surfaces that share the cloth. The **floor game** is drawn on a canvas in field units (1000 high, 1000 to 1600 wide) and is operated only by resting the ball on round patches. The **setup pages** are an ordinary laptop interface for a parent: dark navy page, the greyed crest fixed behind everything, cards, tabs and form controls, with short purposeful motion. The **welcome page** sits in front of the app: a photograph of the club grounds under the name, a short explanation, and one royal-blue band asking for a donation.

The ground of the floor changes with the job of the screen. Menu, exercise picker and level picker lie on a darkened picture of the club grounds. Game screens lie on the single cloth tone with the greyed crest. Screens full of small parts (profile, career, leaderboard, collection) lie on the bare cloth tone with no crest. White mode is the same cloth turned over: white floor, dark drawing. Blue patches are the one thing that does not turn. The colourful "Themenwelten" (space, sea and others) remain selectable under Einstellungen as the skin "Bunt", but they are not the default and their gradients and vignette are outside this system.

**Key Characteristics:**
- Flat solid fills with hard edges; no glow anywhere (the shared glow helper sets blur to 0).
- No dashed lines, no stitches, no field frame, no ball trail.
- Blue and white carry rank by inversion: blue patch with white icon, white patch with navy icon; a blue patch turns white while the ball rests on it.
- One progress colour, a green arc that runs round a patch while the ball rests on it; a white ring pings off when it fires.
- A darkened picture of the club grounds behind the choosing screens; the greyed crest behind play and setup.
- A painted coach figure in the corner, speaking through a white bubble.
- Text on the floor is never thinner than weight 500 and captions never smaller than 22 units.

## Colors

Two dyes, royal blue and white, on near-black navy cloth; one green for progress; status colours only on the laptop pages.

### Primary
- **Patch Blue** (`patch-blue`): the fill of every blue floor patch in the club skin, one royal blue for all of them; the icons tell them apart. Also the fill of the team boards on the idle screen. Drawn in original colour in white mode too. (In the "Bunt" skin the fill is instead computed from the category hue at 85% saturation and 40% lightness.)
- **Royal** (`royal`): the setup pages' patch colour. Hero card fill, numbered step discs, and the donation band on the welcome page.
- **Patch White** (`patch-white`): the fill of white floor patches (Karriere, Training, Heute, Duell) and of any blue patch while the ball rests on it, with the icon in Ink. On setup and welcome pages, white is the primary action: primary buttons, the selected tab and the selected segment are solid white with navy text.

### Secondary
- **Thread Green** (`thread`): dwell progress only, an 11-unit round-capped arc running clockwise from the top, 14 units outside the patch. Green sits far from the usual ball colours (orange, pink, yellow) that the camera tracks. On a white floor it darkens to **Turned Thread** (`thread-turned`) so it does not vanish.

### Tertiary
- **Reward Gold** (`reward-gold`): reward and standing on the floor: the "Goldregen" bonus label, a reached target in the HUD, first place on the leaderboard.
- **Heat 1 / 2 / 3** (`heat-1`, `heat-2`, `heat-3`): the calendar heat map in the analysis view: one blue, lighter means more rounds that day (1 to 2, 3 to 5, 6 or more). Empty days are white at 7%.

### Neutral
- **Cloth** (`cloth`): the floor in the club world, one tone edge to edge.
- **Turned Cloth** (`cloth-turned`): the floor in white mode.
- **Backdrop Shade** (`backdrop-shade`), **Turned Backdrop Shade** (`backdrop-shade-turned`): the flat wash laid over the club-grounds picture, dark in normal mode and white in white mode, so patches and text stay legible on it.
- **Ink** (`ink`): icon colour on white patches; any white an icon draws is repainted in Ink.
- **Bubble Ink** (`bubble-ink`): text in the coach's speech bubble, on a near-opaque white pill.
- **Page Background** (`page-bg`), **Welcome Background** (`welcome-bg`): the ground of the setup pages and the lighter navy ground of the welcome page.
- **Card** (`card`), **Card Border** (`card-border`), **Line** (`line`), **Inset** (`inset`): the card surface, its border, hairline dividers, and the faint fill of rails, chips and stat tiles.
- **Control** (`control`), **Control Border** (`control-border`), **Control Hover** (`control-hover`): default buttons, selects, text fields and checkboxes.
- **Page Ink** (`page-ink`), **Primary Hover** (`primary-hover`): text on white controls, and the hover fill of a white control.
- **Text** (`text`), **Text 2** (`text-2`), **Muted** (`muted`): three steps of setup text: headings and emphasis, running copy, secondary notes.
- **Accent** (`accent`), **Accent 2** (`accent-2`), **Focus** (`focus`): checked checkboxes and range sliders; links, sub-headings, list markers, chart lines and bars; the focus outline.
- **OK** (`ok`), **Warn** (`warn`), **Bad** (`bad`): setup status only: completed steps and chips, camera test verdicts and readings, rising values in the analysis table.

### Named Rules
**The Two Dyes Rule.** A floor patch is blue with white, or white with navy. Rank is shown by inverting the pair, never by adding a third fill colour.

**The Thread Rule.** Thread Green means "the ball is resting here and time is running". It is not used for decoration, success states or text on the floor.

**The Ball Hue Rule.** Every colour drawn on the floor passes through the colour guard, which pushes saturated hues out of the tracked ball's range. Greys, white and black pass unchanged. Pictures cannot pass through it, so they get their own guard: the coach's pixels near the ball hue are desaturated to 18%, and the club-grounds picture is shown in greyscale when the ball is yellow, green or orange. Never bypass it for a game colour.

**The Blue Stays Blue Rule.** In white mode everything is recomputed for a white ground except blue patches, the club logo and the coach, which are drawn in their original colours.

**The White Under the Ball Rule.** Wherever the ball rests on or right beside a patch, that patch is white. White light shows the ball as it is, so the camera keeps it, and the child sees which button is meant.

## Typography

**Display Font:** Fredoka (with system-ui, sans-serif), self-hosted at 400, 500 and 600
**Body Font:** Fredoka (same family)

**Character:** One rounded, friendly family at every size. Hierarchy comes from size and from 600 against 400 or 500, not from a second typeface.

### Hierarchy

Floor (canvas, sizes in field units):
- **Floor Title** (600, typically 62 to 86, letter-spacing 1.5% of size): scene headings and the two-line name on the menu (66); up to 116 for the match announcement on a wide idle screen. Countdown numerals use the same style larger.
- **Floor Numeral** (600, 86; 62 when longer than six characters): the big figures on the statistics screen and the league position on the idle boards.
- **Floor Label** (600, 26 to 40, scaled with patch radius): the name under a patch, solid white. A name wider than its slot breaks into two balanced lines.
- **Floor Sub-label** (500, 24, white): the second line under a patch; also the labels under statistics figures (25).
- **Floor Caption** (500, 22 minimum, uppercase, letter-spacing 8% of size): HUD labels such as "Punkte", and one-line hints.

Welcome page:
- **Welcome Display** (600, clamp 44px to 92px, line-height 1, letter-spacing -0.01em): the name over the photograph, with the club name above it at 600, clamp 20px to 34px.
- **Welcome Headline** (600, clamp 28px to 40px, 1.15): section headings.
- **Welcome Lead** (400, clamp 17px to 21px, 1.5, max 62ch): the opening sentence and the donation request.

Setup pages:
- **Display** (600, 40px, 1.1; 32px below 860px, 28px below 560px): the hero greeting.
- **Headline** (600, 28px, 1.15; 22px below 560px): the product name in the top bar.
- **Title** (600, 19px, 1.25): card headings. Sub-headings inside a card are 600, 15px in Accent 2.
- **Body** (400, 15px, 1.5, max 72ch): running copy; controls use the same 15px. Tabs are 16px at 500, the same weight selected or not so the rail never shifts.
- **Label** (400, 13px, 1.5): notes, captions, chips, table headers, states; chart ticks are 12px.

### Named Rules
**The Standing Height Rule.** On the floor, the text helper raises any weight below 500 to 500, raises white text between 40% and 90% opacity to 90%, and the caption helper raises any size below 22 to 22. Write floor text through those helpers so the floor cannot be undercut.

**The Tabular Rule.** Numbers that change or line up (scores, ranks, camera readings, analysis rows) use tabular figures.

## Layout

**Floor.** The logical field is 1000 units high and 1000 to 1600 wide, scaled and rotated to the projection, with no frame at the edge. The canvas renders up to 1620 pixels high and steps down to 1080 and then 720 by itself if frames drop. Menus are rows of round patches centred across the width, five per row on the main menu: the five focus areas above, Karriere, Training, Heute and Duell below, each with its label and sub-label beneath. The logo and the two-line name sit top centre; a small player patch sits top right; the coach looks over the bottom-left edge with the speech bubble beside it. The crest watermark, where it is shown, is centred and 84% of field height. The statistics screen is eight figures in two rows of four, a row of seven day circles and one or two sentences. The idle screen alternates every nine seconds between a large logo with the next match and a row of team boards.

**Setup pages.** A single centred column, max 1120px, with 24px/20px page padding. Top bar (logo 64px, name, checklist chips, fullscreen button), a row of five tabs, then cards 16px apart. Two-column grids: Start 1.3fr/1fr, Einrichten 1fr/0.9fr with the camera preview sticky, Einstellungen two equal columns. Card padding is 24px, hero 32px; rows of controls use 10px gaps and 14px below. The analysis view in the Spieler tab stacks five stat tiles per row, a twelve-week calendar of 18px cells with 4px gaps, two day charts side by side, and a table of exercises whose rows open into a detail with tiles, a line chart and a rounds table.

**Welcome page.** Full-width bands, content held to the same 1120px column with 24px side padding. The photograph band has clamp(48px, 10vh, 112px) vertical padding; sections 72px; the donation band 76px. Two-column splits: explanation 1fr/1.15fr beside the animation, donation text 1.5fr/0.7fr beside the QR code.

**Breakpoints.** Below 860px every grid and split becomes one column and the camera preview moves to the top. Below 560px page padding drops to 16px, cards to 18px, the logo to 48px, the tab row spans the width and scrolls, stat tiles go two per row, and the fullscreen button keeps only its icon.

## Elevation & Depth

Flat. There are no drop shadows and no glow on the floor or the setup pages: the canvas glow helper is kept as a call site but forces blur to 0, and the club floor skips the vignette that the colourful worlds draw. Depth on the floor is only stacking order: ground (picture, cloth with crest, or bare cloth), scene, activation rings, ball ring. On the setup pages a card is told from the page by its fill and a 1px border, with the watermark showing faintly through.

The `box-shadow` values that exist are zero-offset rings that mark state: a 1px white ring on an active toggle button, inset rings that draw the radio dot, and a green ring that expands once from a checklist dot when its step is done.

One exception, bound to the photograph: on the welcome page the name and lead sit directly on the club-grounds picture, so the picture carries a left-to-right navy scrim and that text carries a soft dark shadow. Both exist only to keep white text readable on a photo.

### Named Rules
**The Hard Edge Rule.** Nothing on the floor is blurred, haloed or faded into the ground to look soft. If a shape needs to stand out, give it a solid fill and a white edge.

**The Quiet Ground Rule.** A floor screen has exactly one ground: the darkened club picture for choosing, the cloth with the greyed crest for playing, the bare cloth for screens full of small parts. Nothing else is painted behind the scene.

## Shapes

Circles on the floor; soft rounded rectangles on the laptop.

- **Patches** are circles. A blue patch has a solid white edge (6% of radius, at least 4). A white patch has no edge. Nothing else is drawn on a patch but its icon.
- **Activation ring**: a white circle that leaves the patch when it fires, growing to 1.55 times the radius over 0.4s while thinning from 14% of radius and fading out.
- **Ball ring**: a 3.5-unit white circle 13 units outside the ball with two short orbiting 5-unit arcs; it shows the camera sees the ball.
- **Icons** are line drawings in white, stroke 7% of patch radius, round caps and joins, drawn around the patch centre.
- **Floor boards** (idle screen): rounded rectangles, radius 28, Patch Blue with a 6-unit white edge.
- **Day circles** (statistics screen): radius 28, 4-unit white outline, filled white when the day was played.
- **Setup radii**: cards 18px, controls 12px, inner elements 10px, tab rail 14px, big button 16px, chips and step discs fully round, checkboxes 6px, calendar cells 5px.
- **Setup lines**: every divider is a 1px solid hairline in Line (sub-headings, disclosure sections, player rows, table rows). Checklist chips have a 1px solid border that turns green when done. The hero card is a plain royal fill.

## Components

### Patch (dwell button)
The whole floor interface. Rest the ball on a patch for one second (or click it) and it fires.
- **Blue:** Patch Blue fill, solid white edge, white line icon.
- **White:** white fill, Ink icon, no edge.
- **Ball on it:** the whole patch turns white with an Ink icon while the ball lies on it or within about one ball radius of it, and stays white for 1.5s if the ball is briefly lost there.
- **Progress:** Thread Green arc grows clockwise from the top; the patch swells by up to 4%. If the ball leaves, progress drains at twice the fill rate. A patch that appears under the ball stays inert until the ball has left it once.
- **Fired:** a white activation ring leaves the patch and stays visible across the scene change.
- **Labels:** Floor Label 42 units below the rim, Floor Sub-label 80 below; a long label wraps to two lines and pushes the sub-label down.
- **White mode:** blue patches unchanged; white patches turn dark with a light icon.

### Floor grounds
- **Club picture:** a photo-illustration of the club grounds, scaled to cover the field and washed with Backdrop Shade, behind the menu, the exercise picker and the level picker. Greyscale when the ball hue is close to its greens and oranges.
- **Crest watermark:** the club logo in greyscale, centred, 84% of field height: 20% opacity on dark cloth, 12% on white. On the setup pages it is fixed behind everything at 10%, sized to 78% of the shorter viewport side.
- **Bare cloth:** Cloth (or white) with nothing on it, for profile, career, leaderboard and collection.

### Coach and speech bubble
A painted figure (six poses, with mouth and eye overlays) stands at the bottom-left edge, cropped at the field edge, breathing, blinking, moving its mouth while it speaks and making gestures. Its line sits beside it in a fully rounded white pill (94% opaque) with a tail to the bottom left, text 600 in Bubble Ink.

### Game figures and effects
- **Figures:** "Sportlich" draws balls and stars; "Verspielt" draws flowers and butterflies in four bright colours (pink, yellow, violet, green hues) on the same dark ground, chosen under Einstellungen.
- **Streak effects:** at a threefold streak fireworks (a rainbow arc in the playful mode); from fourfold a wall of flames from the bottom edge plus fireworks. Full-field effects leave a hole around the ball, and fire burns blue when the ball itself is orange or red.

### Statistics screen (floor)
Player name as Floor Title with the rank as caption, eight Floor Numerals each with a label beneath, seven day circles, one or two sentences, and a back patch bottom left. White only, on bare cloth.

### Idle screen (floor)
After 20 seconds without ball movement on the menu: the club logo large with the next match in two lines, alternating with Patch Blue boards showing each first team's league position. The coach invites play from the corner. Any ball movement returns to the menu.

### Buttons (setup)
- **Shape:** 12px radius, 42px minimum height, 10px 16px padding, 1px border.
- **Default:** Control fill, Control Border, white text. Hover lifts the fill to Control Hover and brightens the border; pressed scales to 97%; disabled is 45% opacity.
- **Primary:** solid white, Page Ink text, weight 600; hover Primary Hover. The big variant is 22px text, 16px 44px padding, 16px radius, pressed 96%: "Spielen" on Start and "Zur App" on the welcome page. The donation link is the same white tile at 20px text with 16px 36px padding.
- **Ghost:** transparent fill with the same border; hover is white at 6%.
- **Link:** no border, Accent 2 text, 1px underline offset 4px; hover white.
- **Danger:** transparent, soft red border and text.
- **Active (toggle):** white border plus a 1px white ring.
- **Focus:** 2px Focus outline, 2px offset, on every interactive element.

### Cards
- **Corner Style:** 18px.
- **Background:** Card fill with a 1px Card Border; no shadow.
- **Internal Padding:** 24px (18px below 560px).
- **Hero:** Royal fill and border, 32px padding, all text white, ghost buttons with a white border.

### Tabs and segmented control
A rail (Inset fill, 1px Line border, 4px padding) holding text buttons in Muted at weight 500. The selected tab is a solid white tile with Page Ink text; the tile is one marker that slides to the chosen tab (0.38s), and the label darkens as it arrives. The tab rail scrolls sideways on narrow screens. The segmented control uses the same white tile without the slide.

### Inputs / Fields
- **Text, number, select:** Control fill, 1px Control Border, 12px radius, 42px minimum height; select carries a chevron at the right. Hover brightens the border.
- **Checkbox / radio:** 20px, 1.5px border; checked checkbox fills with Accent and its white tick grows in; checked radio shows an Accent 2 dot; pressed scales to 88%.
- **Range:** native slider tinted with Accent.

### Checklist chips and steps
- **Chip:** 13px pill with a leading 8px dot, 1px solid border. Open: Line border, Muted text. Done: green-tinted border and fill, OK dot that pops and sends out one green ring.
- **Step disc:** 32px Royal circle with a 2px white border and a white numeral; when the step is done it turns OK green, pops, and a dark tick draws itself from the left.

### Analysis view (Spieler tab)
- **Stat tiles:** Inset fill, 1px Line border, 10px radius; a 12px Muted label over a 15px 600 white value. Whole numbers count up from zero when the tab opens.
- **Calendar heat map:** twelve weeks as columns, Monday on top, 18px cells with 5px radius; Heat 1 to 3 by rounds played; a white 2px outline on hover; a legend beneath.
- **Charts:** inline SVG. Bars and the score line are Accent 2 (line 2px, round joins; dots ringed in Card); axis in Line; a hovered or focused bar or dot turns white.
- **Exercise rows:** a full-width row button with tabular columns and a hairline beneath; the name is underlined and turns Accent 2 when open; rising values are OK green, falling ones soft orange.

### Welcome page
- **Photograph band:** the club-grounds picture, cover-fitted, with the logo (clamp 96px to 200px) beside the club name and Welcome Display, the lead, the big primary button and a white underlined text link.
- **Explanation:** Welcome Headline, the numbered step list with Royal discs, and the how-it-works animation in an 18px-radius frame.
- **Donation band:** the one solid Royal surface of the page: headline, lead, the white donation button and a QR code on a white 12px-radius tile.

### Motion
- **Floor:** scenes change with a cut, a dark overlay that clears in under a tenth of a second. Patches stand still; the only moving interface marks are the progress arc, the activation ring and the ball ring.
- **Setup pages:** one ease for everything that travels, `cubic-bezier(0.22, 1, 0.36, 1)`. Colour and border changes take 0.15s. A newly opened tab panel slides in 18px from the side it was paged from (0.32s). Alerts and opened detail rows drop in from 8px above (about 0.3s); disclosure sections open over 0.32s where the browser supports it. In the analysis view the calendar builds week by week (22ms apart), bars grow from the baseline, the score line draws itself and its dots appear last. When setup is complete a small burst of 26 confetti pieces in white, blue and green leaves the element.
- **Reduced motion:** states still change (colour, tick, selected tab), but nothing slides, pops, draws, counts or bursts.

## Do's and Don'ts

### Do:
- **Do** build every floor choice as a round patch: flat solid fill, solid white edge on blue, one line icon, label beneath.
- **Do** keep to the two dyes on the floor: blue patch with white, white patch with Ink, and one royal blue for every blue patch in the club skin.
- **Do** turn a patch white while the ball rests on it.
- **Do** show dwell progress only as the Thread Green arc outside the patch, and activation only as the white ring.
- **Do** draw floor text through the shared text and caption helpers so the 500 weight, 90% opacity and 22-unit minimums hold.
- **Do** route every floor colour through the colour guard, guard pictures separately, and leave 2.4 ball radii around the ball free of marks.
- **Do** give each floor screen one of the three grounds, and use the bare cloth when the screen is full of small parts.
- **Do** keep blue patches, the logo and the coach in original colours in white mode.
- **Do** use 1px solid hairlines for dividers and solid white for the primary action on setup and welcome pages.
- **Do** give setup motion a reduced-motion path that keeps the state change and drops the movement.
- **Do** give pre-readers an icon on every patch; the label is secondary.

### Don't:
- **Don't** add dashed lines, stitches or a frame, on the floor or on the setup pages.
- **Don't** add glow, blur or drop shadows on the floor or the setup pages, or gradients on patches, grounds, text or cards.
- **Don't** let the ball leave a trail in the club skin.
- **Don't** put the club picture behind play or behind screens full of small parts, and don't show it in colour when its greens sit near the ball hue.
- **Don't** draw floor text thinner than 500 or paler than 90% white, or captions smaller than 22 units.
- **Don't** use thin outlined rings as buttons on the floor; a choice is a filled patch.
- **Don't** use Thread Green for anything but dwell progress on the floor.
- **Don't** fade or drift between scenes; cut.
- **Don't** project saturated colour near the ball's hue or onto the ball.
- **Don't** use a text shadow or a scrim anywhere except white text lying directly on the club photograph.
- **Don't** carry the colourful Themenwelten's gradients, vignette or particles into the club world; they belong to the optional "Bunt" skin only.
