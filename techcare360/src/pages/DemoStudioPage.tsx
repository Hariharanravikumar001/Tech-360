import React, { useEffect, useRef, useState } from 'react';
import {
  Video, Mic, MicOff, Download, Play, Square, Monitor, Volume2, CheckCircle2, AlertCircle, Languages, Sparkles
} from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';
import { AnimatedPage } from '../components/common/MotionPrimitives';

interface RoleDemoSpec {
  id: string;
  titleEn: string;
  titleTa: string;
  accountHint: string;
  summaryEn: string;
  summaryTa: string;
  steps: Array<{ en: string; ta: string }>;
}

const ROLE_DEMOS: RoleDemoSpec[] = [
  {
    id: '00_public_onboarding',
    titleEn: 'Public Portal, Solutions & Customer Onboarding',
    titleTa: 'பொது தளம், தீர்வுகள் மற்றும் வாடிக்கையாளர் பதிவு',
    accountHint: 'Public Visitors & New Customers',
    summaryEn: 'Landing page, Zoho ecosystem integrations, pricing, demo request, registration, and role-routed login.',
    summaryTa: 'முகப்பு பக்கம், ஸோஹோ ஒருங்கிணைப்புகள், விலை திட்டங்கள், டெமோ கோரிக்கை, பதிவு மற்றும் உள்நுழைவு.',
    steps: [
      {
        en: 'Welcome to TechCare 360 Enterprise, an integrated IT Service Management and Customer Support platform built on Zoho Catalyst.',
        ta: 'ஸோஹோ கேட்டலிஸ்ட் தளத்தில் உருவாக்கப்பட்ட டெக்கேர் 360 என்டர்பிரைஸ் ஐடி சேவை மற்றும் வாடிக்கையாளர் ஆதரவு தளத்திற்கு நல்வரவு.'
      },
      {
        en: 'Explore Platform Overview, Pricing Tiers, and Zoho Ecosystem Integrations directly from the public portal.',
        ta: 'பொது தளத்திலிருந்தே பிளாட்ஃபார்ம் விவரங்கள், விலை திட்டங்கள் மற்றும் ஸோஹோ ஒருங்கிணைப்புகளை நேரடியாக பார்க்கலாம்.'
      },
      {
        en: 'New customers can self-register on the Sign Up page, verify their email, or submit a live Demo Request.',
        ta: 'புதிய வாடிக்கையாளர்கள் பதிவு பக்கத்தில் தானாக பதிவு செய்யலாம், மின்னஞ்சலை சரிபார்க்கலாம் அல்லது டெமோ கோரிக்கை அனுப்பலாம்.'
      },
      {
        en: 'Returning users sign in on the Login page with password recovery and route directly to their role-specific workspace.',
        ta: 'பழைய பயனர்கள் உள்நுழைவு பக்கத்தில் பாதுகாப்பாக உள்நுழைந்து, அவரவர் பதவிக்கான தனி டாஷ்போர்டிற்கு செல்லலாம்.'
      }
    ]
  },
  {
    id: '01_customer',
    titleEn: 'Customer Portal Walkthrough',
    titleTa: 'வாடிக்கையாளர் போர்ட்டல் செயல்முறை',
    accountHint: 'arjun.patel@acmefinserve.com',
    summaryEn: 'Isolated tenant dashboard, ticket creation, SalesIQ chat, Service Catalogue, Zoho Assist consent, and approved invoices.',
    summaryTa: 'வாடிக்கையாளர் டாஷ்போர்டு, டிக்கெட் உருவாக்கம், நேரடி அரட்டை, சர்வீஸ் கேட்டலாக் மற்றும் அங்கீகரிக்கப்பட்ட பில்கள்.',
    steps: [
      {
        en: 'Customers log in to view their isolated organization dashboard with active support tickets, SLA timers, and account health.',
        ta: 'வாடிக்கையாளர்கள் உள்நுழைந்ததும் தங்கள் நிறுவனத்திற்கான தனி டாஷ்போர்டு, டிக்கெட்டுகள் மற்றும் எஸ்எல்ஏ நேரத்தை பார்க்கலாம்.'
      },
      {
        en: 'Open Support Tickets to inspect ticket timelines, submit replies, or create a request with instant Knowledge Base suggestions.',
        ta: 'சப்போர்ட் டிக்கெட் பகுதியில் பதில்கள் அனுப்பவும், அறிவுத் தள ஆலோசனைகளுடன் புதிய டிக்கெட் உருவாக்கவும் முடியும்.'
      },
      {
        en: 'Use Live Chat via Zoho SalesIQ or request predefined IT services from the Service Catalogue.',
        ta: 'ஸோஹோ சேல்ஸ்ஐக்யூ நேரடி அரட்டை அல்லது ஐடி சர்வீஸ் கேட்டலாக் வழியாக புதிய கோரிக்கைகளை பதிவு செய்யலாம்.'
      },
      {
        en: 'View approved service invoices in Billing while draft invoices remain protected, and manage your profile cleanly.',
        ta: 'பில்லிங் பகுதியில் அங்கீகரிக்கப்பட்ட பில்களை மட்டும் பாதுகாப்பாக பார்க்கலாம் மற்றும் சுயவிவரத்தை நிர்வகிக்கலாம்.'
      }
    ]
  },
  {
    id: '02_support_agent_l1',
    titleEn: 'Support Agent L1 Workspace',
    titleTa: 'சப்போர்ட் ஏஜென்ட் L1 பணிப்பகுதி',
    accountHint: 'karthik.agent@techcare360.in',
    summaryEn: 'Tier-1 ticket queue, public/internal replies, SalesIQ/Mail/Forms intake, L1 diagnostics, and Tier-2 escalation.',
    summaryTa: 'முதல் நிலை டிக்கெட் வரிசை, வாடிக்கையாளர் பதில்கள், ஆம்னிசேனல், டயக்னாஸ்டிக்ஸ் மற்றும் L2 எஸ்கலேஷன்.',
    steps: [
      {
        en: 'Support Agent L1 signs in to a dedicated triage dashboard displaying assigned queues, SLA timers, and live channel intake.',
        ta: 'சப்போர்ட் ஏஜென்ட் L1 உள்நுழைந்தவுடன் தமக்கு ஒதுக்கப்பட்ட டிக்கெட்டுகள் மற்றும் எஸ்எல்ஏ நேரத்தை பார்க்கிறார்.'
      },
      {
        en: 'In Tickets and Omnichannel, agents reply to customers, log private internal notes, and convert SalesIQ chats into tickets.',
        ta: 'டிக்கெட்டுகள் மற்றும் ஆம்னிசேனல் பகுதியில் வாடிக்கையாளர்களுக்கு பதிலளிக்கவும், உள் குறிப்புகள் சேர்க்கவும் முடியும்.'
      },
      {
        en: 'Agents use Guided Diagnostics playbooks and escalate complex technical issues to Tier-2 engineers.',
        ta: 'வழிகாட்டப்பட்ட டயக்னாஸ்டிக்ஸ் கருவிகள் மூலம் பிழைகளை ஆராய்ந்து, சிக்கலான பிரச்சனைகளை L2 பொறியாளர்களுக்கு அனுப்பலாம்.'
      }
    ]
  },
  {
    id: '03_support_engineer_l2',
    titleEn: 'Support Engineer L2 & Technical Workbench',
    titleTa: 'சப்போர்ட் பொறியாளர் L2 தொழில்நுட்ப பணிப்பகுதி',
    accountHint: 'ananya.eng@techcare360.in',
    summaryEn: 'Endpoint HTTP/OAuth inspector, Major Incidents War Room, 5-Whys RCA, KEDB, Zoho Assist, CMDB, and Changes.',
    summaryTa: 'டயக்னாஸ்டிக்ஸ், முக்கிய சம்பவங்கள் வார் ரூம், 5-ஏன் மூல காரண ஆய்வு, KEDB, Zoho Assist மற்றும் CMDB.',
    steps: [
      {
        en: 'Support Engineers L2 access Major Incidents, Problems, Root Cause Analysis, and Technical Diagnostics.',
        ta: 'L2 தொழில்நுட்ப பொறியாளர்கள் முக்கிய சம்பவங்கள், பிரச்சனைகள், மூல காரண ஆய்வு மற்றும் டயக்னாஸ்டிக்ஸ் பிரிவுகளை பயன்படுத்துகிறார்கள்.'
      },
      {
        en: 'Run the live Endpoint Inspector inside Diagnostics Workbench for HTTP status codes and OAuth scope validation.',
        ta: 'டயக்னாஸ்டிக்ஸ் வொர்க்பெஞ்சில் HTTP பிழை குறியீடுகள் மற்றும் OAuth அனுமதிகளை உடனடியாக பரிசோதிக்கலாம்.'
      },
      {
        en: 'Coordinate recovery in Incidents & War Room and document Five-Whys Root Cause Analysis plus Known Error entries.',
        ta: 'வார் ரூம் பகுதியில் முக்கிய சம்பவங்களை ஒருங்கிணைத்து, 5-ஏன் மூல காரண ஆய்வு மற்றும் KEDB தீர்வுகளை பதிவு செய்யலாம்.'
      },
      {
        en: 'Manage consent-based Zoho Assist remote sessions, inspect CMDB dependencies, and submit Change Requests.',
        ta: 'வாடிக்கையாளர் அனுமதியுடன் ஸோஹோ அசிஸ்ட் ரிமோட் உதவி, CMDB சொத்துக்கள் மற்றும் சேஞ்ச் கோரிக்கைகளை நிர்வகிக்கலாம்.'
      }
    ]
  },
  {
    id: '04_support_team_lead',
    titleEn: 'Support Team Lead Command Center',
    titleTa: 'சப்போர்ட் குழு தலைவர் கட்டுப்பாட்டு மையம்',
    accountHint: 'meera.manager@techcare360.in',
    summaryEn: 'SLA policies & sweeps, escalation approvals, technician workload routing, CAB approvals, and Cliq alerts.',
    summaryTa: 'எஸ்எல்ஏ விதிகள், எஸ்கலேஷன் ஒப்புதல், பொறியாளர்கள் பணிச்சுமை மற்றும் சேஞ்ச் ஒப்புதல்.',
    steps: [
      {
        en: 'Support Team Leads oversee overall SLA compliance, pending escalations, workforce balance, and CAB decisions.',
        ta: 'சப்போர்ட் குழு தலைவர் எஸ்எல்ஏ இணக்கம், எஸ்கலேஷன் ஒப்புதல்கள் மற்றும் பொறியாளர்களின் பணிச்சுமையை கண்காணிக்கிறார்.'
      },
      {
        en: 'Configure customer SLA policies, run instant SLA sweeps, and approve escalation requests from customers or L1 agents.',
        ta: 'எஸ்எல்ஏ விதிகளை அமைத்து உடனடி சரிபார்ப்பு செய்யவும், எஸ்கலேஷன் கோரிக்கைகளை அங்கீகரிக்கவும் முடியும்.'
      },
      {
        en: 'Balance engineer workloads with automated routing recommendations and approve planned maintenance changes.',
        ta: 'பொறியாளர்களின் பணிப்பளுவை சமநிலைப்படுத்தி, பராமரிப்பு மாற்றங்களுக்கு ஒப்புதல் வழங்கலாம்.'
      }
    ]
  },
  {
    id: '05_customer_success_exec',
    titleEn: 'Customer Success Executive Walkthrough',
    titleTa: 'வாடிக்கையாளர் வெற்றி அதிகாரி செயல்முறை',
    accountHint: 'kavya.cs@techcare360.in',
    summaryEn: 'Explainable customer health rules, score recalculation, Customer 360 CRM sync, and service reports.',
    summaryTa: 'வாடிக்கையாளர் ஆரோக்கிய மதிப்பெண், சிஆர்எம் ஒத்திசைவு மற்றும் மாதாந்திர சேவை அறிக்கைகள்.',
    steps: [
      {
        en: 'Customer Success Executives monitor VIP account health scores, renewal risk factors, and satisfaction metrics.',
        ta: 'வாடிக்கையாளர் வெற்றி அதிகாரி முக்கிய வாடிக்கையாளர்களின் ஆரோக்கிய மதிப்பெண் மற்றும் திருப்தி அளவுகளை கண்காணிக்கிறார்.'
      },
      {
        en: 'Inspect rule-based health deductions and recalculate account scores live from SLA and CSAT history.',
        ta: 'வாடிக்கையாளர் ஆரோக்கிய மதிப்பெண்ணை எஸ்எல்ஏ மற்றும் சிசாட் தரவுகளின் அடிப்படையில் உடனடியாக மறுகணக்கீடு செய்யலாம்.'
      },
      {
        en: 'Open Customers & CRM to trigger Zoho CRM synchronization and generate scheduled executive service reports.',
        ta: 'ஸோஹோ சிஆர்எம் தரவை ஒத்திசைத்து, வாடிக்கையாளர்களுக்கான மாதாந்திர சேவை அறிக்கைகளை உருவாக்கலாம்.'
      }
    ]
  },
  {
    id: '06_finance_exec',
    titleEn: 'Finance Executive & Zoho Books Billing',
    titleTa: 'நிதி அதிகாரி மற்றும் ஸோஹோ புக்ஸ் பில்லிங்',
    accountHint: 'rohit.finance@techcare360.in',
    summaryEn: 'Draft service invoice creation, finance approval gate, Zoho Books sync, and Paid invoice settlement.',
    summaryTa: 'வரைவு பில் உருவாக்கம், நிதி ஒப்புதல், ஸோஹோ புக்ஸ் ஒத்திசைவு மற்றும் கட்டண நிலை கண்காணிப்பு.',
    steps: [
      {
        en: 'Finance Executives access an isolated billing workspace focused on service retainers, draft invoices, and Zoho Books approvals.',
        ta: 'நிதி அதிகாரி சேவை கட்டணங்கள், வரைவு பில்கள் மற்றும் ஸோஹோ புக்ஸ் ஒப்புதல்களுக்கான தனி பணிப்பகுதியை பெறுகிறார்.'
      },
      {
        en: 'Create draft service invoices that remain hidden from customers until Finance formally approves and syncs them to Zoho Books.',
        ta: 'புதிய வரைவு பில்களை உருவாக்கி, நிதி ஒப்புதல் அளித்த பின்னரே வாடிக்கையாளருக்கு காட்டவும் ஸோஹோ புக்ஸிற்கு அனுப்பவும் முடியும்.'
      },
      {
        en: 'Track Finance Approved and Paid invoices and review financial billing performance in Reports.',
        ta: 'ஒப்புதல் அளிக்கப்பட்ட மற்றும் பணம் செலுத்தப்பட்ட பில்களை தொடர்ந்து கண்காணித்து அறிக்கைகளை பார்க்கலாம்.'
      }
    ]
  },
  {
    id: '07_system_admin',
    titleEn: 'System Administrator & Governance Suite',
    titleTa: 'சிஸ்டம் அட்மின் மற்றும் நிர்வாக தொகுப்பு',
    accountHint: 'hari.admin@techcare360.in',
    summaryEn: '8-role RBAC user management, 14 Zoho products integration health, Catalyst Data Store sync, workflows, and audit logs.',
    summaryTa: '8-பதவி RBAC, 14 ஸோஹோ ஒருங்கிணைப்பு நிலை, கேட்டலிஸ்ட் டேட்டா ஸ்டோர் மற்றும் ஆடிட் லாக்ஸ்.',
    steps: [
      {
        en: 'System Administrators oversee all 8 roles, Zoho ecosystem integrations, automation workflows, security, and audit compliance.',
        ta: 'சிஸ்டம் அட்மின் 8 பயனர் பதவிகள், ஸோஹோ ஒருங்கிணைப்புகள், ஆட்டோமேஷன் மற்றும் பாதுகாப்பு தணிக்கையை நிர்வகிக்கிறார்.'
      },
      {
        en: 'Inspect Integrations & Health to monitor all 14 Zoho products, verify Catalyst Data Store sync state, and retry webhooks.',
        ta: '14 ஸோஹோ தயாரிப்புகளின் நிலை மற்றும் கேட்டலிஸ்ட் டேட்டா ஸ்டோர் ஒத்திசைவை ஒருங்கிணைப்பு பக்கத்தில் கண்காணிக்கலாம்.'
      },
      {
        en: 'Manage user provisioning and RBAC inside Admin & RBAC, plus Vendor SLAs and Workflows in Intelligent Ops.',
        ta: 'அட்மின் பிரிவில் புதிய பயனர்களை உருவாக்கவும், ஆட்டோமேஷன் மற்றும் பாதுகாப்பு விதிகளை கட்டுப்படுத்தவும் முடியும்.'
      },
      {
        en: 'Review every security event and operational mutation inside the immutable Audit Logs trail.',
        ta: 'அனைத்து செயல்பாடுகளையும் பாதுகாப்பு மாற்றங்களையும் ஆடிட் லாக்ஸ் பிரிவில் துல்லியமாக ஆய்வு செய்யலாம்.'
      }
    ]
  },
  {
    id: '08_read_only_manager',
    titleEn: 'Read-Only Executive Manager View',
    titleTa: 'பார்வையாளர் நிர்வாக அதிகாரி காட்சி',
    accountHint: 'sanjay.vp@techcare360.in',
    summaryEn: 'Non-destructive executive view of SLA analytics, billing audit visibility, CSV exports, and compliance logs.',
    summaryTa: 'எஸ்எல்ஏ பகுப்பாய்வு, CSV அறிக்கை பதிவிறக்கம் மற்றும் தணிக்கை பதிவுகளுக்கான பார்வையாளர் காட்சி.',
    steps: [
      {
        en: 'Read-Only Managers receive executive visibility across SLA trends, CSAT analytics, and billing without permission to alter records.',
        ta: 'நிர்வாக அதிகாரி தரவுகளை மாற்றும் அனுமதி இன்றி எஸ்எல்ஏ, சிசாட் மற்றும் பில்லிங் அறிக்கைகளை முழுமையாக பார்வையிடலாம்.'
      },
      {
        en: 'Inspect Reports & Analytics, download CSV performance summaries, and review Audit Logs cleanly with read-only safety.',
        ta: 'செயல்திறன் அறிக்கைகளை CSV வடிவில் பதிவிறக்கம் செய்யவும், தணிக்கை பதிவுகளை பாதுகாப்பாக பார்வையிடவும் முடியும்.'
      }
    ]
  }
];

