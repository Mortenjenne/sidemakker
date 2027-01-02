# Design

## Decided by the user

- **Not another cheap app.** It must not look or feel like the free seating chart generators that already exist.
- **The reveal show should be impressive.** It plays on the big screen for 13-16-year-olds.
- **Tables and students are dragged** directly in the room.
- **Simple Scandinavian design**, creative and clearly better than the existing apps.
- **One room, two moods.** The planner looks like a calm, precise architect's drawing. When the show starts, the same room goes dark and becomes a stage.

- **Better looking counts more than being done fast** (2026-12-30). Every screen is built with the skills `emil-design-eng` by Emil Kowalski and `apple-design`, which are in `.claude/skills` and `.agents/skills`.

## How the pages look

On 2026-12-30 the user asked for a premium look, close to Apple's, that doesn't look like other apps or like something an AI made, and for better company colours. This is Claude's answer, for the user to judge.

- **The colours are yellow and black.** Yellow, bordeaux, cobalt, forest green and orange were tried on the real pages. The others looked like many other apps or were hard to tell from the text. Yellow chairs at white tables are easy to recognise, and will light up when the room goes dark for the show.
- **Yellow means a seat.** Yours, or one that is taken, such as those of the class along the wall on the start page. The public pages use black buttons. White and cool grey form the base, with pale blue glass in the windows and red text when something is wrong.
- **The mark is two seats side by side,** one yellow and one black.
- **The teacher dashboard** frames the room with a class sidebar and a compact action area. Muted blue marks the current class and tab. On a computer, one bar says where the teacher is: who is logged in, "Klasser", the class as the heading and "Log ud" (the user asked for it on 2027-01-02, with Umami as the example). The tabs are under it, at the left edge of the work, because they belong to the class and not to the whole app. Both are low, so the room gets the height. On a phone the class is below the bar, and who is logged in is below the classes. On desktop, the sidebar toggle sits in the header above the class links. The folded sidebar shows only class icons, with names on hover or keyboard focus. A dark filled button signals the next main action, and a grey button keeps reshuffling available after seating. The publication status and code use a neutral surface. On phones the status appears above the room.
- **The QR code fills the whole screen,** black on white and as large as it can be, with the link and the code beside it or below it. It opens without movement. "Ny kode" is underlined text instead of a button, because it is rarely needed, and it asks first.
- **The room is a model seen from above,** with white walls that have a thickness and daylight that always comes from the left.
- **Geist Sans on teacher screens.** Public pages use the system font, and class codes use a system monospace stack. The teacher font is served by the app.
- **Shared visual values live in `src/app/_styles/design-tokens.ts`.** Use these CSS variables for colours, type, spacing, control sizes, corners and motion. `src/app/_styles/look.ts` defines the common button styles and includes the tokens in the stylesheet sent with the public plan. Keep dimensions that describe one component, such as the width of the class sidebar, with that component.
- **The login page is the teacher's desk.** The chair lights up as the teacher uses the desk. Field labels stay visible and the button reads **Log ind**. On a new device the same desk shows one code field and a **Bekræft** button. Errors appear on the form.
- **Messages in the corner have a colour** (asked for by the user on 2027-01-02): light red with dark red text when something went wrong, light green with dark green text when it went well. One with something to undo is white. It stays while the mouse is on it, so on a plan it is shown above the buttons at the bottom and never on them. Each has its own sign too, so the colour isn't needed to understand it.
- **Buttons are round at the ends, as Apple's are** (asked for by the user on 2027-01-02). The main one is black, with a fine edge of light and a soft shadow. The others have a soft grey fill and no outline. Buttons get this from `.press` in `look.ts`. On the start page the button is half of a table, so it keeps the shape of the table.
- **The tabs are one switch,** round at the ends as the buttons are, and the one that is open is white. They don't move when pressed: each opens a page, many times a day.
- **Publication feedback stays with the plan.** Sonner confirms a successful publish and calls attention to failures. The publication area keeps the current state and the available action visible.
- **Chosen and locked** (decided on 2027-01-02). A chosen name lifts with a soft shadow and a muted blue edge, and the seat it is about to get has the same edge. A locked student has a small dark padlock on the chair, so the name keeps its space. On a phone the button for it in the bar is the padlock alone, and on the smallest ones "Annuller" is a cross, so there is space for the name.
- **The plan fills the screen on a computer** (the user asked for a much better work area on 2027-01-02). The whole room is seen at once without scrolling, and the names grow with it. This also goes for a laptop where the browser leaves 650 pixels. The room is square, so the height decides how large it gets. That is why the tabs and "Fortryd" share one row, with "Fortryd" at the edge of the room that it is about (from a window of 1024 pixels), and why the paper fits closely around the room and the panel gets the width that is left. The tabs are in the same place on all three pages. The tabs in a column beside the room were tried. It made the room a little larger, but the user didn't like the look. Beside the room are first what can be done, then who is waiting, and the publication always at the bottom, so choosing a student never moves that button.
- **The drawing is true to scale on a computer** (the user asked about the 120 cm on 2027-01-02). A table takes up exactly its 120 x 60 cm of the room, and the teacher's floor has a line for every metre, with its number along the wall by the windows and the one at the back (asked for by the user on 2027-01-02). On a phone there is no space for the numbers. Only where a name couldn't be read, as on a phone, are the tables drawn larger. The daylight is left to the students' page and the show, because it made the plan harder to read.
- **What can be moved shows it.** A name gets a pale blue background under the mouse. While a student is chosen or dragged, the free chairs turn pale blue, and the seat under the pointer gets its edge together with its chair. A dragged name floats above the finger, so the finger doesn't hide it.
- **"Ret bordene" is the same drawing with other things on it.** The tables have their true size, with the names as in the plan. On a phone the whole room is on the screen, so there each has a large number instead, and the names of the chosen one are by the arrows. Tables that stand together get one blue frame while one of them is held or chosen, and a thin line shows the edge or the middle that it has in common with those it is in line with. The line under the heading says that it is about all the classes. The button for it stands beside the room, and on a phone below it. There the arrows, "Drej" and "Færdig" lie at the bottom, under the thumbs.
- **Names on a turned table stay level** (decided on 2027-01-02). Each is centred over its own half of the table: one above the other at 90 degrees. A long name may reach a little past the edge, and a name of two parts may take two lines. The names never touch those at the next table. The chairs turn with the table, and the light still comes from the left.
- **The table controls sit together in one light panel.** The selected table, its students and the save status are at the top. "Nyt bord" and "Fjern" share a row, in the same soft grey as the other buttons. The status stands beside the table's number, and on a computer there is always space for two lines of names, so no button moves between two presses. On a small computer "Drej" lies below the arrows. The computer's arrows follow their directions, and the phone's are in one row. "Færdig" is the primary button. A new table is selected as soon as it appears, and removal of an occupied table asks first with the count for each affected class.
- **Removing a student is undone from a message in the same corner,** instead of a question every time.
- **Movement has a reason.** Buttons give way when pressed, a chair is pulled in when you use it, and names glide to their new seats so you can follow them. Press again midway, and they turn from where they are. Nothing moves just because the page opens. People who have asked for less movement get none of it.
- **Avoided on purpose:** cream with terracotta, purple gradients, a coloured bar beside a message, a small line of text above every heading, and rows of rounded cards.

