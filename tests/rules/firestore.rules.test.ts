import fs from "node:fs";
import path from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const PROJECT_ID = "kovexi-rules-test";

describe("Firestore Security Rules (Server-Authoritative Anti-Cheat)", () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    const rules = fs.readFileSync(
      path.resolve(process.cwd(), "firestore.rules"),
      "utf8"
    );
    const emulatorHost =
      process.env.FIRESTORE_EMULATOR_HOST?.split(":")[0] ?? "127.0.0.1";
    const emulatorPort = Number(
      process.env.FIRESTORE_EMULATOR_HOST?.split(":")[1] ?? "8080"
    );

    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules,
        host: emulatorHost,
        port: emulatorPort,
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it("allows owners to read users/{uid} and update only lastSession, while blocking XP/badge/level tampering", async () => {
    const aliceUid = "wallet:0xalice";
    const bobUid = "wallet:0xbob";

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users", aliceUid), {
        uid: aliceUid,
        walletAddress: "0x0000000000000000000000000000000000000a11",
        displayName: "Alice",
        xp: 100,
        level: 1,
        streakDays: 2,
        badges: ["first-compile"],
        lastSession: null,
        updatedAt: 1000,
      });
    });

    const aliceDb = testEnv.authenticatedContext(aliceUid).firestore();
    const bobDb = testEnv.authenticatedContext(bobUid).firestore();

    // Owner read passes; non-owner read fails
    await assertSucceeds(getDoc(doc(aliceDb, "users", aliceUid)));
    await assertFails(getDoc(doc(bobDb, "users", aliceUid)));

    // Client create/delete fail
    await assertFails(
      setDoc(doc(bobDb, "users", bobUid), {
        uid: bobUid,
        xp: 999999,
        level: 7,
        streakDays: 0,
        badges: [],
      })
    );
    await assertFails(deleteDoc(doc(aliceDb, "users", aliceUid)));

    // Client attempts to spoof XP, badges, streakDays, or displayName FAIL
    await assertFails(updateDoc(doc(aliceDb, "users", aliceUid), { xp: 99999 }));
    await assertFails(
      updateDoc(doc(aliceDb, "users", aliceUid), {
        badges: ["first-compile", "defi-engineer"],
      })
    );
    await assertFails(
      updateDoc(doc(aliceDb, "users", aliceUid), { streakDays: 99 })
    );

    // Client update of lastSession + updatedAt ONLY PASSES
    await assertSucceeds(
      updateDoc(doc(aliceDb, "users", aliceUid), {
        lastSession: {
          route: "/learn/build/counter",
          stream: "build",
          title: "Build Level 1: Counter",
          lessonId: "counter",
          stepIndex: 1,
          activeFile: "Counter.sol",
          updatedAt: 2000,
        },
        updatedAt: 2000,
      })
    );
  });

  it("allows owner CRUD on code submissions and blocks cross-user access", async () => {
    const aliceUid = "wallet:0xalice";
    const bobUid = "wallet:0xbob";
    const aliceDb = testEnv.authenticatedContext(aliceUid).firestore();
    const bobDb = testEnv.authenticatedContext(bobUid).firestore();

    await assertSucceeds(
      setDoc(doc(aliceDb, "users", aliceUid, "submissions", "counter"), {
        lessonId: "counter",
        files: { "Counter.sol": "pragma solidity ^0.8.28;" },
        activeFile: "Counter.sol",
        stepIndex: 0,
        passedTests: [],
        updatedAt: 1000,
      })
    );

    await assertSucceeds(
      getDoc(doc(aliceDb, "users", aliceUid, "submissions", "counter"))
    );
    await assertFails(
      getDoc(doc(bobDb, "users", aliceUid, "submissions", "counter"))
    );
    await assertFails(
      setDoc(doc(bobDb, "users", aliceUid, "submissions", "counter"), {
        lessonId: "counter",
        files: {},
        activeFile: "Counter.sol",
        stepIndex: 0,
        passedTests: [],
      })
    );
  });

  it("denies ALL direct client reads and writes to leaderboard/{publicId}", async () => {
    const publicId = "pub_0123456789abcdef01234567";
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "leaderboard", publicId), {
        publicId,
        displayName: "Keccak-4819",
        xp: 500,
        weeklyXp: 150,
        weeklyWindow: "2026-W53",
        level: 3,
        rankTitle: "Solidity Scripter",
        badgeCount: 3,
        modulesCompleted: 2,
        updatedAt: 1000,
      });
    });

    const guestDb = testEnv.unauthenticatedContext().firestore();
    const aliceDb = testEnv.authenticatedContext("wallet:0xalice").firestore();

    await assertFails(getDoc(doc(guestDb, "leaderboard", publicId)));
    await assertFails(getDoc(doc(aliceDb, "leaderboard", publicId)));
    await assertFails(
      setDoc(doc(aliceDb, "leaderboard", publicId), {
        publicId,
        displayName: "Hacker",
        xp: 9999999,
        weeklyXp: 9999999,
        weeklyWindow: "2026-W53",
        level: 7,
        rankTitle: "EVM Grandmaster",
        badgeCount: 11,
        modulesCompleted: 18,
      })
    );
  });

  it("denies all client reads and writes to _auth_nonces and _platform", async () => {
    const aliceDb = testEnv.authenticatedContext("wallet:0xalice").firestore();
    await assertFails(getDoc(doc(aliceDb, "_auth_nonces", "0xalice")));
    await assertFails(
      setDoc(doc(aliceDb, "_auth_nonces", "0xalice"), { nonce: "abc" })
    );
    await assertFails(getDoc(doc(aliceDb, "_platform", "release")));
    await assertFails(
      setDoc(doc(aliceDb, "_platform", "release"), { version: "v9.9.9" })
    );
  });
});
