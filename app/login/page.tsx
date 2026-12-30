import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { signIn } from "./actions";

async function Feedback({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert">
      {error === "config"
        ? "Supabase is not configured. Follow the setup steps in the README."
        : error === "service"
          ? "Account lookup failed. Please try again."
          : "Sign-in failed. Check your email and password."}
    </p>
  );
}

export default function Login(props: PageProps<"/login">) {
  return (
    <>
      <h1>Campaign planner</h1>
      <p>Sign in with your university account.</p>
      <form action={signIn}>
        <label>
          Email address
          <input
            type="email"
            autoComplete="username"
            name="email"
            required
            placeholder="you@example.edu"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            name="password"
            required
          />
        </label>
        <Suspense>
          <Feedback {...props} />
        </Suspense>
        <button>
          Sign in <ArrowRight size={18} aria-hidden />
        </button>
      </form>
    </>
  );
}
