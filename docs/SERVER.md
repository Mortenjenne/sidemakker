# Going live

**Status: built, rehearsed in containers, and set up on the server on 2026-12-31.** Whether it is switched on is decided by the variable `GO_LIVE` on GitHub. Only made-up classes may be on it until everything under "Before real names" is done. Real addresses, names and passwords are never written here, because the repository is public.

## What happens after a merge

1. The gate builds the app, tries it in a browser, and rehearses everything below in containers.
2. When main has passed, GitHub keeps that same build as an image named after its commit.
3. GitHub's key asks the server for one thing: `deploy` and the commit. Besides that, the key can only ask for `measure`.
4. The server works on by itself from here, so a lost connection can't stop it halfway. It makes a backup, brings the database up to date and starts the new version.
5. It checks that the new version answers, that it is the right one, that a wrong code and the login behave as they should, and that the app can't reach the server itself or the internet. On its closed network there is only its database, and the web server if that runs in a container.
6. If any of it fails, the version before comes back by itself. If the server itself was cut off halfway, the next run puts the good version back first. The run on GitHub turns red, and GitHub sends a mail about it.
7. A script measures the answer time, errors and page size, and shows them next to the numbers from before.
8. Afterwards, and every night, the server measures itself with `measure`, and GitHub keeps one issue about the pages that are too slow. Only numbers are sent back.

There is a break of a few seconds while the versions change.

## The scripts in `server/`

| Script           | What it does                                                                     |
| ---------------- | -------------------------------------------------------------------------------- |
| `network.sh`     | Makes the closed network. Run it as an administrator, also after every restart   |
| `deploy.sh`      | Puts one version live, or goes back                                              |
| `check.sh`       | Asks the running app if it is well                                               |
| `backup.sh`      | Writes a locked copy of the database, and removes the oldest ones                |
| `open-backup.sh` | Opens a backup, for `pg_restore`                                                 |
| `measure.sh`     | Measures the pages from beside the app, and writes only numbers                  |
| `key-command.sh` | The only thing that GitHub's key can start                                       |
| `rehearsal.sh`   | Plays through all of it in containers, also what must go wrong. Not for a server |

Try it yourself with Docker on Linux: `pnpm build && sudo --preserve-env=PATH server/rehearsal.sh`. The gate runs it in two halves at the same time, `going-live` and `staying-live`.

## Before the first time

Only the user can do this. Claude can help on the user's own computer, one step at a time.

**On the server**

1. Docker 28 or newer, `gpg` and `curl`.
2. A user for going live, without a password. The folder `server/` is copied to the server, and belongs to the administrator, so that user can't change the scripts. Being allowed to use Docker is the same as being an administrator, so that user must have no other way in than the key. The one thing in the folder that the user must own is an empty file called `.deploy-lock`, or no version can go live.
3. The folder for the logs, which can hold names and addresses. GitHub is only told in fixed sentences what happened, because its logs are public.
4. `settings.example` copied to `settings` and filled in. The two files with passwords and the backup's key are readable only by the user for going live.
5. `network.sh`, and a line that runs it again whenever the server restarts. Without it the app could talk to other programs on the server, and the check would refuse the next version.
6. The database on that network, reachable for the app and nobody else. An administrator makes the two database users first, each with its own long password:

   ```sql
   create role sidemakker_owner login password '...';
   create role sidemakker_student login password '...';
   alter role sidemakker_student set default_transaction_read_only = on;
   alter role sidemakker_student set statement_timeout = '3s';
   create database sidemakker owner sidemakker_owner;
   revoke all on database sidemakker from public;
   grant connect on database sidemakker to sidemakker_student;
   revoke execute on function lo_create(oid), lo_creat(integer), lo_from_bytea(oid, bytea) from public;
   ```

   The last line is run inside the new database. In `pg_hba.conf`, both users may only open `sidemakker`, and only from the closed network. The app's own address is not enough, because changes to the database are made from a container beside it. These three lines go above the others, in this order, with the range from `SUBNET` in `settings`:

   ```text
   host sidemakker sidemakker_owner,sidemakker_student SUBNET scram-sha-256
   host all        all                                 SUBNET reject
   host all        sidemakker_owner,sidemakker_student all    reject
   ```

   The second one keeps everyone else, also the administrator, from logging in from there. Then run `select pg_reload_conf();`, or nothing changes, and look in `pg_hba_file_rules` for mistakes. If a Postgres is shared, every app needs an ordinary user of its own, because an administrator can read everything.

