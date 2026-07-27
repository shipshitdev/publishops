export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex min-h-20 max-w-[1320px] items-center justify-between gap-5 px-5 md:px-10">
        <a href="/" className="flex items-baseline gap-3" aria-label="RelayPress home">
          <span className="font-serif text-3xl font-semibold tracking-[-0.045em]">RelayPress</span>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-accent sm:inline">
            RP / 01
          </span>
        </a>
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-[0.12em]"
        >
          <a href="/archive" className="transition hover:text-accent">
            Archive
          </a>
          <a href="/#protocol" className="hidden transition hover:text-accent sm:inline">
            Protocol
          </a>
          <a
            href="/subscribe"
            className="border border-border-strong px-3 py-2 transition hover:border-accent hover:text-accent"
          >
            Join
          </a>
        </nav>
      </div>
    </header>
  );
}
