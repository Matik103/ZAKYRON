import type { Metadata } from "next";
import { AuthHashSession } from "@/components/auth-hash-session";

export const metadata: Metadata = { title: "Continue sign-in" };

export default function AuthCompletePage() {
  return (
    <main className="mx-auto max-w-3xl">
      <AuthHashSession />
    </main>
  );
}