7. The web server in front:
   - sends requests on to the app's address on port 3000, with HTTPS on the outside
   - sets `X-Forwarded-For` to the caller's address and replaces whatever came along. The limits on guessing trust that address
   - replaces `X-Forwarded-Host` with the app's own name. Next.js trusts it when a form is sent
   - packs what it sends, because the app doesn't. In Caddy that is the line `encode zstd gzip`
   - refuses requests larger than 1 MB
   - limits how many one address can send at once. In Caddy that takes an extra module
   - doesn't write the addresses under `/plan/` in its log, because they hold the class codes. The log of errors counts too. In Caddy, `handle_errors` isn't enough, because a connection that is cut off is logged anyway: a `filter` on the log must also take them out of `request>uri` and the `Referer`
   - if it runs in a container, is on the closed network as well. Write that in its compose file, and the same for the database, or they lose their place when they are made anew

8. HTTPS, or nobody can log in: the login's cookie is only sent over HTTPS. `ALLOW_HTTP` is for your own computer and must never be in the settings here.
9. GitHub's key in `authorized_keys`, with the line from the top of `key-command.sh`.

**On GitHub**

1. An environment called `live` that only main can use, with the secrets `LIVE_SSH_KEY`, `LIVE_SSH_TARGET`, `LIVE_KNOWN_HOSTS`, `LIVE_ADDRESS` and, if a made-up plan is published, `LIVE_PLAN_PATH`.
2. The variable `GO_LIVE` set to `yes`, for the whole repository. This is what switches it on.

**The first time a version goes live,** GitHub makes the image private, so the server can't fetch it and the run turns red. Make the image public under the package's settings on GitHub, and run the job again. There are no passwords in it: the rehearsal looks for settings in every image.

**The teachers' accounts**

There is no page for making it. When the first version is live, run this on the server. It asks for your email and for a password of at least 20 characters, such as five random words. Don't use a sentence that others know. The password isn't shown while you type. Then it shows a QR code to scan with an authenticator app, such as Apple's Passwords, and asks for the six digits that the app shows:

```sh
docker exec -it sidemakker node scripts/teacher.mjs
```

Run it once for each teacher. The first account gets the made-up classes, and each teacher only sees their own. With an email that has an account already, the same command sets a new password, for example when the old one is forgotten or someone else has seen it, or connects another phone when the old one is lost. Press Enter at the password to keep it. That teacher's devices then have to log in again, with a code. Clear the window afterwards, because the QR code can still be scanned there. The command tells which of the two it did, so a misspelled email is noticed.

If an account was made while an older version was back, run the command once more with the same email before you make another account. Otherwise it has no classes. The same goes for a new password that was set while an older version was back: that version doesn't know about the devices that are remembered, so it can't forget them.

A new email is always a new account, and never closes the old one. If someone has seen a password, set a new one with the same email. Check the email of the very first account well, because it gets the classes and there is no command yet for moving them.

**When the login replaces the shared password (once)**

1. Let the version with the login go live, and make the account at once. Until then nobody can open the teacher's page. Students notice nothing.
2. Then copy the new `check.sh` to the server. Not before: it would say no to the old version if that one had to come back.
3. Keep `TEACHER_PASSWORD` in the app's settings until one more version is live. The old version needs it if it comes back.

**When the login starts to ask for a code (once)**

