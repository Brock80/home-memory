import Link from "next/link";
import AddressSearch from "@/components/AddressSearch";

export const metadata = { title: "Review a home" };

export default function FindHome() {
  return (
    <main className="mx-auto max-w-xl px-4 pb-16 pt-6 sm:px-6">
      <Link href="/" className="inline-flex min-h-11 items-center text-lg opacity-70">
        ‹ Back
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Find your home</h1>
      <p className="mb-5 mt-2 opacity-70">Type the address. Only homes you own or that were shared with you show up.</p>
      <AddressSearch />
    </main>
  );
}
