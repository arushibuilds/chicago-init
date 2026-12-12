import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import { Header } from "@/components/ui";
import { currentUser } from "@/lib/auth";

const DEMO = [
  { email: "local@chi-init.demo", label: "Local looking for a third space" },
  { email: "owner@chi-init.demo", label: "Business owner (Luna Cafe)" },
  { email: "host@chi-init.demo", label: "Event host / organizer" },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/");
  const { error } = await searchParams;

  return (
    <>
      <Header user={null} />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">
        <h1 className="text-2xl font-bold">Log in</h1>
        <p className="mt-1 text-sm text-zinc-600">See what is happening around you in Chicago.</p>

        {error && (
          <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">
            Wrong email or password.
          </p>
        )}

        <form action={login} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Email
            <input name="email" type="email" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input name="password" type="password" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2" />
          </label>
          <button className="w-full rounded bg-chi-red px-4 py-2 font-semibold text-white hover:bg-red-700">Log in</button>
        </form>

        <div className="mt-8 rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-sm font-semibold">Demo accounts</p>
          <p className="text-xs text-zinc-500">Password for all: chicago</p>
          <ul className="mt-3 space-y-2">
            {DEMO.map((d) => (
              <li key={d.email}>
                <form action={login}>
                  <input type="hidden" name="email" value={d.email} />
                  <input type="hidden" name="password" value="chicago" />
                  <button className="w-full rounded border border-zinc-200 px-3 py-2 text-left text-sm hover:border-chi-sky hover:bg-sky-50">
                    <span className="font-medium">{d.label}</span>
                    <span className="block text-xs text-zinc-500">{d.email}</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </>
  );
}
