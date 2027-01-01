# Design

## Decided by the user

- **Not another cheap app.** It must not look or feel like the free seating chart generators that already exist.
- **The reveal show should be impressive.** It plays on the big screen for 13-16-year-olds.
- **Tables and students are dragged** directly in the room.
- **Simple Scandinavian design**, creative and clearly better than the existing apps.
- **One room, two moods.** The planner looks like a calm, precise architect's drawing. When the show starts, the same room goes dark and becomes a stage.

- **Better looking counts more than being done fast** (2026-12-30). Every screen is built with the skills `emil-design-eng` by Emil Kowalski and `apple-design`, which are in `.claude/skills`.

## How the pages look

On 2026-12-30 the user asked for a premium look, close to Apple's, that doesn't look like other apps or like something an AI made, and for better company colours. This is Claude's answer, for the user to judge.

- **The colours are yellow and black.** Yellow, bordeaux, cobalt, forest green and orange were tried on the real pages. The others looked like many other apps or were hard to tell from the text. Yellow chairs at white tables are easy to recognise, and will light up when the room goes dark for the show.
- **Yellow means a seat.** Yours, or one that is taken, such as those of the class along the wall on the start page. The public pages use black buttons. White and cool grey form the base, with pale blue glass in the windows and red text when something is wrong.
- **The mark is two seats side by side,** one yellow and one black.
- **The teacher dashboard** frames the room with a class sidebar and a compact action area. Muted blue marks the current class and tab. The active class name heads the workspace. On desktop, the sidebar toggle sits in the header above the class links. The folded sidebar shows only class icons, with names on hover or keyboard focus. A dark filled button signals the next main action, and a bordered button keeps reshuffling available after seating. The publication status and code use a neutral surface. On phones the status appears above the room.
- **The QR code fills the whole screen,** black on white and as large as it can be, with the link and the code beside it or below it. It opens without movement. "Ny kode" is underlined text instead of a button, because it is rarely needed, and it asks first.
- **The room is a model seen from above,** with white walls that have a thickness and daylight that always comes from the left.
- **Geist Sans on teacher screens.** Public pages use the system font, and class codes use a system monospace stack. The teacher font is served by the app.
- **Shared visual values live in `src/app/_styles/design-tokens.ts`.** Use these CSS variables for colours, type, spacing, control sizes, corners and motion. `src/app/_styles/look.ts` defines the common button styles and includes the tokens in the stylesheet sent with the public plan. Keep dimensions that describe one component, such as the width of the class sidebar, with that component.
- **The login page is the teacher's desk.** The chair lights up as the teacher uses the desk. Field labels stay visible and the button reads **Log ind**. On a new device the same desk shows one code field and a **Bekræft** button. Errors appear on the form.
- **Publication feedback stays with the plan.** Sonner confirms a successful publish and calls attention to failures. The publication area keeps the current state and the available action visible.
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

Proposed by Claude, not confirmed:

- **Real bodies.** Figures with arms and legs that run, leap, dive, steer, brake and sit down, instead of today's stiff wooden pieces.
- **Helmets and flight suits.** Nobody is given a skin colour, hair or gender by chance. Students tell figures apart by name and colour.
- **The build-up.** Inside the plane: the door opens, a red lamp turns green, and everyone runs out.
- **The dive.** The whole class falls head first towards the school, overtaking each other, with the camera in the middle of it.
- **The parachutes** open one after another over the city, and a counter shows how many are still in the air.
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

Nothing here is decided or to be copied. Looked at on 2026-12-30: on screen, except Coddy, which was only read. Only Albert's randomize button was tried.

| App                                                                                                    | What we saw                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Albert](https://www.albert.io/blog/seating-chart-generator/)                                          | Useful rules and locks, but the room is a grid of boxes inside a web article. Names simply change when you randomize.                                                                          |
| [planning.wedding](https://planning.wedding/seating-chart/app)                                         | Strong. The room fills the screen, tables sit anywhere, and walls have real measurements. Clip-art guests and a dated look.                                                                    |
| [AhaSlides](https://ahaslides.com/features/random-name-picker/)                                        | Real suspense in its duck race, but a cartoon style, and it produces an order, not seats.                                                                                                      |
| [Coddy](https://coddy.tech/tools/group-generator/seating-chart-maker)                                  | Similar to Albert, with separate student and teacher views.                                                                                                                                    |
| [Seating Plan](https://seatingplan.com/)                                                               | Strong. Says 170,991 teachers use it. Furniture of any shape can be placed and turned, and it makes thousands of plans and picks the best. Built for schools' data: photos, grades, behaviour. |
| [Floorplanner](https://floorplanner.com/da)                                                            | A flat plan and a 3D room of the same place.                                                                                                                                                   |
| [HAY](https://www.hay.com/), [Muuto](https://www.muuto.com/), [Fritz Hansen](https://fritzhansen.com/) | Calm surfaces, few elements, one confident colour, warm light.                                                                                                                                 |
| [Teenage Engineering](https://teenage.engineering/)                                                    | One object, lit in the dark. Dramatic with almost nothing on screen.                                                                                                                           |

None of the pages described revealing a seating plan seat by seat as a show, or stopping tables from overlapping.
