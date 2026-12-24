import type { Locale } from "@/lib/i18n/translations"

type Labels = {
    hubTitle: string
    hubSubtitle: string
    dailyTitle: string
    dailySubtitle: string
    dailyHow: string
    sessionsTitle: string
    sessionsSubtitle: string
    sessionsHow: string
    open: string
    todayLabel: string
    date: string
    class: string
    allClasses: string
    apply: string
    previousDay: string
    nextDay: string
    student: string
    subject: string
    teacher: string
    status: string
    note: string
    time: string
    sessionStatus: string
    recorded: string
    records: string
    present: string
    absent: string
    late: string
    excused: string
    noDaily: string
    noSessions: string
    timetableOff: string
    openTimetable: string
    sessionNote: string
    dailyNote: string
    notRecorded: string
    enrolled: string
    takeAttendance: string
    editAttendance: string
    markAllPresent: string
    save: string
    saved: string
    saveFailed: string
    backToRegister: string
    pickClass: string
    sourceTimetable: string
    sourceSubject: string
    subjectSubtitle: string
    subjectNote: string
    noSubject: string
    noPermissionRecord: string
    futureDate: string
    statusNames: Record<string, string>
}

const en: Labels = {
    hubTitle: "Attendance",
    hubSubtitle: "Two separate registers: the school-day register, and attendance taken inside class periods.",
    dailyTitle: "Daily attendance",
    dailySubtitle: "The school-day register: one status per student per day, recorded by the class head or school administration.",
    dailyHow: "Recorded once a day per class by the class head, deputy or principal.",
    sessionsTitle: "Class attendance",
    sessionsSubtitle: "Attendance taken inside class periods: timetable sessions or subject records.",
    sessionsHow: "Taken by the teacher during the period.",
    open: "Open",
    todayLabel: "Today",
    date: "Date",
    class: "Class",
    allClasses: "All classes",
    apply: "Apply",
    previousDay: "Previous day",
    nextDay: "Next day",
    student: "Student",
    subject: "Subject",
    teacher: "Teacher",
    status: "Status",
    note: "Note",
    time: "Time",
    sessionStatus: "Session",
    recorded: "Recorded",
    records: "Records",
    present: "Present",
    absent: "Absent",
    late: "Late",
    excused: "Excused",
    noDaily: "No students found for this selection.",
    noSessions: "No class sessions for this date.",
    timetableOff: "Session attendance is available only when Timetable & Sessions is enabled for the school.",
    openTimetable: "Open Timetable & Sessions",
    sessionNote: "Class-period records are separate from the daily register and are not added to it.",
    dailyNote: "Separate from class-period attendance: nothing recorded in sessions or subjects is added here.",
    notRecorded: "Not recorded",
    enrolled: "Enrolled",
    takeAttendance: "Take attendance",
    editAttendance: "Edit attendance",
    markAllPresent: "Mark all present",
    save: "Save attendance",
    saved: "Attendance saved.",
    saveFailed: "Could not save attendance.",
    backToRegister: "Back to the daily register",
    pickClass: "Choose a class to see its students.",
    sourceTimetable: "Timetable sessions",
    sourceSubject: "By subject",
    subjectSubtitle: "One record per student, per subject, per day, entered by the subject teacher (works without the timetable).",
    subjectNote: "Subject records are class attendance. They are separate from the daily register.",
    noSubject: "No subject attendance records for this date.",
    noPermissionRecord: "You can view this register but only the class head, deputy or principal can record it.",
    futureDate: "Attendance cannot be recorded for a future date.",
    statusNames: {
        present: "Present", absent: "Absent", late: "Late", excused: "Excused",
        scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled", substituted: "Substituted",
    },
}

