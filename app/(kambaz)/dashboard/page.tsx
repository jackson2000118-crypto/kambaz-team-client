"use client";

import { useEffect, useState } from "react";
import CourseCard from "./CourseCard";
import {
  emptyCourse,
  useCoursesStore,
  type Course,
} from "../store/coursesStore";
import { useAccountContext } from "../account/AccountContext";
import { errorMessage } from "../api/http";
import * as courseClient from "../courses/client";
import type { SessionUser } from "../account/AccountContext";

type CourseSnapshot = {
  courses: Course[];
  enrolledCourseIds: Set<string>;
};

const fetchCourseSnapshot = async (
  currentUser: SessionUser | null,
  showAllCourses: boolean,
): Promise<CourseSnapshot> => {
  if (!currentUser) {
    return {
      courses: await courseClient.fetchAllCourses(),
      enrolledCourseIds: new Set(),
    };
  }

  const mine = await courseClient.findMyCourses();
  return {
    courses: showAllCourses ? await courseClient.fetchAllCourses() : mine,
    enrolledCourseIds: new Set(mine.map((item) => item._id)),
  };
};

export default function Dashboard() {
  const courses = useCoursesStore((state) => state.courses);
  const addCourse = useCoursesStore((state) => state.addCourse);
  const updateCourse = useCoursesStore((state) => state.updateCourse);
  const deleteCourse = useCoursesStore((state) => state.deleteCourse);
  const setCourses = useCoursesStore((state) => state.setCourses);
  const [course, setCourse] = useState<Course>(emptyCourse);
  const { currentUser } = useAccountContext();
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(
    new Set(),
  );
  const [error, setError] = useState<string | null>(null);
  const requestKey = `${currentUser?._id ?? "anonymous"}:${showAllCourses}`;
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);
  const loading = loadedRequestKey !== requestKey;

  useEffect(() => {
    let cancelled = false;

    fetchCourseSnapshot(currentUser, showAllCourses)
      .then((snapshot) => {
        if (cancelled) return;
        setCourses(snapshot.courses);
        setEnrolledCourseIds(snapshot.enrolledCourseIds);
        setError(null);
        setLoadedRequestKey(requestKey);
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setError(errorMessage(requestError, "Unable to load courses."));
        setLoadedRequestKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser, requestKey, setCourses, showAllCourses]);

  const canCreateCourse =
    currentUser?.role === "FACULTY" || currentUser?.role === "ADMIN";

  const addCourseAndEnroll = async () => {
    setError(null);
    try {
      const created = await courseClient.createCourse(course);
      addCourse(created);
      setEnrolledCourseIds((current) => new Set(current).add(created._id));
      setCourse(emptyCourse);
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to create the course."));
    }
  };

  const saveCourse = async () => {
    setError(null);
    try {
      updateCourse(await courseClient.updateCourse(course));
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to update the course."));
    }
  };

  const removeCourse = async (courseId: string) => {
    setError(null);
    try {
      await courseClient.deleteCourse(courseId);
      deleteCourse(courseId);
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to delete the course."));
    }
  };

  const toggleEnrollment = async (courseId: string) => {
    setError(null);
    try {
      if (enrolledCourseIds.has(courseId)) {
        await courseClient.unenrollCurrentUser(courseId);
      } else {
        await courseClient.enrollCurrentUser(courseId);
      }
      const snapshot = await fetchCourseSnapshot(currentUser, showAllCourses);
      setCourses(snapshot.courses);
      setEnrolledCourseIds(snapshot.enrolledCourseIds);
    } catch (requestError: unknown) {
      setError(errorMessage(requestError, "Unable to update enrollment."));
    }
  };

  return (
    <div id="wd-dashboard">
      <h1
        id="wd-dashboard-title"
        className="flex items-center justify-between"
      >
        Dashboard
        {currentUser && (
          <button
            type="button"
            id="wd-enrollments-toggle"
            className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
            onClick={() => setShowAllCourses(!showAllCourses)}
          >
            {showAllCourses ? "My Courses" : "Browse Courses"}
          </button>
        )}
      </h1>
      <hr />
      {canCreateCourse && (
        <>
          <h5 className="flex flex-wrap items-center gap-2">
            New Course
            <button
              type="button"
              className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
              id="wd-add-new-course-click"
              onClick={() => void addCourseAndEnroll()}
            >
              Add
            </button>
            <button
              type="button"
              className="rounded bg-yellow-400 px-3 py-1.5 text-sm font-medium"
              id="wd-update-course-click"
              onClick={() => void saveCourse()}
            >
              Update
            </button>
          </h5>
          <input
            className="mb-2 mt-2 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
            value={course.name}
            onChange={(event) =>
              setCourse({ ...course, name: event.target.value })
            }
            id="wd-course-name"
          />
          <textarea
            className="mb-3 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
            rows={3}
            value={course.description}
            onChange={(event) =>
              setCourse({ ...course, description: event.target.value })
            }
            id="wd-course-description"
          />
          <input
            type="text"
            className="mb-2 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
            value={course.number}
            onChange={(event) =>
              setCourse({ ...course, number: event.target.value })
            }
            id="wd-course-number"
          />
          <input
            type="date"
            className="mb-2 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
            value={course.startDate}
            onChange={(event) =>
              setCourse({ ...course, startDate: event.target.value })
            }
            id="wd-course-start-date"
          />
          <hr />
        </>
      )}
      {error && <p className="my-3 text-red-700">{error}</p>}
      <h2 id="wd-dashboard-published">Published Courses ({courses.length})</h2>
      <hr />
      {loading && <p className="my-3 text-neutral-600">Loading courses…</p>}
      <div
        id="wd-dashboard-courses"
        className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      >
        {courses.map((c) => (
          <CourseCard
            key={c._id}
            course={c}
            onEdit={() => setCourse(c)}
            onDelete={() => void removeCourse(c._id)}
            canManage={
              currentUser?.role === "ADMIN" ||
              (currentUser?.role === "FACULTY" && c.owner === currentUser._id)
            }
            enrolled={
              currentUser?.role === "STUDENT"
                ? enrolledCourseIds.has(c._id)
                : null
            }
            onToggleEnrollment={() => void toggleEnrollment(c._id)}
          />
        ))}
      </div>
    </div>
  );
}
