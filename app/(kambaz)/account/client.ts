import { apiJson, apiRequest } from "../api/http";
import type { SessionUser } from "./AccountContext";

type Credentials = {
  username: string;
  password: string;
};

export type SignupRole = "STUDENT" | "FACULTY";

export type ProfileUpdates = {
  _id: string;
  username: string;
  password?: string;
  firstName: string;
  lastName: string;
  email: string;
  dob?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const readString = (value: Record<string, unknown>, key: string) => {
  const field = value[key];
  return typeof field === "string" ? field : null;
};

const parseSessionUser = (payload: unknown): SessionUser => {
  if (!isRecord(payload)) throw new Error("The server returned an invalid user.");

  const requiredFields = [
    "_id",
    "username",
    "firstName",
    "lastName",
    "email",
    "role",
    "loginId",
    "section",
    "lastActivity",
    "totalActivity",
  ] as const;
  const values = Object.fromEntries(
    requiredFields.map((field) => [field, readString(payload, field)]),
  );

  if (Object.values(values).some((value) => value === null)) {
    throw new Error("The server returned an incomplete user profile.");
  }

  return {
    _id: values._id ?? "",
    username: values.username ?? "",
    firstName: values.firstName ?? "",
    lastName: values.lastName ?? "",
    email: values.email ?? "",
    role: values.role ?? "",
    loginId: values.loginId ?? "",
    section: values.section ?? "",
    lastActivity: values.lastActivity ?? "",
    totalActivity: values.totalActivity ?? "",
    ...(typeof payload.dob === "string" ? { dob: payload.dob } : {}),
  };
};

const sendCredentials = async (path: string, credentials: Credentials) =>
  parseSessionUser(
    await apiJson(path, {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  );

export const signin = (credentials: Credentials) =>
  sendCredentials("/users/signin", credentials);

export const signup = async (credentials: Credentials, role: SignupRole) =>
  parseSessionUser(
    await apiJson("/users/signup", {
      method: "POST",
      body: JSON.stringify({ ...credentials, role }),
    }),
  );

export const profile = async () =>
  parseSessionUser(await apiJson("/users/profile"));

export const updateProfile = async (updates: ProfileUpdates) =>
  parseSessionUser(
    await apiJson(`/users/${encodeURIComponent(updates._id)}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    }),
  );

export const signout = async () => {
  await apiRequest("/users/signout", { method: "POST" });
};
