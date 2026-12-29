"use client";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getFirebaseClient } from "@/lib/firebase/client";
import { CURRICULUM_BENCHMARKS } from "@/lib/gamification/benchmarks";
import {
  createDefaultProfile,
  utcWeekString,
  type LastSessionPointer,
  type LeaderboardEntry,
  type LessonSubmission,
  type UserProgressProfile,
} from "@/lib/gamification/engine";

const PROFILE_KEY_PREFIX = "kovexi:profile:";
const SUBMISSION_KEY_PREFIX = "kovexi:sub:";
const SESSION_KEY = "kovexi:auth-session";
const LEADERBOARD_CACHE_KEY = "kovexi:lb-cache";
const LEADERBOARD_TTL_MS = 5 * 60 * 1000;

export interface StoredAuthSession {
  uid: string;
  walletAddress: string;
  mode: "firebase" | "local-verified";
  signedInAt: number;
}

export function loadAuthSession(): StoredAuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredAuthSession) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: StoredAuthSession | null): void {
  if (typeof window === "undefined") return;
  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);
  } else {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

export function loadLocalProfile(uid = "guest"): UserProgressProfile {
  if (typeof window === "undefined") return createDefaultProfile(uid);
  try {
    const raw = window.localStorage.getItem(`${PROFILE_KEY_PREFIX}${uid}`);
    if (!raw) return createDefaultProfile(uid);
    return { ...createDefaultProfile(uid), ...(JSON.parse(raw) as UserProgressProfile) };
  } catch {
    return createDefaultProfile(uid);
  }
}

export function saveLocalProfile(profile: UserProgressProfile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    `${PROFILE_KEY_PREFIX}${profile.uid}`,
    JSON.stringify(profile)
  );
}

export function loadLocalSubmission(
  uid: string,
  lessonId: string
): LessonSubmission | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      `${SUBMISSION_KEY_PREFIX}${uid}:${lessonId}`
    );
    return raw ? (JSON.parse(raw) as LessonSubmission) : null;
  } catch {
    return null;
  }
}

export function saveLocalSubmission(
  uid: string,
  submission: LessonSubmission
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    `${SUBMISSION_KEY_PREFIX}${uid}:${submission.lessonId}`,
    JSON.stringify(submission)
  );
}

export function listLocalSubmissions(uid: string): LessonSubmission[] {
  if (typeof window === "undefined") return [];
  const prefix = `${SUBMISSION_KEY_PREFIX}${uid}:`;
  const results: LessonSubmission[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key && key.startsWith(prefix)) {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw) results.push(JSON.parse(raw) as LessonSubmission);
      } catch {
        // ignore corrupt item
      }
    }
  }
  return results.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function fetchCloudProfile(
  uid: string
): Promise<UserProgressProfile | null> {
  const fb = getFirebaseClient();
  if (!fb || !fb.auth.currentUser || fb.auth.currentUser.uid !== uid) {
    return null;
  }
  try {
    const snap = await getDoc(doc(fb.db, "users", uid));
    if (!snap.exists()) return null;
    return {
      ...createDefaultProfile(uid),
      ...(snap.data() as Partial<UserProgressProfile>),
    };
  } catch {
    return null;
  }
}

export async function syncCloudLastSession(
  uid: string,
  lastSession: LastSessionPointer | null
): Promise<void> {
  const fb = getFirebaseClient();
  if (!fb || !fb.auth.currentUser || fb.auth.currentUser.uid !== uid) {
    return;
  }
  try {
    await updateDoc(doc(fb.db, "users", uid), {
      lastSession,
      updatedAt: Date.now(),
    });
  } catch {
    // Best-effort offline/emulator resilient resume pointer sync
  }
}

export async function listCloudSubmissions(
  uid: string
): Promise<LessonSubmission[]> {
  const fb = getFirebaseClient();
  if (!fb || !fb.auth.currentUser || fb.auth.currentUser.uid !== uid) {
    return [];
  }
  try {
    const snap = await getDocs(
      collection(fb.db, "users", uid, "submissions")
    );
    return snap.docs
      .map((d) => d.data() as LessonSubmission)
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  } catch {
    return [];
  }
}

