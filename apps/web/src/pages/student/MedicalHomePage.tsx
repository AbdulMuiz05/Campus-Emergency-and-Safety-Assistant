import { Link } from 'react-router-dom';
import { Ambulance, BookOpenText, ChevronRight, Contact, HeartPulse, Siren, Stethoscope, TriangleAlert } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';

const OPTIONS = [
  {
    to: '/medical/sos',
    icon: Siren,
    title: 'Medical Emergency SOS',
    body: 'Immediate response for a life-threatening situation. Send your location right away.',
    accent: 'bg-danger text-white',
    border: 'border-danger/25',
    cta: 'Send medical SOS',
  },
  {
    to: '/medical/ambulance',
    icon: Ambulance,
    title: 'Request Ambulance',
    body: 'Request transport for urgent medical care, with an optional destination.',
    accent: 'bg-brand-600 text-white',
    border: 'border-brand-200',
    cta: 'Request ambulance',
  },
  {
    to: '/medical/assistance',
    icon: Stethoscope,
    title: 'Medical Assistance',
    body: 'Ask campus medical staff to come to you for assessment and support.',
    accent: 'bg-teal-600 text-white',
    border: 'border-teal-100',
    cta: 'Request medical staff',
  },
];

export function MedicalHomePage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Medical help"
        subtitle="Choose the medical support you need. Campus medical staff will be alerted with your location."
        back="/home"
        eyebrow="Health & Safety"
      />

      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {OPTIONS.map((option) => (
            <Link
              key={option.to}
              to={option.to}
              className={`card group flex flex-col border p-5 transition hover:-translate-y-0.5 hover:shadow-float ${option.border}`}
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${option.accent}`}>
                <option.icon className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="mt-4 text-base font-semibold text-ink">{option.title}</h2>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{option.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                {option.cta}
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden />
              </span>
            </Link>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/first-aid"
            className="card flex items-center gap-4 p-5 transition hover:border-brand-200 hover:shadow-float"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-50 text-warning">
              <BookOpenText className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-ink">First Aid guidance</h2>
              <p className="mt-0.5 text-xs text-muted">Bleeding, burns, choking, CPR and more.</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted rtl:rotate-180" aria-hidden />
          </Link>

          <Link
            to="/contacts"
            className="card flex items-center gap-4 p-5 transition hover:border-brand-200 hover:shadow-float"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-50 text-success">
              <Contact className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-ink">Emergency contacts</h2>
              <p className="mt-0.5 text-xs text-muted">Manage the people notified when you need help.</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted rtl:rotate-180" aria-hidden />
          </Link>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-warning/25 bg-warning-50 px-4 py-3">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
          <p className="text-sm text-warning-700">
            For life-threatening emergencies, call local emergency services as well as sending a request through
            Campus Safety. Do not wait for a response if you can call for help.
          </p>
        </div>

        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger-50 text-danger">
            <HeartPulse className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-sm text-muted">
            All medical requests are handled by authorised campus medical staff. Your medical notes are only visible to
            the responding team.
          </p>
        </div>
      </div>
    </div>
  );
}
