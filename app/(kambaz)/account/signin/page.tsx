"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage } from "../../api/http";
import { useAccountContext } from "../AccountContext";
import * as accountClient from "../client";

export default function Signin() {
  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
  });
  const { setCurrentUser } = useAccountContext();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signin = async () => {
    setError(null);
    setPending(true);

    try {
      const user = await accountClient.signin(credentials);
      setCurrentUser(user);
      setCredentials({ username: "", password: "" });
      router.push("/dashboard");
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to sign in."));
    } finally {
      setPending(false);
    }
  };

  return (
    <div id="wd-signin-screen" className="max-w-sm">
      <h1 className="mb-3 text-2xl font-semibold">Sign in</h1>
      <div className="flex flex-col gap-3">
        <input
          placeholder="username"
          id="wd-username"
          className="wd-username w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
          value={credentials.username}
          onChange={(e) =>
            setCredentials({ ...credentials, username: e.target.value })
          }
        />
        <input
          placeholder="password"
          type="password"
          id="wd-password"
          className="wd-password w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
          value={credentials.password}
          onChange={(e) =>
            setCredentials({ ...credentials, password: e.target.value })
          }
        />
        <button
          type="button"
          onClick={() => void signin()}
          disabled={pending}
          id="wd-signin-btn"
          className="w-full rounded bg-blue-600 px-3 py-2 text-center text-white hover:bg-blue-700 disabled:bg-neutral-400"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <Link
          href="/account/signup"
          id="wd-signup-link"
          className="text-sm text-red-600 hover:underline"
        >
          Sign up
        </Link>
      </div>
    </div>
  );
}
