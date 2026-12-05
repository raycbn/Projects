import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.hoisted(() => ({
  verifyFirebaseIdToken: vi.fn(),
}));

vi.mock("./firebaseAuth", () => authMock);

import { requireFirebaseUser } from "./index";

const env = {} as never;

describe("Worker registered-account gate", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects anonymous Firebase tokens before a protected handler runs", async () => {
    authMock.verifyFirebaseIdToken.mockResolvedValue({
      uid: "guest-1",
      email: null,
      isAnonymous: true,
    });

    const result = await requireFirebaseUser(
      env,
      new Request("https://worker.test/me/entitlements", {
        headers: { Authorization: "Bearer guest-token" },
      }),
    );

    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(403);
    expect(await (result as Response).json()).toEqual({
      error: "Se requiere una cuenta autenticada para realizar esta acción.",
      code: "registration_required",
    });
  });

  it("accepts a verified, non-anonymous Firebase account", async () => {
    const identity = { uid: "member-1", email: "member@example.test", isAnonymous: false };
    authMock.verifyFirebaseIdToken.mockResolvedValue(identity);

    const result = await requireFirebaseUser(
      env,
      new Request("https://worker.test/me/entitlements", {
        headers: { Authorization: "Bearer registered-token" },
      }),
    );

    expect(result).toEqual(identity);
  });

  it("returns 401 for a missing or invalid token", async () => {
    authMock.verifyFirebaseIdToken.mockRejectedValue(new Error("invalid token"));

    const result = await requireFirebaseUser(
      env,
      new Request("https://worker.test/me/entitlements"),
    );

    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(401);
    expect(await (result as Response).json()).toEqual({
      error: "Inicia sesión para continuar.",
      code: "auth_required",
    });
  });
});
