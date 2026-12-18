import Link from "next/link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiClient as api } from "@/lib/apiClient";
import { Feedback, useAction, useUser } from "./shared";

export function Auth({ page }: { page: string }) {
  const [challenge, setChallenge] = useState("");
  const signup = page === "signup",
    login = page === "login",
    verify = page === "verify-email",
    reset = page === "reset-password";
  const submit = useMutation({
    mutationFn: async (form: FormData) => {
      const data: Record<string, unknown> = Object.fromEntries(form);
      let route = signup ? "register" : page;
      if (signup) {
        data.adultDeclared = form.has("adultDeclared");
        data.acceptTerms = form.has("acceptTerms");
      }
      if (reset || verify)
        data.token = new URLSearchParams(location.hash.slice(1) || location.search).get("token");
      if (challenge) {
        route = "login/mfa";
        data.challengeToken = challenge;
        if (!/^\d{6}$/.test(String(data.code))) {
          data.recoveryCode = data.code;
          delete data.code;
        }
      }
      const result = await api.post<{ challengeToken?: string } | null>("/auth/" + route, data);
      if (result?.challengeToken) setChallenge(result.challengeToken);
      else if (login) location.replace("/account");
    },
  });
  return (
    <>
      <h1>
        {challenge ? "Two-step verification" : signup ? "Sign up" : page.replaceAll("-", " ")}
      </h1>
      <form
        className="panel"
        key={challenge ? "mfa" : page}
        onSubmit={(e) => {
          e.preventDefault();
          submit.mutate(new FormData(e.currentTarget));
        }}
      >
        {challenge ? (
          <input
            name="code"
            required
            placeholder="Authenticator or recovery code"
            autoComplete="one-time-code"
          />
        ) : (
          <>
            {signup && (
              <input name="displayName" placeholder="Display name" required maxLength={120} />
            )}
            {!verify && !reset && (
              <input type="email" name="email" placeholder="Email" autoComplete="email" required />
            )}
            {(login || signup || reset) && (
              <input
                type="password"
                name="password"
                placeholder={login ? "Password" : "Password (10+ characters)"}
                required
                minLength={login ? 1 : 10}
                autoComplete={login ? "current-password" : "new-password"}
              />
            )}
            {signup && (
              <>
                <label>
                  <input type="checkbox" name="adultDeclared" required /> I am at least 18 years old
                </label>
                <label>
                  <input type="checkbox" name="acceptTerms" required /> I accept the{" "}
                  <Link href="/terms">terms</Link> and have read the{" "}
                  <Link href="/privacy">privacy notice</Link>.
                </label>
              </>
            )}
          </>
        )}
        <button disabled={submit.isPending}>
          {verify ? "Confirm my email" : login ? "Sign in" : signup ? "Create account" : "Continue"}
        </button>
        <Feedback
          state={submit}
          success={
            login
              ? ""
              : verify
                ? "Email confirmed. Sign in below."
                : reset
                  ? "Password changed. Sign in below."
                  : "Check your email for a link."
          }
        />
        {login ? (
          <>
            <Link href="/forgot-password">Forgot password?</Link>
            <Link href="/resend-verification">Resend confirmation</Link>
          </>
        ) : (
          <Link href="/login">Sign in</Link>
        )}
      </form>
    </>
  );
}
export function Account() {
  const { data: user } = useUser(),
    request = useAction();
  const setup = useMutation({ mutationFn: () => api.post<{ secret: string }>("/auth/mfa/setup") });
  const enable = useMutation({
    mutationFn: (code: string) =>
      api.post<{ recoveryCodes: string[] }>("/auth/mfa/enable", { code }),
  });
  const logout = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => location.replace("/"),
  });
  return (
    <>
      <h1>Welcome, {user?.displayName}</h1>
      <div className="row">
        <Link className="pill" href="/library">
          My library
        </Link>
        <Link href="/premium">Premium</Link>
        {user?.roles.some((r) => r === "admin" || r === "super_admin") &&
          (user.mfaEnabled || enable.data) && <Link href="/admin">Manage catalogue</Link>}
        <button onClick={() => logout.mutate()}>Log out</button>
      </div>
      <Feedback state={logout} />
      <h2>Two-step verification</h2>
      {enable.data ? (
        <>
          <p>Keep these one-time recovery codes somewhere safe. They are only shown once.</p>
          <pre>{enable.data.recoveryCodes.join("\n")}</pre>
        </>
      ) : user?.mfaEnabled ? (
        <p>Enabled</p>
      ) : setup.data ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            enable.mutate(String(new FormData(e.currentTarget).get("code")));
          }}
        >
          Enter this key into your authenticator app <code>{setup.data.secret}</code>
          <input name="code" placeholder="Six-digit code" required pattern="[0-9]{6}" />
          <button>Enable verification</button>
          <Feedback state={enable} />
        </form>
      ) : (
        <>
          <button disabled={setup.isPending} onClick={() => setup.mutate()}>
            Set up authenticator
          </button>
          <Feedback state={setup} />
        </>
      )}
      <h2>Privacy requests</h2>
      <p>
        Staff review these requests manually. Your account remains active until deletion is
        processed.
      </p>
      <div className="row">
        {["data", "deletion"].map((type) => (
          <button
            key={type}
            disabled={request.isPending}
            onClick={() => {
              if (type === "data" || confirm("Request permanent account deletion?"))
                request.mutate({
                  path: "/library/requests",
                  data: { action: "account." + type + "_requested" },
                });
            }}
          >
            Request account {type}
          </button>
        ))}
      </div>
      <Feedback state={request} success="Request recorded for review." />
    </>
  );
}
