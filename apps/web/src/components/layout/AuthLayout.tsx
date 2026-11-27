import { Outlet } from 'react-router-dom';
import { HeartPulse, MapPin, ShieldCheck, Siren } from 'lucide-react';
import { Logo } from '../brand/Logo';

const FEATURES = [
  { icon: Siren, title: 'One-tap SOS', body: 'Alert campus security with your exact location in seconds.' },
  { icon: HeartPulse, title: 'Medical help', body: 'Request medical staff, an ambulance or first-aid guidance.' },
  { icon: MapPin, title: 'Safety timer', body: 'Share your trip and alert trusted contacts if you do not check in.' },
  { icon: ShieldCheck, title: 'Real responders', body: 'Track responder assignment and status updates in real time.' },
];

export function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-700 px-12 py-12 text-white lg:flex lg:flex-col">
        <div className="absolute -end-24 -top-24 h-72 w-72 rounded-full bg-white/5" aria-hidden />
        <div className="absolute -bottom-32 -start-20 h-96 w-96 rounded-full bg-teal-600/20" aria-hidden />

        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
              <ShieldCheck className="h-6 w-6" aria-hidden />
            </span>
            <div>
              <p className="text-lg font-semibold">Campus Safety</p>
              <p className="text-xs text-white/70">Emergency & Safety Assistant</p>
            </div>
          </div>

          <h1 className="mt-14 max-w-md text-3xl font-semibold leading-tight">
            Help is closer than you think.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
            A single place for emergencies, medical assistance, safety alerts and campus reporting -
            built for students, staff and responders.
          </p>

          <ul className="mt-10 grid max-w-lg gap-5 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <feature.icon className="h-5 w-5 text-teal-100" aria-hidden />
                <p className="mt-2 text-sm font-semibold">{feature.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-white/70">{feature.body}</p>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-auto pt-10 text-xs text-white/60">
          In a life-threatening emergency, call local emergency services as well as campus security.
        </p>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          <p className="text-xs text-muted">Main Campus · Islamabad</p>
        </header>
        <main className="flex flex-1 items-center justify-center px-5 pb-10 sm:px-8">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </main>
        <footer className="px-5 pb-6 text-center text-xs text-muted sm:px-8">
          Campus Emergency & Safety Assistant · For authorised campus users
        </footer>
      </div>
    </div>
  );
}