export async function fetchCloudSubmission(
  uid: string,
  lessonId: string
): Promise<LessonSubmission | null> {
  const fb = getFirebaseClient();
  if (!fb || !fb.auth.currentUser || fb.auth.currentUser.uid !== uid) {
    return null;
  }
  try {
    const snap = await getDoc(doc(fb.db, "users", uid, "submissions", lessonId));
    if (!snap.exists()) return null;
    return snap.data() as LessonSubmission;
  } catch {
    return null;
  }
}

export async function syncCloudSubmission(
  uid: string,
  submission: LessonSubmission
): Promise<void> {
  const fb = getFirebaseClient();
  if (!fb || !fb.auth.currentUser || fb.auth.currentUser.uid !== uid) {
    return;
  }
  try {
    const sanitized: LessonSubmission = {
      lessonId: submission.lessonId.slice(0, 100),
      files: submission.files,
      activeFile: submission.activeFile.slice(0, 120),
      stepIndex: Math.max(0, Math.floor(submission.stepIndex)),
      passedTests: submission.passedTests.slice(0, 50),
      ...(submission.lastPassedGas !== undefined
        ? { lastPassedGas: Math.floor(submission.lastPassedGas) }
        : {}),
      updatedAt: submission.updatedAt,
    };
    await setDoc(
      doc(fb.db, "users", uid, "submissions", submission.lessonId),
      sanitized,
      { merge: true }
    );
  } catch {
    // Best-effort sync
  }
}

export function invalidateLeaderboardCache(): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(LEADERBOARD_CACHE_KEY)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) window.localStorage.removeItem(k);
  } catch {
    // ignore
  }
}

export function clearLocalUserData(uid: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${PROFILE_KEY_PREFIX}${uid}`);
    const subPrefix = `${SUBMISSION_KEY_PREFIX}${uid}:`;
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(subPrefix)) keysToRemove.push(k);
    }
    for (const k of keysToRemove) window.localStorage.removeItem(k);
    window.localStorage.removeItem(SESSION_KEY);
    invalidateLeaderboardCache();
  } catch {
    // ignore
  }
}

export interface LeaderboardResponse {
  source: "firestore" | "benchmarks";
  sort: "xp" | "modules" | "badges";
  window: "all" | "weekly";
  weeklyWindow: string;
  totalParticipants: number;
  entries: LeaderboardEntry[];
  benchmarks: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
  myRank: number | null;
  myOptIn: boolean;
}

export async function fetchLeaderboard(options: {
  sort?: "xp" | "modules" | "badges";
  window?: "all" | "weekly";
  idToken?: string | null;
  bypassCache?: boolean;
} = {}): Promise<LeaderboardResponse> {
  const sort = options.sort ?? "xp";
  const windowMode = options.window ?? "all";
  const cacheKey = `${LEADERBOARD_CACHE_KEY}:${windowMode}:${sort}`;
  const canUseCache = !options.idToken && !options.bypassCache;

  if (canUseCache && typeof window !== "undefined") {
    try {
      const cached = window.localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as {
          fetchedAt: number;
          data: LeaderboardResponse;
        };
        if (Date.now() - parsed.fetchedAt < LEADERBOARD_TTL_MS) {
          return parsed.data;
        }
      }
    } catch {
      // ignore
    }
  }

  try {
    const res = await fetch(
      `/api/leaderboard?sort=${encodeURIComponent(sort)}&window=${encodeURIComponent(windowMode)}`,
      {
        headers: options.idToken
          ? { Authorization: `Bearer ${options.idToken}` }
          : undefined,
        cache: "no-store",
      }
    );
    if (res.ok) {
      const data = (await res.json()) as LeaderboardResponse;
      if (canUseCache && typeof window !== "undefined") {
        window.localStorage.setItem(
          cacheKey,
          JSON.stringify({ fetchedAt: Date.now(), data })
        );
      }
      return data;
    }
  } catch {
    // Fall back to curriculum benchmarks cleanly
  }

  return {
    source: "benchmarks",
    sort,
    window: windowMode,
    weeklyWindow: utcWeekString(),
    totalParticipants: 0,
    entries: [],
    benchmarks: CURRICULUM_BENCHMARKS,
    myEntry: null,
    myRank: null,
    myOptIn: false,
  };
}
