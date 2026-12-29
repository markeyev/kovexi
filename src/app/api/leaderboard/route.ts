import { NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { CURRICULUM_BENCHMARKS } from "@/lib/gamification/benchmarks";
import {
  createDefaultProfile,
  looksLikeWalletAddress,
  toLeaderboardEntry,
  utcWeekString,
  type LeaderboardEntry,
  type UserProgressProfile,
} from "@/lib/gamification/engine";

function sanitizePublicEntry(
  docId: string,
  raw: Record<string, unknown>
): LeaderboardEntry | null {
  if (!docId || docId.startsWith("wallet:")) return null;
  const publicId =
    typeof raw.publicId === "string" &&
    raw.publicId.length > 0 &&
    !raw.publicId.startsWith("wallet:")
      ? raw.publicId.slice(0, 40)
      : null;
  if (!publicId) return null;

  const rawName = typeof raw.displayName === "string" ? raw.displayName.trim() : "";
  const displayName =
    !rawName || looksLikeWalletAddress(rawName)
      ? `Builder-${publicId.slice(-4)}`
      : rawName.slice(0, 40);

  return {
    publicId,
    displayName,
    xp: typeof raw.xp === "number" ? raw.xp : 0,
    weeklyXp: typeof raw.weeklyXp === "number" ? raw.weeklyXp : 0,
    weeklyWindow:
      typeof raw.weeklyWindow === "string" ? raw.weeklyWindow : null,
    level: typeof raw.level === "number" ? raw.level : 1,
    rankTitle:
      typeof raw.rankTitle === "string" ? raw.rankTitle : "Initiate",
    badgeCount: typeof raw.badgeCount === "number" ? raw.badgeCount : 0,
    modulesCompleted:
      typeof raw.modulesCompleted === "number" ? raw.modulesCompleted : 0,
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : 0,
  };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const sortParam = url.searchParams.get("sort") ?? "xp";
  const windowParam = url.searchParams.get("window") ?? "all";

  const sort: "xp" | "modules" | "badges" =
    sortParam === "modules" || sortParam === "badges" ? sortParam : "xp";
  const windowMode: "all" | "weekly" =
    windowParam === "weekly" ? "weekly" : "all";
  const currentWeek = utcWeekString();

  const authHeader = req.headers.get("authorization") ?? "";
  const cacheControl = authHeader
    ? "private, no-store"
    : "public, s-maxage=30, stale-while-revalidate=60";

  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        source: "benchmarks",
        sort,
        window: windowMode,
        weeklyWindow: currentWeek,
        totalParticipants: 0,
        entries: [],
        benchmarks: CURRICULUM_BENCHMARKS,
        myEntry: null,
        myRank: null,
        myOptIn: false,
      },
      { headers: { "Cache-Control": cacheControl } }
    );
  }

  try {
    const col = admin.db.collection("leaderboard");
    const sortField =
      windowMode === "weekly"
        ? "weeklyXp"
        : sort === "modules"
        ? "modulesCompleted"
        : sort === "badges"
        ? "badgeCount"
        : "xp";

    let entries: LeaderboardEntry[] = [];
    let totalParticipants = 0;

    if (windowMode === "weekly") {
      try {
        const snap = await col
          .where("weeklyWindow", "==", currentWeek)
          .orderBy("weeklyXp", "desc")
          .limit(50)
          .get();
        entries = snap.docs
          .map((d) => sanitizePublicEntry(d.id, d.data() as Record<string, unknown>))
          .filter((e): e is LeaderboardEntry => e !== null && e.weeklyXp > 0);
        const countSnap = await col
          .where("weeklyWindow", "==", currentWeek)
          .count()
          .get();
        totalParticipants = countSnap.data().count;
      } catch {
        // Fallback while composite index is building on initial rollout
        const snap = await col.orderBy("xp", "desc").limit(100).get();
        const filtered = snap.docs
          .map((d) => sanitizePublicEntry(d.id, d.data() as Record<string, unknown>))
          .filter(
            (e): e is LeaderboardEntry =>
              e !== null && e.weeklyWindow === currentWeek && e.weeklyXp > 0
          )
          .sort((a, b) => b.weeklyXp - a.weeklyXp || b.xp - a.xp);
        totalParticipants = filtered.length;
        entries = filtered.slice(0, 50);
      }
    } else {
      const snap = await col.orderBy(sortField, "desc").limit(50).get();
      entries = snap.docs
        .map((d) => sanitizePublicEntry(d.id, d.data() as Record<string, unknown>))
        .filter((e): e is LeaderboardEntry => e !== null);
      const countSnap = await col.count().get();
      totalParticipants = countSnap.data().count;
    }

    let myEntry: LeaderboardEntry | null = null;
    let myRank: number | null = null;
    let myOptIn = false;

    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (match?.[1]) {
      try {
        const decoded = (await admin.auth.verifyIdToken(match[1])) as {
          uid: string;
          walletAddress?: string;
        };
        const userSnap = await admin.db.collection("users").doc(decoded.uid).get();
        if (userSnap.exists) {
          const base = createDefaultProfile(decoded.uid, decoded.walletAddress ?? null);
          const profile: UserProgressProfile = {
            ...base,
            ...(userSnap.data() as Partial<UserProgressProfile>),
            uid: decoded.uid,
          };
          myOptIn = Boolean(profile.leaderboardOptIn);
          myEntry = toLeaderboardEntry(profile);

          if (myOptIn && profile.publicId && !profile.publicId.startsWith("wallet:")) {
            if (windowMode === "weekly") {
              if (profile.weeklyWindow === currentWeek && (profile.weeklyXp ?? 0) > 0) {
                try {
                  const aboveSnap = await col
                    .where("weeklyWindow", "==", currentWeek)
                    .where("weeklyXp", ">", profile.weeklyXp ?? 0)
                    .count()
                    .get();
                  myRank = aboveSnap.data().count + 1;
                } catch {
                  const idx = entries.findIndex((e) => e.publicId === myEntry?.publicId);
                  myRank = idx >= 0 ? idx + 1 : null;
                }
              }
            } else {
              const myMetric =
                sort === "modules"
                  ? myEntry.modulesCompleted
                  : sort === "badges"
                  ? myEntry.badgeCount
                  : myEntry.xp;
              const aboveSnap = await col
                .where(sortField, ">", myMetric)
                .count()
                .get();
              myRank = aboveSnap.data().count + 1;
            }
          }
        }
      } catch {
        // Invalid/expired token: still return public leaderboard cleanly
      }
    }

    return NextResponse.json(
      {
        source: "firestore",
        sort,
        window: windowMode,
        weeklyWindow: currentWeek,
        totalParticipants,
        entries,
        benchmarks: entries.length < 10 ? CURRICULUM_BENCHMARKS : [],
        myEntry,
        myRank,
        myOptIn,
      },
      { headers: { "Cache-Control": cacheControl } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to load leaderboard.",
      },
      { status: 500 }
    );
  }
}
