/**
 * Never show a loading/splash UI for Home — persistent tabs + client cache
 * paint the real screen immediately.
 */
export default function HomeLoading() {
  return (
    <div className="min-h-[40vh] bg-[#f4f7fa] dark:bg-[#0a0a0f]" aria-hidden>
      <div className="mx-auto max-w-lg space-y-3 px-4 pt-4">
        <div className="h-8 w-44 rounded-xl bg-zinc-200/80 dark:bg-white/5" />
        <div className="h-32 rounded-2xl bg-zinc-200/70 dark:bg-white/5" />
      </div>
    </div>
  );
}
