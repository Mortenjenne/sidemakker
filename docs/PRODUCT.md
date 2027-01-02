# Product

<!-- impeccable:product-schema 1 -->

An interactive seating planner. The teacher randomizes and adjusts who sits where, and classmates open the site to find their seat.

## Platform

web

## Decided

All on 2026-12-30.

### Name

- **The app is called Sidemakker**, Danish for the person you sit next to.

### People and access

- **It starts with one teacher, and more may come later.** This is a tool for individual teachers, each with access to their own classes and rules. Today, accounts are created with the server command. The planned flow uses a one-time invitation link so a teacher can choose a password and connect an authenticator on the site (ticket 57). There is no open sign-up.
- **Logging in takes two factors,** because the app holds data about children: a password, and on a new device six digits from an authenticator app. Passkeys can come later. Decided by the user on 2027-01-01, and built in ticket 23. An account without a phone can't log in. A device stays known for 30 days after it was last used, also when the teacher logs out. After five wrong codes, new devices have to wait 15 minutes. Both were decided in the ticket.
- **The teacher manages many classes.** Each class has its own students and its own rules about who should and should not sit together.
- **The teacher logs in with an email and a password.** Email sign-in is implemented. Email-based password reset is planned. The password has at least 20 characters, and the teacher stays logged in on that device until they log out or haven't used it for 30 days.
- **The students are 13-16 years old.** This makes their names and seats more sensitive.
- **First names only**, plus a letter when two students in a class share a name ("Emma K", "Emma S"). Full names are never stored.
- **Classmates get a public view** showing where they sit. They don't log in.
- **The app lives on a web address of its own**, and that is how classmates reach it.
- **It works on both phone and computer**, for the teacher as well as the students.
- **Each class has its own code**, with a link and a QR code that open its plan directly. The bare subdomain only shows a box for typing a code, never a list of classes.

### Seating

- **Two students per table.**
- **The teacher can randomize the seats.** The result is saved in a database, so everyone sees the same plan.
- **The teacher can set who should not sit together, and who should.** Randomizing respects both.
- **The teacher can move students by hand.**
- **Plans are drafts until the teacher clicks Publish.** Only the teacher sees a draft. Classmates see the last published plan.

### The reveal show

- **The class can watch the seats being drawn, almost like a game.** The teacher can play it when randomizing or when publishing, and the kids see who they end up with.
- **It plays on the big screen in the classroom**, from the teacher's computer. Phones only get the published plan.
- **It should look and feel impressive.** This is where design effort goes first. The tone suits teenagers: a game show, not a cartoon.
- **It is part of the first version**, with one show: the parachute jump, with much better animation than the prototype.
- **All four shows get built in time**, so the teacher can pick a different one now and then. The marble run, the departure board and the lamp come after the first version.

Decided before ticket 20, on 2027-01-02:

- **The class may see everything on the teacher's computer,** because the smartboard often shows the same picture. The show is made for that.
- **The shows have a tab of their own,** "Show", beside "Plan", "Elever" and "Regler" (the user on 2027-01-02, instead of a button in the planner). "Vis for klassen" is there. It opens the show in a browser tab of its own, without the class menu or the word "Regler".
- **The show opens on a start picture** with the name of the class and "Start", but no seats and no names of students. So it can be opened before the screen is connected.
- **It plays a plan that is already made,** also one arranged by hand.
- **"Bland igen" is on the show's page too,** so the seats can be a surprise for the teacher as well. It follows the rules and the locks as in the planner, but the rules are never sent to that page.
- **It feels like chance, but never says so.** The students jump in a random order, and nobody can see who was locked or moved by hand. The words "tilfældig" and "lodtrækning" are not used, because the teacher may have chosen some of the seats.
- **"Bland igen" is on the start picture and on the last picture.** On the start picture it only says "Planen er blandet" and offers "Fortryd". From the last picture it goes back to the start picture. The new plan replaces the draft, and the planner shows it when the teacher returns. A class without a plan gets one when "Start" is pressed.
- **When the show can't be played, or the class can't be mixed, the message is always the same:** "Planen er ikke klar. Åbn den for at se hvorfor." It never says more, because the class could guess that there are rules.
- **Logging in still opens the planner with the seats.** The teacher can open the show before connecting the screen, press "Bland igen", or bookmark the show's address, which also works through the login. Covering the plan would cost a press every day.
- **The show never publishes by itself.** "Udgiv" is on the last picture, and then the QR code can be shown.
- **"Start" fills the screen, and the buttons are hidden while it plays.** Esc skips to the finished plan. So does "Til slutningen", which a tap brings up, because a smartboard has no Esc.
- **The finished plan stays** until the teacher chooses "Se igen", "Bland igen", "Udgiv" or "Luk".
- **The tab is also where a show is chosen,** once there are several (the user on 2027-01-02, instead of on the start picture). Each has a picture, its name and a line about it. The button and the address don't name the parachute jump.
- **The film starts as soon as possible after "Start",** and the button is alive while it gets ready (the user on 2027-01-02). Its words belong to the jump, such as "Tanker flyet …", and never say that the class is being mixed, because the plan is already made.
- **The parachute jump is built first, without waiting for a measurement in the classroom.** It should run on most laptops. If it turns out to be too slow, a simpler show takes its place, such as one of the other three.
- **The film uses the tables as the teacher has arranged them** under "Ret bordene": a horseshoe, groups of four and turned tables look in the film as they do in the plan.
- **The film shows the class's real school and what is around it,** because that is what makes it special for the students (the user on 2027-01-02). The school's name is never written.
- **The jump is improved over and over,** until the user says that it is good.

Chosen by Claude in ticket 20, not confirmed:

- **"Vis for klassen" is there when everyone has a seat.** Otherwise the tab says so, and leads to the plan.
- **The number of the table is written under the names** of those who land, as "Bord 4".
- **Esc while the show gets ready** goes back to the start picture, because there is no film to skip yet.
- **"Luk" closes the tab.** A tab that was opened by hand, as from a bookmark, can't be closed by a page. Then it goes back to the start picture, never to the planner, where the class would see the locks.
- **When everyone sits at the same table, the landing is seen close by.** Otherwise the whole room is in the picture.
- **"Vis pladserne"** shows the finished plan on a computer that can't play the film.

### Room

- **A teacher's classes share the same rooms.** A room is set up once and any of that teacher's classes can use it. A seating plan belongs to one class in one room.
- **Each teacher has their own rooms,** so nobody can move another teacher's tables. Decided on 2027-01-02.
- **The planner is interactive**: a visual plan of the room, not a list.
- **Start simple, then iterate.** The first version has one plain square room. When the user supplies real classroom drawings (about three), those rooms are added and the planner is improved from there.
- **Rooms use real measurements**, and Claude sets them up from the drawings. The app has no tool for drawing walls or doors.
- **The teacher drags the tables** to arrange them, inside the room's walls.
- **Tables can't overlap.**
- **Tables are turned in steps of 45 degrees.** Decided on 2026-12-31.
- **Tables stand where they stand.** Moving or turning a table applies to every class in that room. Decided on 2026-12-31.

### The teacher's dashboard

Decided on 2026-12-31:

- **A sidebar that folds away** holds the classes. The teacher creates a class there and puts students in it. The room is in the middle.
- **The order we build in:** login, classes, rules, by hand.

Recommended by Claude, and approved with the plan the same day:

- **Pressing a class opens its seating plan.** Inside a class there are four tabs: Plan, Students, Rules and Show. The plan belongs to a class, so it is a tab there and not a place of its own in the sidebar.
- **Rules are on a tab of their own,** so they are never on the screen together with the plan by accident. Only the box that explains why they can't be followed shows some of them over the plan, and only after the teacher has pressed "Vis reglerne".
- **On a phone** the sidebar is closed and opens over the page.

