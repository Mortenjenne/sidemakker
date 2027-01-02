# The student page is finished HTML from a route handler

An ordinary Next.js page always gets scripts, and the student page must have none. So it is a route handler (`route.tsx`) that turns React into finished HTML. Next.js only allows `react-dom/server` there when it is imported while the app runs, which is one line in `src/app/_lib/plain-html.ts`. The login page is made the same way, because Next.js's own page system took three times as long.
