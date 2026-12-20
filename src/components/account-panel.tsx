"use client";
import { authClient } from "@/lib/auth-client";
import { useState } from "react";
export function AccountPanel() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [household, setHousehold] = useState("");
  const [households, setHouseholds] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const result =
        mode === "signup"
          ? await authClient.signUp.email({ email, password, name })
          : await authClient.signIn.email({ email, password });
      if (result.error)
        throw new Error(result.error.message || "Authentication unavailable");
      setPassword("");
      await refetch();
      setMessage("Signed in.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Authentication unavailable");
    } finally {
      setBusy(false);
    }
  }
  async function load() {
    const res = await fetch("/api/households");
    if (!res.ok) throw new Error("Households unavailable");
    const body = await res.json();
    setHouseholds(body.items);
  }
  async function create(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    try {
      const res = await fetch("/api/households", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: household }),
      });
      if (!res.ok) throw new Error("Could not create household");
      setHousehold("");
      await load();
      setMessage("Private household created.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Request failed");
    }
  }
  return (
    <section className="panel form-stack">
      <h2>Account</h2>
      <p>
        Account services require PostgreSQL and the authentication environment
        settings.
      </p>
      {isPending ? (
        <p>Checking session…</p>
      ) : session ? (
        <>
          <p>Signed in as {session.user.email}</p>
          <button
            className="secondary"
            onClick={async () => {
              await authClient.signOut();
              setHouseholds([]);
              setMessage("Signed out.");
            }}
          >
            Sign out
          </button>
          <button
            className="secondary"
            onClick={() =>
              load().catch(() => setMessage("Households unavailable"))
            }
          >
            List my households
          </button>
          {households.map((h) => (
            <p key={h.id}>{h.name}</p>
          ))}
          <form className="form-stack" onSubmit={create}>
            <label>
              Private household name
              <input
                required
                value={household}
                onChange={(e) => setHousehold(e.target.value)}
              />
            </label>
            <button className="primary">Create household</button>
          </form>
        </>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          {mode === "signup" && (
            <label>
              Name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              minLength={8}
              required
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            {mode === "signup" ? "Create account" : "Sign in"}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
          >
            {mode === "signup"
              ? "Use an existing account"
              : "Create an account"}
          </button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      <p className="fine">
        The demo workspace remains stored in this browser. Account data uses the
        authenticated API.
      </p>
    </section>
  );
}
