# Redesign brief: every page except the listening room

For an image-generation model. Paste the **Master prompt** first with the
attachments listed under it, then one **page brief** at a time. The model
returns approval mockups first, then production art and build notes in the
same package shape as the listening room kit (`START-HERE.md`,
`IMPLEMENT.md`, `previews/`, `assets/`).

The listening room (`/music`) stays as it is. It is the quality bar: one
photographed scene, one light, real content, type on a real object.

---

## 1. Why the site feels dated

Looking at the board, field trips, After hours, the workshop and the photo
roll as they are today:

1. **The navbar.** A cream strip with a wordmark left and two links right is
   a 2015 website header bolted onto a physical scene. It breaks the illusion
   on every page. The listening room has no such bar, which is part of why it
   works.
2. **Everything weighs the same.** Six objects of similar size, evenly
   spaced, each tilted a few degrees: a sticker sheet. Nothing is the hero, so
   the eye has nowhere to land.
3. **No typographic voice.** Words appear only as small labels on objects.
   The sites winning awards now lead with type as large as the imagery.
4. **Empty frames.** Blank prints and "Coming soon" tickets read as
   unfinished. A layout must look complete with the photos that exist today.
5. **Flat, even light.** The felt is lit like a scan. No direction, no depth,
   no time of day. The listening room's window light is what gives it life.
6. **A fixed stage.** Each page is one 16:10 picture scaled to the window. It
   does not scroll, reveal or respond, so it feels like an image of a site.
7. **Literal objects without an idea.** A passport, a floppy and a ticket are
   props for links. The good reference (the Newport envelope) has an idea:
   one object, opened, with one trip inside it.

## 2. What the references do

Checked on 26 November 2026. "Seen" means I opened the site; otherwise the
note is from the curator's description.

