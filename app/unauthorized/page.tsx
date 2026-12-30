import { signOut } from "../login/actions";

export default function Unauthorized() {
  return (
    <>
      <h1>Marketing access required</h1>
      <p>This account cannot open the campaign planner.</p>
      <form action={signOut}>
        <button>Switch account</button>
      </form>
    </>
  );
}
