import Link from "next/link";

const frontend = "https://github.com/jackson2000118-crypto/kambaz-team-client";
const backend = "https://github.com/Lu-Lou-Lou/kambaz-final-server";
const team = ["Beiyi Xu", "Min-Hsun Hsieh", "Ying-Lou Lu", "Yu Chen"];

export default function LandingPage() {
  return (
    <main className="min-h-screen border-t-8 border-red-800 bg-white text-neutral-900">
      <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
        <p className="font-semibold text-red-800">Northeastern University</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
          Kambaz Quizzes — Final Project
        </h1>
        <p className="mt-3 text-neutral-600">CS5610-02 — Web Development · Fall 2026</p>
        <p className="mt-6 max-w-xl text-lg leading-relaxed">
          Faculty build, preview, and publish course quizzes. Students enroll, take quizzes,
          and review the results of their latest attempt.
        </p>
        <Link href="/launch" className="mt-7 inline-flex rounded-md bg-red-800 px-5 py-3 font-semibold text-white hover:bg-red-900">
          Launch Kambaz
        </Link>
        <div className="mt-10 grid gap-6 border-t border-neutral-200 pt-6 sm:grid-cols-2">
          <section>
            <h2 className="text-lg font-semibold">Team members</h2>
            <ul className="mt-2 space-y-1">
              {team.map((name) => <li key={name}>{name}</li>)}
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold">Source and documentation</h2>
            <ul className="mt-2 space-y-1 text-red-800">
              <li><a className="underline" href={frontend}>Frontend repository</a></li>
              <li><a className="underline" href={backend}>Backend repository</a></li>
              <li><a className="underline" href={`${frontend}/blob/main/docs/PROJECT_GUIDE.md`}>Design document and user guide</a></li>
              <li><a className="underline" href={`${backend}/blob/main/docs/API_CONTRACT.md`}>API reference</a></li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
