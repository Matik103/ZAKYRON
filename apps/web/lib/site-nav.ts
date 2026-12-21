export const primaryNavigation = [
  { href: "/atlas", label: "Human Atlas" },
  { href: "/programmes", label: "Programmes" },
  { href: "/perspectives", label: "Human Perspectives" },
  { href: "/research", label: "Research" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
] as const;

export const exploreAtlas = { href: "/atlas", label: "Explore Atlas" } as const;
export const signIn = { href: "/account/sign-in", label: "Sign in" } as const;
export const archiveHome = { href: "/archive/record", label: "Your archive" } as const;
export const signOutLabel = "Sign out";

export const footerNavigation = {
  explore: [
    { href: "/atlas", label: "Human Atlas" },
    { href: "/archive", label: "Human Archive" },
    { href: "/programmes", label: "Programmes" },
    { href: "/perspectives", label: "Human Perspectives" },
    { href: "/research", label: "Research" },
    { href: "/how-it-works", label: "How it works" },
  ],
  institution: [
    { href: "/mission", label: "Mission" },
    { href: "/methodology", label: "Methodology" },
    { href: "/governance", label: "Governance" },
    { href: "/about", label: "About" },
  ],
  policies: [
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms of Use" },
    { href: "/archive/consent", label: "Consent" },
    { href: "/security", label: "Security" },
  ],
  connect: [
    { href: "/contact", label: "Contact" },
    { href: "/account/sign-in", label: "Sign in" },
    { href: "/account/sign-up", label: "Create an account" },
  ],
} as const;

export function isCurrentPath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