1. Before the version goes live, add `PHONE_PASSWORD` to the app's settings. Make it with `openssl rand -hex 32`, and keep a copy together with the backup's key. Without it no phone can be connected. The version that is live doesn't mind it.
2. Let the version go live. Every device is logged out, and nobody can log in until their phone is connected. Students notice nothing.
3. Run the command under "The teachers' accounts" at once for each teacher, with the email they have. Press Enter to keep the password, and scan the QR code.

If `PHONE_PASSWORD` is lost or changed, every phone must be connected again in the same way.

**When the server starts to measure itself (once)**

Do this before the change is merged, or the first measurements fail. Nothing else is affected.

1. Publish a class with made-up names, and write its page in `settings` as `MEASURE_PLAN=/plan/` and the code.
2. Copy `measure.sh` and the new `key-command.sh` to the folder `server/` on the server. They belong to the administrator and can be run by everyone, like the others.

**When classes get QR codes (once)**

1. Before the version goes live, add `APP_ADDRESS` to the app's settings: `https://` and the name that people use. The version that is live doesn't mind it. Without it everything else works, and the teacher is told that there is no QR code.
2. Copy the new `check.sh` to the server. From then on, a version whose QR codes would lead somewhere else doesn't stay.
3. Don't delete the class in `MEASURE_PLAN` and `LIVE_PLAN_PATH`, or give it a new code, without changing it there too, or the next measurement fails.

**Then**

- Send out a version that is broken on purpose, and see the old one come back.
- Restore the newest backup into an empty database, and look at it.
- Copy the backups to somewhere else every night, and keep the key in a third place.

## When a class is deleted

The app can't read it any more, but the backups that were made before still hold it. They are locked, and `backup.sh` keeps the newest 30, or as many as `BACKUPS_TO_KEEP` in `settings` says. One is made each time a version goes live. **There is no time limit yet:** if no new versions go live, the old backups stay. Copies that were moved somewhere else must be removed there as well. On the server's own disk, Postgres can also take a while to clear away what was deleted.

## Before real names

Go through all of this guide once more, also what can wait while the classes are made up. The [plan](../tasks/plan.md) has the rest under "Before real names".

## If something is wrong

| What                            | Do this                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The run on GitHub is red        | Read its last lines. The version before is already back, unless they say otherwise. The reason is in the newest log on the server                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| The teacher can't log in        | If it says that many passwords are being tried, use a device that is known already, use mobile data or wait. After too many wrong codes, wait 15 minutes. Otherwise set a new password or connect the phone again with the command under "The teachers' accounts"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| No code is right                | The server's clock may be wrong. `timedatectl` shows it. The command under "The teachers' accounts" says how far apart it is from the phone's                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Go back to an older version     | `./deploy.sh` with its commit. The database is not taken back. **Once there are two accounts, never go back to before ticket 45:** the older version shows every class to every teacher Before ticket 23, no codes are asked for. Before ticket 34, tables are drawn as if they all faced the board, and can be put on top of turned ones. Their angles are kept, so afterwards look through "Ret bordene" and publish again. Before ticket 35, tables are numbered by their place in the row, so once one has been removed, the numbers can be wrong, also for the students, and a page that was open since before then can save students at the wrong table. The true numbers are kept, so afterwards look through the plans and publish again. |
| The database must be taken back | Restore a backup into an empty database, and change the name in the two files. Class codes that were stopped after the backup work again, so those classes need a new code once more. Classes that were deleted after the backup are back, so ask each teacher to look through their list and delete them again. Remove the old database afterwards                                                                                                                                                                                                                                                                                                                                                                                               |
| The run called Speed is red     | It couldn't be measured. The reason is in `measure.log` in the folder for the logs. If a new version went live in the middle of it, run it again                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Nothing answers after a restart | `sudo ./network.sh`, and then `docker start` with the app's name                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

A change to the database must also work with the version before it, because that is the one that comes back. So first add, and remove only in a later version.
