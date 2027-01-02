# Security

What we protect: the names and seats of 13-16-year-olds, the teacher's rules (the most sensitive part) and the teacher's login. The likeliest attacker is a curious student. The app must be safe even for someone who has read all the code.

| Risk                                                | What we do                                                                                                                                                                                     |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A student sees the rules                            | The student page's own database user has no access to them ([ADR-0003](adr/0003-students-read-a-copy-as-their-own-database-user.md)). A test also searches the page and the show data for them |
| A student gets into the planner                     | A long password, and a code from an authenticator app on each new device. Wrong attempts are slowed down. There is no sign-up page                                                             |
| Someone guesses a class code                        | 8 random characters from 28, about 378 billion codes. Only wrong guesses count, because a whole class shares the school's one internet address                                                 |
| A link spreads                                      | The teacher can change the code. Pages are hidden from search engines and don't name the school                                                                                                |
| The planner shows on the big screen                 | The show has its own page. The rules have their own tab, which is covered until the teacher asks                                                                                               |
| The app is used to reach other things on the server | Its own database, limited database users and its own container                                                                                                                                 |
| Names end up in logs                                | Names, codes and passwords are never logged                                                                                                                                                    |
| Harmful or outdated packages                        | Few packages, locked versions, no install scripts without approval, and a check on every change. Next.js updates go live fast                                                                  |

