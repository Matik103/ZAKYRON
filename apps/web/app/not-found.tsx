import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl text-navy">This page is not part of the preview.</h1>
      <p className="mt-4 leading-relaxed">The address does not match a public page or an archive screen.</p>
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center text-navy underline decoration-gold underline-offset-4">
        Return home
      </Link>
    </main>
  );
}
