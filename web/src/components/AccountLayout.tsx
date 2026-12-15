import { ThemeToggle } from './Preferences';
import Link from 'next/link';
import { ArrowLeft, Check, Navigation, Smartphone } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function AccountLayout({
  signup = false,
  children,
}: {
  signup?: boolean;
  children: React.ReactNode;
}) {
  const photo = signup ? 'cargo-fleet' : 'realtime-highway';
  const Icon = signup ? Smartphone : Navigation;
  return (
    <main className="gy-ui-shell min-h-dvh bg-canvas text-ink lg:grid lg:grid-cols-[46%_54%]">
      <section className="relative isolate overflow-hidden bg-[#071c37] text-white flex flex-col justify-between p-6 sm:p-9 lg:p-[4vw]">
        <img
          src={'/images/cards/' + photo + '.jpg'}
          alt=""
          className="absolute -z-20 inset-0 size-full object-cover object-center"
        />
        <div className="absolute -z-10 inset-0 bg-linear-to-b from-[#03162e]/95 via-[#082442]/25 to-[#031429] max-lg:bg-[#061b37]/65" />
        <div className="absolute -z-10 inset-0 bg-linear-to-t from-[#031429] via-[#031429]/30 to-transparent" />
        <Link href="/" className="w-fit">
          <BrandLogo dark size="lg" />
        </Link>
        <div className="hidden lg:block mt-40 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium backdrop-blur">
            <Icon size={15} className="text-cyan-300" />
            {signup ? 'Android Beacon' : 'Vehicle tracking'}
          </div>
          <h2 className="mt-5 text-[clamp(2.25rem,3.7vw,4rem)] font-bold leading-[1.05]">
            {signup ? (
              <>
                Your first tracker
                <br />
                is <span className="text-cyan-300">your phone.</span>
              </>
            ) : (
              <>
                Your fleet,
                <br />
                <span className="text-cyan-300">in one place.</span>
              </>
            )}
          </h2>
          <p className="mt-5 text-base leading-relaxed text-blue-100 max-w-sm">
            {signup
              ? 'Register a vehicle, pair its phone with a six-digit code and start tracking in Beacon.'
              : 'Find a vehicle, check its latest GPS fix and follow its route from your dashboard.'}
          </p>
          <div className="mt-9 border-t border-white/20 pt-5 flex flex-wrap gap-x-6 gap-y-2">
            {(signup
              ? ['Vehicle registration', 'No GPS box required']
              : ['Live positions', 'Route history', 'Offline sync']
            ).map((item) => (
              <span key={item} className="inline-flex items-center gap-2 text-sm">
                <Check size={15} className="text-cyan-300" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>
      <div className="flex flex-col justify-between gap-6 min-w-0 p-5 sm:px-10 sm:py-7">
        <div className="flex justify-between items-center text-sm">
          <Link className="inline-flex items-center gap-2 text-subtle hover:text-primary" href="/">
            <ArrowLeft size={15} />
            Home
          </Link>
          <ThemeToggle />
          <Link
            href={signup ? '/login' : '/signup'}
            className="font-semibold text-primary hover:underline"
          >
            {signup ? 'Log in' : 'Create account'}
          </Link>
        </div>
        <div className="mx-auto w-full max-w-[490px] rounded-2xl bg-surface border border-line/80 p-6 sm:p-9 shadow-[0_16px_55px_#1235640d] space-y-6 [&_input:focus]:ring-2 [&_input:focus]:ring-blue-100">
          {children}
        </div>
        <footer className="flex items-center justify-between text-xs text-subtle">
          <span>GarunYaan &middot; Fleet tracking</span>
          <Link href="/privacy" className="hover:text-primary">
            Privacy policy
          </Link>
        </footer>
      </div>
    </main>
  );
}