**The school is OK with the app,** according to the user on 2026-12-30. Datatilsynet says a "fri grundskole" is itself responsible for the apps used in its teaching ([checklist, advice 5](https://www.datatilsynet.dk/Media/638091909929979891/Tjekliste_skoler.pdf)). It also reminds schools of children with a protected name and address, so the teacher must be able to use another name or leave a student off the student page.

**Before launch:** check that there is a data processing agreement with the hosting company, that backups are encrypted and stored elsewhere, and that a restore has been tried.

## The public repository

- No passwords, keys or server details in the code. They live only on the server and in GitHub's secret settings.
- No real names or class codes, not even in old commits or screenshots.
- The school's name and the app's address are settings on the server, never in the code.
- **The show's map and its model of the school are in the repository,** because the students should see their real school. The user approved it on 2027-01-02. Someone who knows the area could recognise the place from them, so nothing beside them may name it.
- The first prototype shows the real school, so it stays on the user's own computer.

## Who can see what

- **Login is checked where data is read and changed,** and not only at the door. `src/proxy.ts` stands at the door, and each page and address checks it as well, so forgetting the door for a new address can't open it.
- **Only what a screen needs is sent to the browser.** Anything handed to an interactive part of the page can be read there. The teacher's texts are in a file of their own, or the start page's scripts would tell a student that there are rules.
- **Every class and device belongs to a teacher,** and every query for a class asks for the teacher in the same query. Somebody else's class looks exactly like one that doesn't exist. A class without an owner is shown to nobody. Rooms have an owner too, and only that teacher can move the tables.
- **The show gets the name of the class, the room, the tables and a first name for each seat.** Nothing tells that there are rules or locks, or how the plan was made. Before "Start" the page only has the name of the class and the size of the room. A browser test searches the page, the plan, the scripts and the styles for them.
- **A test finds every address by itself** and asks it without a login, with an old key, with a made-up one and as a teacher who doesn't own the class.
- **A class is deleted with one row.** Every table about classes points at `classes` with `on delete cascade`, and a new one must do the same. A test looks in every table, and fails when a new one is neither filled by the test nor listed as having nothing to do with classes. The server checks the written name of the class too, not only the page.
- **A removed student is deleted at once.** The page keeps what the undo needs, and sends it back if it is pressed. In the database, only the published plan then holds the name, until it is published again. The locked backups hold it until the oldest are removed ([SERVER.md](SERVER.md#when-a-class-is-deleted)).

## Class codes

- **Someone who guesses is slowed down.** After 40 wrong codes in ten minutes, every wrong answer to that address waits two seconds, and when a hundred are waiting the rest are turned away. A right code never waits, or one student with a script could keep the whole class out. The count is in memory, so it starts again after an update. The web server in front must add the caller's address as the last one in `X-Forwarded-For`.
- **The address in a QR code comes from the setting `APP_ADDRESS`,** never from the request, where a visitor can write what they want. The code is drawn in the page, so the link isn't sent to anyone.
- `Referrer-Policy` is `same-origin`, which never passes a class code on to another site. `no-referrer` would make Next.js refuse our own forms when JavaScript hasn't loaded.

## The login

Why it is our own: [ADR-0005](adr/0005-login-without-a-framework.md). What the teacher meets: [PRODUCT.md](PRODUCT.md#people-and-access).

**Password**

- Stored with Argon2id, 46 MiB and two passes, which is twice the work that [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) asks for as the least. Each stored password remembers what it was made with, so this can be raised. At most 1,000 characters.
- **Guessing tells nothing.** The answer and the time it takes are the same for a wrong email, a wrong password and an app without an account. After ten wrong passwords in ten minutes, an address waits three seconds for each answer. Someone who sends many at once can still try about eight a second, so what really protects the login is a long password that isn't a known sentence.
- **Three passwords are checked at a time,** because Argon2id uses a lot of memory on purpose. Two places are for new devices, with one for each address, and the last is for known devices, with one for each device. The rest are turned away before the work starts.

**Keys in the browser**

- **A login has a random key** in a cookie that scripts can't read and only the app's own address gets. The database keeps a SHA-256 fingerprint, which is enough for a long random key. It ends when the teacher logs out, when the password or phone is changed, and after 30 days without use.
- **A known device has a second key,** which stays when the teacher logs out and lasts for 30 days after it was last used. It gets a new one when a code is typed, in case someone has copied the old one. Two teachers can share a computer, and both are then known on it. A new phone or password makes the app forget all of that teacher's devices.
- **Between the password and the code** there is a third key, which is worth nothing but a try at the code. It lasts for ten minutes.
- A login that never had a code opens nothing.
- **The cookie is the safest kind unless `ALLOW_HTTP` is set,** which is only for your own computer.
- **The email is only there to log in with,** and for mail about a forgotten password one day. The teacher's own pages show the part before the @, and the rest is never sent to them, because the class can see the bar on the big screen. After a wrong try, it is kept for five minutes in a cookie that scripts can't read. It is never put in the address, because addresses end up in logs.

**Codes from the phone**

- A code can only be used once. After 5 wrong codes in 15 minutes, new codes are refused without being looked at, also right ones. They are counted for the account, in the database, one at a time. Only someone who has just given the right password can try a code, and known devices aren't affected.
- **The key behind the codes is locked** with AES-256-GCM. Its password, `PHONE_PASSWORD`, is only in the server's settings, so a copy of the database isn't enough to make codes. It has to be random.

**Forms and requests**

- The login page stands on the address that was asked for, with the answer 401. It is an ordinary form without scripts. The browser tells which site a form comes from, and only our own may log in or out. Saving and publishing only take JSON, which other sites can't send.
- **A request to the teacher's addresses can be 20 KB at most.** Next.js's own limit is 10 MB, and the security review used that to fill the memory and stop the app.

**Accounts** are made by `scripts/teacher.mjs` on the server, never on a page. It only connects a phone when a code from it is right. The same command helps when the phone is lost, so there are no rescue codes to lose. If a code is from another time, it says how far apart the clocks are, or what its own clock says. Less than a minute can pass unnoticed.

### Known weaknesses

- **The quiet line about the rules on a shared screen.** When the teacher moves someone by hand, it comes and goes at once. A student who watches can guess which pair a rule is about. It names nobody, and the user chose it over a message that pops up (2027-01-02).
- **Locks that are in the way of a rule, on a shared screen.** "Bland igen" then says that the rules can't all be followed, and the padlocks are in sight. If only two are locked, a student can guess that the rule is about one of them. The message names nobody and doesn't mention locks.
- **A shared computer.** For 30 days after a code was typed there, the password alone is enough on that computer, also for a student who has seen it. Someone who copies the device's key can use it elsewhere together with the password. A new password or phone stops both.
- **Someone who has the password** can try 480 codes a day, and three codes are right at any time. That is about one chance in 700 each day, and 4% in a month without a break. It also keeps the teacher from confirming new devices for as long as it lasts. A new password stops both, and ticket 44 tells the teacher about it.
- **A student who guesses passwords without a break** on the school's network can keep a new device from logging in there, because the whole school shares one address. Mobile data is the way around it.
