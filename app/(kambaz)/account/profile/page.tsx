"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage } from "../../api/http";
import { useAccountContext, type SessionUser } from "../AccountContext";
import * as accountClient from "../client";

type ProfileDraft = SessionUser & { dob?: string };

export default function Profile() {
  const { currentUser, setCurrentUser } = useAccountContext();
  const [profile, setProfile] = useState<ProfileDraft | null>(() =>
    currentUser ? { ...currentUser, dob: currentUser.dob ?? "" } : null,
  );
  const [password, setPassword] = useState("");
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<
    "update" | "signout" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      router.replace("/account/signin");
    }
  }, [currentUser, router]);

  const updateProfile = async () => {
    if (!profile) return;
    setError(null);
    setPendingAction("update");

    try {
      const updated = await accountClient.updateProfile({
        _id: profile._id,
        username: profile.username,
        ...(password ? { password } : {}),
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        dob: profile.dob ?? "",
      });
      setCurrentUser(updated);
      setProfile({ ...updated, dob: updated.dob ?? "" });
      setPassword("");
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to update the profile."));
    } finally {
      setPendingAction(null);
    }
  };

  const signout = async () => {
    setError(null);
    setPendingAction("signout");

    try {
      await accountClient.signout();
      setCurrentUser(null);
      router.push("/account/signin");
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to sign out."));
      setPendingAction(null);
    }
  };

  if (!profile) return null;
  return (
    <div id="wd-profile-screen" className="max-w-sm">
      <h1 className="mb-3 text-2xl font-semibold">Profile</h1>
      <div className="flex flex-col gap-3">
        <label htmlFor="wd-username" className="grid gap-1 text-sm font-medium">
          Username
          <input
            id="wd-username"
            className="wd-username w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
            value={profile.username}
            onChange={(e) => setProfile({ ...profile, username: e.target.value })}
          />
        </label>
        <label htmlFor="wd-firstname" className="grid gap-1 text-sm font-medium">
          First name
          <input
            id="wd-firstname"
            className="w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
            value={profile.firstName}
            onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
          />
        </label>
        <label htmlFor="wd-lastname" className="grid gap-1 text-sm font-medium">
          Last name
          <input
            id="wd-lastname"
            className="w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
            value={profile.lastName}
            onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
          />
        </label>
        <label htmlFor="wd-email" className="grid gap-1 text-sm font-medium">
          Email
          <input
            id="wd-email"
            type="email"
            className="w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
          />
        </label>
        <label htmlFor="wd-dob" className="grid gap-1 text-sm font-medium">
          Date of birth
          <input
            id="wd-dob"
            type="date"
            className="w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
            value={profile.dob ?? ""}
            onChange={(e) => setProfile({ ...profile, dob: e.target.value })}
          />
        </label>
        <label htmlFor="wd-role" className="grid gap-1 text-sm font-medium">
          Role
          <select
            id="wd-role"
            disabled
            className="w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
            value={profile.role}
          >
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
            <option value="FACULTY">Faculty</option>
            <option value="STUDENT">Student</option>
            <option value="TA">TA</option>
          </select>
        </label>
        <div className="grid gap-1 border-t border-neutral-200 pt-3">
          <label htmlFor="wd-password" className="text-sm font-medium">New password (optional)</label>
          <input
            id="wd-password"
            type="password"
            autoComplete="new-password"
            aria-describedby="wd-password-help"
            className="wd-password w-full rounded border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p id="wd-password-help" className="text-sm text-neutral-600">
            Leave blank to keep your current password.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void updateProfile()}
          disabled={pendingAction !== null}
          id="wd-update-profile-btn"
          className="w-full rounded bg-blue-600 py-2 text-center text-sm font-medium text-white hover:bg-blue-700 disabled:bg-neutral-400"
        >
          {pendingAction === "update" ? "Saving…" : "Save profile"}
        </button>
        <button
          type="button"
          onClick={() => void signout()}
          disabled={pendingAction !== null}
          id="wd-signout-btn"
          className="w-full rounded bg-red-600 py-2 text-center text-sm font-medium text-white hover:bg-red-700 disabled:bg-neutral-400"
        >
          {pendingAction === "signout" ? "Signing out…" : "Sign out"}
        </button>
        {error && <p className="text-sm text-red-700">{error}</p>}
      </div>
    </div>
  );
}
