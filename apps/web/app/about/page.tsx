import type { Metadata } from "next";
import Link from "next/link";
import { DocumentPage } from "@/components/document-page";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <DocumentPage
      kicker="About"
      title="A founder-led preview, not yet an institution."
      lede="ZAKYRON is the selected working name. Trademark clearance, including similarity to ZYRON, and the domains are still open."
    >
      <p>
        The interface follows the navy, ivory, and gold direction in the product requirements, with Manrope, Inter, and IBM Plex Sans. The emblem in the repository is a working mark, not a registered trademark.
      </p>
      <p>
        Earlier visual alternatives were shown in the design session and were not kept as image files. This site uses the palette and type the founder specified for implementation.
      </p>
      <p>
        <Link href="/contact" className="text-navy underline decoration-gold underline-offset-4">
          Send an inquiry
        </Link>{" "}
        stays on this device. The form does not deliver a message.
      </p>
    </DocumentPage>
  );
}
