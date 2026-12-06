"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccountContext } from "./AccountContext";

export default function AccountNavigation() {
  const pathname = usePathname() ?? "";
  const { currentUser } = useAccountContext();
  const links = currentUser
    ? [{ path: "/account/profile", id: "wd-account-profile-link", label: "Profile" }]
    : [
        { path: "/account/signin", id: "wd-account-signin-link", label: "Signin" },
        { path: "/account/signup", id: "wd-account-signup-link", label: "Signup" },
      ];

  return (
    <div id="wd-account-navigation" className="wd list-group rounded-none text-lg">
      {links.map(({ path, id, label }) => (
        <Link
          key={path}
          href={path}
          id={id}
          className={pathname === path ? "list-group-item active border-0" : "list-group-item border-0 text-red-600"}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
