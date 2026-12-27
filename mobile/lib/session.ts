import { router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { getAccountType } from "../utils/decodeToken";
import { ApiError } from "./api";
import { getMe, StudentMe } from "./student";

export type RequiredStudentRoute =
  | "/(student)/activation"
  | "/(student)/interests"
  | "/(student)/leveling-test"
  | "/account-notice?kind=unassigned";
export type StartRoute =
  | RequiredStudentRoute
  | "/(student)/home"
  | "/account-notice?kind=staff"
  | "/account-notice?kind=unassigned";

export function requiredStudentRoute(me: StudentMe): RequiredStudentRoute | null {
  if (me.activation?.status === "missing_age_category") return "/account-notice?kind=unassigned";
  if (me.activation?.status === "required" || me.activation?.status === "renewal_required") {
    return "/(student)/activation";
  }
  if (me.interest === null) return "/(student)/interests";
  if (!me.levelingTestCompleted) return "/(student)/leveling-test";
  return null;
}

export async function startRoute(accessToken: string): Promise<StartRoute> {
  const accountType = getAccountType(accessToken);
  if (accountType === "staff") return "/account-notice?kind=staff";
  if (accountType === "unassigned") return "/account-notice?kind=unassigned";

  try {
    return requiredStudentRoute(await getMe()) ?? "/(student)/home";
  } catch (error) {
    console.warn("Failed to load /me:", error);
    return "/(student)/home";
  }
}

function isSessionError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function useRequiredStepCheck() {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" || pathnameRef.current.startsWith("/documents/")) return;

      getMe()
        .then((me) => {
          const required = requiredStudentRoute(me);
          if (required && pathnameRef.current !== required.replace("/(student)", "").split("?")[0]) {
            router.replace(required);
          }
        })
        .catch((error) => {
          if (isSessionError(error)) router.replace("/");
          else console.warn("Failed to recheck /me:", error);
        });
    });

    return () => subscription.remove();
  }, []);
}