| Reference | Take from it |
|---|---|
| **Your Newport envelope mockup** | The direction. One object fills the page, a real photo slides out of it, the place name is set enormous on the object, a short index sits at the left, the ground is quiet paper. |
| **Your glass-desktop mockup** | The energy: saturated sky, depth, things floating over a view. Kept as the alternative direction in section 7. |
| [Fantastic Man](https://www.fantasticman.com/) (seen) | The masthead is the header: the name set across the full width, a one-line date above it, a single small "Menu". No bar. |
| [Ballet national de Marseille](https://www.ballet-de-marseille.com/) (seen) | Navigation as giant type. The section list is the biggest thing on the page, and content sits in bordered cards beside it. |
| [Poolsuite](https://poolsuite.net/) (seen) | A room with a point of view: one window, a dock of objects along the bottom, a date in the corner. Proof that a nostalgic metaphor can feel current when it commits. |
| [American Haiku](https://americanhaiku.xyz/), via [Hoverstat.es](https://www.hoverstat.es/features/american-haiku/) (listing seen) | Skeuomorphic controls used with wit: camcorder overlays, a battery that runs down. Physical detail as behaviour, not decoration. |
| [Grit Pictures](https://grit.pictures/), via Muzli | Described as a scrapbook with torn edges, collage and bold texture. Tactile without being tidy. |
| [Any Given Moment](https://www.anygivenmoment.co/), via Hoverstat.es | Described as a dial you tick through projects with: a mechanical control as navigation. |
| [anaiis.world](https://www.anaiis.world/), via Hoverstat.es | Described as a typographic rosette used as navigation. Opens on one full-bleed photograph (seen). |

Patterns across them, and across this year's trend round-ups (vendor blogs,
so opinion, not data): type is the content; navigation is something to
explore rather than a bar; one strong image beats many small ones; neo-serif
display type paired with a small monospace for dates and facts.

## 3. The direction: one still life per page

Every page is a photographed still life on its own surface, built around
**one hero object, opened or in use**, with the page's name set very large
and a real photograph as the brightest thing in frame. Together the pages
read as rooms in one house; the listening room is already the first.

Principles the model must hold on every page:

1. **One hero.** One object takes 50–65% of the frame. Supporting objects
   are few (two or three), smaller, and overlap the hero or the type.
2. **Type as large as the object.** The page title is set in a high-contrast
   display serif, upright or italic, at 12–18% of the frame's width. It may
   run behind an object or be printed on it. Facts sit beside it in a small
   monospace.
3. **One light.** Warm, low light from the upper left, the same lamp as the
   listening room: soft long shadows to the lower right, a gentle falloff
   across the surface. No even scanner lighting.
4. **Quiet ground, loud object.** Surfaces are plain paper, linen, board or
   dark felt with fine texture. Colour comes from the objects, the photos and
   one accent per room.
5. **Complete with what exists.** Never draw an empty frame, a blank print or
   "coming soon". If a page has one photo, the layout uses one photo, large.
6. **No header bar.** See the navigation system below.
7. **No arrow glyphs, no icons, no badges, no drop-shadowed cards, no
   gradients as decoration, no emoji.** Links are words.
8. **Front-on camera.** Flat to the lens, no perspective or tilt of the
   surface, so live text and photos can be placed by code.

## 4. The system

### Navigation (replaces the navbar)

- **Wordmark:** "Joshua Bumatay" set small in the display serif, top left,
  directly on the surface. It is the link home. No bar, rule or background.
- **Index:** the single word "Index", top right, same size. It opens a
  full-screen index: the room names stacked in the display serif at about 9%
  of the frame's height each, numbered in monospace (01 The listening room,
  02 Field trips, 03 After hours, 04 The workshop, 05 Photo roll, 06 About).
  The room under the pointer shows its hero object at the right.
- **Room line:** bottom left, one line of small monospace naming where you
  are and the date or count that matters there, for example
  `02 FIELD TRIPS · 4 PLACES`. Bottom right: `© 2026 Joshua Bumatay`.
- On phones the wordmark and "Index" stay; the room line moves under the
  title.

### Type

- Display: a high-contrast serif with a true italic, in the manner of Canela
  or Tiempos Headline. (The build will use a free equivalent such as
  Instrument Serif or Fraunces, so avoid letterforms unique to one face.)
- Facts and labels: a typewriter-like monospace, uppercase, widely spaced,
  small.
- Handwriting: only where a person would write (a caption on a print's
  border), never for navigation.
- Three sizes per page at most: title, body, facts.

### Colour by room

| Room | Ground | Hero object | Accent | Ink |
|---|---|---|---|---|
| Home | bone paper `#F1E9DA` | the objects themselves | vermilion `#E0452B` | `#1E1A17` |
| Field trips | sun-faded paper `#EFE6D2` | mustard envelope `#E9A93A` | postal navy `#1F2F4F` | `#1E1A17` |
| After hours | near-black felt `#141110` | coral ticket `#EE7F6B` | stage amber `#F2A541` | cream `#F1E3C6` |
| The workshop | grey-green cutting mat `#3C4A44` | manila folder `#D9B26F` | signal orange `#F26A21` | cream `#F1E3C6` |
| Photo roll | darkroom black `#17110F` | lit contact sheet `#F4EFE4` | safelight red `#C7361F` | cream `#F1E3C6` |
| About | index-card cream `#F4ECD8` | typed card | ruled blue `#3D5A80` | `#1E1A17` |
| Listening room (unchanged) | walnut `#422211` | record sleeve | cream | cream |

### Layout

- Design on 2560 × 1600 for desktop and 780 × 1688 for phones (2× of
  390 × 844). Margins 4% of the width. A 12-column grid; the hero spans
  columns 5–12 or 1–8, the title and index take the rest.
- Pages may be taller than one screen. Below the first screen, content
  continues on the same surface as a second still life (for example the rest
  of a trip's photos laid out as prints).

### Motion (notes for the build, not to be painted)

- On load the hero settles into place and its photo slides out a little.
- Hovering a supporting object lifts it and brings it over the type.
- Moving between rooms carries the hero object across (a shared-element
  transition), as the journal page turns today.
- The light shifts a few degrees with the pointer. Reduced motion turns all
  of this off.

---

## 5. Master prompt (paste first)

Attach: the five current screenshots (board, field trips, After hours, the
workshop, photo roll), a screenshot of the listening room, the Newport
envelope mockup, and the Camp Flog Gnaw photos.

> I am redesigning my personal website, joshbumatay.com. The attached
> screenshots show it today: a blue felt pinboard with small objects and a
> cream navigation bar. It looks dated. The attached listening room page is
> the one page I am keeping, and it sets the quality bar: a single
> photographed scene, warm window light from the upper left, real content,
> type on a real object. The attached "Newport" envelope mockup is the
> direction I want for everything else.
>
> Redesign each page as a photographed still life on its own surface, built
> around one hero object that is opened or in use, with the page title set
> very large in a high-contrast serif and one real photograph as the
> brightest thing in frame.
>
> Rules for every page:
> - One hero object takes 50–65% of the frame. At most three supporting
>   objects, smaller, overlapping the hero or the title.
> - The title is set at 12–18% of the frame's width in a high-contrast
>   display serif with a true italic. Facts are small uppercase monospace.
> - One warm, low light from the upper left, soft long shadows to the lower
>   right, a gentle falloff across the surface. Never flat scanner light.
> - Plain, finely textured ground. Colour comes from the objects, the photos
>   and one accent.
> - Front-on camera, flat to the lens, no perspective.
> - No navigation bar. Only: the name "Joshua Bumatay" small at top left, the
>   word "Index" small at top right, and one line of small monospace at the
>   bottom left naming the room. Nothing else is chrome.
> - No arrow glyphs, icons, badges, cards with drop shadows, decorative
>   gradients, emoji, empty picture frames or "coming soon" text.
> - Use only the true content given in each page brief. Where I have no photo
>   yet, design the layout to look complete without one; do not invent a
>   blank frame. Use the attached Camp Flog Gnaw photos where a show photo is
>   needed. For trips, use a believable stand-in photograph and list it in
>   the notes as a stand-in.
>
> Work in two passes.
>
> Pass 1, approval mockups. For each page brief I send, return a desktop
> mockup at 2560 × 1600 and a phone mockup at 780 × 1688, as PNG, with all
> text rendered so I can judge the design.
>
> Pass 2, after I approve, a production package:
> - `previews/`: the approved mockups.
> - `assets/`: each object as its own transparent PNG at twice its mockup
>   size, front-on, with no text, no photo inside it and no shadow outside
>   its edge; each surface as an opaque image that fills 2560 × 1600 and can
>   extend downward without a visible repeat; any mask a photo is cut to.
> - `START-HERE.md`: a table of every asset, its pixel size, and the rectangle
>   (x, y, width, height) where a photo or live text sits on it.
> - `IMPLEMENT.md`: for each page, where each object sits as percentages of
>   the frame, the type sizes, what moves and how, and the phone layout.
>
> All text in the finished site is live HTML set by code, so production
> assets carry no lettering. Confirm you understand, then wait for the first
> page brief.

## 6. Page briefs (paste one at a time)

### 6.1 Home

True content: name Joshua Bumatay. Five rooms: The listening room, Field
trips, After hours, The workshop, Photo roll; plus About.

> Page: Home. Ground: bone paper `#F1E9DA`. This is the cover of the site.
> Set "Joshua Bumatay" across the full width in the display serif, two lines,
> as large as the frame allows, in ink `#1E1A17`. Lay five objects over and
> under the letters so they overlap the type and each other, each one a door
> to a room: a record sleeve with its disc showing (The listening room), a
> mustard travel envelope with a photo sliding out (Field trips), a coral
> concert ticket (After hours), a manila folder with a tab (The workshop), a
> strip of four small photographs (Photo roll). Make the record sleeve the
> largest and place it lower right; the others are smaller and cluster around
> the name. One object's edge runs off the frame. Each object has its room's
> name beside it in small monospace with a two-digit number. A single
> vermilion `#E0452B` accent: a small circular stamp reading "On my board".
> Phone: the name in three lines at the top, the objects stacked and
> overlapping down the page, largest first.

### 6.2 Field trips (index)

True content: California: Lake Tahoe (winter and summer), San Francisco.
Abroad: Japan, Rome. No trip photos yet.

> Page: Field trips. Ground: sun-faded paper `#EFE6D2`. Left third: the title
> "Field trips" in the display serif on two lines, and under it an index of
> four places as large serif links, grouped under two small monospace
> headings, CALIFORNIA (Lake Tahoe, San Francisco) and ABROAD (Japan, Rome).
> The first is underlined in postal navy `#1F2F4F`. Right two thirds: one
> large mustard `#E9A93A` paper envelope, open at the top, with a photograph
> sliding out of it and a paper boarding stub beside the photo. The selected
> place's name, "Lake Tahoe", is printed across the envelope in navy italic
> serif at a size that nearly fills its width, with a round navy postmark at
> the right reading "LAKE TAHOE · CALIFORNIA". The envelope is the hero and
> casts a soft shadow to the lower right. Phone: title, then the envelope at
> full width, then the index.

### 6.3 A trip

True content (use Lake Tahoe): region California, "Winter and summer". Other
trips: San Francisco, Japan, Rome.

> Page: one trip, Lake Tahoe. Same ground and envelope as the Field trips
> page, as if the envelope has now been emptied onto the table: the envelope
> lies at the lower left, smaller, and its contents are spread out. One large
> print, 55% of the frame's width, is the hero. Two smaller prints and the
> boarding stub overlap its corners. The title "Lake Tahoe" runs across the
> top in the display serif, partly behind the top edge of the large print.
> Facts in monospace under the title: CALIFORNIA · WINTER AND SUMMER. A short
> handwritten line on the large print's white border. Bottom right: the other
> three places as a small serif list. Design it so it still looks finished if
> only the large print holds a photograph: the smaller items may be the stub,
> a folded map and a postcard back.

### 6.4 After hours (index)

True content: Camp Flog Gnaw, festival, Los Angeles. Daniel Caesar, concert,
24 August 2026. Photos exist for Camp Flog Gnaw only.

> Page: After hours. Ground: near-black felt `#141110`, lit by a single
> stage-amber `#F2A541` spot from the upper left that falls off to black at
> the right and bottom. The title "After hours" in cream italic display serif,
> very large, top left, catching the light. The hero is one large glossy
> photographic print, pinned with one brass pin, showing the attached Camp
> Flog Gnaw sign photograph, with a coral `#EE7F6B` ticket stub tucked under
> its lower edge reading "Camp Flog Gnaw" in black serif italic and FESTIVAL ·
> LOS ANGELES in monospace. To its right, smaller and deeper in shadow, a
> second ticket stub in aged buff for "Daniel Caesar", CONCERT · 24 AUGUST
> 2026, lying on its own with a paper wristband looped beside it and no photo
> print. The dark ground should feel like a venue after the lights go down.
> Phone: title, the print and its stub at full width, then the second stub.

### 6.5 A show

True content (use Camp Flog Gnaw): Festival, Los Angeles. Note: "My favorite
set was probably Steve Lacy." Five photos: the carnival sign at night, a
performer in white feathers on the big screen, a performer lit blue on the
big screen, a hazy stage silhouette with phones raised, burritos held over a
table of salsa cups.

> Page: one show, Camp Flog Gnaw. Same dark felt and amber spot as After
> hours. The title "Camp Flog Gnaw" in cream display serif across the top at
> 14% of the width. The hero is the carnival sign photograph as a large print
> at the left, 50% of the width. Overlapping its right edge, a loose fan of
> four smaller prints holding the other four attached photographs, each a
> different size, the burrito photo smallest and on top. The coral ticket
> stub lies across the lower left corner of the hero. The note "My favorite
> set was probably Steve Lacy." is handwritten in cream pencil directly on
> the felt under the fan of prints. Facts in monospace under the title:
> FESTIVAL · LOS ANGELES. Phone: title, hero print, the note, then the four
> prints in a loose overlapping column.

### 6.6 The workshop (index)

True content: five projects: Spyglass, Yardsale, Flock, Second Grader,
Highlander Hub. Flock: "Following the money on the frontier of autonomy,
from solicitation to production contract." No screenshots; each project
links to its code.

> Page: The workshop. Ground: a grey-green self-healing cutting mat `#3C4A44`
> with a faint printed grid, lit from the upper left. Left third: the title
> "The workshop" in cream display serif on two lines and, under it, the five
> project names as a large serif index (Spyglass, Yardsale, Flock, Second
> Grader, Highlander Hub), the selected one marked with a small signal-orange
> `#F26A21` dot. Right two thirds: the hero is one open manila `#D9B26F`
> folder lying flat, with the selected project's name, "Flock", typed large
> on its tab and on a typed index card clipped inside that carries the
> one-sentence summary. Four closed folders are fanned behind it, their tabs
> showing the other names. A steel ruler and a pencil lie along the bottom
> edge. No computer monitor and no floppy disk. Phone: title, the open folder
> at full width, then the index.

### 6.7 A project

True content (use Flock): the summary above; two links, "View the code on
GitHub" and "Open the live site".

> Page: one project, Flock. Same cutting mat. The open folder now fills 70%
> of the frame, centred. Left leaf: the title "Flock" in ink display serif at
> the top, the summary sentence under it in serif italic, and two typed lines
> at the bottom that are the links, "View the code on GitHub" and "Open the
> live site", underlined in signal orange. Right leaf: a typed sheet held by
> a paperclip that shows the repository address typed large,
> "github.com/joshuaiba/flock", and nothing else. No empty picture frame and
> no blank form fields anywhere. Phone: the two leaves stacked.

### 6.8 Photo roll

True content: five photographs today, all from Camp Flog Gnaw. Filters: All,
Live, Trips.

> Page: Photo roll. Ground: darkroom black `#17110F` with a faint safelight
> red `#C7361F` glow from the upper left. The hero is a lit light table: a
> pale `#F4EFE4` glowing rectangle taking 70% of the frame, on which the
> photographs lie as a contact sheet of strips, each frame numbered in
> monospace along the film edge. Use the five attached photographs, one of
> them enlarged to four frames' size as the selected frame, with a loupe
> resting beside it. The title "Photo roll" in cream display serif italic at
> the top left on the dark ground, and the three filter words, All, Live,
> Trips, as small serif text at the top right with the first underlined in
> red. Phone: title, filters, then the light table as a single column of
> frames.

### 6.9 About and index

True content: Joshua Bumatay. Public link: GitHub, github.com/joshuaiba. The
six rooms.

> Page: About. Ground: index-card cream `#F4ECD8`. The hero is a single large
> ruled library index card, typed, with a red top line, taking 55% of the
> frame at the left: "Bumatay, Joshua" typed as the heading, then a short
> typed paragraph, then "github.com/joshuaiba". At the right, the six room
> names stacked in the display serif, very large, numbered 01 to 06 in
> monospace: The listening room, Field trips, After hours, The workshop,
> Photo roll, About. A date stamp in ruled blue `#3D5A80` overlaps the card's
> corner. This page doubles as the full-screen index that opens from the word
> "Index" on every page, so the right-hand list must work on its own over any
> room's ground.

---

## 7. The alternative: the glass desktop

If the still-life mockups feel too quiet, run this one brief for the Home
page and compare. It follows your second reference.

> Page: Home, alternative. A bright coastal sky and hillside photograph fills
> the frame. Floating over it, one large glass window titled "Pinboard" holds
> the five room objects on blue felt. Down the left edge, three large glossy
> desktop icons: headphones (Music), a passport (Trips), a folder (Projects).
> A thin glass bar along the bottom carries the name "Joshua Bumatay" and the
> time. Glossy, optimistic, early-2000s desktop glass, with soft reflections.

My view: it has more instant energy, but it fights the walnut listening room,
and a desktop metaphor asks for windows that drag and stack, which is a much
larger build. I would choose the still lifes and borrow only the energy: a
brighter ground and one saturated accent per room.

## 8. Checks before approving a mockup

- Squint at it: is there one hero, and does the title read first or second?
- Cover the top 5% of the image: does the page still feel designed? If the
  top strip was doing the work, it is a navbar again.
- Is every frame holding a real photograph or a real object?
- Is the light coming from the upper left, with shadows that agree?
- Could each object be cut out and placed by code (front-on, no text baked
  into the production art)?
- Does it sit comfortably beside the listening room screenshot?
- Are there any arrows, icons or badges? Remove them.

## Sources

- https://www.fantasticman.com/
- https://www.ballet-de-marseille.com/
- https://poolsuite.net/
- https://www.hoverstat.es/features/american-haiku/ and https://hoverstat.es/archive
- https://muz.li/blog/top-100-most-creative-and-unique-portfolio-websites-of-2025/
- https://www.awwwards.com/websites/website_category_portfolio/
- https://www.figma.com/resource-library/web-design-trends/
- https://webflow.com/blog/web-design-trends-2026
