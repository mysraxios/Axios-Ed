"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Activity,
  Check,
  ChevronDown,
  CircleAlert,
  CircleHelp,
  LayoutDashboard,
  LoaderCircle,
  Moon,
  Network,
  RefreshCw,
  Server,
  Shield,
  Sun,
  Users,
  Wifi,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { localeNames, type Locale } from "@/lib/i18n/translations";
import logo from "@/logo/logo.png";

type Device = {
  sessionId: string;
  userId: string;
  name: string | null;
  email: string | null;
  role: string | null;
  banned: boolean;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  description: string;
};

type Account = {
  id: string;
  name: string;
  email: string;
  role: string;
  banned: boolean;
};

type ActivityEvent = {
  id: string;
  type: string;
  description: string;
  subject: string | null;
  createdAt: string;
};

type ServerOverview = {
  status: string;
  name: string;
  port: number;
  localUrl: string;
  publicUrl: string | null;
  setupCompleted: boolean;
  advertisedAddress: string | null;
  advertisedAdapter: string | null;
  addresses: Array<{ address: string; adapter: string; isSelected: boolean }>;
};

type Section = "overview" | "network" | "devices" | "permissions" | "activity";

const copy = {
  en: {
    title: "Server Management",
    subtitle: "Manage TASEETY's local server and network access.",
    running: "Running",
    unavailable: "Unavailable",
    host: "Host computer",
    refresh: "Refresh",
    overview: "Overview",
    network: "Network Settings",
    devices: "Connected Devices",
    permissions: "Device Permissions",
    activity: "Activity Logs",
    status: "Server status",
    advertised: "Advertised address",
    adapter: "Network adapter",
    signedIn: "Active signed-in sessions",
    blockedAccounts: "Blocked accounts",
    attention: "Needs attention",
    noAttention: "No network issues detected.",
    noAddresses: "No private LAN IPv4 addresses were detected.",
    addressSummary: "Available network addresses",
    actualAddress: "Computer's actual network address",
    advertisedExplanation: "This is the address TASEETY tells other devices to use. It does not change Windows network settings, DHCP, or your router.",
    chooseAddress: "Select advertised address",
    selected: "Currently advertised",
    saveAddress: "Use this address",
    addressConfirm: "TASEETY will announce this address to devices searching for the server. Your computer's actual network configuration will not change. Continue?",
    addressSaved: "The advertised address was updated.",
    devicesIntro: "These are valid sign-in sessions, not a guarantee of an open network connection. TASEETY does not retain a reliable device identity.",
    name: "Account",
    actions: "Actions",
    device: "Device details",
    networkAddress: "Network address",
    firstSeen: "Session started",
    access: "Account access",
    allowed: "Allowed",
    blocked: "Blocked",
    disconnect: "End session",
    endSessionConfirm: "End this user's authentication session? TASEETY will keep running.",
    disconnectAll: "Disconnect All Devices",
    disconnectAllDetail: "Ends other active authentication sessions. This does not stop or restart TASEETY or its Windows service. Sessions are not a guarantee of active network connections.",
    disconnectAllConfirm: "End all other active authentication sessions? This keeps TASEETY and the Windows service running.",
    noSessions: "No active sign-in sessions were found.",
    noAccounts: "Account permission data is unavailable.",
    manageNeedsLogin: "Sign in as the school principal on this host to view sessions and manage account permissions. Network settings remain available without signing in.",
    accountPermissions: "Account permissions",
    accountPermissionDetail: "Blocking an account prevents that user from signing in and ends their sessions. This is different from blocking a device.",
    blockAccount: "Block account",
    allowAccount: "Allow account",
    blockConfirm: "Block this account and end its active sign-in sessions?",
    allowConfirm: "Allow this account to sign in again?",
    deviceBlockingUnsupported: "Device blocking is not available: TASEETY has no reliable persistent device identifier. IP addresses can change and are not used as device identity.",
    unsupportedHistory: "Active sign-ins are shown from session records. Other server-management events are held in memory and are cleared when the server process restarts.",
    noActivity: "No recorded activity in this server process yet.",
    activityType: "Activity type",
    allTypes: "All activity",
    deviceFilter: "Device or account",
    deviceFilterPlaceholder: "Filter activity text",
    date: "Date",
    allDates: "Any date",
    recentActivity: "Recent activity",
    loading: "Loading server information…",
    success: "Completed",
    error: "Could not complete the request.",
    retry: "Try again",
    hostOnly: "This administration workspace is only available on the computer running TASEETY.",
    details: "Advanced details",
    localUrl: "Local address",
    startup: "Startup",
    language: "Language",
    theme: "Theme",
    dark: "Dark",
    light: "Light",
    unavailableHint: "Check that the TASEETY service is running and that this computer is connected to its local network.",
    noAddressHint: "Connect the host computer to Wi-Fi or Ethernet, then refresh the address list.",
    performedBy: "Recorded during this server run",
    typeNetwork: "Network address changed",
    typeSession: "Session disconnected",
    typeAll: "All sessions disconnected",
    typeBlock: "Account blocked",
    typeAllow: "Account allowed",
    typeFailure: "Action failed",
    typeSessionStarted: "User signed in",
    initialTitle: "Initial server configuration",
    initialDescription: "Choose the address staff will use to reach this TASEETY server. This configures TASEETY only; it does not register a school or create an account.",
    accessUrl: "Staff access URL",
    copyUrl: "Copy URL",
    copied: "URL copied.",
    configureAndContinue: "Save configuration and continue",
    setupSaved: "Server configuration saved. You can now continue to TASEETY.",
    setupSavedDescription: "This setup will not appear again after restarting TASEETY. Change this address later from Server Settings.",
    backToApplication: "Continue to TASEETY",
    selectAddressFirst: "Select an available network address before saving.",
  },
  ar: {
    title: "إدارة الخادم",
    subtitle: "إدارة خادم TASEETY المحلي والوصول إلى الشبكة.",
    running: "يعمل",
    unavailable: "غير متاح",
    host: "الكمبيوتر المضيف",
    refresh: "تحديث",
    overview: "نظرة عامة",
    network: "إعدادات الشبكة",
    devices: "الأجهزة المتصلة",
    permissions: "صلاحيات الأجهزة",
    activity: "سجل النشاط",
    status: "حالة الخادم",
    advertised: "العنوان المعلن",
    adapter: "محول الشبكة",
    signedIn: "جلسات الدخول النشطة",
    blockedAccounts: "الحسابات المحظورة",
    attention: "يتطلب الانتباه",
    noAttention: "لم يتم اكتشاف مشكلات في الشبكة.",
    noAddresses: "لم يتم اكتشاف عناوين IPv4 خاصة بالشبكة المحلية.",
    addressSummary: "عناوين الشبكة المتاحة",
    actualAddress: "عنوان الشبكة الفعلي للكمبيوتر",
    advertisedExplanation: "هذا هو العنوان الذي يعلنه TASEETY للأجهزة الأخرى. لا يغيّر إعدادات Windows أو DHCP أو الموجّه.",
    chooseAddress: "اختيار العنوان المعلن",
    selected: "معلن حاليًا",
    saveAddress: "استخدام هذا العنوان",
    addressConfirm: "سيعلن TASEETY هذا العنوان للأجهزة التي تبحث عن الخادم. لن تتغير إعدادات الشبكة الفعلية للكمبيوتر. هل تريد المتابعة؟",
    addressSaved: "تم تحديث العنوان المعلن.",
    devicesIntro: "هذه جلسات دخول صالحة، ولا تعني بالضرورة وجود اتصال شبكي مفتوح. لا يحتفظ TASEETY بمعرّف موثوق للجهاز.",
    name: "الحساب",
    actions: "الإجراءات",
    device: "تفاصيل الجهاز",
    networkAddress: "عنوان الشبكة",
    firstSeen: "بدء الجلسة",
    access: "صلاحية الحساب",
    allowed: "مسموح",
    blocked: "محظور",
    disconnect: "إنهاء الجلسة",
    endSessionConfirm: "هل تريد إنهاء جلسة دخول هذا المستخدم؟ سيظل TASEETY يعمل.",
    disconnectAll: "قطع اتصال جميع الأجهزة",
    disconnectAllDetail: "ينهي جلسات الدخول النشطة الأخرى. لا يوقف TASEETY أو خدمة Windows ولا يعيد تشغيلهما.",
    disconnectAllConfirm: "هل تريد إنهاء جميع جلسات الدخول الأخرى؟ سيظل TASEETY وخدمة Windows يعملان.",
    noSessions: "لم يتم العثور على جلسات دخول نشطة.",
    noAccounts: "بيانات صلاحيات الحساب غير متاحة.",
    manageNeedsLogin: "سجّل الدخول كمدير المدرسة على هذا الكمبيوتر لعرض الجلسات وإدارة الحسابات. تظل إعدادات الشبكة متاحة دون تسجيل الدخول.",
    accountPermissions: "صلاحيات الحسابات",
    accountPermissionDetail: "حظر الحساب يمنع المستخدم من تسجيل الدخول وينهي جلساته. وهذا يختلف عن حظر جهاز.",
    blockAccount: "حظر الحساب",
    allowAccount: "السماح للحساب",
    blockConfirm: "هل تريد حظر الحساب وإنهاء جلسات دخوله النشطة؟",
    allowConfirm: "هل تريد السماح لهذا الحساب بتسجيل الدخول مجددًا؟",
    deviceBlockingUnsupported: "حظر الأجهزة غير متاح: لا يملك TASEETY معرّفًا دائمًا موثوقًا للجهاز. قد تتغير عناوين IP ولا تُستخدم كمعرّف للجهاز.",
    unsupportedHistory: "تُعرض جلسات الدخول النشطة من سجلات الجلسات. تُحفظ أحداث الإدارة الأخرى في الذاكرة وتُمسح عند إعادة تشغيل الخادم.",
    noActivity: "لا يوجد نشاط مسجل في عملية الخادم الحالية.",
    activityType: "نوع النشاط",
    allTypes: "كل الأنشطة",
    deviceFilter: "الجهاز أو الحساب",
    deviceFilterPlaceholder: "تصفية نص النشاط",
    date: "التاريخ",
    allDates: "أي تاريخ",
    recentActivity: "النشاط الأخير",
    loading: "جارٍ تحميل معلومات الخادم…",
    success: "اكتملت العملية",
    error: "تعذر إكمال الطلب.",
    retry: "إعادة المحاولة",
    hostOnly: "مساحة الإدارة هذه متاحة فقط على الكمبيوتر الذي يشغّل TASEETY.",
    details: "تفاصيل متقدمة",
    localUrl: "العنوان المحلي",
    startup: "بدء التشغيل",
    language: "اللغة",
    theme: "المظهر",
    dark: "داكن",
    light: "فاتح",
    unavailableHint: "تحقق من تشغيل خدمة TASEETY واتصال هذا الكمبيوتر بالشبكة المحلية.",
    noAddressHint: "اتصل بشبكة Wi-Fi أو Ethernet ثم حدّث قائمة العناوين.",
    performedBy: "سُجلت أثناء تشغيل الخادم الحالي",
    typeNetwork: "تغيير عنوان الشبكة",
    typeSession: "إنهاء جلسة",
    typeAll: "إنهاء جميع الجلسات",
    typeBlock: "حظر حساب",
    typeAllow: "السماح لحساب",
    typeFailure: "فشل الإجراء",
    typeSessionStarted: "تسجيل دخول مستخدم",
    initialTitle: "إعداد الخادم لأول مرة",
    initialDescription: "اختر العنوان الذي سيستخدمه الموظفون للوصول إلى خادم TASEETY. هذا الإعداد لا يسجل مدرسة ولا ينشئ حسابًا.",
    accessUrl: "رابط وصول الموظفين",
    copyUrl: "نسخ الرابط",
    copied: "تم نسخ الرابط.",
    configureAndContinue: "حفظ الإعداد والمتابعة",
    setupSaved: "تم حفظ إعداد الخادم. يمكنك الآن متابعة استخدام TASEETY.",
    setupSavedDescription: "لن تظهر هذه الشاشة بعد إعادة تشغيل TASEETY. يمكنك تغيير العنوان لاحقًا من إعدادات الخادم.",
    backToApplication: "متابعة إلى TASEETY",
    selectAddressFirst: "اختر عنوان شبكة متاحًا قبل الحفظ.",
  },
  fr: {
    title: "Gestion du serveur",
    subtitle: "Gérez le serveur local TASEETY et l’accès réseau.",
    running: "En cours",
    unavailable: "Indisponible",
    host: "Ordinateur hôte",
    refresh: "Actualiser",
    overview: "Vue d’ensemble",
    network: "Paramètres réseau",
    devices: "Appareils connectés",
    permissions: "Autorisations",
    activity: "Journal d’activité",
    status: "État du serveur",
    advertised: "Adresse annoncée",
    adapter: "Adaptateur réseau",
    signedIn: "Sessions actives",
    blockedAccounts: "Comptes bloqués",
    attention: "À vérifier",
    noAttention: "Aucun problème réseau détecté.",
    noAddresses: "Aucune adresse IPv4 privée détectée.",
    addressSummary: "Adresses réseau disponibles",
    actualAddress: "Adresse réseau réelle de l’ordinateur",
    advertisedExplanation: "Adresse annoncée par TASEETY aux autres appareils. Elle ne modifie ni Windows, ni DHCP, ni le routeur.",
    chooseAddress: "Choisir l’adresse annoncée",
    selected: "Annoncée actuellement",
    saveAddress: "Utiliser cette adresse",
    addressConfirm: "TASEETY annoncera cette adresse aux appareils. La configuration réseau de l’ordinateur ne changera pas. Continuer ?",
    addressSaved: "L’adresse annoncée a été mise à jour.",
    devicesIntro: "Il s’agit de sessions de connexion valides, pas d’une garantie de connexion réseau active. TASEETY ne conserve pas d’identité d’appareil fiable.",
    name: "Compte",
    actions: "Actions",
    device: "Détails de l’appareil",
    networkAddress: "Adresse réseau",
    firstSeen: "Début de session",
    access: "Accès au compte",
    allowed: "Autorisé",
    blocked: "Bloqué",
    disconnect: "Terminer la session",
    endSessionConfirm: "Terminer cette session d’authentification ? TASEETY restera actif.",
    disconnectAll: "Déconnecter tous les appareils",
    disconnectAllDetail: "Termine les autres sessions d’authentification sans arrêter ni redémarrer TASEETY ou son service Windows.",
    disconnectAllConfirm: "Terminer toutes les autres sessions ? TASEETY et son service resteront actifs.",
    noSessions: "Aucune session active trouvée.",
    noAccounts: "Les autorisations des comptes sont indisponibles.",
    manageNeedsLogin: "Connectez-vous comme principal sur cet hôte pour consulter les sessions et gérer les comptes. Le réseau reste accessible sans connexion.",
    accountPermissions: "Autorisations des comptes",
    accountPermissionDetail: "Bloquer un compte empêche sa connexion et termine ses sessions. Cela diffère du blocage d’un appareil.",
    blockAccount: "Bloquer le compte",
    allowAccount: "Autoriser le compte",
    blockConfirm: "Bloquer ce compte et terminer ses sessions actives ?",
    allowConfirm: "Autoriser à nouveau ce compte ?",
    deviceBlockingUnsupported: "Le blocage des appareils n’est pas pris en charge : aucun identifiant persistant fiable n’est disponible. Une adresse IP peut changer.",
    unsupportedHistory: "Les connexions actives proviennent des sessions. Les autres événements d’administration sont conservés en mémoire et supprimés au redémarrage.",
    noActivity: "Aucune activité enregistrée pendant ce processus serveur.",
    activityType: "Type d’activité",
    allTypes: "Toute activité",
    deviceFilter: "Appareil ou compte",
    deviceFilterPlaceholder: "Filtrer le texte",
    date: "Date",
    allDates: "Toutes les dates",
    recentActivity: "Activité récente",
    loading: "Chargement des informations du serveur…",
    success: "Terminé",
    error: "La demande n’a pas abouti.",
    retry: "Réessayer",
    hostOnly: "Cet espace d’administration est réservé à l’ordinateur qui exécute TASEETY.",
    details: "Détails avancés",
    localUrl: "Adresse locale",
    startup: "Démarrage",
    language: "Langue",
    theme: "Thème",
    dark: "Sombre",
    light: "Clair",
    unavailableHint: "Vérifiez que le service TASEETY fonctionne et que l’ordinateur est connecté au réseau local.",
    noAddressHint: "Connectez l’hôte au Wi-Fi ou à Ethernet, puis actualisez les adresses.",
    performedBy: "Enregistré pendant ce processus serveur",
    typeNetwork: "Adresse réseau modifiée",
    typeSession: "Session terminée",
    typeAll: "Toutes les sessions terminées",
    typeBlock: "Compte bloqué",
    typeAllow: "Compte autorisé",
    typeFailure: "Échec de l’action",
    typeSessionStarted: "Connexion utilisateur",
    initialTitle: "Configuration initiale du serveur",
    initialDescription: "Choisissez l’adresse utilisée par le personnel pour accéder à ce serveur TASEETY. Cela ne crée ni école ni compte.",
    accessUrl: "URL d’accès du personnel",
    copyUrl: "Copier l’URL",
    copied: "URL copiée.",
    configureAndContinue: "Enregistrer et continuer",
    setupSaved: "Configuration enregistrée. Vous pouvez continuer vers TASEETY.",
    setupSavedDescription: "Cette configuration ne réapparaîtra pas après le redémarrage. Modifiez l’adresse plus tard dans les paramètres du serveur.",
    backToApplication: "Continuer vers TASEETY",
    selectAddressFirst: "Sélectionnez une adresse réseau avant d’enregistrer.",
  },
} as const;