Asked for by the user on 2027-01-02, and the details chosen by Claude, for the user to judge:

- **The bar at the top says who is logged in and where they are.** On a phone with a class open there is only space for the class, and who is logged in is below the classes. Only the part of the email before the @ is shown, because the class can see the bar on the big screen.
- **"Log ud" stays in sight,** and isn't put in a menu, because teachers share computers.

### Making a class

Decided in ticket 25, on 2027-01-01:

- **The teacher pastes a list of first names.** Lines, commas and tabs separate them.
- **A name of several words is questioned,** because it may be a full name. The app suggests the first name with a letter, and the teacher decides.
- **Two alike need a letter each.** "Emma" and "Emma K" in the same class isn't enough, and capital letters make no difference.
- **The class is placed in the room that exists.** Choosing a room comes with the real drawings.
- **The page asks for made-up names only,** until everything under "Before real names" in the plan is done.

Chosen by Claude while building, for the user to judge:

- **A teacher can't have two classes with the same name.** So trying again after a lost answer never makes the class twice.
- **Semicolons and "og" separate names too.** Numbers in front and mail addresses are left out.
- **When most lines hold several names, the app asks if the surnames came along,** as they do from a spreadsheet with a column for each. One line with "surname, first name" can't be told from two first names, so there the teacher has to see it in the tags.
- **The browser asks before a half-written class is left.**
- **A class has at most 100 students.** A longer list was pasted by mistake.

### Correcting the students in a class

Decided in ticket 26, on 2027-01-01:

- **Everyone else keeps their seat.** A new student waits for a seat, and a removed one leaves an empty chair.
- **The rules about a removed student disappear with them.**
- **Removing can be undone for a few seconds,** instead of a question every time. The undo brings back the student, the seat and the rules.
- **Students see the old plan until it is published again,** and the page says so. That also goes for a student who is removed or gets another name.
- **A student with a protected name can be given another name,** and the page says it.

Chosen by Claude while building, for the user to judge:

- **If everything is put back as the students see it, there is nothing to publish again** (ticket 48). The page may say "den gamle plan" until it is loaded again.
- **The undo is there for 10 seconds,** and is gone when the page is left.
- **The undo moves nobody.** If the seat is taken by then, the student waits for another. If someone else has the name by then, that name must be changed first, and the undo waits for a minute.
- **When "Emma" is in the class, "Emma S" can't be added before Emma has a letter too.**
- **A plan that leaves someone out can't be published.** The page never offered it, and now the server refuses it too, because a window that was opened earlier may not know of a new student.

### Rules about who sits together

Decided in ticket 29:

- **A rule is about the same table,** not the tables beside it.
- **The app refuses a rule that can't stand next to another, and says why:** a second partner for someone, or a pair that is on both lists.
- **A new rule moves nobody.** "Bland igen" follows it. Until then the plan says that it doesn't follow all the rules, without naming anyone.

Chosen by Claude while building, for the user to judge:

- **The rules are covered each time the tab opens,** also after a reload or with the Back button. The teacher presses "Vis reglerne" to see them, so a wrong press in front of the class shows nothing.
- **A plan that breaks a new rule can still be published.** The notice stands by the button.
- **A window that was open before the rule can't save a new plan that breaks it.** It asks the teacher to reload the page. From ticket 31 this is only about randomizing, because a move by hand may break a rule.
- **A new rule doesn't make the published plan an old one,** because the students would see the same.
- **Removing a rule has no undo.** It is quick to make again.

### Rules that get in each other's way

Decided in ticket 30:

- **The app shows a small group of rules that can't be followed together,** on the plan and under Regler. Every rule in it is needed for the problem, so removing any one of them solves that group. If there is another group, it is shown next.
- **The explanation says how many may sit alone,** because that is always part of the reason: nobody in a class with an even number, and one in a class with an odd number.
- **The plan names nobody.** It only says that the rules can't all be followed.

