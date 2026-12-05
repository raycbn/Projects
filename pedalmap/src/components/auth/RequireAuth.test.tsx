import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequireAuth } from "./RequireAuth";

const authState = vi.hoisted(() => ({
  user: null as null | { uid: string; isAnonymous: boolean },
  loading: false,
}));

vi.mock("@/app/AuthContext", () => ({
  useAuth: () => ({ user: authState.user, loading: authState.loading }),
}));

function LoginProbe() {
  const location = useLocation();
  return <div>Login screen {location.search}</div>;
}

function renderProtected(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/private/*" element={<RequireAuth><div>Private content</div></RequireAuth>} />
        <Route path="/login" element={<LoginProbe />} />
        <Route path="/login/*" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RequireAuth", () => {
  beforeEach(() => {
    authState.user = null;
    authState.loading = false;
  });

  it("redirects unauthenticated users to login and retains the destination", () => {
    renderProtected("/private/route?draft=1");
    expect(screen.getByText(/Login screen/)).toBeInTheDocument();
    expect(screen.getByText(/return=%2Fprivate%2Froute%3Fdraft%3D1/)).toBeInTheDocument();
  });

  it("rejects a Firebase anonymous session", () => {
    authState.user = { uid: "anon-1", isAnonymous: true };
    renderProtected("/private/route");
    expect(screen.getByText(/Login screen/)).toBeInTheDocument();
    expect(screen.getByText(/return=%2Fprivate%2Froute/)).toBeInTheDocument();
  });

  it("allows a registered Firebase identity", () => {
    authState.user = { uid: "member-1", isAnonymous: false };
    renderProtected("/private/route");
    expect(screen.getByText("Private content")).toBeInTheDocument();
  });

  it("does not render protected content while auth state is loading", () => {
    authState.loading = true;
    renderProtected("/private/route");
    expect(screen.getByText(/Comprobando sesión/i)).toBeInTheDocument();
    expect(screen.queryByText("Private content")).not.toBeInTheDocument();
  });
});
