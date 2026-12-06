"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAccountContext } from "./account/AccountContext";

export default function Kambaz() {
  const { currentUser } = useAccountContext();
  const router = useRouter();

  useEffect(() => {
    router.replace(currentUser ? "/dashboard" : "/account/signin");
  }, [currentUser, router]);

  return <p className="p-4 text-neutral-600">Opening Kambaz…</p>;
}