Asked for by the user on 2027-01-02:

- **Why nobody was moved is a short message in the corner,** not red text on the page. "Se hvorfor" opens a box where the teacher sees the rules and can remove one without leaving the plan.

Chosen by Claude while building, for the user to judge:

- **The explanation is there as soon as a rule is one too many,** not only when the teacher has tried to seat the class.
- **The app looks for a group about few students,** because that is easier to understand. The rules of the same student stand together, those of the student with the most rules first.
- **The box is covered too, until the teacher presses "Vis reglerne",** because the class may be watching. It is covered again every time it opens.
- **When nothing is in the way any more, the box has the button that gives everyone a seat.**

### Arranging by hand

Decided before tickets 31 to 35, on 2027-01-02:

- **Tap a name and then a seat.** If someone sits there, the two swap. When a student from the waiting list takes a seat, the one who sat there waits instead. Tapping the same name again, or Escape, cancels.
- **While a name is chosen, the bar with "Bland igen" is about that student:** the name, "Tag af pladsen", "Annuller" and "Lås".
- **A finger has to rest on a name for about a quarter of a second before it can be dragged,** because a quick swipe scrolls the page. A mouse drags at once.
- **A move that breaks a rule is saved, and can be published.** Nothing pops up, because the class could guess the rule from it. Only the quiet line by the plan changes. "Bland igen" always follows the rules.
- **"Fortryd" is a button that stays by the plan.** It takes back the last change, a move or "Bland igen". One step, until the page is left.
- **A lock only holds against "Bland igen".** A locked student who is moved or swapped by hand is locked to the new seat, and one who goes to the waiting list loses the lock.
- **When tables stand close on a phone, the room is drawn wider than the screen and scrolls sideways,** for the teacher and the students, so the names can be read. All tables have the same size. The teacher has a button that shows the whole room.
- **Tables are arranged in a mode of their own:** "Ret bordene", and "Færdig" to leave it. There they have their true size, and the names of the class that is open (the names were asked for by the user on 2027-01-02).
- **A table keeps its number.** When one is removed there is a gap, and the next new table fills it.
- **"Drej" turns a table 45 degrees clockwise.** If there is no space, it goes to the nearest free spot. While the table stays chosen, every turn starts from where it stood before the first one, so eight turns always bring it back.
- **An arrow moves a table 10 cm,** and goes on while it is held down. It stops at a wall or another table. Only a table that is dropped looks for the nearest free spot.
- **Students see the old drawing until a class is published again.** When a table has changed, every class in the room says that its students see an older plan. "Ret bordene" says that it is about all the teacher's classes in the room.
- **An empty table is removed at once.** If someone sits there in any class, the app first says how many lose their seat and in which classes, and asks. They wait for a seat. The last table can't be removed.
- **"Fortryd" also takes back moving, turning and adding a table,** but not removing one.
- **A new table lands on the free spot nearest the middle,** faces the board and is chosen. If there is no free spot, the app says so and adds nothing.

Chosen by Claude while planning, for the user to judge:

- **The room stays still on the screen when the quiet line about the rules comes or goes,** or the next tap would hit the wrong name.
- **The quiet line has a place of its own,** above the panel on a computer, and beside "Fortryd" on a phone or a small window. So nothing moves, and it is always beside the plan. The place is empty when the rules are followed: the user found that the heading "Hvem sidder hvor?" and the room's size brought no value there (2027-01-02). A screen reader still says the heading.
- **A name that is dropped outside the room goes back.** So does one that is interrupted, by a second finger or Escape.
- **Pressing a name on the waiting list while another is chosen** chooses that one instead. Only a seat gives a swap.
- **Ctrl + Z takes back the last change too,** like the button.
- **The arrow keys go between the seats,** and Tab stops once at the room and once at the waiting list, because 24 stops are too many.
- **When locks are part of why the rules can't be followed, the box says so** and can unlock everyone.
- **Undoing the removal of a student brings the lock back too.** If the table is gone by then, the student waits.
- **A new teacher gets the standard room** together with their first class.

