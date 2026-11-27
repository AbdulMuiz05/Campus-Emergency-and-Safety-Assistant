import type {
  AlertCategory,
  AlertSeverity,
  CampusLocationCategory,
  EmergencyType,
  IncidentCategory,
  LostFoundType,
  MedicalKind,
  Severity,
} from './types';

export type BadgeTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger';

export interface OptionMeta<T extends string> {
  value: T;
  label: string;
  description: string;
  icon: string;
}

export const EMERGENCY_TYPES: OptionMeta<EmergencyType>[] = [
  {
    value: 'fire',
    label: 'Fire',
    description: 'Smoke, flames or a fire alarm on campus',
    icon: 'Flame',
  },
  {
    value: 'security_threat',
    label: 'Security Threat',
    description: 'Weapon, intruder or an immediate threat to safety',
    icon: 'ShieldAlert',
  },
  {
    value: 'medical',
    label: 'Medical Emergency',
    description: 'Injury, collapse or urgent medical attention',
    icon: 'HeartPulse',
  },
  {
    value: 'harassment',
    label: 'Harassment',
    description: 'Threatening or inappropriate behaviour towards you',
    icon: 'UserX',
  },
  {
    value: 'accident',
    label: 'Accident',
    description: 'Road accident, fall or other physical accident',
    icon: 'CarFront',
  },
  {
    value: 'suspicious_activity',
    label: 'Suspicious Activity',
    description: 'Unusual behaviour or a situation that worries you',
    icon: 'Eye',
  },
  {
    value: 'other',
    label: 'Other Emergency',
    description: 'Any other emergency not listed above',
    icon: 'CircleAlert',
  },
];

export const SEVERITIES: { value: Severity; label: string; tone: BadgeTone }[] = [
  { value: 'low', label: 'Low', tone: 'success' },
  { value: 'medium', label: 'Medium', tone: 'warning' },
  { value: 'high', label: 'High', tone: 'danger' },
  { value: 'critical', label: 'Critical', tone: 'danger' },
];

export const STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  submitted: { label: 'Submitted', tone: 'info' },
  received: { label: 'Received', tone: 'info' },
  assigned: { label: 'Assigned', tone: 'warning' },
  en_route: { label: 'Responder En Route', tone: 'warning' },
  arrived: { label: 'Arrived', tone: 'success' },
  resolved: { label: 'Resolved', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  under_review: { label: 'Under Review', tone: 'warning' },
  investigating: { label: 'Investigating', tone: 'warning' },
  closed: { label: 'Closed', tone: 'neutral' },
  available: { label: 'Available', tone: 'success' },
  claim_requested: { label: 'Claim Requested', tone: 'warning' },
  under_verification: { label: 'Under Verification', tone: 'warning' },
  returned: { label: 'Returned', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  active: { label: 'Active', tone: 'success' },
  completed: { label: 'Completed', tone: 'success' },
  expired: { label: 'Expired', tone: 'danger' },
};

export const REQUEST_STATUS_FLOW = [
  'submitted',
  'received',
  'assigned',
  'en_route',
  'arrived',
  'resolved',
] as const;

export const INCIDENT_STATUSES = [
  'submitted',
  'under_review',
  'assigned',
  'investigating',
  'resolved',
  'closed',
] as const;

export const INCIDENT_CATEGORIES: OptionMeta<IncidentCategory>[] = [
  { value: 'harassment', label: 'Harassment', description: 'Threatening or inappropriate behaviour', icon: 'UserX' },
  { value: 'theft', label: 'Theft', description: 'Stolen belongings or burglary', icon: 'PackageX' },
  { value: 'suspicious_activity', label: 'Suspicious Activity', description: 'Unusual or concerning behaviour', icon: 'Eye' },
  { value: 'unsafe_area', label: 'Unsafe Area', description: 'Poor lighting, blocked exit or unsafe place', icon: 'TriangleAlert' },
  { value: 'violence', label: 'Violence', description: 'Physical altercation or assault', icon: 'Swords' },
  { value: 'accident', label: 'Accident', description: 'Injury or property accident', icon: 'CarFront' },
  { value: 'other', label: 'Other', description: 'Any other safety concern', icon: 'CircleAlert' },
];

export const MEDICAL_KINDS: OptionMeta<MedicalKind>[] = [
  { value: 'sos', label: 'Medical Emergency SOS', description: 'Immediate medical emergency response', icon: 'Siren' },
  { value: 'ambulance', label: 'Request Ambulance', description: 'Transport for urgent medical care', icon: 'Ambulance' },
  { value: 'assistance', label: 'Medical Assistance', description: 'Request medical staff on campus', icon: 'Stethoscope' },
];

export const ALERT_CATEGORIES: { value: AlertCategory; label: string; icon: string }[] = [
  { value: 'emergency', label: 'Emergency', icon: 'Siren' },
  { value: 'security', label: 'Security', icon: 'ShieldAlert' },
  { value: 'weather', label: 'Weather', icon: 'CloudRain' },
  { value: 'campus_closure', label: 'Campus Closure', icon: 'School' },
  { value: 'general', label: 'General Safety', icon: 'Info' },
];

export const ALERT_SEVERITIES: { value: AlertSeverity; label: string; tone: BadgeTone }[] = [
  { value: 'info', label: 'Information', tone: 'info' },
  { value: 'warning', label: 'Warning', tone: 'warning' },
  { value: 'critical', label: 'Critical', tone: 'danger' },
];

export const LF_CATEGORIES = [
  'electronics',
  'bags',
  'keys',
  'documents',
  'clothing',
  'accessories',
  'books',
  'other',
] as const;

export const LF_CATEGORY_LABELS: Record<string, string> = {
  electronics: 'Electronics',
  bags: 'Bags',
  keys: 'Keys',
  documents: 'Documents',
  clothing: 'Clothing',
  accessories: 'Accessories',
  books: 'Books',
  other: 'Other',
};

export const LF_TYPES: { value: LostFoundType; label: string }[] = [
  { value: 'lost', label: 'Lost items' },
  { value: 'found', label: 'Found items' },
];

export const LOCATION_CATEGORIES: { value: CampusLocationCategory; label: string; icon: string }[] = [
  { value: 'security_office', label: 'Security Office', icon: 'Shield' },
  { value: 'medical', label: 'Medical Facility', icon: 'Cross' },
  { value: 'safe_zone', label: 'Safe Zone', icon: 'ShieldCheck' },
  { value: 'emergency_exit', label: 'Emergency Exit', icon: 'DoorOpen' },
  { value: 'building', label: 'Campus Building', icon: 'Building2' },
  { value: 'emergency_point', label: 'Emergency Point', icon: 'PhoneCall' },
];

export const LOCATION_CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  LOCATION_CATEGORIES.map((c) => [c.value, c.label]),
);