const ar: Labels = {
    hubTitle: "الحضور",
    hubSubtitle: "سجلان منفصلان: سجل اليوم الدراسي، والحضور المأخوذ داخل الحصص.",
    dailyTitle: "الحضور اليومي",
    dailySubtitle: "سجل اليوم الدراسي: حالة واحدة لكل طالب في اليوم، يسجلها رئيس الصف أو إدارة المدرسة.",
    dailyHow: "يُسجَّل مرة واحدة يوميًا لكل فصل بواسطة رئيس الصف أو النائب أو المدير.",
    sessionsTitle: "حضور الحصص",
    sessionsSubtitle: "الحضور المأخوذ داخل الحصص: حصص الجدول الدراسي أو سجلات المواد.",
    sessionsHow: "يأخذه المعلم أثناء الحصة.",
    open: "فتح",
    todayLabel: "اليوم",
    date: "التاريخ",
    class: "الفصل",
    allClasses: "كل الفصول",
    apply: "عرض",
    previousDay: "اليوم السابق",
    nextDay: "اليوم التالي",
    student: "الطالب",
    subject: "المادة",
    teacher: "المعلم",
    status: "الحالة",
    note: "ملاحظة",
    time: "الوقت",
    sessionStatus: "الحصة",
    recorded: "المسجَّل",
    records: "السجلات",
    present: "حاضر",
    absent: "غائب",
    late: "متأخر",
    excused: "بعذر",
    noDaily: "لا يوجد طلاب لهذا الاختيار.",
    noSessions: "لا توجد حصص لهذا التاريخ.",
    timetableOff: "حضور الحصص متاح فقط عند تفعيل الجدول والحصص للمدرسة.",
    openTimetable: "فتح الجدول والحصص",
    sessionNote: "سجلات الحصص منفصلة عن الحضور اليومي ولا تُضاف إليه.",
    dailyNote: "منفصل عن حضور الحصص: لا يُضاف إليه شيء من سجلات الحصص أو المواد.",
    notRecorded: "لم يُسجَّل",
    enrolled: "المسجَّلون بالفصل",
    takeAttendance: "أخذ الحضور",
    editAttendance: "تعديل الحضور",
    markAllPresent: "تحديد الكل حاضرًا",
    save: "حفظ الحضور",
    saved: "تم حفظ الحضور.",
    saveFailed: "تعذر حفظ الحضور.",
    backToRegister: "العودة إلى سجل الحضور اليومي",
    pickClass: "اختر فصلًا لعرض طلابه.",
    sourceTimetable: "حصص الجدول",
    sourceSubject: "حسب المادة",
    subjectSubtitle: "سجل لكل طالب في كل مادة في كل يوم، يدخله معلم المادة (يعمل دون الجدول الدراسي).",
    subjectNote: "سجلات المواد حضور حصص. وهي منفصلة عن الحضور اليومي.",
    noSubject: "لا توجد سجلات حضور مواد لهذا التاريخ.",
    noPermissionRecord: "يمكنك عرض هذا السجل، لكن التسجيل لرئيس الصف أو النائب أو المدير فقط.",
    futureDate: "لا يمكن تسجيل الحضور لتاريخ مستقبلي.",
    statusNames: {
        present: "حاضر", absent: "غائب", late: "متأخر", excused: "بعذر",
        scheduled: "مجدولة", completed: "منتهية", cancelled: "ملغاة", substituted: "بديل",
    },
}

const fr: Labels = {
    hubTitle: "Présence",
    hubSubtitle: "Deux registres distincts : le registre de la journée scolaire et la présence prise pendant les cours.",
    dailyTitle: "Présence quotidienne",
    dailySubtitle: "Registre de la journée scolaire : un statut par élève et par jour, saisi par le responsable de classe ou la direction.",
    dailyHow: "Saisi une fois par jour et par classe par le responsable de classe, l'adjoint ou le directeur.",
    sessionsTitle: "Présence en cours",
    sessionsSubtitle: "Présence prise pendant les cours : séances de l'emploi du temps ou enregistrements par matière.",
    sessionsHow: "Prise par l'enseignant pendant le cours.",
    open: "Ouvrir",
    todayLabel: "Aujourd'hui",
    date: "Date",
    class: "Classe",
    allClasses: "Toutes les classes",
    apply: "Afficher",
    previousDay: "Jour précédent",
    nextDay: "Jour suivant",
    student: "Élève",
    subject: "Matière",
    teacher: "Enseignant",
    status: "Statut",
    note: "Note",
    time: "Horaire",
    sessionStatus: "Séance",
    recorded: "Enregistré",
    records: "Enregistrements",
    present: "Présent",
    absent: "Absent",
    late: "En retard",
    excused: "Excusé",
    noDaily: "Aucun élève pour cette sélection.",
    noSessions: "Aucune séance pour cette date.",
    timetableOff: "La présence par séance n'est disponible que si l'emploi du temps et les séances sont activés pour l'école.",
    openTimetable: "Ouvrir Emploi du temps et séances",
    sessionNote: "Les enregistrements de cours sont distincts du registre quotidien et ne s'y ajoutent pas.",
    dailyNote: "Distinct de la présence par cours : rien de ce qui est saisi en séance ou par matière n'y est ajouté.",
    notRecorded: "Non saisi",
    enrolled: "Inscrits",
    takeAttendance: "Faire l'appel",
    editAttendance: "Modifier la présence",
    markAllPresent: "Tous présents",
    save: "Enregistrer la présence",
    saved: "Présence enregistrée.",
    saveFailed: "Impossible d'enregistrer la présence.",
    backToRegister: "Retour au registre quotidien",
    pickClass: "Choisissez une classe pour voir ses élèves.",
    sourceTimetable: "Séances de l'emploi du temps",
    sourceSubject: "Par matière",
    subjectSubtitle: "Un enregistrement par élève, par matière et par jour, saisi par l'enseignant (fonctionne sans emploi du temps).",
    subjectNote: "Les enregistrements par matière sont de la présence en cours. Ils sont distincts du registre quotidien.",
    noSubject: "Aucune présence par matière pour cette date.",
    noPermissionRecord: "Vous pouvez consulter ce registre, mais seuls le responsable de classe, l'adjoint ou le directeur peuvent le saisir.",
    futureDate: "La présence ne peut pas être saisie pour une date future.",
    statusNames: {
        present: "Présent", absent: "Absent", late: "En retard", excused: "Excusé",
        scheduled: "Planifiée", completed: "Terminée", cancelled: "Annulée", substituted: "Remplacée",
    },
}

export function attendanceLabels(locale: Locale): Labels {
    if (locale === "ar") return ar
    if (locale === "fr") return fr
    return en
}