Asked for by the user while trying ticket 33, on 2027-01-02:

- **A table that is dragged close to another is pulled into place,** right against it and in line, because tables often stand in groups. It can be seen before the table is dropped: it jumps into place, and one frame goes around the tables that will stand together.
- **A little space between two tables can be made by dragging.** The gap stays as it is, and the table only comes in line with its neighbour. Thin lines show it.
- **Nothing turns red,** because tables can't end up on top of each other.

Chosen by Claude while building ticket 33, for the user to judge:

- **A gap of up to 10 cm closes, and a larger one stays.** For a smaller gap the arrows can move one of them out again.
- **On a phone the tables show only their numbers,** because names would be too small to read there. The names of the chosen table are by the arrows.
- **"Ret bordene" stays a mode of its own, and every move is saved at once.** In the plan, a drag moves a student. Ready-made setups, if they are built later, belong in the mode too.
- **The last step of an arrow is shorter,** so a table can stand right against a wall or another table.
- **Holding an arrow down is one move,** so "Fortryd" takes all of it back.
- **A table that was dragged stays chosen,** so the arrows can take it the last bit.
- **In "Ret bordene", "Fortryd" takes back a move, a turn or an addition.** After "Færdig" it is about the last change, whatever it was.
- **If another window has taken the spot, the table goes back,** and the page says so and shows how the tables stand. So do moves made after it that weren't saved yet. If it happens while publishing, nothing is published until the teacher has seen the room.
- **"Ret bordene" can't be opened while a plan is being published.**

Asked for by the user while ticket 34 was built, on 2027-01-02:

- **Turned tables click into place as the others do,** so that horseshoes and other shapes are easy to build. Two tables with their fronts together make a group of four, face to face.

Chosen by Claude while building ticket 34, for the user to judge:

- **It is the table tops that come in line,** not the chairs, because the tops are what is seen. A turned table can be flush with either end of another one or stand at its middle.
- **Front corners meet,** also those of a slanted table, so that it can round the corner of a horseshoe.
- **The two arms of a horseshoe come in line across the room,** when they face each other and are up to 5 metres apart.
- **A long name on a turned table may take two lines,** and may reach a little past the edge at 90 degrees too.
- **On a phone, a room with turned tables is drawn wider,** so the names can be read. On a computer the whole room stays on the screen, so there the longest names in groups of four get small on a small laptop.
- **When a table is moved while it is chosen, the next turns start from its new spot.**
- **If a table can't be turned anywhere in the room, the page says so** and nothing changes.

Chosen by Claude while building ticket 32, for the user to judge:

- **Nobody is chosen after "Lås" or "Lås op",** or the next name that is pressed would swap with that student.
- **Locking and unlocking are steps that "Fortryd" can take back,** like a move.
- **The box only blames the locks when the rules could be followed without them.** It says so after "Vis reglerne", because the class could guess a rule from it. Removing one of the rules it shows helps too.
- **When everyone is locked, "Bland igen" says so** and changes nothing.

### Deleting a class

Decided in ticket 28:

- **Everything about the class goes at once:** students, rules, plans and the published plan. Nothing is only hidden, and there is no undo. The room stays, because other classes use it.
- **The teacher confirms with the name of the class.** Without it nothing is deleted.
- **The app says that the backups still hold the class** until the oldest ones are removed.

Asked for by the user on 2027-01-01:

- **The result is shown as a short message in the corner.** Only what goes wrong while the question is open is shown in the question itself.

Chosen by Claude while building, for the user to judge:

