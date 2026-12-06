"use client";

import Link from "next/link";
import { AiOutlineDashboard } from "react-icons/ai";
import { FaRegCircleUser } from "react-icons/fa6";

export default function KambazNavigation() {
  return (
    <nav
      id="wd-kambaz-navigation"
      className="flex items-center gap-4 bg-black px-3 md:fixed md:bottom-0 md:left-0 md:top-0 md:z-20 md:block md:w-[120px] md:px-0"
    >
      <Link
        href="/"
        id="wd-neu-link"
        className="block py-3 text-center text-sm font-bold text-red-600 no-underline"
      >
        Kambaz
      </Link>
      <Link
        href="/account"
        id="wd-account-link"
        className="block bg-black py-3 text-center text-sm text-white no-underline"
      >
        <FaRegCircleUser className="inline-block text-3xl text-white" />
        <br />
        Account
      </Link>
      <Link
        href="/dashboard"
        id="wd-dashboard-link"
        className="block bg-white py-3 text-center text-sm text-red-600 no-underline"
      >
        <AiOutlineDashboard className="inline-block text-3xl text-red-600" />
        <br />
        Dashboard
      </Link>
    </nav>
  );
}