## Proposed by Claude, not confirmed

All of this was tried in a throwaway prototype with made-up names. It shows the real school, so it stays on the user's own computer and is not in this repository. It is not the start of the app.

- **The lamp.** In the dark room, one red pendant lamp swings over the tables, searching. Where it stops, two names leave the blackboard and land at that table, and its light stays on. At the end the whole room glows.
- **The drawing rises.** When the show starts, the flat plan becomes a real room in three dimensions.
- **The room is the app.** Forms and lists only support it.
- **Touch and mouse are equal.** Everything that can be dragged also has a way to do it without dragging.
- **Nothing private on the big screen.** Keep-apart rules only appear in the teacher's own view.

## The show: four shows, the parachute jump first

The user on the first prototype (2026-12-30): good and funny, but all of it must be made much better, and what else could the show be? They then asked for every idea as a playable prototype. **They like all four and want them all in time. The first version has only the parachute jump.** All four take about 50 seconds for 24 students, and use the same seating rules.

- **The parachute jump** (the user's idea). The drawing pulls out to the teacher's own school, seen from the air. An old propeller plane comes in at sunset, the students jump, the classroom roof slides open and they land two by two. It ends over the city at night. The streets and the outlines of the buildings are real (OpenStreetMap, which must be credited on screen). Some heights, and all windows, colours and roofs, are our own drawing. The classroom is in the tall building at the back of the yard, as the user said. That it is on the top floor is our choice, so that they can land in it.
- **The marble run.** The room becomes a wooden labyrinth game that tilts. Every student is a ball with a name, and all of them roll at once. The run is worked out in secret first and the names are put on the balls afterwards, so it looks like pure chance but always follows the rules.
- **The departure board.** An old airport board. Letters flip and stop one at a time, so the class guesses the name before it is finished.
- **The lamp.** The first prototype, described above.

Dropped by the user: the night sky.

### Making the jump better

The user wants it better animated, with a jump more like the start of a battle royale game such as Fortnite. We take the feeling, not the look: no copied figures, vehicles, music or sounds, and no weapons or elimination.

Proposed by Claude, and part of the tryout that the user judged as good:

- **Helmets and flight suits.** Nobody is given a skin colour, hair or gender by chance. Students tell figures apart by name and colour.
- **The parachutes** open one after another, and a counter shows how many are still in the air.
- **The landing** stays slow and clear, two by two, because that is the moment everyone waits for.

All of this can be seen in the tryout in `tryouts/parachute`. The user judged it on 2026-12-30: good, and only the start had to be better, which was then done. What we learned from building it:

- **We follow the students all the way down, like in a battle royale game.** Decided by the user on 2026-12-30. There are no cuts at all: the camera stays behind and above them, over the lake, the rows of small houses and the school, and in through the open roof. Shots from down in the street or from the lake were tried and dropped.
- **The start shows the class.** The user wanted it like the start of such a game, with the students in the picture. They stand in two rows in red light in a wide plane, the camera walks past their faces, the ramp at the back opens to the sunset, and it runs out right behind the last ones. Everyone then falls side by side around the camera.
- **Feet must not slide.** The running looked clumsy because the knees bent at the wrong moment of the step, and the steps didn't match the way they moved. Now the step follows the distance, and the hips follow the foot that stands.
- **The lake must be easy to see,** also decided by the user. The parachutes open over it, and it mirrors the sunset.
- **One jumper needs the camera close, a class needs it further away.** It is the same film, but at the landing the camera goes in to the one, and stays above the many.
- **The name belongs at the bottom of the screen, very large.** A name over a chair can't be read from the back row. The small ones only help at the end.
- **The landscape and the school look like the real ones,** as the user decided on 2026-12-30. The lakes, streets, trees and house outlines are the real ones from OpenStreetMap. The school is modelled on photographs, and the rows of small houses beside it on descriptions: yellow brick with red bands, slate roofs, a gable in every roof and small front gardens. No photograph of those was at hand, so their details still have to be compared with the real ones. The files show the place without naming it.
- **Start low.** The plane flies at about 400 metres, so the ground is always detailed and the haze hides where the map ends.
- **Real bodies, real bricks and one evening sky made the difference.** Figures of simple shapes looked like dolls whatever they did. A free model of a person with a skeleton, photographs of bricks and tiles, and light taken from the same sky as the picture did more than any amount of detail.
- **The last picture is the seating plan.** The class cheers in front of the board, the camera rises, and the room becomes the drawing that the app shows.
- **The camera must see over the wall behind the back row.** With rows nobody noticed, but in a horseshoe the back row landed out of sight. So it looks steeply down at the landings and at the cheer.
- **The small names are away while the class cheers.** Seen from low behind, they hide each other and the class.
- **The start picture is dark, with the last light at the bottom,** and has only the name of the class and "Start". On the finished plan the room gets the height of the screen, with the name of the class and the buttons beside it. On a phone they are above and below, and the whole room fits the screen.
- **While it gets ready, a small yellow parachute swings in the button,** and the words change. It moves by CSS alone, because the page is too busy drawing the city to move anything itself.
- **Only a button on top of the film is glass.** "Til slutningen" is dark frosted glass, like the bar under the planner on a phone. Glass needs something behind it, so "Start", "Se igen" and "Luk" are solid and easier to read from the back row. The user asked about glass on 2027-01-02, and the choice of button is Claude's.
- **Two students land every second or two.** For 24 that is 20 seconds, and the whole jump is just under a minute.

## What makes an app like this feel cheap

Avoid all of these:

- A grid of boxes with names instead of a real room.
- A result that just appears, with no moment to it.
- Clip-art people, cartoon animals, wheels of fortune.
- Tables that jump, overlap or ignore the walls.
- Ads, sign-up banners and marketing around the tool.
- Default colours, gradients and rounded cards that could belong to any product.

## Other apps, for reference only

Looked at on 2026-12-30. Nothing here is to be copied. None of the pages described revealing a plan seat by seat as a show, or stopping tables from overlapping.

- **Strong:** [planning.wedding](https://planning.wedding/seating-chart/app) (the room fills the screen, walls have real measurements) and [Seating Plan](https://seatingplan.com/) (furniture of any shape, and the best of thousands of plans).
- **What to avoid:** [Albert](https://www.albert.io/blog/seating-chart-generator/) and [Coddy](https://coddy.tech/tools/group-generator/seating-chart-maker) (a grid of boxes), and [AhaSlides](https://ahaslides.com/features/random-name-picker/) (real suspense, but a cartoon).
- **For the look:** [Floorplanner](https://floorplanner.com/da) (a flat plan and a 3D room of the same place), [HAY](https://www.hay.com/), [Muuto](https://www.muuto.com/) and [Fritz Hansen](https://fritzhansen.com/) (calm surfaces, one confident colour, warm light), and [Teenage Engineering](https://teenage.engineering/) (one object, lit in the dark).