- **Deleting is in a small menu beside the name of the class,** on both tabs, away from what is pressed every day.
- **Capital letters and extra spaces in the name make no difference,** because phones add them by themselves.
- **Afterwards another class opens:** the one that was open last, or else the first in the list.

### What follows from this

- The student view is read-only and must never reveal the teacher's private information, such as who should or should not sit together. That data must not be sent to the student's browser at all.
- First names and seats of 13-16-year-olds are still personal data, so the student view shows nothing beyond them.
- The show plays back a result the app has already worked out, so the animation can never break a seating rule.
- The show screen must not reveal the teacher's rules, because the whole class is watching. That includes any hint that a pair was avoided or placed on purpose.
- The show must be readable from the back of a classroom and run smoothly on an ordinary school computer.
- The show must not flash rapidly. A calm version for people who are sensitive to motion comes later, and the show may be used with a class before that (decided by the user on 2027-01-02).
- Positions and sizes are stored in real units (such as centimetres), not screen pixels.
- A room's shape is stored as data, not built into the code, so real rooms can replace the square without a rewrite.
- A class gets its code the first time a plan is published, and keeps it when a new plan is published.
- The teacher can give a class a new code, which stops the old code, link and QR code at once. The app asks first. Decided in ticket 27.
- The QR code fills the screen with the link and the code, and shows nothing else, because the class is watching. The button for a new code is on the planner. A class that has been published can always be shared and get a new code, also while a new student waits for a seat.
- A class code opens that class's plan and nothing else. Codes are random, hard to guess and protected against repeated guessing.
- Class pages tell search engines not to list them.
- A class can have more students than a room has seats. The app must say so.
- With an odd number of students, someone sits alone. Never more than one, not even to make the rules fit. Then the app says that the rules can't all be followed.
- With two seats per table, a student can only have one "should sit with" partner. The app refuses a second one, and refuses a pair that is on both lists.
- The rules are one press away in the planner, so the show needs its own window. The class must never see the planner.
- The rules can be impossible to satisfy. The app must say so, not quietly break one.

## Assumed, not confirmed

- The big screen is an interactive whiteboard (smartboard), so the teacher may use the planner by touch as well as with a mouse.
- "Should not sit together" means not at the same table, and "should sit together" means at the same table.
- "Should sit together" is as firm as "should not": randomizing always follows it, or says that it can't.
- The starting room is 8 x 8 metres with tables of 120 x 60 cm. These are placeholders, not measurements.

## Ideas for later

- Play the reveal show in sync on students' phones.
- A room editor for drawing walls and doors.
- **Students:** tap your own name in the list, and your table lights up. A version made for printing, for the classroom door. "Opdateret i dag" on the page, so a student knows that the plan is the newest.
- **Teacher:** seat only half of the class again. Keep a plan on the device, so it survives a closed browser without a connection. Be told that the plan, or the class code, was changed in another window. A button that copies the link.
- **Login:** show the password while you type it. A list of known devices, with a button to forget one or log all of them out. Commands that show which accounts there are, and close the account of a teacher who leaves.
- **Show:** the landing follows a real plan, so everyone comes down in their own seat. Lamps along the lakes that light up as it gets dark.

## How it is done today

The teacher makes groups in [Classroomscreen](https://classroomscreen.com/widgets/group-maker). Checked on 2026-12-30: tried without an account, the rest read on its own pages.

- It has both kinds of rule, called "Priority pairing" and "Prevent combinations". They are set student by student on a saved name list, which needs an account.
- It makes groups, shown as lists of names, about a second after the click. It does not place students in a room.
- So the bar to beat is speed: type names, click once, done. Sidemakker must be as quick, and add the room, the show and the student view.

## Technical facts

- **The database is Postgres** (decided by the user), because it already runs on their own server.
- The rest of the technology is in [TECH.md](TECH.md).
- **The school is OK with the app**, according to the user on 2026-12-30.
