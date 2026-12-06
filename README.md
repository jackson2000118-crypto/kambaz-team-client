# Kambaz Quizzes

CS5610-02 Web Development final project at Northeastern University, Fall 2026.

Faculty create courses and publish quizzes. Students enroll, take quizzes, and review their latest completed attempt.

## Run locally

Use Node.js 24. Start the companion backend on port 4000, then run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000 and select **Launch Kambaz**. To use a different API origin, set `NEXT_PUBLIC_HTTP_SERVER` in `.env.local` and restart or rebuild. The backend's `CLIENT_URL` must match the browser's origin.

- [Design document and user guide](docs/PROJECT_GUIDE.md)
- [Backend repository and setup](https://github.com/Lu-Lou-Lou/kambaz-final-server)

Run `npm run lint` and `npm run build` before release.
