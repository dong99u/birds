---
name: 철새의 길
description: 서해 갯벌의 물때표를 1년의 시간축으로 삼아, 젖은 갯벌빛 3D 지구 위에서 한국을 찾는 철새의 계절 이동을 따라가는 지도.
colors:
  glasswort: "#a8322d"
  glasswort-hover: "#bd3d36"
  glasswort-pressed: "#93292a"
  glasswort-light: "#e0705f"
  tide: "#2f6f73"
  tide-light: "#6fa7a3"
  mud: "#3b3833"
  mud-band: "#302d28"
  mud-deep: "#26241f"
  mud-ink: "#1b1915"
  silt: "#8c8a82"
  shell: "#e9e6df"
  shell-dim: "#bab5aa"
  rule: "rgb(233 230 223 / 0.14)"
  rule-strong: "rgb(233 230 223 / 0.3)"
  zebra: "rgb(38 36 31 / 0.5)"
  sea: "#1b3c3e"
  sea-polar: "#132729"
  land: "#5d5850"
  flat: "#b9b3a6"
  species-01-bar-tailed-godwit: "#d4b45e"
  species-02-spoon-billed-sandpiper: "#c99383"
  species-03-black-faced-spoonbill: "#ece8df"
  species-04-hooded-crane: "#93a5c2"
  species-05-white-naped-crane: "#bfa07c"
  species-06-baikal-teal: "#84b892"
  species-07-barn-swallow: "#7fb2d4"
  species-08-great-knot: "#d79a62"
  species-09-whooper-swan: "#a6d6cc"
  species-10-amur-falcon: "#b79bd1"
typography:
  display:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "60px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  section:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.5
  row-name:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.75
  body-small:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.33
  caption:
    fontFamily: "Gothic A1, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0px"
  disc: "9999px"
spacing:
  hair: "4px"
  row-y: "10px"
  row-x: "12px"
  sheet: "20px"
  section: "28px"
components:
  tab-control:
    textColor: "{colors.shell-dim}"
    rounded: "{rounded.none}"
    padding: "8px 0"
  tab-control-active:
    backgroundColor: "{colors.mud-deep}"
    textColor: "{colors.shell}"
    rounded: "{rounded.none}"
  tide-row:
    textColor: "{colors.shell}"
    typography: "{typography.row-name}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
  tide-row-odd:
    backgroundColor: "{colors.zebra}"
  tide-row-focus:
    backgroundColor: "{colors.mud-deep}"
  play-disc:
    backgroundColor: "{colors.glasswort}"
    textColor: "{colors.shell}"
    rounded: "{rounded.disc}"
    size: "48px"
  play-disc-hover:
    backgroundColor: "{colors.glasswort-hover}"
  play-disc-pressed:
    backgroundColor: "{colors.glasswort-pressed}"
  button-primary:
    backgroundColor: "{colors.glasswort}"
    textColor: "{colors.shell}"
    rounded: "{rounded.none}"
    padding: "8px 20px"
  button-primary-hover:
    backgroundColor: "{colors.glasswort-hover}"
  button-framed:
    backgroundColor: "{colors.mud-ink}"
    textColor: "{colors.shell}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
  sheet:
    backgroundColor: "{colors.mud}"
    textColor: "{colors.shell}"
    rounded: "{rounded.none}"
    padding: "{spacing.sheet}"
    width: "400px"
  tide-band:
    backgroundColor: "{colors.mud-band}"
    rounded: "{rounded.none}"
    padding: "12px 24px 8px"
  globe-tag:
    backgroundColor: "{colors.mud-ink}"
    textColor: "{colors.shell}"
    typography: "{typography.caption}"
    rounded: "{rounded.none}"
---

# Design System: 철새의 길

## Overview

**Creative North Star: "The West Sea Tide Table"**

The whole interface is a tide table printed for a mudflat. A year of migration is read the way a fisher reads 물때표: a band of water rising and falling along the bottom of the screen, a square-cornered table of rows painted alternately in mud tones on the right, and numbers set in columns. The 3D globe sits in the open, wet and silver-grey like the flats after the ebb, and it carries the colour only when something is in focus.

One bold gothic carries everything, from the 60px date to the 11px credit. Separation comes from tone, never from hairlines: rows alternate between two muds, the active tab is cut from the deepest mud, and the only lines are 1px frames around controls and tags. Corners are square everywhere except the play disc and the small species colour dots. There is no serif, no glass blur, no rounded card and no ruled list.