export const DEFAULT_CAMPUS = {
  lat: 31.5204,
  lng: 74.3587,
  label: 'Main Campus',
  zoom: 17,
};

export interface FirstAidGuide {
  key: string;
  title: string;
  summary: string;
  steps: string[];
}

export const FIRST_AID_GUIDES: FirstAidGuide[] = [
  {
    key: 'bleeding',
    title: 'Bleeding',
    summary: 'Apply firm pressure to stop blood loss while keeping the person calm.',
    steps: [
      'Put on gloves if available and make sure the area is safe.',
      'Press firmly on the wound with a clean cloth or sterile dressing.',
      'Keep continuous pressure for at least 10 minutes without checking.',
      'If blood soaks through, add another layer on top - do not remove the first.',
      'Raise the injured limb above heart level if it is safe to do so.',
      'Call campus security or emergency services for heavy or uncontrolled bleeding.',
    ],
  },
  {
    key: 'burns',
    title: 'Burns',
    summary: 'Cool the burn with running water and protect it from infection.',
    steps: [
      'Move the person away from the heat source and make sure it is safe.',
      'Cool the burn under cool running water for 20 minutes.',
      'Remove jewellery or clothing near the burn unless it is stuck to the skin.',
      'Cover the burn loosely with cling film or a sterile non-fluffy dressing.',
      'Do not apply ice, butter, toothpaste or ointments.',
      'Seek medical help for large, deep, facial or electrical burns.',
    ],
  },
  {
    key: 'fainting',
    title: 'Fainting',
    summary: 'Help the person lie down and restore blood flow to the brain.',
    steps: [
      'Catch the person and lay them flat on their back.',
      'Raise their legs about 30 cm to improve blood flow.',
      'Loosen tight clothing and ensure fresh air.',
      'Turn them on their side if they vomit.',
      'If they do not wake within one minute, call for medical help.',
      'Keep them resting and monitor breathing until help arrives.',
    ],
  },
  {
    key: 'choking',
    title: 'Choking',
    summary: 'Encourage coughing, then give back blows and abdominal thrusts.',
    steps: [
      'Ask "Are you choking?" and encourage them to cough if they can.',
      'If they cannot breathe, speak or cough, give up to 5 sharp back blows.',
      'If that fails, give up to 5 abdominal thrusts (Heimlich manoeuvre).',
      'Alternate 5 back blows and 5 abdominal thrusts.',
      'Call emergency services immediately if the obstruction does not clear.',
      'If they become unconscious, start CPR and call for help.',
    ],
  },
  {
    key: 'fractures',
    title: 'Fractures & Sprains',
    summary: 'Keep the injury still and supported until help arrives.',
    steps: [
      'Do not try to straighten or move a suspected broken bone.',
      'Support the limb in the position found with padding or a sling.',
      'Apply a cold pack wrapped in cloth to reduce swelling (sprains).',
      'Keep the person warm and still.',
      'Do not let them eat or drink in case surgery is needed.',
      'Call campus medical staff or emergency services.',
    ],
  },
  {
    key: 'cpr',
    title: 'CPR (adult)',
    summary: 'If someone is unresponsive and not breathing normally, start CPR.',
    steps: [
      'Check the scene is safe and tap the person to check for response.',
      'Call emergency services and ask for an AED.',
      'Place the heel of your hand in the centre of the chest, other hand on top.',
      'Push hard and fast - about 5-6 cm deep, 100-120 compressions per minute.',
      'Give 2 rescue breaths after every 30 compressions if trained.',
      'Continue until the person responds, an AED is ready, or help takes over.',
    ],
  },
];

export const SAFETY_TIPS = [
  'Share your live location with a trusted contact when walking alone at night.',
  'Save campus security numbers in your phone and as a trusted contact.',
  'Stay in well-lit areas and use marked walkways after dark.',
  'Start a safety timer when travelling across campus late.',
  'Report broken lights, blocked exits and unsafe areas - small fixes prevent incidents.',
  'In an emergency, call campus security first, then share your exact location.',
];

export const DEMO_ACCOUNTS = [
  { role: 'Student', email: 'student@campus.edu', password: 'Student@123' },
  { role: 'Security Staff', email: 'security@campus.edu', password: 'Security@123' },
  { role: 'Medical Staff', email: 'medical@campus.edu', password: 'Medical@123' },
  { role: 'Admin', email: 'admin@campus.edu', password: 'Admin@123' },
];
