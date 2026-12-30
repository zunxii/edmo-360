import { Suspense } from "react";
import { redirect } from "next/navigation";
import { plannerAccess } from "@/lib/access";
import { signOut } from "./login/actions";

async function Workspace() {
  const access = await plannerAccess();
  if (access.status === 401) redirect("/login");
  if (access.status === 403) redirect("/unauthorized");
  if (access.status === 503)
    redirect(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        ? "/login?error=service"
        : "/login?error=config",
    );
  return (
    <>
      <h1>Campaign planner</h1>
      <p>Signed in as {access.user.email} with Marketing access.</p>
      <form action={signOut}>
        <button>Sign out</button>
      </form>
    </>
  );
}
export default function Home() {
  return (
    <Suspense fallback={<p>Checking account…</p>}>
      <Workspace />
    </Suspense>
  );
}
