import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { getBytes, ref, uploadString } from "firebase/storage";

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  const rules = await readFile("firebase/storage.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: "demo-pedalmap-storage",
    storage: { rules, host: "127.0.0.1", port: 9199 },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("Firebase Storage rules — registered account gate", () => {
  it("denies unauthenticated and anonymous reads/writes to private GPX objects", async () => {
    const path = "users/guest-1/gpx/route.gpx";
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await uploadString(ref(context.storage(), path), "<gpx/>", "raw", {
        contentType: "application/gpx+xml",
      });
    });

    const anonymous = testEnv.authenticatedContext("guest-1", {
      firebase: { sign_in_provider: "anonymous", identities: {} },
    }).storage();
    const unauthenticated = testEnv.unauthenticatedContext().storage();

    await expect(uploadString(ref(anonymous, "users/guest-1/gpx/new.gpx"), "<gpx/>", "raw", {
      contentType: "application/gpx+xml",
    })).rejects.toThrow();
    await expect(getBytes(ref(anonymous, path))).rejects.toThrow();
    await expect(uploadString(ref(unauthenticated, "users/guest-2/gpx/new.gpx"), "<gpx/>", "raw", {
      contentType: "application/gpx+xml",
    })).rejects.toThrow();
    await expect(getBytes(ref(unauthenticated, path))).rejects.toThrow();
  });

  it("allows a registered account to upload and read its own GPX only", async () => {
    const member = testEnv.authenticatedContext("member-1", {
      email: "member@example.invalid",
      firebase: { sign_in_provider: "password" },
    }).storage();
    const ownPath = "users/member-1/gpx/route.gpx";
    await uploadString(ref(member, ownPath), "<gpx/>", "raw", {
      contentType: "application/gpx+xml",
    });
    const bytes = await getBytes(ref(member, ownPath));
    expect(new TextDecoder().decode(bytes)).toBe("<gpx/>");

    const otherPath = "users/member-2/gpx/route.gpx";
    await expect(uploadString(ref(member, otherPath), "<gpx/>", "raw", {
      contentType: "application/gpx+xml",
    })).rejects.toThrow();
    await expect(getBytes(ref(member, otherPath))).rejects.toThrow();
  });
});