function resolveDemoAssetUrl(fileName: string): string {
  const base = typeof window !== 'undefined' && window.location.pathname.startsWith('/app') ? '/app' : '';
  return `${base}/demo-media/${fileName}`;
}

function getSupportedRecorderMime(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4'
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

function getSupportedAudioMime(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

interface DemoStudioContentProps {
  embedded?: boolean;
}

const DemoStudioContent: React.FC<DemoStudioContentProps> = ({ embedded = false }) => {
  const [selectedRoleId, setSelectedRoleId] = useState<string>(ROLE_DEMOS[0].id);
  const [previewLang, setPreviewLang] = useState<'english' | 'tamil'>('english');

  // Screen Recorder State
  const [recRoleId, setRecRoleId] = useState<string>(ROLE_DEMOS[1].id);
  const [voiceMode, setVoiceMode] = useState<'studio_english' | 'studio_tamil' | 'mic_only'>('studio_english');
  const [includeMic, setIncludeMic] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [speechVoices, setSpeechVoices] = useState<{ enCount: number; taCount: number }>({ enCount: 0, taCount: 0 });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRecorderRef = useRef<MediaRecorder | null>(null);
  const cleanupStreamsRef = useRef<MediaStream[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const cueAudioElRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const supportsScreen =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
  const supportsMic =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  const supportedVideoMime = getSupportedRecorderMime();
  const supportsAudioCtx = typeof window !== 'undefined' && 'AudioContext' in window;

  useEffect(() => {
    const refreshVoices = () => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const voices = window.speechSynthesis.getVoices();
      setSpeechVoices({
        enCount: voices.filter((v) => v.lang.toLowerCase().startsWith('en')).length,
        taCount: voices.filter((v) => v.lang.toLowerCase().startsWith('ta')).length
      });
    };
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
    }
    return undefined;
  }, []);

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (cueAudioElRef.current) {
      cueAudioElRef.current.pause();
      cueAudioElRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
      audioRecorderRef.current.stop();
    }
    cleanupStreamsRef.current.forEach((stream) => stream.getTracks().forEach((t) => t.stop()));
    cleanupStreamsRef.current = [];
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setRecording(false);
  };

  useEffect(() => {
    return () => {
      stopRecording();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRecording = async () => {
    setRecError(null);
    if (!supportsScreen || !supportedVideoMime) {
      setRecError('This browser does not support Screen Capture + MediaRecorder. Open in Google Chrome or Microsoft Edge.');
      return;
    }

    try {
      if (recordedVideoUrl) URL.revokeObjectURL(recordedVideoUrl);
      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
      setRecordedVideoUrl(null);
      setRecordedAudioUrl(null);

      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 24 },
        audio: true
      });
      cleanupStreamsRef.current.push(displayStream);

      let micStream: MediaStream | null = null;
      if (includeMic && supportsMic) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          cleanupStreamsRef.current.push(micStream);
        } catch {
          // Proceed without mic if user declines or no mic attached
        }
      }

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const dest = ctx.createMediaStreamDestination();

      if (displayStream.getAudioTracks().length > 0) {
        const displayAudioSrc = ctx.createMediaStreamSource(new MediaStream(displayStream.getAudioTracks()));
        displayAudioSrc.connect(dest);
      }

      if (micStream && micStream.getAudioTracks().length > 0) {
        const micSrc = ctx.createMediaStreamSource(micStream);
        micSrc.connect(dest);
      }

      if (voiceMode === 'studio_english' || voiceMode === 'studio_tamil') {
        const audioFile = `${recRoleId}_audio_${voiceMode === 'studio_tamil' ? 'tamil' : 'english'}.mp3`;
        const audioEl = new Audio(resolveDemoAssetUrl(audioFile));
        audioEl.crossOrigin = 'anonymous';
        cueAudioElRef.current = audioEl;
        const narrationSrc = ctx.createMediaElementSource(audioEl);
        narrationSrc.connect(dest);
        narrationSrc.connect(ctx.destination);
        audioEl.play().catch(() => {});
      }

      const combinedTracks = [...displayStream.getVideoTracks(), ...dest.stream.getAudioTracks()];
      const mixedStream = new MediaStream(combinedTracks);

      const videoChunks: BlobPart[] = [];
      const recorder = new MediaRecorder(mixedStream, { mimeType: supportedVideoMime });
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) videoChunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(videoChunks, { type: supportedVideoMime });
        setRecordedVideoUrl(URL.createObjectURL(blob));
      };

      const audioMime = getSupportedAudioMime();
      if (dest.stream.getAudioTracks().length > 0 && audioMime) {
        const audioChunks: BlobPart[] = [];
        const aRec = new MediaRecorder(dest.stream, { mimeType: audioMime });
        aRec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) audioChunks.push(ev.data);
        };
        aRec.onstop = () => {
          const aBlob = new Blob(audioChunks, { type: audioMime });
          setRecordedAudioUrl(URL.createObjectURL(aBlob));
        };
        audioRecorderRef.current = aRec;
        aRec.start(500);
      }

      const videoTrack = displayStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => stopRecording();
      }

      mediaRecorderRef.current = recorder;
      recorder.start(500);
      setRecSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
    } catch (err) {
      stopRecording();
      setRecError(err instanceof Error ? err.message : 'Screen recording permission cancelled or failed.');
    }
  };

  const speakCuePreview = (text: string, lang: 'en-IN' | 'ta-IN') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    const match = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (match) utter.voice = match;
    window.speechSynthesis.speak(utter);
  };

  const activeDemo = ROLE_DEMOS.find((r) => r.id === selectedRoleId) || ROLE_DEMOS[0];
  const recDemo = ROLE_DEMOS.find((r) => r.id === recRoleId) || ROLE_DEMOS[0];

  return (
    <AnimatedPage className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8'}>
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" /> Bilingual Video Walkthroughs &amp; Browser Screen Recorder
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          TechCare 360 Role Demo Videos &amp; Live Screen Recorder (English + தமிழ்)
        </h1>
        <p className="text-sm text-slate-300 max-w-3xl">
          Watch and download separate role-specific product walkthrough videos and standalone voiceover audio files in{' '}
          <strong>English</strong> and <strong>Tamil (தமிழ்)</strong>, or record your own live browser screen with mixed
          microphone and Tamil/English voice narration.
        </p>
      </div>

      {/* Section 1: Role-by-Role Pre-Recorded Videos & Separate Audio Downloads */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Video className="w-5 h-5 text-blue-600" /> Role-by-Role Demo Videos &amp; Separate Audio Tracks
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select any role below to preview or download its English MP4, Tamil MP4, English MP3 audio, and Tamil MP3 audio.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
            <button
              onClick={() => setPreviewLang('english')}
              className={`px-3 py-1.5 rounded-lg transition ${previewLang === 'english' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              English Voice
            </button>
            <button
              onClick={() => setPreviewLang('tamil')}
              className={`px-3 py-1.5 rounded-lg transition ${previewLang === 'tamil' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              தமிழ் Voice (Tamil)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Role Selector List */}
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {ROLE_DEMOS.map((role) => (
              <button
                key={role.id}
                onClick={() => setSelectedRoleId(role.id)}
                className={`w-full text-left p-3 rounded-xl border transition ${
                  selectedRoleId === role.id
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {previewLang === 'tamil' ? role.titleTa : role.titleEn}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">{role.accountHint}</p>
              </button>
            ))}
          </div>

          {/* Video + Separate Audio Preview & Download Panel */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
              <video
                key={`${activeDemo.id}-${previewLang}`}
                controls
                className="w-full aspect-video bg-black"
                src={resolveDemoAssetUrl(`${activeDemo.id}_demo_${previewLang}.mp4`)}
              />
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {previewLang === 'tamil' ? activeDemo.titleTa : activeDemo.titleEn}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {previewLang === 'tamil' ? activeDemo.summaryTa : activeDemo.summaryEn}
                </p>
              </div>

              {/* Standalone Audio Player */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-blue-600" /> Separate English Audio (.mp3)
                  </p>
                  <audio controls className="w-full h-8" src={resolveDemoAssetUrl(`${activeDemo.id}_audio_english.mp3`)} />
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5 text-emerald-600" /> Separate Tamil Audio (.mp3)
                  </p>
                  <audio controls className="w-full h-8" src={resolveDemoAssetUrl(`${activeDemo.id}_audio_tamil.mp3`)} />
                </div>
              </div>

              {/* 4 Explicit Download Links */}
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={resolveDemoAssetUrl(`${activeDemo.id}_demo_english.mp4`)}
                  download={`${activeDemo.id}_demo_english.mp4`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Download English Video (.mp4)
                </a>
                <a
                  href={resolveDemoAssetUrl(`${activeDemo.id}_demo_tamil.mp4`)}
                  download={`${activeDemo.id}_demo_tamil.mp4`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Download Tamil Video (.mp4)
                </a>
                <a
                  href={resolveDemoAssetUrl(`${activeDemo.id}_audio_english.mp3`)}
                  download={`${activeDemo.id}_audio_english.mp3`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" /> English Audio (.mp3)
                </a>
                <a
                  href={resolveDemoAssetUrl(`${activeDemo.id}_audio_tamil.mp3`)}
                  download={`${activeDemo.id}_audio_tamil.mp3`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" /> Tamil Audio (.mp3)
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Browser Screen Recorder with Tamil & English Audio Support */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Monitor className="w-5 h-5 text-rose-600" /> Browser Screen Recorder (Video + Tamil / English Voice)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Capture your browser tab or screen directly using WebRTC &amp; Web Audio mixing, with optional studio Tamil/English voiceover and live microphone.
            </p>
          </div>
          {recording && (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold animate-pulse">
              Recording · {Math.floor(recSeconds / 60)}:{String(recSeconds % 60).padStart(2, '0')}
            </span>
          )}
        </div>

        {/* Browser Support Status Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <p className="font-semibold text-slate-500">Screen Capture API</p>
            <p className={`font-bold mt-1 flex items-center gap-1 ${supportsScreen ? 'text-emerald-600' : 'text-rose-600'}`}>
              {supportsScreen ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
              {supportsScreen ? 'Supported' : 'Unavailable'}
            </p>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <p className="font-semibold text-slate-500">MediaRecorder Codec</p>
            <p className={`font-bold mt-1 truncate ${supportedVideoMime ? 'text-emerald-600' : 'text-rose-600'}`}>
              {supportedVideoMime || 'Unsupported'}
            </p>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <p className="font-semibold text-slate-500">Web Audio Mixer</p>
            <p className={`font-bold mt-1 ${supportsAudioCtx ? 'text-emerald-600' : 'text-amber-600'}`}>
              {supportsAudioCtx ? 'AudioContext Active' : 'Limited'}
            </p>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <p className="font-semibold text-slate-500">Tamil / English Voices</p>
            <p className="font-bold mt-1 text-blue-600">
              {speechVoices.taCount > 0
                ? `${speechVoices.enCount} EN · ${speechVoices.taCount} TA OS`
                : `Studio MP3 (EN + TA)`}
            </p>
          </div>
        </div>

        {/* Recording Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1 block">
            <span className="font-bold text-slate-600 dark:text-slate-300">Role Script &amp; Studio Voiceover</span>
            <select
              value={recRoleId}
              disabled={recording}
              onChange={(e) => setRecRoleId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {ROLE_DEMOS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.titleEn}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="font-bold text-slate-600 dark:text-slate-300">Voice Audio Track</span>
            <select
              value={voiceMode}
              disabled={recording}
              onChange={(e) => setVoiceMode(e.target.value as 'studio_english' | 'studio_tamil' | 'mic_only')}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="studio_english">Auto Mix English Studio Voiceover + Mic</option>
              <option value="studio_tamil">Auto Mix Tamil (தமிழ்) Studio Voiceover + Mic</option>
              <option value="mic_only">Microphone + Tab Audio Only</option>
            </select>
          </label>

          <div className="flex items-end gap-2">
            <button
              type="button"
              disabled={recording}
              onClick={() => setIncludeMic((m) => !m)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                includeMic
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-slate-300 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {includeMic ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              {includeMic ? 'Mic On' : 'Mic Off'}
            </button>

            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="flex-1 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Start Screen Recording
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="flex-1 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" /> Stop &amp; Save
              </button>
            )}
          </div>
        </div>

        {recError && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {recError}
          </div>
        )}

        {/* Recorded Output Download Cards */}
        {(recordedVideoUrl || recordedAudioUrl) && (
          <div className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4 space-y-3">
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              Recording Ready — Preview &amp; Download Separate Video and Audio
            </p>
            {recordedVideoUrl && <video controls className="w-full max-w-2xl rounded-lg border border-slate-300" src={recordedVideoUrl} />}
            <div className="flex flex-wrap gap-2">
              {recordedVideoUrl && (
                <a
                  href={recordedVideoUrl}
                  download={`techcare360-${recRoleId}-${voiceMode}.webm`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Download Screen Video (.webm)
                </a>
              )}
              {recordedAudioUrl && (
                <a
                  href={recordedAudioUrl}
                  download={`techcare360-${recRoleId}-${voiceMode}-audio.webm`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Download Recorded Audio (.webm)
                </a>
              )}
            </div>
          </div>
        )}

        {/* Bilingual Teleprompter Cue Cards */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Bilingual Teleprompter Script ({recDemo.titleEn})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {recDemo.steps.map((step, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-600">Scene {idx + 1}</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakCuePreview(step.en, 'en-IN')}
                      className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-200 font-semibold"
                    >
                      Speak EN
                    </button>
                    <button
                      type="button"
                      onClick={() => speakCuePreview(step.ta, 'ta-IN')}
                      className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-200 font-semibold"
                    >
                      Speak தமிழ்
                    </button>
                  </div>
                </div>
                <p className="text-slate-700 dark:text-slate-200">{step.en}</p>
                <p className="text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-700 pt-1.5">
                  {step.ta}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AnimatedPage>
  );
};

export const DemoStudioPage: React.FC<{
  embedded?: boolean;
  onNavigatePath?: (path: string) => void;
}> = ({ embedded = false, onNavigatePath }) => {
  if (embedded || !onNavigatePath) {
    return <DemoStudioContent embedded />;
  }
  return (
    <PublicLayout currentPath="/demo-studio" onNavigatePath={onNavigatePath}>
      <DemoStudioContent />
    </PublicLayout>
  );
};
