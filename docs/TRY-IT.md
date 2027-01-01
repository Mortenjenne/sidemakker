# Try it

What was built, and how to try it on your own computer. Everything in the app is made up: names, class and room.

You need Node 24 or newer, pnpm, Chrome and Postgres. If you have Docker, this gives you a Postgres of its own. `docker rm -f sidemakker-db` removes it again.

```sh
docker run -d --name sidemakker-db -p 127.0.0.1:5432:5432 -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=sidemakker postgres:17
```

If you have your own Postgres, make an empty database called `sidemakker`, and write its address in `.env` after the second line below. Then:

```sh
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm teacher
pnpm build
pnpm start
```

`pnpm teacher` asks for the email and the password that you want to use on the teacher's page. The password needs at least 20 characters. It then shows a QR code for an authenticator app on your phone, such as Apple's Passwords. First write a `PHONE_PASSWORD` in `.env`, as the file says.

Then open http://localhost:3000. To try it on a phone, connect it to the same network and open `http://`, the computer's own address on the network and `:3000`.

## Ticket 5: type a class code

1. Open the app. Press the button with nothing in the box: it tells you what to do.
2. Type any code, with or without spaces. The answer is friendly, and your text is still there.
3. Correct it and press Enter. You get a new answer right away.

Not checked: a real phone, Safari, Firefox and a real screen reader.

## Ticket 6: find a seat

1. Publish a plan as in ticket 9, and open it on a phone and on a computer.
2. Ask someone who hasn't seen it to find Sebastian. It should take a few seconds.
3. Open http://localhost:3000/plan/forkert to see what a wrong code looks like.

Not checked: a real phone, Safari, Firefox, a real screen reader, and someone who sees the page for the first time.

Ideas that weren't built:

- Tap your own name in the list, and your table lights up in the drawing.
- A version made for printing, for the classroom door.

## Ticket 7: seat a class with one press

1. Open http://localhost:3000/teacher and press the black button. Watch the names find their seats.
2. Press it ten times, also quickly. Yusuf and Åse always share a table. Noah never sits with Oskar or Emil, and Emma K never with Emma S.
3. Three other made-up classes show what can happen:
   Open **Klasser** to switch plans. **Elever** shows the names in the selected class.
   - http://localhost:3000/teacher/classes/2 has 23 students, so one sits alone.
   - http://localhost:3000/teacher/classes/3 has 27 students for 24 seats.
   - http://localhost:3000/teacher/classes/4 has rules that can't be followed.

Not checked: a real phone, Safari, Firefox and a real screen reader.

Ideas that weren't built:

- When the rules can't be followed, say which of them get in each other's way.
- Undo, so that a good plan isn't lost by one press too many.
- Seat only half of the class again.

## Ticket 8: find the plan again

1. Open http://localhost:3000/teacher, press the button, and close the browser. Open the page again: everyone sits where they sat.
2. Open the same page on a phone. It shows the same plan.
3. Stop the database (`docker stop sidemakker-db`) and press the button. The plan stays on the screen, and you are told that it wasn't saved.
4. Start it again (`docker start sidemakker-db`) and press "Gem igen". It is saved.

Not checked: a real phone, Safari, Firefox, and two people changing the same plan at once. The last one to save wins.

Ideas that weren't built:

- Save on the device as well, so a plan also survives a closed browser without a connection.
- Tell the teacher if the plan was changed on another device.

## Ticket 9: the whole journey

If you tried an earlier ticket before this one was built, copy the new line about `STUDENT_DATABASE_URL` from `.env.example` to `.env`, and run `pnpm db:migrate` and `pnpm build` again.

1. Open http://localhost:3000/teacher on the computer and press "Giv alle en plads".
2. Press "Udgiv". A yellow card shows the class's code.
3. Open the start page on a phone and type the code. You see the same plan.
4. Press "Bland igen" on the computer and load the page on the phone again: the old plan is still there, and the card says so.
5. Press "Udgiv igen" and load the phone again. Now it has the new plan. The code is the same.

Not checked: a real phone, Safari, Firefox, and a whole class on one real school network. Someone who guesses codes is slowed down after 40 wrong ones in ten minutes from the same address.

Ideas that weren't built:

- "Opdateret i dag" on the student page, so a student knows that the plan is the newest.

## Ticket 10: going live

Nothing is live, and nothing has been published. What will happen on the server can be played through in containers. It needs Docker on Linux and takes about a minute:

```sh
pnpm build
sudo --preserve-env=PATH server/rehearsal.sh
```

You will see a broken version being replaced by the one before it, a failed change to the database that never reaches the running app, and a backup being restored. [Going live](SERVER.md) says what only you can do before it is switched on.

Not checked: a real server, HTTPS, the web server in front, and the step that goes live on GitHub.

## Ticket 11: the parachute jump

It is a tryout beside the app, and needs neither a database nor a build.

1. `pnpm install`, then `pnpm tryout:parachute`, and open http://localhost:4000 in Chrome. Press F for full screen.
2. Watch "Ét hop", and then "Hele klassen, 24 hop". You fly in over the lakes and land in the classroom.
3. In the classroom, on the big screen: press "Mål computeren", and take a picture of the table. Stand at the back wall and see if you can read the names. [The README](../tryouts/parachute/README.md) says more.

Not checked: a computer with a real graphics card, and the classroom's own.

Ideas that weren't built:

- The landing follows a real plan, so everyone comes down in their own seat.
- Lamps along the lakes that light up as it gets dark.

## Ticket 22: log in with my own password

If you have tried an earlier ticket, run `pnpm db:migrate`, `pnpm teacher` and `pnpm build` first. In `.env`, the line with `TEACHER_PASSWORD` can go. To log in from a phone on your own network, add `ALLOW_HTTP=yes`.

1. Open http://localhost:3000/teacher. Type your email and a wrong password: the answer is friendly, and your email is still there. Then type the right one.
2. Close the browser and open the page again. You are still logged in.
3. Press "Log ud" at the top, and then the browser's back button. No names are shown.
4. Log in again, run `pnpm teacher` with a new password, and reload the page. You are logged out, and only the new password works.

Not checked: a real phone, Safari, Firefox, a real screen reader, password managers and the real server.

Ideas that weren't built:

- A button that shows the password while you type it, because 20 characters are many on a phone.
- A list of the devices that are logged in, with a button to log all of them out.

## Ticket 45: each teacher has their own classes

Run `pnpm db:migrate` and `pnpm build` first. Your account, your password and your classes are kept.

1. Run `pnpm teacher` with another email, such as `kollega@example.com`. It says that this is a new account.
2. Log in with it in a private window. The page says that there are no classes yet.
3. In the same window, open http://localhost:3000/teacher/classes/1. It is your class, so your colleague is told that the page doesn't exist.
4. Load the page in your own window. You are still logged in, and everything is there.

Not checked: a real phone, Safari, Firefox and a real screen reader.

Ideas that weren't built:

- A command that shows which accounts there are, without the passwords.
- A command that closes the account of a teacher who leaves.

## Ticket 23: confirm a new device with a code from my phone

Add `PHONE_PASSWORD` to `.env` first. `.env.example` has a command that makes one. Then run `pnpm db:migrate` and `pnpm build`. You are logged out, and can't log in before step 1.

1. Run `pnpm teacher` with the email you have. Press Enter to keep the password, and scan the QR code with an authenticator app. Type the six digits.
2. Wait until the phone shows new digits, and log in at http://localhost:3000/teacher. The page asks for a code: try a wrong one, and then the right one.
3. Press "Log ud" and log in again. Now only the password is asked for.
4. Log in from another browser. The code that you have just used is refused, and the next one works.
5. Run `pnpm teacher` again and answer "y" to another phone. Both browsers are logged out, and the old entry on the phone no longer works. Delete it there.

Not checked: a real phone and its camera, Safari, Firefox, a real screen reader, password managers that fill in the code, and the real server.

Ideas that weren't built:

- A list of the devices that are known, with a button to forget one of them.

## Ticket 25: create a class by pasting names

Use made-up names only. Run `pnpm build` first.

1. Press "Ny klasse" in the sidebar, give the class a name, and paste a list from a spreadsheet and one from a mail. Take the time until everyone has a seat.
2. Write two who are called Emma, and try to save. Each needs a letter, and "Ret Emma" goes to the right one.
3. Write "Alma Berg" and "Anne Sofie". Use the suggestion for the first, and say that the second is a first name.
4. Turn the network off and save. Everything stays, and it works when the network is back.

Not checked: a real spreadsheet or mail program, a real phone, Safari, Firefox and a real screen reader.

## Ticket 26: correct the students in a class

Use made-up names only. Run `pnpm build` first.

1. Open a class that is published, and press "Elever". Change a name with the pencil, remove someone with the bin, and add someone at the bottom.
2. Press "Plan". Everyone else sits where they sat, and the new student waits for a seat.
3. Look at the student page: it still shows the old plan. Give everyone a seat and publish again, and look once more.
4. Remove someone and press "Fortryd". The student is back in the same seat.
5. Add a name that is in the class already. The app asks for a letter.
6. Open the class in two windows, remove someone in one, and press "Bland igen" in the other. It tells you to load the page again.

Not checked: a real phone, Safari, Firefox and a real screen reader.

## Ticket 27: share a class with a link and a QR code

Add `APP_ADDRESS` to `.env` first. `.env.example` explains it. To scan with a phone it has to be the computer's own address on your network, such as `http://` followed by the address and `:3000`. Then run `pnpm build`.

1. Publish a class and press "Vis QR-kode". Scan it with a phone from the back of a room. The plan opens.
2. Close it with the cross or Escape, and press "Ny kode". The app asks first.
3. Load the page on the phone again. The old link is now like any wrong code.
4. Press "Vis QR-kode" and scan again. The same plan opens.

Not checked: a real phone and its camera, a real classroom, Safari, Firefox, a real screen reader and the real server.

Ideas that weren't built:

- A button that copies the link.
- A page that is open in another window finds out that the code was changed. It shows the old one until it is loaded again.

## Ticket 28: delete a class

Use made-up names only. Run `pnpm build` first. This can't be undone, so make a class for it.

1. Publish the class, and keep its student page open. Open the class in another window too.
2. Press the three dots beside its name, and "Slet klassen". Write a wrong name: nothing is deleted.
3. Write the right name. Another class opens, and a message says that the first one is deleted.
4. Load the student page again. The code is now like any wrong code.
5. Press "Giv alle en plads" in the other window. It says that the plan wasn't saved.

Not checked: a real phone, Safari, Firefox, a real screen reader and the real server.
