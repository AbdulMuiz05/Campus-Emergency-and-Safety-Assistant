import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, HeartPulse, MapPin, Megaphone, ShieldCheck, Siren, Timer } from 'lucide-react';
import { completeOnboarding } from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Logo } from '../../components/brand/Logo';

const SLIDES = [
  {
    icon: ShieldCheck,
    title: 'Campus safety in your pocket',
    body: 'Get help fast, share your location and stay informed about safety on campus.',
    tint: 'bg-brand-50 text-brand-700',
  },
  {
    icon: Siren,
    title: 'One-tap emergency SOS',
    body: 'Raise an emergency and campus security is alerted with your exact location.',
    tint: 'bg-danger-50 text-danger-700',
  },
  {
    icon: HeartPulse,
    title: 'Medical help when you need it',
    body: 'Request medical staff, an ambulance or read first-aid guidance in seconds.',
    tint: 'bg-teal-50 text-teal-700',
  },
  {
    icon: Timer,
    title: 'Walk with a safety timer',
    body: 'Set a timer, share your trip and alert trusted contacts if you do not check in.',
    tint: 'bg-warning-50 text-warning-700',
  },
  {
    icon: Megaphone,
    title: 'Report what you see',
    body: 'Report incidents and lost or found items to keep the campus community safe.',
    tint: 'bg-brand-50 text-brand-700',
  },
] as const;

export function OnboardingPage() {
  const [index, setIndex] = useState(0);
  const navigate = useNavigate();
  const { user } = useAuth();
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const finish = () => {
    completeOnboarding();
    if (user) {
      navigate(user.role === 'student' ? '/home' : '/admin', { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Logo to="/onboarding" />
        <button
          type="button"
          onClick={finish}
          className="rounded-xl px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface hover:text-ink"
        >
          Skip
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-6">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-line bg-surface shadow-card lg:grid-cols-2">
          <div className={cn('flex items-center justify-center p-10 lg:p-14', slide.tint.split(' ')[0])}>
            <div className="flex flex-col items-center text-center">
              <span className={cn('flex h-24 w-24 items-center justify-center rounded-3xl bg-white/80 shadow-sm', slide.tint.split(' ')[1])}>
                <slide.icon className="h-12 w-12" aria-hidden />
              </span>
              <div className="mt-8 flex items-center gap-2 text-xs font-medium text-muted">
                <MapPin className="h-3.5 w-3.5" aria-hidden /> Main Campus · Islamabad
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between p-8 sm:p-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">
                Step {index + 1} of {SLIDES.length}
              </p>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">{slide.title}</h1>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{slide.body}</p>
            </div>

            <div className="mt-8">
              <div className="mb-6 flex gap-1.5" aria-label={`Slide ${index + 1} of ${SLIDES.length}`}>
                {SLIDES.map((item, slideIndex) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setIndex(slideIndex)}
                    className={cn(
                      'h-1.5 rounded-full transition-all',
                      slideIndex === index ? 'w-8 bg-brand-600' : 'w-3 bg-line hover:bg-brand-200',
                    )}
                    aria-label={`Go to slide ${slideIndex + 1}`}
                    aria-current={slideIndex === index}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="ghost"
                  onClick={() => setIndex((value) => Math.max(0, value - 1))}
                  disabled={index === 0}
                  icon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />}
                >
                  Previous
                </Button>
                {isLast ? (
                  <Button onClick={finish} iconRight={<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />}>
                    Get Started
                  </Button>
                ) : (
                  <Button
                    onClick={() => setIndex((value) => Math.min(SLIDES.length - 1, value + 1))}
                    iconRight={<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />}
                  >
                    Next
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="px-5 pb-6 text-center text-xs text-muted">
        You can change these preferences later in your profile.
      </footer>
    </div>
  );
}
