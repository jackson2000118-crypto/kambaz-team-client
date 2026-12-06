"use client";

import { redirect } from "next/navigation";
import { useAccountContext } from "../account/AccountContext";

export default function LaunchPage() {
  const { currentUser } = useAccountContext();
  redirect(currentUser ? "/dashboard" : "/account/signin");
}
