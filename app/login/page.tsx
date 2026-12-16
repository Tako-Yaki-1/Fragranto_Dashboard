import { redirect } from "next/navigation";
import { isAuthed } from "@/lib/auth";
import { Brand } from "@/components/brand";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await isAuthed()) redirect("/");

  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4 text-ink transition-theme">
      <div className="page-in w-full max-w-sm">
        <div className="flex justify-center">
          <Brand />
        </div>
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <h1 className="font-display text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Enter your password to open the dashboard.</p>
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-xs text-muted">Private stock &amp; sales ledger</p>
      </div>
    </main>
  );
}
