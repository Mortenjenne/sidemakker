# Going live

**Status: built and rehearsed in containers, but switched off.** Nothing is published and no server is contacted until the user has done what is under "Before the first time". Real addresses, names and passwords are never written here, because the repository is public.

## What happens after a merge

1. The gate builds the app, tries it in a browser, and rehearses everything below in containers.
2. When main has passed, GitHub keeps that same build as an image named after its commit.
3. GitHub's key asks the server for one thing: `deploy` and the commit. The key can do nothing else.
4. The server works on by itself from here, so a lost connection can't stop it halfway. It makes a backup, brings the database up to date and starts the new version.
5. It checks that the new version answers, that it is the right one, that a wrong code and the teacher's page behave as they should, and that the app can't reach anything but its own database.
6. If any of it fails, the version before comes back by itself. If the server itself was cut off halfway, the next run puts the good version back first. The run on GitHub turns red, and GitHub sends a mail about it.
7. A script measures the answer time, errors and page size, and shows them next to the numbers from before.

There is a break of a few seconds while the versions change.

## The scripts in `server/`

| Script           | What it does                                                                     |
| ---------------- | -------------------------------------------------------------------------------- |
| `network.sh`     | Makes the closed network. Run it as an administrator, also after every restart   |
| `deploy.sh`      | Puts one version live, or goes back                                              |
| `check.sh`       | Asks the running app if it is well                                               |
| `backup.sh`      | Writes a locked copy of the database, and removes the oldest ones                |
| `open-backup.sh` | Opens a backup, for `pg_restore`                                                 |
| `key-command.sh` | The only thing that GitHub's key can start                                       |
| `rehearsal.sh`   | Plays through all of it in containers, also what must go wrong. Not for a server |

Try it yourself with Docker on Linux: `pnpm build && sudo --preserve-env=PATH server/rehearsal.sh`.

## Before the first time

Only the user can do this. Claude can help on the user's own computer, one step at a time.

**On the server**

1. Docker 28 or newer, `gpg` and `curl`.
2. A user for going live, without a password. The folder `server/` is copied to the server, and belongs to the administrator, so that user can't change the scripts. Being allowed to use Docker is the same as being an administrator, so that user must have no other way in than the key.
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
   revoke execute on function lo_create(oid), lo_creat(integer), lo_from_bytea(oid, bytea) from public;
   ```

   The last line is run inside the new database. In `pg_hba.conf`, both users may only open `sidemakker`, and only from the app's address.

7. The web server in front:
   - sends requests on to the app's address on port 3000, with HTTPS on the outside
   - sets `X-Forwarded-For` to the caller's address and replaces whatever came along. The limits on guessing trust that address
   - replaces `X-Forwarded-Host` with the app's own name. Next.js trusts it when a form is sent
   - refuses requests larger than 1 MB, and limits how many one address can send at once
   - doesn't write the addresses under `/plan/` in its log, because they hold the class codes

8. A teacher's password of at least 20 characters. With a shorter one the page stays closed. It stands in for a real login, which is a later ticket.
9. GitHub's key in `authorized_keys`, with the line from the top of `key-command.sh`.

**On GitHub**

1. An environment called `live` that only main can use, with the secrets `LIVE_SSH_KEY`, `LIVE_SSH_TARGET`, `LIVE_KNOWN_HOSTS`, `LIVE_ADDRESS` and, if a made-up plan is published, `LIVE_PLAN_PATH`.
2. The variable `GO_LIVE` set to `yes`, for the whole repository. This is what switches it on.

**Then**

- Send out a version that is broken on purpose, and see the old one come back.
- Restore the newest backup into an empty database, and look at it.
- Copy the backups to somewhere else every night, and keep the key in a third place.

## If something is wrong

| What                            | Do this                                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The run on GitHub is red        | Read its last lines. The version before is already back, unless they say otherwise. The reason is in the newest log on the server |
| Go back to an older version     | `./deploy.sh` with its commit. The database is not taken back                                                                     |
| The database must be taken back | Restore a backup into an empty database, and change the name in the two files                                                     |
| Nothing answers after a restart | `sudo ./network.sh`, and then `docker start` with the app's name                                                                  |

A change to the database must also work with the version before it, because that is the one that comes back. So first add, and remove only in a later version.
