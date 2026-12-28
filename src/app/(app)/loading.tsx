/**
 * No route-transition UI — menu switches must paint instantly from
 * router cache + client data caches.
 */
export default function AppLoading() {
  return (
    <div className="min-h-[40vh] bg-[#f4f7fa] dark:bg-[#0a0a0f]" aria-hidden>
      <div className="mx-auto max-w-lg space-y-3 px-4 pt-4">
        <div className="h-8 w-40 rounded-xl bg-zinc-200/80 dark:bg-white/5" />
        <div className="h-28 rounded-2xl bg-zinc-200/70 dark:bg-white/5" />
        <div className="h-20 rounded-2xl bg-zinc-200/70 dark:bg-white/5" />
      </div>
    </div>
  );
}
