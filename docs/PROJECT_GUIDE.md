# Kambaz Quizzes design document and user guide

Northeastern University · CS5610-02 Web Development · Fall 2026

**Team** — Beiyi Xu, Min-Hsun Hsieh, Ying-Lou Lu, and Yu Chen

## Goals and architecture

Kambaz Quizzes lets faculty author course assessments and lets students take them and review their latest scores. The Next.js App Router and React render the interface with HTML, CSS, and Tailwind. Zustand holds shared course state. Tiptap edits rich question prompts. An Express API in the [backend repository](https://github.com/Lu-Lou-Lou/kambaz-final-server) handles validation, authorization, and grading. Mongoose persists users, courses, enrollments, quizzes, questions, attempts, and sessions in MongoDB.

The browser sends credentialed API requests. On signup or signin the API creates a session with an HTTP-only cookie. On reload the frontend calls the profile endpoint, and the API reloads the user and role from the session. Course ownership or enrollment gates access. Student question responses exclude answer keys and quiz passcodes.

Each student attempt captures the questions and grading keys at start so later faculty edits do not change historical grading or review. The grading API accepts answers until the earlier of the time limit and availability close. On expiry it grades the answers it previously accepted. MongoDB retains earlier attempts and the student review endpoint returns the latest completed one.

## Local setup

Use Node.js 24. Run `npm ci` in each repository. In the backend, copy `.env.example` to `.env` and run `npm run dev`. The API defaults to port 4000 and the allowed frontend to http://localhost:3000. For persistent local testing, set `DATABASE_CONNECTION_STRING` to a dedicated test database and set a stable `SESSION_SECRET`. Local development without MongoDB resets data and sessions on restart.

In the frontend run `npm run dev`. Set `NEXT_PUBLIC_HTTP_SERVER` in `.env.local` if the API uses an origin other than http://localhost:4000. Update the backend `CLIENT_URL` if the frontend uses another origin.

## Faculty workflow

1. Launch Kambaz, sign up as **Faculty**, and open the Dashboard. Add a course. To revise its details, choose **Edit** on the course card and use **Update**.
2. Open the course Home, select **Quizzes**, and click **+ Quiz**. Set the title, description, availability, and attempt rules in **Details**.
3. Open **Questions** and choose **New Question**. Select multiple choice, true/false, or fill in the blank. Enter a title, prompt, points, and answer key. Save each question to update the quiz total.
4. Save quiz details and open **Preview** on the detail page. Answer the quiz and submit to see the score and correctness feedback. Preview answers are ephemeral.
5. Publish from the list or choose **Save and Publish** in the Details editor.

## Student workflow

1. Sign up as **Student**. On the Dashboard, choose **Browse Courses** and enroll. Return to **My Courses** and open the course.
2. Select **Quizzes**, open an available quiz, and choose **Take Quiz**. Enter the access code if one is required. Answers save during the attempt.
3. Submit before the countdown ends. If time runs out, the score uses answers already accepted by the server. Open **View Results** to see your latest completed attempt, submission time, score, and per-question feedback. Correct answers are shown according to the faculty settings. Retake the quiz if it is open and attempts remain.

## Known limitations

Modules and Assignments are inherited read-only examples in the frontend. The webcam setting displays an acknowledgment. Preview reflects the current quiz, and the backend is designed for one API instance.

## Deployment

1. On Render, use the backend repository root and Node.js 24. Set the build command to `npm ci && npm run build` and start command to `npm start`. Set `SERVER_ENV=production`, `DATABASE_CONNECTION_STRING`, `SESSION_SECRET`, and `CLIENT_URL` to the exact HTTPS frontend origin. Render supplies `PORT`. Follow the backend README's fixture-account steps before publishing the source.
2. On Vercel, use the frontend repository root, Next.js preset, and Node.js 24. Set `NEXT_PUBLIC_HTTP_SERVER` to the HTTPS API origin before building with `npm run build`.
3. Check `/api/health`, then verify signin and profile restoration in separate faculty and student browser profiles, along with course enrollment, quiz taking, and result review. HTTPS is required for production cookies. Test cross-site cookie policies when hosts use unrelated domains.
