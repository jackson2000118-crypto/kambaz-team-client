"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage } from "../../api/http";
import { useAccountContext } from "../AccountContext";
import * as accountClient from "../client";

export default function Signup() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<accountClient.SignupRole>("STUDENT");
  const { setCurrentUser } = useAccountContext();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signup = async () => {
    if (!username.trim() || !password) {
      setError("Username and password are required.");
      return;
    }

    setError(null);
    setPending(true);

    try {
      const current = await accountClient.signup({
        username: username.trim(),
        password,
      }, role);
      setCurrentUser(current);
      setPassword("");
      router.push("/account/profile");
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to sign up."));
    } finally {
      setPending(false);
    }
  };

  return (
    <div id="wd-signup-screen" className="max-w-sm">
      <h1 className="mb-3 text-2xl font-semibold">Sign up</h1>
      <input
        id="wd-username"
        placeholder="username"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <input
        id="wd-password"
        placeholder="password"
        type="password"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <select
        id="wd-role"
        className="mb-2 w-full rounded border border-neutral-300 px-3 py-2"
        value={role}
        onChange={(event) =>
          setRole(event.target.value === "FACULTY" ? "FACULTY" : "STUDENT")
        }
      >
        <option value="STUDENT">Student</option>
        <option value="FACULTY">Faculty</option>
      </select>
      <button
        type="button"
        onClick={() => void signup()}
        disabled={pending}
        id="wd-signup-btn"
        className="mb-2 block w-full rounded bg-blue-600 px-3 py-2 text-center text-white hover:bg-blue-700 disabled:bg-neutral-400"
      >
        {pending ? "Signing up…" : "Sign up"}
      </button>{" "}
      <Link href="/account/signin" id="wd-signin-link">
        Sign in
      </Link>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