Glasswort red is rationed to "today" and the primary action, so the eye always finds the play disc and the date cursor first. Tide teal belongs to water: the sea, the curve, and the phase of a bird's stay. At rest the routes and distributions on the globe are pressed towards silt so the earth stays in the table's palette; the focused species alone shows its own colour.

**Key Characteristics:**
- Dark mud ground (#26241f behind, #3b3833 sheet), shell-white text, one gothic family at 400 to 800.
- Square zebra rows as the only list form; focused row in the deepest mud, hover a faint shell wash.
- A rule-framed three-part tab control with the active part filled in mud-deep and set bold.
- A tide curve of teal water along the full width as the time axis, with a glasswort cursor.
- A wet-flat globe: procedural noise breaks up the flats, a ripple sheen moves across them, glasswort tints them in autumn.
- Colour withheld at rest: routes and ranges lerp towards silt until a species is focused.

## Colors

A low, warm mud palette lit by one red and one water teal.

### Primary
- **칠면초 붉은색 (Glasswort Red)**: the play disc, the "next scene" step button and the call player's play disc. Its hover and pressed steps (Glasswort Hover, Glasswort Pressed) exist only for those controls.
- **칠면초 밝힘 (Glasswort Light)**: the today mark and the viewed-day cursor on the tide curve, the hotspot stake icon, the active hotspot pin frame and its species count, the EN/CR conservation tone, the underline of the selected speed. It is the red for lines and small marks on dark mud, where full Glasswort Red would sink.

### Secondary
- **물빛 청록 (Tide Teal)**: water. The lower stop of the tide-curve fill, the sound-on toggle wash (30%), text selection.
- **밝은 물빛 (Tide Light)**: the upper stop of the tide-curve fill, the stay-phase label and tide glyph in rows, the sound-on frame, story progress segments, fact numbers, the "궤적" tag, the call waveform bars, LC conservation tone.

### Neutral
- **갯벌 진흙 (Mud)**: the tide-table sheet and the base of the sky gradient.
- **물때띠 (Mud Band)**: the tide-curve band along the bottom.
- **깊은 진흙 (Mud Deep)**: the page ground, the active tab part, the focused row, empty-state wells (40%), the browser theme colour.
- **먹 진흙 (Mud Ink)**: the translucent plate behind globe tags (86%), hotspot pins (80%), the map toggle and the photo credit chip (80%), and the check mark ink.
- **줄진흙 (Zebra)**: the odd-row fill of every tide-table list. It is Mud Deep at half strength laid over Mud.
- **은회 갯벌 (Silt)**: the resting tone the globe pulls species colours towards; inactive hotspot heads.
- **조개껍질 흰색 (Shell)**: primary text, the tide-curve line (80%), focus outlines, checked boxes without a species colour.
- **바랜 조개껍질 (Shell Dim)**: secondary text, metadata, inactive tabs, column labels in rows.
- **괘선 (Rule)** and **진한 괘선 (Rule Strong)**: the 1px frames of controls and tags, the sheet's left edge, the tide band's top edge. Never used between list rows.
- **Globe materials (Sea, Sea Polar, Land, Flat)**: the ocean, its polar falloff, land, and the bright tidal-flat tone the shader and the legend swatch share.

### Species colours
Ten fixed colours, one per registered species, used for its route, distribution dots, 3D bird, colour dot and checkbox fill. Each always appears beside its two-digit species number and name, so colour is never the only cue.

### Named Rules
**The Two Reds Rule.** Glasswort Red fills; Glasswort Light draws. Use the full red only as the fill of the primary action, and the light red only for lines, cursors and small marks. Never use either as decoration or for a heading.

**The Water Is Teal Rule.** Teal means water or a bird's tidal phase (arriving, staying, leaving). Do not use it for generic links or chrome.

**The Silt At Rest Rule.** On the globe, every species colour is pulled towards Silt at rest (45%) and further when another species is focused (70%). Only the focused species shows its true colour.

## Typography

**Display Font:** Gothic A1 (with Apple SD Gothic Neo, Noto Sans KR, system-ui)
**Body Font:** Gothic A1, the same family
**Label/Mono Font:** none; numbers use the same gothic with tabular figures

**Character:** One bold gothic, like the type on a printed tide table: heavy dates and names, plain small print, numbers lined up in columns. Hierarchy comes from weight (400, 500, 700, 800) and size alone.

### Hierarchy
- **Display** (800, 60px desktop / 36px mobile, line-height 1, -0.03em, tabular figures): the date in the top left of the globe, nowhere else.
- **Headline** (800, 30px, line-height 1, tight): the species name on the species card, preceded by its number at 18px in Shell Dim.
- **Title** (800, 24px, line-height 1.25, tight, balanced): the title of a story scene.
- **Section** (700, 16px): headings inside the sheet ("지금 와 있는 철새", "이번 주 갈 만한 탐조지"), with a 12px count set flush right.
- **Row name** (700, 15px): the name in a tide-table row; story titles in the list step up to 16px.
- **Body** (400, 15px, line-height 1.75): story scene text. Species summaries use 14px at 1.625.
- **Body small** (400, 13px, line-height 1.625): panel introductions, the card facts line, breeding and wintering rows, numbered facts.
- **Label** (400, 12px): row metadata, tabs and controls (tabs at 14px), status words.
- **Caption** (400, 11px): legend, credits, month ticks, globe tags; 10px only for a tag's place line.

### Named Rules
**The One Gothic Rule.** Every piece of text is Gothic A1. No serif heading, no second family, no system display face.

**The Column Numbers Rule.** Dates, counts, species numbers and durations are set with tabular figures so they line up like a printed table.

## Layout

Desktop is a two-column grid: the globe fills the left column and a fixed 400px tide-table sheet sits on the right, both above a full-width tide band about 120px tall. The globe's overlay is anchored to corners: the wordmark, date and solar term in the top left (24px/28px inset), map toggles and sound in the top right, legend and source notes in the bottom left. Nothing floats over the middle of the globe except labels attached to birds, pins and regions.

Below 768px the grid stacks: the globe takes the top 46% of the viewport, the sheet scrolls beneath it with a strong rule on its top edge, and the tide band stays at the bottom. The map toggle hides below 640px, the speed selector and the curve caption below 768px, and month ticks shorten to numbers.

Spacing is tight and regular. Rows pad 10px by 12px (12px tall for hotspots, 14px for story titles); the sheet pads 20px; sections inside the sheet are 28px apart, the tab control sits 16px from the top. Small groups use a 4px gap.

## Elevation & Depth

The interface is flat. There are no box shadows. Depth is tonal: the deepest mud is the ground, Mud is the sheet, Mud Band is the time axis, and translucent Mud Ink plates (80 to 86%, never blurred) lift tags off the globe. The only shadows are text shadows that keep the date and region names readable over a lit globe.

The globe is where depth lives: a directional sun that follows the season, hemisphere fill light, and a shader that makes the tidal flats read as wet mud. Procedural noise breaks the flats into patches, a slow ripple sheen moves across them with the light, and in autumn the flats tint towards glasswort red.

### Shadow Vocabulary
- **Overlay text** (`text-shadow: 0 1px 3px rgb(27 25 21 / 0.9)`): the date block over the globe.
- **Region label** (`text-shadow: 0 1px 2px rgb(20 18 15 / 0.9), 0 0 8px rgb(20 18 15 / 0.8)`): seasonal region names on the globe.

### Named Rules
**The Flat Mud Rule.** Panels and controls never cast shadows and never blur what is behind them. Lift comes from a deeper or more opaque mud.

## Shapes

Square corners everywhere (0px): rows, tabs, the sheet, buttons, tags, pins, the photo, the credit chip, checkboxes. The two round forms are deliberate and small: the play disc (48px on the tide band, 36px in the call player) and the species colour dots (6 to 10px). Story progress is a row of square 4px segments with a 4px gap. Lines are 1px: control and tag frames, the leader line from a moved tag to its bird, month ticks on the curve.

### Named Rules
**The Square Table Rule.** Containers, rows and buttons have square corners. A circle means either "play" or "this species' colour"; nothing else is round.

## Components

### Buttons
Firm and plain; colour is reserved for the action that moves time.
- **Shape:** square (0px), except the play disc (full circle).
- **Play disc:** Glasswort Red, Shell icon, 48px, at the left end of the tide band. Hover to Glasswort Hover, press to Glasswort Pressed, 200ms colour transition.
- **Primary:** the "다음 장면 / 이야기 마치기" button: Glasswort Red fill, Shell bold 14px text, 8px by 20px padding, hover to Glasswort Hover.
- **Framed:** "오늘로", the sound toggle and the xeno-canto link: 1px Rule Strong frame, Shell text, Mud Ink fill (80%) on the globe; hover turns the frame Shell. Sound on switches to a Tide Light frame over a 30% Tide wash.
- **Text:** back links, "이전 장면", "모두 보기": Shell Dim text that turns Shell on hover, with an SVG chevron where it leads back.

### Tab Control
A three-part control framed by one 1px Rule line, 20px in from the sheet edges. Parts are equal thirds, 14px text, 8px vertical padding. Inactive parts are Shell Dim and turn Shell on hover; the active part is filled with Mud Deep and set bold in Shell.

### Tide Rows (signature)
The only list form. Rows are square, full-width, with odd rows filled Zebra and even rows left on Mud. No rules, no boxes, no gaps between rows.
- **Species row:** number column with the species dot (14px bold Shell Dim, tabular), name (15px bold) over regions (12px Shell Dim, truncated), stay phase on the right in Tide Light with a flood, slack or ebb SVG glyph.
- **Hotspot row:** a glasswort-light stake glyph, name (15px bold), species present (12px Shell), description (12px Shell Dim).
- **Story row:** title (16px bold) over subtitle and scene count, a chevron that nudges 4px right on hover.
- **Fact row:** in the card, a 56px label column (13px bold Shell Dim) for 번식지 and 월동지, then the text.
- **States:** hover adds a Shell wash at 8%; the focused species row is filled Mud Deep. Empty states are a Mud Deep 40% well with 14px Shell Dim text.

### Species Card
Replaces the sheet's list in place. Order: back link; a full-bleed 4:3 photo with its credit in a square Mud Ink chip at the bottom right; number, name and colour dot; English and scientific names; the call player; the summary; one inline facts line (conservation status in its tone, Korea status, length in Shell Dim) wrapped with 12px gaps; two tide rows for breeding and wintering; numbered facts with Tide Light numbers.

### Call Player
A 1px Rule Strong frame holding a full-width button: a 36px Glasswort Red play disc, the call label and duration, and seven Tide Light waveform bars that animate only while playing (40% opacity at rest). A Rule line separates the 11px credit and licence footer.

### Tide Curve
The full-width time axis on Mud Band. A teal water fill (Tide Light 85% at the top down to Tide 35%) under a 1.25px Shell line at 80%, faint month ticks, and a base line in Rule Strong. The viewed day is a 2px Glasswort Light line with a 12px disc on the curve and a bold 11px "date · count" label; today is a short Glasswort Light tick at the base. Drag, arrow keys, Page keys, Home and End move the day; Space or Enter plays.

### Globe Tags and Pins
- **Bird tag:** 1px Rule Strong frame on Mud Ink 86%; a bold tabular number cell divided by a Rule Strong line from the name (11px bold) and place (10px Shell Dim). A tag moved to avoid overlap draws a 1px leader back to its bird. Dimmed tags drop to 35%; hover turns the frame Shell.
- **Hotspot pin:** 1px Rule frame on Mud Ink 80%, 11px Shell Dim; active pins take a Glasswort Light frame and count.
- **Region label:** 12px semibold Shell with the region text shadow, opacity following seasonal presence.

### Globe
Three.js earth in Sea, Land and Flat with a polar sea falloff. Routes are drawn as a full faint line plus the travelled part, birds fly as small 3D forms, distributions as dots, all toned towards Silt at rest. Camera moves are single flights; time animations ease in and out over 2.4s and are skipped under reduced motion. Without WebGL the globe area shows a centred 14px Shell Dim message and the sheet and tide curve keep working.

## Do's and Don'ts

### Do:
- **Do** separate list rows by alternating Zebra and Mud fills, with square corners and no gap.
- **Do** mark the active part of a framed control by filling it Mud Deep and setting the text bold in Shell.
- **Do** keep Glasswort Red for the play disc and the primary step button, and Glasswort Light for today, the viewed-day cursor and hotspot marks.
- **Do** pair every species colour with its two-digit number and name.
- **Do** set dates, counts and species numbers with tabular figures in Gothic A1.
- **Do** tone globe colours towards Silt at rest and give the true colour only to the focused species.
- **Do** lift overlays with opaque or translucent Mud Ink plates, never with shadows.
- **Do** use the slow tide ease (cubic-bezier(0.16, 1, 0.3, 1)) for state transitions and one camera flight per view change.

### Don't:
- **Don't** use a serif or any second typeface.
- **Don't** separate list rows with hairline rules or put each row in its own box.
- **Don't** round containers, rows, buttons or tags; circles are only the play disc and species dots.
- **Don't** use backdrop blur or frosted glass panels.
- **Don't** use box shadows on panels, buttons or tags.
- **Don't** use Glasswort Red as decoration, a heading colour or a large fill.
- **Don't** add per-element entrance animations.
