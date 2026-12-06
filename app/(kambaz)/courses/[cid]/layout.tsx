"use client";

import { ReactNode, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { FaAlignJustify } from "react-icons/fa6";
import CourseNavigation from "./Navigation";
import Breadcrumb from "./Breadcrumb";
import { useCoursesStore } from "../../store/coursesStore";
import { useAccountContext } from "../../account/AccountContext";
import { ApiError, errorMessage } from "../../api/http";
import {
  getAccessibleCourse,
} from "../client";
import type { Course } from "../../store/coursesStore";

type AccessState =
  | { kind: "loading"; requestKey: string }
  | { kind: "allowed"; requestKey: string; course: Course }
  | { kind: "denied"; requestKey: string; message: string }
  | { kind: "error"; requestKey: string; message: string };

export default function CoursesLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { cid } = useParams();
  const courseId = typeof cid === "string" ? cid : "";
  const courses = useCoursesStore((state) => state.courses);
  const localCourse = courses.find((c) => c._id === courseId);
  const [showCourseNav, setShowCourseNav] = useState(true);
  const { currentUser } = useAccountContext();
  const router = useRouter();
  const requestKey = `${currentUser?._id ?? "anonymous"}:${courseId}`;
  const [access, setAccess] = useState<AccessState>({
    kind: "loading",
    requestKey,
  });

  useEffect(() => {
    if (!currentUser) {
      router.push("/account/signin");
      return;
    }

    let cancelled = false;

    getAccessibleCourse(courseId)
      .then((course) => {
        if (!cancelled) setAccess({ kind: "allowed", requestKey, course });
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          router.push("/account/signin");
          return;
        }
        if (requestError instanceof ApiError && requestError.status === 403) {
          setAccess({
            kind: "denied",
            requestKey,
            message: requestError.message,
          });
          return;
        }
        setAccess({
          kind: "error",
          requestKey,
          message: errorMessage(requestError, "Unable to verify course access."),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [courseId, currentUser, requestKey, router]);

  if (
    !currentUser ||
    access.requestKey !== requestKey ||
    access.kind === "loading"
  ) {
    return <p className="p-4 text-neutral-600">Checking course access…</p>;
  }

  if (access.kind === "denied" || access.kind === "error") {
    return (
      <div className="rounded border border-red-300 bg-red-50 p-4 text-red-900">
        {access.message}
      </div>
    );
  }

  const breadcrumbCourse = localCourse ?? access.course;

  return (
    <div id="wd-courses">
      <h2 className="text-2xl font-semibold text-red-600">
        <FaAlignJustify
          className="me-4 mb-1 inline cursor-pointer text-xl"
          onClick={() => setShowCourseNav(!showCourseNav)}
          title="Toggle course navigation"
        />
        <Breadcrumb course={breadcrumbCourse} />
      </h2>
      <hr className="my-3" />
      <div className="flex flex-col gap-4 md:flex-row">
        {showCourseNav ? (
          <div className="shrink-0 md:w-[140px]">
            <CourseNavigation cid={courseId} />
          </div>
        ) : null}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
