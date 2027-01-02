# Sidemakker

Seating plans for school classes: a teacher decides who sits where, and the class finds out. Words in italics are the Danish ones on the screen.

## People

**Teacher**:
Someone with an account, who owns their own **Classes** and **Rules**.
_Avoid_: user, admin

**Student**:
A child in one **Class**, known by a first name and, when two are alike, a letter. Never logs in. _Elev_.
_Avoid_: pupil, classmate, user

**Class**:
A group of **Students** that one **Teacher** makes **Plans** for. _Klasse_.
_Avoid_: group, team, course

## The room

**Room**:
The walls and **Tables**, in centimetres. A **Teacher** has their own, and their **Classes** share it.
_Avoid_: classroom, layout

**Table**:
Two **Seats** side by side, at a place and an angle in a **Room**. _Bord_.
_Avoid_: desk

**Seat**:
One place at a **Table**, for one **Student** or nobody. _Plads_.
_Avoid_: chair, spot

**Neighbours**:
Two **Students** at the same **Table**. The seating code calls them a pair.
_Avoid_: partners

## Plans

**Plan**:
Which **Student** of a **Class** has which **Seat**.
_Avoid_: seating chart, arrangement

**Draft**:
The **Plan** that only the **Teacher** sees. Saved after every change.
_Avoid_: unpublished plan

**Published Plan**:
The copy of a **Plan** that **Students** see. It changes only when the **Teacher** publishes again.
_Avoid_: live plan, public plan

**Randomize**:
To give everyone a **Seat** by chance, without breaking a **Rule**. _Giv alle en plads_, and then _Bland igen_.
_Avoid_: shuffle, generate

**Rule**:
Two **Students** who must be **Neighbours**, or must not be. Seen only by the **Teacher**. _Regel_.
_Avoid_: constraint, preference

**Locked Student**:
A **Student** who keeps their **Seat** when the rest are **Randomized**. _Låst_.
_Avoid_: pinned, fixed

## Screens

**Planner**:
The **Teacher's** page for one **Class**, with the tabs Plan, Students, Rules and Show.
_Avoid_: dashboard, editor

**Student Page**:
The page that shows a **Published Plan** to anyone with the **Class Code**.
_Avoid_: public view, student view

**Class Code**:
The eight characters that open one **Class's** **Published Plan**, typed, as a link or as a QR code. _Klassens kode_.
_Avoid_: password, PIN

**Show**:
The film on the big screen that reveals the **Seats** of a finished **Plan**. The parachute jump is the first.
_Avoid_: game, animation

**Start Picture**:
What the class sees before the **Show** begins: the name of the **Class**, and no **Seats** or **Students**.
_Avoid_: lobby, intro, splash screen

## Login

**Known Device**:
A browser where a **Teacher** has typed a **Phone Code**, so only the password is asked for.
_Avoid_: trusted device, session

**Phone Code**:
The six digits from the **Teacher's** authenticator app.
_Avoid_: class code, token
