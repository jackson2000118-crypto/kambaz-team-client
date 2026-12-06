"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ApiError, errorMessage } from "../api/http";
import { useAccountContext, type SessionUser } from "./AccountContext";
import * as accountClient from "./client";

type SessionState =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "error"; message: string };

type SessionLoadResult =
  | { kind: "authenticated"; user: SessionUser }
  | { kind: "anonymous" }
  | { kind: "error"; message: string };

const loadSession = async (): Promise<SessionLoadResult> => {
  try {
    return { kind: "authenticated", user: await accountClient.profile() };
  } catch (error: unknown) {
    if (error instanceof ApiError && error.status === 401) {
      return { kind: "anonymous" };
    }

    return {
      kind: "error",
      message: errorMessage(error, "Unable to connect to the Kambaz server."),
    };
  }
};

export default function Session({ children }: { children: ReactNode }) {
  const { setCurrentUser } = useAccountContext();
  const [state, setState] = useState<SessionState>({ kind: "loading" });

  const applyResult = useCallback((result: SessionLoadResult) => {
    if (result.kind === "authenticated") {
      setCurrentUser(result.user);
      setState({ kind: "ready" });
      return;
    }

    if (result.kind === "anonymous") {
      setCurrentUser(null);
      setState({ kind: "ready" });
      return;
    }

    setState({ kind: "error", message: result.message });
  }, [setCurrentUser]);

  useEffect(() => {
    let cancelled = false;
    void loadSession().then((result) => {
      if (!cancelled) applyResult(result);
    });

    return () => {
      cancelled = true;
    };
  }, [applyResult]);

  if (state.kind === "loading") {
    return <p className="p-4 text-neutral-600">Restoring session…</p>;
  }

  if (state.kind === "error") {
    return (
      <div className="m-4 rounded border border-red-300 bg-red-50 p-4 text-red-900">
        <p>{state.message}</p>
        <p className="mt-1 text-sm">
          Start the team backend and confirm NEXT_PUBLIC_HTTP_SERVER points to it.
        </p>
        <button
          type="button"
          onClick={() => {
            setState({ kind: "loading" });
            void loadSession().then(applyResult);
          }}
          className="mt-3 rounded bg-red-600 px-4 py-2 font-medium text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return children;
}
