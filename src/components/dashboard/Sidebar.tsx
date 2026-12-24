"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  School,
  BookOpen,
  ClipboardCheck,
  FileText,
  BarChart3,
  Settings,
  UserRound,
  CalendarDays,
  ClipboardList,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  UserCircle,
  FileBarChart,
  History,
  Award,
  CalendarClock,
  BriefcaseBusiness,
  ServerCog,
  Wallet,
  Receipt,
  Banknote,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Role } from "@/auth/permissions";
import { authClient } from "@/auth/auth-client";
import { useLanguage } from "@/components/providers/LanguageProvider";
import {
  sidebarUiTranslations,
  sidebarLabelTranslations,
} from "@/lib/i18n/translations";

type MenuItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type MenuGroup = {
  title: string;
  items: MenuItem[];
};

type School = {
  id: number;
  name: string;
  slug: string;
  timetableEnabled?: boolean;
};

type SidebarProps = {
  role: Role | null;
  mobileOpen: boolean;
  collapsed: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
};

const roleHome: Record<Role, string> = {
  principal: "/dashboard",
  deputy: "/dashboard",
  accountant: "/finance",
  head_of_class: "/head-of-class",
  head_of_department: "/head-of-department",
  teacher: "/teacher",
  parent: "/parent",
  student: "/student",
};

const profilePath: Record<Role, string> = {
  principal: "/dashboard/profile",
  deputy: "/dashboard/profile",
  accountant: "/dashboard/profile",
  head_of_class: "/head-of-class/profile",
  head_of_department: "/head-of-department/profile",
  teacher: "/teacher/profile",
  parent: "/parent/profile",
  student: "/student/profile",
};

const groupVisuals: Record<
  string,
  { dot: string; icon: string; active: string }
> = {
  Overview: {
    dot: "bg-blue-500",
    icon: "text-blue-600 dark:text-blue-400",
    active:
      "border-blue-200 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-900/15 dark:border-blue-500/30",
  },
  Academic: {
    dot: "bg-indigo-500",
    icon: "text-indigo-600 dark:text-indigo-400",
    active:
      "border-indigo-200 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-900/15 dark:border-indigo-500/30",
  },
  Administration: {
    dot: "bg-violet-500",
    icon: "text-violet-600 dark:text-violet-400",
    active:
      "border-violet-200 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-900/15 dark:border-violet-500/30",
  },
  "Attendance & Assessment": {
    dot: "bg-amber-500",
    icon: "text-amber-600 dark:text-amber-400",
    active:
      "border-amber-200 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-900/15 dark:border-amber-500/30",
  },
  Finance: {
    dot: "bg-emerald-500",
    icon: "text-emerald-600 dark:text-emerald-400",
    active:
      "border-emerald-200 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-900/15 dark:border-emerald-500/30",
  },
  Reports: {
    dot: "bg-cyan-500",
    icon: "text-cyan-600 dark:text-cyan-400",
    active:
      "border-cyan-200 bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-md shadow-cyan-900/15 dark:border-cyan-500/30",
  },
  Certificates: {
    dot: "bg-rose-500",
    icon: "text-rose-600 dark:text-rose-400",
    active:
      "border-rose-200 bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md shadow-rose-900/15 dark:border-rose-500/30",
  },
  Settings: {
    dot: "bg-slate-500",
    icon: "text-slate-600 dark:text-slate-400",
    active:
      "border-slate-300 bg-gradient-to-r from-slate-700 to-slate-600 text-white shadow-md shadow-slate-900/15 dark:border-slate-500/30",
  },
  Department: {
    dot: "bg-violet-500",
    icon: "text-violet-600 dark:text-violet-400",
    active:
      "border-violet-200 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-900/15 dark:border-violet-500/30",
  },
  Teaching: {
    dot: "bg-sky-500",
    icon: "text-sky-600 dark:text-sky-400",
    active:
      "border-sky-200 bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-md shadow-sky-900/15 dark:border-sky-500/30",
  },
  Class: {
    dot: "bg-teal-500",
    icon: "text-teal-600 dark:text-teal-400",
    active:
      "border-teal-200 bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md shadow-teal-900/15 dark:border-teal-500/30",
  },
  Assessment: {
    dot: "bg-amber-500",
    icon: "text-amber-600 dark:text-amber-400",
    active:
      "border-amber-200 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-900/15 dark:border-amber-500/30",
  },
  "My family": {
    dot: "bg-pink-500",
    icon: "text-pink-600 dark:text-pink-400",
    active:
      "border-pink-200 bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-pink-900/15 dark:border-pink-500/30",
  },
  Learning: {
    dot: "bg-cyan-500",
    icon: "text-cyan-600 dark:text-cyan-400",
    active:
      "border-cyan-200 bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-900/15 dark:border-cyan-500/30",
  },
  Account: {
    dot: "bg-slate-500",
    icon: "text-slate-600 dark:text-slate-400",
    active:
      "border-slate-300 bg-gradient-to-r from-slate-700 to-slate-600 text-white shadow-md shadow-slate-900/15 dark:border-slate-500/30",
  },
};