const sectionIcons = {
  overview: LayoutDashboard,
  network: Network,
  devices: Users,
  permissions: Shield,
  activity: Activity,
};

const sectionLabels: Record<Section, keyof (typeof copy)["en"]> = {
  overview: "overview",
  network: "network",
  devices: "devices",
  permissions: "permissions",
  activity: "activity",
};

function getThemeSnapshot(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem("school-theme");
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribeTheme(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("storage", callback);
  window.addEventListener("school-theme-change", callback);
  media.addEventListener("change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("school-theme-change", callback);
    media.removeEventListener("change", callback);
  };
}

function formatDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

const panelClass = "rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900";
const quietText = "text-slate-500 dark:text-slate-400";
const secondaryButton = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";

export default function ServerManagementClient({
  initialSetup = false,
}: {
  initialSetup?: boolean;
}) {
  const { locale, setLocale } = useLanguage();
  const t = copy[locale];
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => "light");
  const [section, setSection] = useState<Section>("overview");
  const [overview, setOverview] = useState<ServerOverview | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [requiresPrincipal, setRequiresPrincipal] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [activityType, setActivityType] = useState("all");
  const [activitySearch, setActivitySearch] = useState("");
  const [activityDate, setActivityDate] = useState("");
  const [setupAddress, setSetupAddress] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/server-management", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? t.error);
      setOverview(payload.server ?? null);
      setSetupAddress((current) =>
        current ||
        payload.server?.advertisedAddress ||
        payload.server?.addresses?.[0]?.address ||
        "",
      );
      setDevices(Array.isArray(payload.devices) ? payload.devices : []);
      setAccounts(Array.isArray(payload.accounts) ? payload.accounts : []);
      setActivity(Array.isArray(payload.activity) ? payload.activity : []);
      setRequiresPrincipal(Boolean(payload.deviceManagementRequiresPrincipal));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t.error);
    } finally {
      setLoading(false);
    }
  }, [t.error]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const selectedAddress = overview?.advertisedAddress ?? null;
  const setupUrl = setupAddress && overview
    ? `${new URL(overview.publicUrl ?? overview.localUrl).protocol}//${setupAddress}:${overview.port}/`
    : "";
  const blockedCount = accounts.filter((account) => account.banned).length;
  const attentionRequired = !overview?.addresses.length || !selectedAddress;

  const visibleActivity = useMemo(() => activity.filter((event) => {
    const matchesType = activityType === "all" || event.type === activityType;
    const searchText = `${event.description} ${event.subject ?? ""}`.toLowerCase();
    const matchesText = !activitySearch || searchText.includes(activitySearch.toLowerCase());
    const matchesDate = !activityDate || event.createdAt.slice(0, 10) === activityDate;
    return matchesType && matchesText && matchesDate;
  }), [activity, activityDate, activitySearch, activityType]);

  async function runAction(action: string, body: Record<string, string> = {}) {
    setBusyAction(action);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/server-management", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...body }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? t.error);
      setMessage(payload.message ?? t.success);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t.error);
    } finally {
      setBusyAction(null);
    }
  }

  async function copySetupUrl() {
    if (!setupUrl) return;
    try {
      await navigator.clipboard.writeText(setupUrl);
      setMessage(t.copied);
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The URL could not be copied. Select and copy it manually.");
    }
  }

  function changeTheme() {
    const next = theme === "dark" ? "light" : "dark";
    window.localStorage.setItem("school-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    window.dispatchEvent(new Event("school-theme-change"));
  }

  const sectionList: Section[] = ["overview", "network", "devices", "permissions", "activity"];

  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100" dir={locale === "ar" ? "rtl" : "ltr"}>
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Image src={logo} alt="TASEETY" priority className="h-10 w-auto object-contain" />
            <div className="min-w-0 border-s border-slate-200 ps-3 dark:border-slate-700">
              <h1 className="truncate text-lg font-semibold">{initialSetup ? t.initialTitle : t.title}</h1>
              <p className={`truncate text-xs ${quietText}`}>{t.subtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-9 items-center gap-2 rounded-full bg-emerald-50 px-3 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <span className="size-2 rounded-full bg-emerald-500" />
              {overview?.status === "running" ? t.running : t.unavailable}
            </span>
            <span className="hidden min-h-9 items-center gap-2 rounded-full border border-slate-200 px-3 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 sm:inline-flex">
              <Server size={14} /> {t.host}
            </span>
            <label className="sr-only" htmlFor="server-language">{t.language}</label>
            <select id="server-language" value={locale} onChange={(event) => setLocale(event.target.value as Locale)} className={`${secondaryButton} min-h-9 py-1`}>
              {Object.entries(localeNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
            <button type="button" className={`${secondaryButton} min-h-9 px-2.5`} onClick={changeTheme} aria-label={`${t.theme}: ${theme === "dark" ? t.dark : t.light}`}>
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link href="/startup" className={`${secondaryButton} min-h-9 px-2.5`} aria-label={t.startup}>
              <LayoutDashboard size={16} /><span className="hidden sm:inline">{t.startup}</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`text-sm ${quietText}`}>{t.advertised}: <span className="font-mono font-medium text-slate-800 dark:text-slate-100">{selectedAddress ?? "—"}</span></p>
          </div>
          <button type="button" onClick={() => void refresh()} disabled={loading} className={secondaryButton}>
            {loading ? <LoaderCircle className="animate-spin" size={16} /> : <RefreshCw size={16} />}
            {t.refresh}
          </button>
        </div>

        {(error || message) && (
          <div className={`mb-5 flex items-start gap-3 rounded-lg border p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200" : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"}`} role={error ? "alert" : "status"}>
            {error ? <CircleAlert className="mt-0.5 shrink-0" size={17} /> : <Check className="mt-0.5 shrink-0" size={17} />}
            <span className="min-w-0 flex-1">{error ?? message}</span>
            {error && <button type="button" onClick={() => void refresh()} className="shrink-0 underline">{t.retry}</button>}
            <button type="button" aria-label="Close" onClick={() => { setError(null); setMessage(null); }}><X size={16} /></button>
          </div>
        )}

        {initialSetup ? (
          overview?.setupCompleted ? (
            <section className={`${panelClass} mx-auto max-w-2xl p-6 sm:p-8`}>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 rounded-full bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><Check size={18} /></span>
                <div>
                  <h2 className="text-lg font-semibold">{t.setupSaved}</h2>
                  <p className={`mt-2 text-sm leading-6 ${quietText}`}>{t.setupSavedDescription}</p>
                  {overview.publicUrl && <p className="mt-4 break-all rounded-lg bg-slate-50 p-3 font-mono text-sm dark:bg-slate-950">{overview.publicUrl}</p>}
                  <Link href="/" className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600">{t.backToApplication}</Link>
                </div>
              </div>
            </section>
          ) : overview ? (
            <section className={`${panelClass} mx-auto max-w-3xl p-5 sm:p-7`}>
              <p className={`text-sm leading-6 ${quietText}`}>{t.initialDescription}</p>
              <h2 className="mt-6 text-sm font-semibold">{t.chooseAddress}</h2>
              {overview.addresses.length ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {overview.addresses.map((address) => (
                    <button
                      key={`${address.adapter}-${address.address}`}
                      type="button"
                      aria-pressed={setupAddress === address.address}
                      onClick={() => setSetupAddress(address.address)}
                      className={`min-h-16 rounded-lg border p-3 text-start transition ${setupAddress === address.address ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600 dark:border-blue-400 dark:bg-blue-950/40 dark:ring-blue-400" : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"}`}
                    >
                      <span className="block font-mono text-sm font-medium">{address.address}</span>
                      <span className={`mt-1 block text-xs ${quietText}`}>{address.adapter}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                  {t.noAddresses} {t.noAddressHint}
                </div>
              )}
              <div className="mt-6">
                <label htmlFor="staff-access-url" className="text-sm font-semibold">{t.accessUrl}</label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input id="staff-access-url" readOnly value={setupUrl} className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" />
                  <button type="button" disabled={!setupUrl} onClick={() => void copySetupUrl()} className={secondaryButton}><Check size={15} />{t.copyUrl}</button>
                </div>
                <p className={`mt-2 text-xs leading-5 ${quietText}`}>{t.advertisedExplanation}</p>
              </div>
              <button
                type="button"
                disabled={!setupAddress || busyAction === "complete-server-setup"}
                onClick={() => {
                  if (!setupAddress) {
                    setError(t.selectAddressFirst);
                    return;
                  }
                  if (window.confirm(t.addressConfirm)) {
                    void runAction("complete-server-setup", { address: setupAddress });
                  }
                }}
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {busyAction === "complete-server-setup" ? <LoaderCircle size={16} className="animate-spin" /> : null}
                {t.configureAndContinue}
              </button>
            </section>
          ) : (
            <div className={`${panelClass} flex min-h-44 items-center justify-center gap-3 p-6 ${quietText}`}><LoaderCircle className="animate-spin" size={19} />{t.loading}</div>
          )
        ) : (
          <>
        <nav className="mb-5 overflow-x-auto border-b border-slate-200 dark:border-slate-800" aria-label={t.title}>
          <div className="flex min-w-max gap-1">
            {sectionList.map((key) => {
              const Icon = sectionIcons[key];
              return (
                <button key={key} type="button" onClick={() => setSection(key)} aria-current={section === key ? "page" : undefined} className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors ${section === key ? "border-blue-700 text-blue-800 dark:border-blue-400 dark:text-blue-300" : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"}`}>
                  <Icon size={16} />{t[sectionLabels[key]]}
                </button>
              );
            })}
          </div>
        </nav>

        {loading && !overview ? (
          <div className={`${panelClass} flex min-h-44 items-center justify-center gap-3 p-6 ${quietText}`}><LoaderCircle className="animate-spin" size={19} />{t.loading}</div>
        ) : null}

        {section === "overview" && overview && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric icon={Server} label={t.status} value={overview.status === "running" ? t.running : t.unavailable} tone="green" />
              <Metric icon={Wifi} label={t.advertised} value={selectedAddress ?? "—"} detail={overview.advertisedAdapter ?? undefined} />
              <Metric icon={Users} label={t.signedIn} value={requiresPrincipal ? "—" : String(devices.length)} detail={requiresPrincipal ? t.manageNeedsLogin : undefined} />
              <Metric icon={Shield} label={t.blockedAccounts} value={requiresPrincipal ? "—" : String(blockedCount)} detail={requiresPrincipal ? t.manageNeedsLogin : undefined} />
            </div>

            {attentionRequired && (
              <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                <CircleAlert size={18} className="mt-0.5 shrink-0" />
                <div><p className="font-semibold">{t.attention}</p><p className="mt-1">{overview.addresses.length ? t.noAttention : t.noAddresses} {overview.addresses.length ? "" : t.noAddressHint}</p></div>
              </div>
            )}

            {!attentionRequired && <p className={`${panelClass} flex items-center gap-2 p-4 text-sm ${quietText}`}><Check size={17} className="text-emerald-600" />{t.noAttention}</p>}

            <div className="grid gap-5 lg:grid-cols-2">
              <section className={`${panelClass} p-5`}>
                <SectionHeading title={t.addressSummary} />
                <p className="mt-3 text-sm"><span className={quietText}>{t.advertised}: </span><span className="font-mono font-medium">{selectedAddress ?? "—"}</span></p>
                <p className="mt-1 text-sm"><span className={quietText}>{t.adapter}: </span>{overview.advertisedAdapter ?? "—"}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {overview.addresses.map((address) => <span key={`${address.adapter}-${address.address}`} className={`rounded-md border px-2.5 py-1.5 font-mono text-xs ${address.isSelected ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200" : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"}`}>{address.address} · {address.adapter}</span>)}
                  {!overview.addresses.length && <span className={`text-sm ${quietText}`}>{t.noAddresses}</span>}
                </div>
              </section>
              <section className={`${panelClass} p-5`}>
                <SectionHeading title={t.recentActivity} />
                <ActivityList events={activity.slice(0, 4)} locale={locale} text={t} />
              </section>
            </div>
            <details className={`${panelClass} px-4 py-3`}>
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">{t.details}<ChevronDown size={16} /></summary>
              <dl className={`mt-3 grid gap-2 text-sm sm:grid-cols-2 ${quietText}`}>
                <div><dt>{t.localUrl}</dt><dd className="font-mono">{overview.localUrl}</dd></div>
                <div><dt>{t.performedBy}</dt><dd>{t.hostOnly}</dd></div>
              </dl>
            </details>
          </div>
        )}

        {section === "network" && overview && (
          <section className={`${panelClass} p-5 sm:p-6`}>
            <SectionHeading title={t.chooseAddress} />
            <p className={`mt-2 max-w-3xl text-sm leading-6 ${quietText}`}>{t.advertisedExplanation}</p>
            <div className="mt-5 space-y-2">
              {overview.addresses.length ? overview.addresses.map((address) => (
                <div key={`${address.adapter}-${address.address}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <Network size={18} className="text-slate-500" />
                    <div><p className="font-mono text-sm font-medium">{address.address}</p><p className={`text-xs ${quietText}`}>{address.adapter}</p></div>
                  </div>
                  {address.address === selectedAddress ? <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"><Check size={15} />{t.selected}</span> : (
                    <button type="button" disabled={busyAction === "set-advertised-address"} onClick={() => {
                      if (window.confirm(t.addressConfirm)) void runAction("set-advertised-address", { address: address.address });
                    }} className={secondaryButton}>{busyAction === "set-advertised-address" ? <LoaderCircle size={15} className="animate-spin" /> : null}{t.saveAddress}</button>
                  )}
                </div>
              )) : <p className={`rounded-lg border border-dashed border-slate-300 p-5 text-sm ${quietText} dark:border-slate-700`}>{t.noAddresses} {t.noAddressHint}</p>}
            </div>
            <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-950">
              <p className="font-medium">{t.actualAddress}</p>
              <p className={`mt-1 leading-6 ${quietText}`}>{t.advertisedExplanation}</p>
            </div>
          </section>
        )}

        {section === "devices" && (
          <section className={`${panelClass} p-5 sm:p-6`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><SectionHeading title={t.devices} /><p className={`mt-2 max-w-3xl text-sm leading-6 ${quietText}`}>{t.devicesIntro}</p></div>
              <button type="button" disabled={requiresPrincipal || !devices.length || busyAction === "disconnect-all"} onClick={() => {
                if (window.confirm(t.disconnectAllConfirm)) void runAction("disconnect-all");
              }} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-900 dark:text-amber-200 dark:hover:bg-amber-950/40">
                {busyAction === "disconnect-all" ? <LoaderCircle size={16} className="me-2 animate-spin" /> : null}{t.disconnectAll}
              </button>
            </div>
            <p className={`mt-3 max-w-3xl text-xs leading-5 ${quietText}`}>{t.disconnectAllDetail}</p>
            {requiresPrincipal ? <InfoBanner>{t.manageNeedsLogin}</InfoBanner> : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-start text-sm">
                  <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700"><th className="px-3 py-3 font-medium">{t.name}</th><th className="px-3 py-3 font-medium">{t.device}</th><th className="px-3 py-3 font-medium">{t.networkAddress}</th><th className="px-3 py-3 font-medium">{t.firstSeen}</th><th className="px-3 py-3 font-medium">{t.access}</th><th className="px-3 py-3 font-medium">{t.actions}</th></tr></thead>
                  <tbody>{devices.map((device) => (
                    <tr key={device.sessionId} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                      <td className="px-3 py-3"><p className="font-medium">{device.name || t.name}</p><p className={`text-xs ${quietText}`}>{device.email}</p></td>
                      <td className="px-3 py-3">{device.description}</td>
                      <td className="px-3 py-3 font-mono text-xs">{device.ipAddress ?? "—"}</td>
                      <td className="px-3 py-3 text-xs">{formatDate(device.createdAt, locale)}</td>
                      <td className="px-3 py-3"><StatusPill blocked={device.banned} text={device.banned ? t.blocked : t.allowed} /></td>
                      <td className="px-3 py-3"><button type="button" disabled={busyAction === "disconnect-session"} onClick={() => {
                        if (window.confirm(t.endSessionConfirm)) void runAction("disconnect-session", { sessionId: device.sessionId });
                      }} className="text-xs font-medium text-red-700 underline decoration-transparent transition hover:decoration-current dark:text-red-300">{t.disconnect}</button></td>
                    </tr>
                  ))}</tbody>
                </table>
                {!devices.length && <p className={`p-5 text-sm ${quietText}`}>{t.noSessions}</p>}
              </div>
            )}
          </section>
        )}

        {section === "permissions" && (
          <section className={`${panelClass} p-5 sm:p-6`}>
            <SectionHeading title={t.accountPermissions} />
            <p className={`mt-2 text-sm leading-6 ${quietText}`}>{t.accountPermissionDetail}</p>
            <InfoBanner>{t.deviceBlockingUnsupported}</InfoBanner>
            {requiresPrincipal ? <InfoBanner>{t.manageNeedsLogin}</InfoBanner> : (
              accounts.length ? <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                {accounts.map((account) => (
                  <div key={account.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div><p className="font-medium">{account.name}</p><p className={`text-sm ${quietText}`}>{account.email} · {account.role}</p></div>
                    <div className="flex items-center gap-3"><StatusPill blocked={account.banned} text={account.banned ? t.blocked : t.allowed} /><button type="button" disabled={busyAction === (account.banned ? "allow-account" : "block-account")} onClick={() => {
                      const action = account.banned ? "allow-account" : "block-account";
                      if (window.confirm(account.banned ? t.allowConfirm : t.blockConfirm)) void runAction(action, { userId: account.id });
                    }} className={secondaryButton}>{account.banned ? t.allowAccount : t.blockAccount}</button></div>
                  </div>
                ))}
              </div> : <p className={`mt-5 text-sm ${quietText}`}>{t.noAccounts}</p>
            )}
          </section>
        )}

        {section === "activity" && (
          <section className={`${panelClass} p-5 sm:p-6`}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><SectionHeading title={t.activity} /><p className={`mt-2 text-sm ${quietText}`}>{t.unsupportedHistory}</p></div></div>
            {requiresPrincipal && <InfoBanner>{t.manageNeedsLogin}</InfoBanner>}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className={`text-xs font-medium ${quietText}`}>{t.activityType}
                <select value={activityType} onChange={(event) => setActivityType(event.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
                  <option value="all">{t.allTypes}</option>
                  <option value="network-address-changed">{t.typeNetwork}</option>
                  <option value="session-started">{t.typeSessionStarted}</option>
                  <option value="session-disconnected">{t.typeSession}</option>
                  <option value="disconnect-all">{t.typeAll}</option>
                  <option value="account-blocked">{t.typeBlock}</option>
                  <option value="account-unblocked">{t.typeAllow}</option>
                  <option value="operation-failed">{t.typeFailure}</option>
                </select>
              </label>
              <label className={`text-xs font-medium ${quietText}`}>{t.deviceFilter}
                <input value={activitySearch} onChange={(event) => setActivitySearch(event.target.value)} placeholder={t.deviceFilterPlaceholder} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              </label>
              <label className={`text-xs font-medium ${quietText}`}>{t.date}
                <input type="date" value={activityDate} onChange={(event) => setActivityDate(event.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              </label>
            </div>
            <ActivityList events={visibleActivity} locale={locale} text={t} />
          </section>
        )}

        <footer className={`mt-6 flex items-start gap-2 text-xs leading-5 ${quietText}`}><CircleHelp size={15} className="mt-0.5 shrink-0" />{t.hostOnly}</footer>
          </>
        )}
      </div>
    </main>
  );
}

function Metric({ icon: Icon, label, value, detail, tone }: { icon: LucideIcon; label: string; value: string; detail?: string; tone?: "green" }) {
  return <section className={`${panelClass} min-w-0 p-4`}>
    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Icon size={16} />{label}</div>
    <p className={`mt-3 truncate text-xl font-semibold ${tone === "green" ? "text-emerald-700 dark:text-emerald-300" : ""}`}>{value}</p>
    {detail && <p className={`mt-1 truncate text-xs ${quietText}`}>{detail}</p>}
  </section>;
}

function SectionHeading({ title }: { title: string }) {
  return <h2 className="text-base font-semibold tracking-tight">{title}</h2>;
}

function InfoBanner({ children }: { children: React.ReactNode }) {
  return <div className="mt-4 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm leading-5 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100"><CircleHelp size={17} className="mt-0.5 shrink-0" />{children}</div>;
}

function StatusPill({ blocked, text }: { blocked: boolean; text: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${blocked ? "bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300" : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"}`}>{text}</span>;
}

function ActivityList({ events, locale, text }: { events: ActivityEvent[]; locale: Locale; text: { noActivity: string } }) {
  return events.length ? <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
    {events.map((event) => <li key={event.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 first:pt-1">
      <div><p className="text-sm">{event.description}</p><p className={`mt-1 text-xs ${quietText}`}>{event.subject ? `${event.subject} · ` : ""}{event.type.replaceAll("-", " ")}</p></div>
      <time className={`text-xs ${quietText}`} dateTime={event.createdAt}>{formatDate(event.createdAt, locale)}</time>
    </li>)}
  </ul> : <p className={`mt-4 text-sm ${quietText}`}>{text.noActivity}</p>;
}
