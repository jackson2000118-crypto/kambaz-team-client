import { apiJson, apiRequest } from "../api/http";
import type { Course } from "../store/coursesStore";

type CourseInput = Omit<Course, "_id" | "owner" | "term">;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const readString = (payload: Record<string, unknown>, field: string) => {
  const value = payload[field];
  if (typeof value !== "string") {
    throw new Error("The server returned an incomplete course.");
  }
  return value;
};

const parseCourse = (payload: unknown): Course => {
  if (!isRecord(payload)) throw new Error("The server returned an invalid course.");

  if (typeof payload.credits !== "number") {
    throw new Error("The server returned invalid course credits.");
  }

  return {
    _id: readString(payload, "_id"),
    name: readString(payload, "name"),
    number: readString(payload, "number"),
    startDate: readString(payload, "startDate"),
    endDate: readString(payload, "endDate"),
    department: readString(payload, "department"),
    credits: payload.credits,
    description: readString(payload, "description"),
    image: readString(payload, "image"),
    owner: typeof payload.owner === "string" ? payload.owner : undefined,
    term: typeof payload.term === "string" ? payload.term : undefined,
  };
};

const parseCourses = (payload: unknown) => {
  if (!Array.isArray(payload)) {
    throw new Error("The server returned an invalid course list.");
  }
  return payload.map(parseCourse);
};

const toCourseInput = (course: Course): CourseInput => ({
  name: course.name,
  number: course.number,
  startDate: course.startDate,
  endDate: course.endDate,
  department: course.department,
  credits: course.credits,
  description: course.description,
  image: course.image,
});

export const fetchAllCourses = async () =>
  parseCourses(await apiJson("/courses"));

export const findMyCourses = async () =>
  parseCourses(await apiJson("/users/current/courses"));

export const getAccessibleCourse = async (courseId: string) =>
  parseCourse(await apiJson(`/courses/${encodeURIComponent(courseId)}`));

export const createCourse = async (course: Course) =>
  parseCourse(
    await apiJson("/users/current/courses", {
      method: "POST",
      body: JSON.stringify(toCourseInput(course)),
    }),
  );

export const updateCourse = async (course: Course) =>
  parseCourse(
    await apiJson(`/courses/${encodeURIComponent(course._id)}`, {
      method: "PUT",
      body: JSON.stringify(toCourseInput(course)),
    }),
  );

export const deleteCourse = async (courseId: string) => {
  await apiRequest(`/courses/${encodeURIComponent(courseId)}`, {
    method: "DELETE",
  });
};

export const enrollCurrentUser = async (courseId: string) => {
  await apiJson(`/users/current/courses/${encodeURIComponent(courseId)}`, {
    method: "POST",
  });
};

export const unenrollCurrentUser = async (courseId: string) => {
  await apiRequest(`/users/current/courses/${encodeURIComponent(courseId)}`, {
    method: "DELETE",
  });
};