// Keep the server and initial client hydration snapshots identical.
const subscribeToNothing = () => () => {};
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

export default function Sidebar({
  role,
  mobileOpen,
  collapsed,
  onCloseMobile,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { t, locale } = useLanguage();

  const groupTitle = (title: string) =>
    (sidebarUiTranslations[locale] as Record<string, string>)[title] ?? title;

  const menuLabel = (label: string) =>
    (sidebarLabelTranslations[locale] as Record<string, string>)[label] ?? label;

  const { data: session, isPending } = authClient.useSession();

  const isHydrated = useSyncExternalStore(
    subscribeToNothing,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );

  const activeRole =
    role ?? (session?.user?.schoolRole as Role | undefined) ?? "teacher";

  const isCollapsed = collapsed && !mobileOpen;

  const [school, setSchool] = useState<School | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    let cancelled = false;

    async function loadSchool() {
      try {
        const response = await fetch("/api/school", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const result = await response.json();

        if (cancelled) return;

        setSchool(result.school ?? null);

        try {
          const timetableResponse = await fetch("/api/timetable/status", {
            cache: "no-store",
          });

          if (timetableResponse.ok && !cancelled) {
            const status = await timetableResponse.json();

            setSchool((current) =>
              current
                ? {
                    ...current,
                    timetableEnabled: Boolean(status.enabled),
                  }
                : current,
            );
          }
        } catch {
          // Keep the optional timetable link hidden if status is unavailable.
        }
      } catch (error) {
        console.error("Failed to load school navigation context:", error);
      }
    }

    void loadSchool();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobile();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const menuGroups = useMemo<MenuGroup[]>(() => {
    const item = (
      label: string,
      href: string,
      icon: LucideIcon,
    ): MenuItem => ({
      label,
      href,
      icon,
    });

    const home = item(
      t.navigation.dashboard,
      roleHome[activeRole],
      LayoutDashboard,
    );

    const timetable = school?.timetableEnabled
      ? [item("Timetable & Sessions", "/timetable", CalendarClock)]
      : [];

    const sessionAttendance = [
      item(t.navigation.sessionAttendance, "/attendance/sessions", CalendarClock),
    ];

    if (activeRole === "accountant") {
      return [
        {
          title: "Finance",
          items: [
            item("Overview", "/finance", Wallet),
            item("Student Fees", "/finance/fees", Receipt),
            item("Staff Payroll", "/finance/payroll", Users),
            item("Cashbook", "/finance/cashbook", Banknote),
            item("Finance Settings", "/finance/settings", Settings),
          ],
        },
        {
          title: "Account",
          items: [
            item(t.navigation.profile, profilePath[activeRole], UserCircle),
          ],
        },
      ];
    }

    if (activeRole === "head_of_department") {
      return [
        { title: "Overview", items: [home] },
        {
          title: "Department",
          items: [
            item("Teachers", "/head-of-department/teachers", Users),
            item("Subjects", "/head-of-department/subjects", BookOpen),
            item(
              "Assignments",
              "/head-of-department/assignments",
              ClipboardList,
            ),
          ],
        },
        {
          title: "Academic",
          items: [
            item("Tests", "/head-of-department/tests", ClipboardList),
            item("Exams", "/head-of-department/exams", FileText),
            item("Grades", "/head-of-department/grades", BarChart3),
            item("Results", "/head-of-department/results", FileBarChart),
            item(
              "Performance",
              "/head-of-department/performance",
              BarChart3,
            ),
          ],
        },
        {
          title: "Account",
          items: [
            item(t.navigation.profile, profilePath[activeRole], UserCircle),
            item(
              t.common.settings,
              "/head-of-department/settings",
              Settings,
            ),
          ],
        },
      ];
    }

    if (activeRole === "teacher") {
      return [
        { title: "Overview", items: [home] },
        {
          title: "Teaching",
          items: [
            item("My Assignments", "/teacher-assignments", ClipboardList),
            item("Tests", "/tests", ClipboardList),
            item(t.navigation.exams, "/exams", FileText),
            item(t.navigation.grades, "/grades", BarChart3),
            item(t.navigation.results, "/results", FileBarChart),
            item(t.navigation.dailyAttendance, "/attendance/daily", ClipboardCheck),
            ...sessionAttendance,
            ...timetable,
          ],
        },
        {
          title: "Account",
          items: [
            item(t.navigation.profile, profilePath[activeRole], UserCircle),
          ],
        },
      ];
    }

    if (activeRole === "head_of_class") {
      return [
        { title: "Overview", items: [home] },
        {
          title: "Class",
          items: [
            item(t.navigation.students, "/students", GraduationCap),
            item(t.navigation.dailyAttendance, "/attendance/daily", ClipboardCheck),
            ...sessionAttendance,
            ...timetable,
          ],
        },
        {
          title: "Assessment",
          items: [
            item("Tests", "/tests", ClipboardList),
            item(t.navigation.grades, "/grades", BarChart3),
            item(t.navigation.results, "/results", FileBarChart),
          ],
        },
        {
          title: "Account",
          items: [
            item(t.navigation.profile, profilePath[activeRole], UserCircle),
          ],
        },
      ];
    }

    if (activeRole === "parent") {
      return [
        { title: "Overview", items: [home] },
        {
          title: "My family",
          items: [
            item("My Children", "/parent", Users),
            item("Results", "/results", FileBarChart),
            item("Report Cards", "/report-cards", FileText),
          ],
        },
        {
          title: "Account",
          items: [
            item(t.navigation.profile, profilePath[activeRole], UserCircle),
          ],
        },
      ];
    }

    if (activeRole === "student") {
      return [
        { title: "Overview", items: [home] },
        {
          title: "Learning",
          items: [
            item("Results", "/results", FileBarChart),
            item("Report Cards", "/report-cards", FileText),
          ],
        },
        {
          title: "Account",
          items: [
            item(t.navigation.profile, profilePath[activeRole], UserCircle),
          ],
        },
      ];
    }

    return [
      {
        title: "Overview",
        items: [
          home,
          item(t.navigation.analytics, "/analytics", BarChart3),
        ],
      },
      {
        title: "Academic",
        items: [
          item(t.navigation.classes, "/classess", School),
          item(t.navigation.subjects, "/subjects", BookOpen),
          item("Core Subjects", "/core-subjects", BookOpen),
          item("Teacher Assignments", "/teacher-assignments", ClipboardList),
          ...timetable,
          item(t.navigation.academicYear, "/academic-year", CalendarDays),
          item("School History", "/school-history", History),
          item(t.navigation.students, "/students", GraduationCap),
          item("Student History", "/student-history", History),
        ],
      },
      {
        title: "Administration",
        items: [
          item(t.navigation.teachers, "/staff", Users),
          item("Parent / Student Links", "/parent-students", UserRound),
          item("Portal Accounts", "/portal-users", UserRound),
          item("Department Heads", "/department-heads", Users),
          item("Graduates", "/graduates", Award),
          item("Departments", "/departments", BriefcaseBusiness),
        ],
      },
      {
        title: "Attendance & Assessment",
        items: [
          item(t.navigation.dailyAttendance, "/attendance/daily", ClipboardCheck),
            ...sessionAttendance,
          item("Tests", "/tests", ClipboardList),
          item(t.navigation.exams, "/exams", FileText),
          item(t.navigation.grades, "/grades", BarChart3),
          item(t.navigation.results, "/results", FileBarChart),
          item("Promotion", "/promotion", GraduationCap),
        ],
      },
      {
        title: "Finance",
        items: [
          item("Finance Overview", "/finance", Wallet),
          item("Student Fees", "/finance/fees", Receipt),
          item("Staff Payroll", "/finance/payroll", Users),
          item("Cashbook", "/finance/cashbook", Banknote),
          item("Finance Settings", "/finance/settings", Settings),
        ],
      },
      {
        title: "Reports",
        items: [
          item(t.reports.dailyReport, "/reports/daily", FileBarChart),
          item("Report Cards", "/report-cards", FileText),
          item("Reports", "/reports", FileText),
          item(t.navigation.analytics, "/analytics", BarChart3),
        ],
      },
      {
        title: "Certificates",
        items: [
          item("Certificates", "/certificates/batch", Award),
          item("School Certificates", "/school-certificates", FileText),
        ],
      },
      {
        title: "Settings",
        items: [
          item(t.navigation.profile, profilePath[activeRole], UserCircle),
          item(t.common.settings, "/settings", Settings),
          ...(activeRole === "principal"
            ? [item("Server Settings", "/server-management", ServerCog)]
            : []),
        ],
      },
    ];
  }, [activeRole, school?.timetableEnabled, t]);

  async function handleLogout() {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  const userName = session?.user?.name || "User";
  const userEmail = session?.user?.email || "";

  const displayedUserName = isHydrated ? userName : "User";
  const displayedUserEmail = isHydrated ? userEmail : "";

  const initials =
    displayedUserName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "U";

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        id="primary-navigation"
        className={`fixed inset-y-0 start-0 z-50 flex h-dvh flex-col border-e border-slate-200/80 bg-gradient-to-b from-white via-slate-50 to-slate-100/80 text-slate-700 shadow-2xl shadow-slate-950/10 transition-[width,transform] duration-300 motion-reduce:transition-none dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 dark:text-slate-300 ${
          isCollapsed ? "w-20" : "w-64"
        } ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full rtl:translate-x-full lg:translate-x-0 rtl:lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div
          className={`relative flex h-16 shrink-0 items-center border-b border-slate-200/80 dark:border-slate-800 ${
            isCollapsed ? "justify-center px-3" : "justify-between px-4"
          }`}
        >
          <Link
            href={roleHome[activeRole]}
            onClick={onCloseMobile}
            className="flex min-w-0 items-center gap-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-sm font-extrabold text-white shadow-lg shadow-indigo-600/25 ring-1 ring-white/20">
              TS
            </span>

            {!isCollapsed && (
              <span className="min-w-0">
                <span className="block truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {school?.name ?? "School"}
                </span>
                <span className="mt-0.5 block truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  School Management
                </span>
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Primary navigation"
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-5"
        >
          {menuGroups.map((group) => {
            const visual = groupVisuals[group.title] ?? groupVisuals.Account;

            const isExpanded =
              expandedGroups[group.title] ??
              (group.title === "Overview" ||
                group.items.some(
                  (entry) =>
                    pathname === entry.href ||
                    pathname.startsWith(`${entry.href}/`),
                ));

            return (
              <section key={group.title} className="mb-5">
                {!isCollapsed && (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={`sidebar-group-${group.title.replace(/[^a-zA-Z0-9]/g, "-")}`}
                    onClick={() =>
                      setExpandedGroups((current) => ({
                        ...current,
                        [group.title]: !isExpanded,
                      }))
                    }
                    className="mb-2 flex min-h-11 w-full items-center justify-between rounded-xl border border-blue-400/20 bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-700 px-3 py-2.5 text-white shadow-md shadow-blue-900/20 transition-all duration-200 hover:-translate-y-0.5 hover:from-blue-700 hover:via-blue-700 hover:to-indigo-800 hover:shadow-lg hover:shadow-blue-900/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none dark:border-blue-400/20 dark:from-blue-700 dark:via-indigo-700 dark:to-violet-800"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="h-2 w-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                      <span className="text-[11px] font-extrabold uppercase tracking-[0.12em]">
                        {groupTitle(group.title)}
                      </span>
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-white/90 transition-transform duration-200 motion-reduce:transition-none ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}

                <div
                  id={`sidebar-group-${group.title.replace(/[^a-zA-Z0-9]/g, "-")}`}
                  className={`relative space-y-1.5 rounded-xl border border-slate-200/90 bg-gradient-to-br from-slate-100 via-white to-blue-50/80 p-2 shadow-inner shadow-slate-200/40 dark:border-slate-700/90 dark:from-slate-900 dark:via-slate-900/95 dark:to-indigo-950/30 ${
                    !isCollapsed && !isExpanded ? "hidden" : ""
                  }`}
                >
                  {group.items.map((entry) => {
                    const Icon = entry.icon;
                    const isActive =
                      pathname === entry.href ||
                      pathname.startsWith(`${entry.href}/`);

                    return (
                      <Link
                        key={`${entry.href}-${entry.label}`}
                        href={entry.href}
                        onClick={onCloseMobile}
                        title={isCollapsed ? menuLabel(entry.label) : undefined}
                        aria-current={isActive ? "page" : undefined}
                        className={`group/item relative flex min-h-10 w-full items-center overflow-hidden rounded-lg border px-3 py-2 text-sm transition-all duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                          isCollapsed ? "justify-center px-2" : "gap-3"
                        } ${
                          isActive
                            ? `${visual.active} border-transparent font-bold`
                            : "border-transparent text-slate-600 hover:border-slate-200 hover:bg-white hover:text-slate-950 hover:shadow-sm dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800/90 dark:hover:text-white"
                        }`}
                      >
                        {!isActive && (
                          <span
                            className={`absolute inset-y-2 start-0 w-0.5 rounded-full opacity-0 transition-opacity group-hover/item:opacity-100 ${visual.dot}`}
                          />
                        )}
                        <Icon
                          size={18}
                          strokeWidth={isActive ? 2.5 : 2}
                          className={`relative z-10 shrink-0 ${
                            isActive
                              ? "text-white"
                              : `${visual.icon} transition-transform duration-200 group-hover/item:scale-110`
                          }`}
                        />
                        {!isCollapsed && (
                          <span className="relative z-10 min-w-0 flex-1 truncate">
                            {menuLabel(entry.label)}
                          </span>
                        )}
                        {isActive && !isCollapsed && (
                          <span className="relative z-10 ms-auto h-1.5 w-1.5 shrink-0 rounded-full bg-white shadow-[0_0_7px_rgba(255,255,255,0.8)]" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-200/80 bg-white/50 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <Link
            href={
              activeRole === "head_of_department"
                ? "/head-of-department/settings"
                : "/settings"
            }
            onClick={onCloseMobile}
            title={isCollapsed ? t.common.settings : undefined}
            className={`flex min-h-10 items-center rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium text-slate-600 transition-all hover:border-slate-200 hover:bg-white hover:text-slate-950 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white ${
              isCollapsed ? "justify-center" : "gap-3"
            }`}
          >
            <Settings size={18} className="shrink-0" />
            {!isCollapsed && t.common.settings}
          </Link>

          <div className="relative mt-2">
            <button
              type="button"
              onClick={() => setUserMenuOpen((value) => !value)}
              title={isCollapsed ? displayedUserName : undefined}
              aria-expanded={userMenuOpen}
              className={`flex min-h-12 w-full items-center rounded-xl border border-transparent px-2 py-2 text-start transition-all hover:border-slate-200 hover:bg-white hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:border-slate-700 dark:hover:bg-slate-800 ${
                isCollapsed ? "justify-center" : "gap-3"
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-blue-700 text-xs font-bold text-white shadow-md shadow-blue-900/20 ring-2 ring-white dark:ring-slate-800">
                {initials}
              </span>

              {!isCollapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                    {!isHydrated || isPending ? t.common.loading : userName}
                  </span>

                  <span className="mt-0.5 block truncate text-[11px] font-medium capitalize text-slate-500">
                    {activeRole.replaceAll("_", " ")}
                  </span>
                </span>
              )}

              {!isCollapsed && (
                <ChevronDown
                  size={15}
                  className={`shrink-0 text-slate-400 transition-transform ${
                    userMenuOpen ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>

            {userMenuOpen && (
              <div
                className={`absolute bottom-full z-50 mb-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/15 dark:border-slate-700 dark:bg-slate-900 ${
                  isCollapsed ? "start-14 w-56" : "inset-x-0"
                }`}
              >
                <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {displayedUserName}
                  </p>

                  <p className="mt-1 truncate text-xs text-slate-500">
                    {displayedUserEmail}
                  </p>
                </div>

                <Link
                  href={profilePath[activeRole]}
                  onClick={() => {
                    setUserMenuOpen(false);
                    onCloseMobile();
                  }}
                  className="flex min-h-11 items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-300"
                >
                  <UserCircle size={17} />
                  {t.navigation.profile}
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 w-full items-center gap-3 border-t border-slate-100 px-4 py-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-slate-800 dark:hover:bg-red-950/30"
                >
                  <LogOut size={17} />
                  {t.navigation.logout}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="mt-3 hidden min-h-9 w-full items-center justify-center rounded-xl border border-slate-200 bg-white/70 text-slate-500 transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900 dark:hover:bg-blue-950/40 dark:hover:text-blue-300 lg:flex"
          >
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>
      </aside>
    </>
  );
}