export function DocumentPage({
  kicker,
  title,
  lede,
  children,
}: {
  kicker: string;
  title: string;
  lede: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-[0.14em] text-gold-deep">{kicker}</p>
      <h1 className="mt-3 text-4xl text-navy md:text-5xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed">{lede}</p>
      <div className="mt-10 space-y-5 leading-relaxed">{children}</div>
    </article>
  );
}
