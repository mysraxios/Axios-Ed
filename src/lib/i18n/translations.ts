
export type Locale = "en" | "ar" | "fr"

export const locales: Locale[] = [
    "en",
    "ar",
    "fr",
]

export const defaultLocale: Locale = "en"

export const localeNames: Record<
    Locale,
    string
> = {
    en: "English",
    ar: "العربية",
    fr: "Français",
}

export const localeDirections: Record<
    Locale,
    "ltr" | "rtl"
> = {
    en: "ltr",
    ar: "rtl",
    fr: "ltr",
}

const english = {
    common: {
        save: "Save",
        cancel: "Cancel",
        edit: "Edit",
        delete: "Delete",
        add: "Add",
        close: "Close",
        search: "Search",
        loading: "Loading...",
        actions: "Actions",
        settings: "Settings",
        language: "Language",
        theme: "Theme",
        light: "Light",
        dark: "Dark",
        system: "System",
        english: "English",
        arabic: "Arabic",
        french: "French",
    },

    register: {
        schoolManagementSystem:
            "School Management System",

        registerYourSchool:
            "Register Your School",

        createAccountDescription:
            "Create your school account and start managing your school.",

        registrationFailed:
            "Registration failed",

        somethingWentWrong:
            "Something went wrong. Please try again.",

        schoolName:
            "School Name",

        schoolNamePlaceholder:
            "Enter school name",

        schoolSlug:
            "School Slug",

        schoolSlugPlaceholder:
            "my-school",

        principalName:
            "Principal Name",

        principalNamePlaceholder:
            "Enter principal name",

        principalEmail:
            "Principal Email",

        principalEmailPlaceholder:
            "principal@example.com",

        password:
            "Password",

        passwordPlaceholder:
            "Minimum 8 characters",

        passwordHint:
            "Password must contain at least 8 characters.",

        creatingSchool:
            "Creating School...",

        createSchool:
            "Create School",

        alreadyHaveAccount:
            "Already have a school account?",

        signIn:
            "Sign in",
    },

    navigation: {
        dashboard: "Dashboard",
        students: "Students",
        teachers: "Teachers",
        classes: "Classes",
        subjects: "Subjects",
        departments: "Departments",
        exams: "Exams",
        grades: "Grades",
        attendance: "Attendance",
        results: "Results",
        analytics: "Analytics",
        academicYear: "Academic Year",
        departmentHeads: "Department Heads",
        notifications: "Notifications",
        profile: "Profile",
        settings: "Settings",
        logout: "Logout",
    },

    attendance: {
        schoolManagementSystem:
            "School Management System",

        dailyAttendance:
            "Daily Attendance",

        description:
            "Mark students present or absent.",

        classLabel:
            "Class",

        subject:
            "Subject",

        date:
            "Date",

        selectClass:
            "Select class",

        selectSubject:
            "Select subject",

        openingRegister:
            "Opening Register...",

        openRegister:
            "Open Attendance Register",

        somethingWentWrong:
            "Something went wrong",

        attendanceRegister:
            "Attendance Register",

        status:
            "Status",

        present:
            "Present",

        absent:
            "Absent",

        late:
            "Late",

        excused:
            "Excused",

        students:
            "students",

        student:
            "Student",

        totalRecords:
            "Total Records",

        savedForStudent:
            "{name}: {status}",

        noStudents:
            "No students found",

        noStudentsDescription:
            "There are no students enrolled in this class.",

        loading:
            "Loading attendance...",

        failedToLoadAssignments:
            "Failed to load assignments",

        failedToLoadRoster:
            "Failed to load attendance roster",

        failedToUpdate:
            "Failed to update attendance",

        failedToCreate:
            "Failed to create attendance",

        failedToSave:
            "Failed to save attendance",
    },

    departments: {
        title: "Departments",

        description:
            "Create, edit, and manage the academic departments in your school.",

        academicManagement:
            "Academic Management",

        count:
            "departments",

        addTitle:
            "Add New Department",

        addDescription:
            "Enter a name for the new academic department.",

        name:
            "Department Name",

        placeholder:
            "e.g. Mathematics",

        addDepartment:
            "Add Department",

        creating:
            "Creating...",

        existingTitle:
            "Existing Departments",

        existingDescription:
            "Departments currently registered in your school.",

        emptyTitle:
            "No departments found",

        emptyDescription:
            "Add your first department using the form above.",

        department:
            "Academic department",

        deleteConfirm:
            "Delete this department?",

        deleteWithSubjects:
            "Cannot delete this department because it has subjects.",

        deleteFailed:
            "Failed to delete department",
    },

    subjects: {
        title: "Subjects",

        description:
            "Manage the subjects offered by your school and organize them by academic department.",

        subjects:
            "Subjects",

        departments:
            "Departments",
    },

    classes: {
        title: "Classes",

        description:
            "Manage your school classes and organize students by grade level.",
    },
    reports: {
    dailyAttendanceReport: "Daily Attendance Report",
    departmentDailyReport: "Department Daily Report",
    myDailyAttendanceReport: "My Daily Attendance Report",
    classDailyReport: "Class Daily Report",
    dailyReport: "Daily Report",

    wholeSchoolStatus:
        "Whole-school attendance submission status",

    departmentStatus:
        "Attendance submission status for your department",

    yourStatus:
        "Your attendance submission status",

    assignedClassesStatus:
        "Attendance submission status for your assigned classes",

    noDepartmentAssignment:
        "Department assignment is required.",

    noClassAssignment:
        "No class is assigned to you for the active academic year.",

    noReportForRole:
        "No daily report is available for this role yet.",

    reportDate: "Report date",

    submitted: "Submitted",
    partial: "Partial",
    missing: "Missing",
    noStudents: "No students",

    attendanceSubmissions:
        "Attendance submissions",

    noAttendanceAssignments:
        "No attendance assignments found.",

    teacher: "Teacher",
    class: "Class",
    subject: "Subject",
    students: "Students",
    status: "Status",

    schoolManagementSystem:
        "School Management System",
},
} as const

const arabic = {
    common: {
        save: "حفظ",
        cancel: "إلغاء",
        edit: "تعديل",
        delete: "حذف",
        add: "إضافة",
        close: "إغلاق",
        search: "بحث",
        loading: "جارٍ التحميل...",
        actions: "الإجراءات",
        settings: "الإعدادات",
        language: "اللغة",
        theme: "المظهر",
        light: "فاتح",
        dark: "داكن",
        system: "النظام",
        english: "الإنجليزية",
        arabic: "العربية",
        french: "الفرنسية",
    },

    register: {
        schoolManagementSystem:
            "نظام إدارة المدارس",

        registerYourSchool:
            "تسجيل مدرستك",

        createAccountDescription:
            "أنشئ حساب مدرستك وابدأ في إدارة مدرستك.",

        registrationFailed:
            "فشل التسجيل",

        somethingWentWrong:
            "حدث خطأ ما. يرجى المحاولة مرة أخرى.",

        schoolName:
            "اسم المدرسة",

        schoolNamePlaceholder:
            "أدخل اسم المدرسة",

        schoolSlug:
            "معرّف المدرسة",

        schoolSlugPlaceholder:
            "my-school",

        principalName:
            "اسم المدير",

        principalNamePlaceholder:
            "أدخل اسم المدير",

        principalEmail:
            "البريد الإلكتروني للمدير",

        principalEmailPlaceholder:
            "principal@example.com",

        password:
            "كلمة المرور",

        passwordPlaceholder:
            "8 أحرف على الأقل",

        passwordHint:
            "يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل.",

        creatingSchool:
            "جارٍ إنشاء المدرسة...",

        createSchool:
            "إنشاء المدرسة",

        alreadyHaveAccount:
            "هل لديك حساب مدرسة بالفعل؟",

        signIn:
            "تسجيل الدخول",
    },

    navigation: {
        dashboard: "لوحة التحكم",
        students: "الطلاب",
        teachers: "المعلمون",
        classes: "الفصول",
        subjects: "المواد الدراسية",
        departments: "الأقسام",
        exams: "الامتحانات",
        grades: "الدرجات",
        attendance: "الحضور",
        results: "النتائج",
        analytics: "التحليلات",
        academicYear: "السنة الدراسية",
        departmentHeads: "رؤساء الأقسام",
        notifications: "الإشعارات",
        profile: "الملف الشخصي",
        settings: "الإعدادات",
        logout: "تسجيل الخروج",
    },

    attendance: {
        schoolManagementSystem:
            "نظام إدارة المدارس",

        dailyAttendance:
            "الحضور اليومي",

        description:
            "تسجيل حضور وغياب الطلاب.",

        classLabel:
            "الفصل",

        subject:
            "المادة",

        date:
            "التاريخ",

        selectClass:
            "اختر الفصل",

        selectSubject:
            "اختر المادة",

        openingRegister:
            "جارٍ فتح سجل الحضور...",

        openRegister:
            "فتح سجل الحضور",

        somethingWentWrong:
            "حدث خطأ ما",

        attendanceRegister:
            "سجل الحضور",

        status:
            "الحالة",

        present:
            "حاضر",

        absent:
            "غائب",

        late:
            "متأخر",

        excused:
            "معذور",

        students:
            "طلاب",

        student:
            "الطالب",

        totalRecords:
            "إجمالي السجلات",

        savedForStudent:
            "{name}: {status}",

        noStudents:
            "لم يتم العثور على طلاب",

        noStudentsDescription:
            "لا يوجد طلاب مسجلون في هذا الفصل.",

        loading:
            "جارٍ تحميل الحضور...",

        failedToLoadAssignments:
            "فشل تحميل التكليفات",

        failedToLoadRoster:
            "فشل تحميل سجل الحضور",

        failedToUpdate:
            "فشل تحديث الحضور",

        failedToCreate:
            "فشل إنشاء سجل الحضور",

        failedToSave:
            "فشل حفظ الحضور",
    },

    departments: {
        title:
            "الأقسام",

        description:
            "إنشاء وتعديل وإدارة الأقسام الأكاديمية في مدرستك.",

        academicManagement:
            "الإدارة الأكاديمية",

        count:
            "أقسام",

        addTitle:
            "إضافة قسم جديد",

        addDescription:
            "أدخل اسم القسم الأكاديمي الجديد.",

        name:
            "اسم القسم",

        placeholder:
            "مثال: قسم الرياضيات",

        addDepartment:
            "إضافة قسم",

        creating:
            "جارٍ الإنشاء...",

        existingTitle:
            "الأقسام الحالية",

        existingDescription:
            "الأقسام المسجلة حاليًا في مدرستك.",

        emptyTitle:
            "لا توجد أقسام",

        emptyDescription:
            "أضف أول قسم باستخدام النموذج أعلاه.",

        department:
            "قسم أكاديمي",

        deleteConfirm:
            "هل تريد حذف هذا القسم؟",

        deleteWithSubjects:
            "لا يمكن حذف هذا القسم لأنه يحتوي على مواد دراسية.",

        deleteFailed:
            "فشل حذف القسم",
    },

    subjects: {
        title:
            "المواد الدراسية",

        description:
            "إدارة المواد الدراسية المقدمة في مدرستك وتنظيمها حسب القسم الأكاديمي.",

        subjects:
            "المواد",

        departments:
            "الأقسام",
    },

    classes: {
        title:
            "الفصول",

        description:
            "إدارة فصول المدرسة وتنظيم الطلاب حسب المستوى الدراسي.",
    },
    reports: {
    dailyAttendanceReport:
        "تقرير الحضور اليومي",

    departmentDailyReport:
        "التقرير اليومي للقسم",

    myDailyAttendanceReport:
        "تقريري اليومي للحضور",

    classDailyReport:
        "التقرير اليومي للفصل",

    dailyReport:
        "التقرير اليومي",

    wholeSchoolStatus:
        "حالة تسجيل الحضور على مستوى المدرسة بالكامل",

    departmentStatus:
        "حالة تسجيل الحضور لقسمك",

    yourStatus:
        "حالة تسجيل الحضور الخاصة بك",

    assignedClassesStatus:
        "حالة تسجيل الحضور للفصول المعيّنة لك",

    noDepartmentAssignment:
        "يجب تعيينك إلى قسم أولًا.",

    noClassAssignment:
        "لا يوجد فصل معيّن لك في السنة الدراسية الحالية.",

    noReportForRole:
        "لا يوجد تقرير يومي متاح لهذا الدور حاليًا.",

    reportDate:
        "تاريخ التقرير",

    submitted:
        "مكتمل",

    partial:
        "جزئي",

    missing:
        "مفقود",

    noStudents:
        "لا يوجد طلاب",

    attendanceSubmissions:
        "سجلات الحضور",

    noAttendanceAssignments:
        "لم يتم العثور على تكليفات حضور.",

    teacher:
        "المعلم",

    class:
        "الفصل",

    subject:
        "المادة",

    students:
        "الطلاب",

    status:
        "الحالة",

    schoolManagementSystem:
        "نظام إدارة المدارس",
},
} as const

const french = {
    common: {
        save: "Enregistrer",
        cancel: "Annuler",
        edit: "Modifier",
        delete: "Supprimer",
        add: "Ajouter",
        close: "Fermer",
        search: "Rechercher",
        loading: "Chargement...",
        actions: "Actions",
        settings: "Paramètres",
        language: "Langue",
        theme: "Thème",
        light: "Clair",
        dark: "Sombre",
        system: "Système",
        english: "Anglais",
        arabic: "Arabe",
        french: "Français",
    },

    register: {
        schoolManagementSystem:
            "Système de gestion scolaire",

        registerYourSchool:
            "Enregistrer votre école",

        createAccountDescription:
            "Créez le compte de votre école et commencez à la gérer.",

        registrationFailed:
            "Échec de l'inscription",

        somethingWentWrong:
            "Une erreur s'est produite. Veuillez réessayer.",

        schoolName:
            "Nom de l'école",

        schoolNamePlaceholder:
            "Saisissez le nom de l'école",

        schoolSlug:
            "Identifiant de l'école",

        schoolSlugPlaceholder:
            "mon-ecole",

        principalName:
            "Nom du directeur",

        principalNamePlaceholder:
            "Saisissez le nom du directeur",

        principalEmail:
            "E-mail du directeur",

        principalEmailPlaceholder:
            "directeur@example.com",

        password:
            "Mot de passe",

        passwordPlaceholder:
            "8 caractères minimum",

        passwordHint:
            "Le mot de passe doit contenir au moins 8 caractères.",

        creatingSchool:
            "Création de l'école...",

        createSchool:
            "Créer l'école",

        alreadyHaveAccount:
            "Vous avez déjà un compte scolaire ?",

        signIn:
            "Se connecter",
    },

    navigation: {
        dashboard:
            "Tableau de bord",

        students:
            "Élèves",

        teachers:
            "Enseignants",

        classes:
            "Classes",

        subjects:
            "Matières",

        departments:
            "Départements",

        exams:
            "Examens",

        grades:
            "Notes",

        attendance:
            "Présence",

        results:
            "Résultats",

        analytics:
            "Analyses",

        academicYear:
            "Année scolaire",

        departmentHeads:
            "Chefs de département",

        notifications:
            "Notifications",

        profile:
            "Profil",

        settings:
            "Paramètres",

        logout:
            "Déconnexion",
    },

    attendance: {
        schoolManagementSystem:
            "Système de gestion scolaire",

        dailyAttendance:
            "Présence quotidienne",

        description:
            "Marquez les élèves présents ou absents.",

        classLabel:
            "Classe",

        subject:
            "Matière",

        date:
            "Date",

        selectClass:
            "Sélectionner une classe",

        selectSubject:
            "Sélectionner une matière",

        openingRegister:
            "Ouverture du registre...",

        openRegister:
            "Ouvrir le registre de présence",

        somethingWentWrong:
            "Une erreur s'est produite",

        attendanceRegister:
            "Registre de présence",

        status:
            "Statut",

        present:
            "Présent",

        absent:
            "Absent",

        late:
            "En retard",

        excused:
            "Excusé",

        students:
            "élèves",

        student:
            "Élève",

        totalRecords:
            "Total des enregistrements",

        savedForStudent:
            "{name} : {status}",

        noStudents:
            "Aucun élève trouvé",

        noStudentsDescription:
            "Aucun élève n'est inscrit dans cette classe.",

        loading:
            "Chargement des présences...",

        failedToLoadAssignments:
            "Échec du chargement des affectations",

        failedToLoadRoster:
            "Échec du chargement du registre de présence",

        failedToUpdate:
            "Échec de la mise à jour de la présence",

        failedToCreate:
            "Échec de la création de la présence",

        failedToSave:
            "Échec de l'enregistrement de la présence",
    },

    departments: {
        title:
            "Départements",

        description:
            "Créer, modifier et gérer les départements académiques de votre école.",

        academicManagement:
            "Gestion académique",

        count:
            "départements",

        addTitle:
            "Ajouter un nouveau département",

        addDescription:
            "Saisissez le nom du nouveau département académique.",

        name:
            "Nom du département",

        placeholder:
            "ex. Mathématiques",

        addDepartment:
            "Ajouter le département",

        creating:
            "Création...",

        existingTitle:
            "Départements existants",

        existingDescription:
            "Départements actuellement enregistrés dans votre école.",

        emptyTitle:
            "Aucun département trouvé",

        emptyDescription:
            "Ajoutez votre premier département à l'aide du formulaire ci-dessus.",

        department:
            "Département académique",

        deleteConfirm:
            "Supprimer ce département ?",

        deleteWithSubjects:
            "Impossible de supprimer ce département car il contient des matières.",

        deleteFailed:
            "Échec de la suppression du département",
    },

    subjects: {
        title:
            "Matières",

        description:
            "Gérer les matières proposées par votre école et les organiser par département académique.",

        subjects:
            "Matières",

        departments:
            "Départements",
    },

    classes: {
        title:
            "Classes",

        description:
            "Gérer les classes de votre école et organiser les élèves par niveau scolaire.",
    },
    reports: {
    dailyAttendanceReport:
        "Rapport quotidien des présences",

    departmentDailyReport:
        "Rapport quotidien du département",

    myDailyAttendanceReport:
        "Mon rapport quotidien des présences",

    classDailyReport:
        "Rapport quotidien de la classe",

    dailyReport:
        "Rapport quotidien",

    wholeSchoolStatus:
        "État des présences pour toute l'école",

    departmentStatus:
        "État des présences pour votre département",

    yourStatus:
        "État de vos enregistrements de présence",

    assignedClassesStatus:
        "État des présences pour vos classes attribuées",

    noDepartmentAssignment:
        "Une affectation à un département est requise.",

    noClassAssignment:
        "Aucune classe ne vous est attribuée pour l'année scolaire active.",

    noReportForRole:
        "Aucun rapport quotidien n'est disponible pour ce rôle pour le moment.",

    reportDate:
        "Date du rapport",

    submitted:
        "Terminé",

    partial:
        "Partiel",

    missing:
        "Manquant",

    noStudents:
        "Aucun élève",

    attendanceSubmissions:
        "Enregistrements des présences",

    noAttendanceAssignments:
        "Aucune affectation de présence trouvée.",

    teacher:
        "Enseignant",

    class:
        "Classe",

    subject:
        "Matière",

    students:
        "Élèves",

    status:
        "Statut",

    schoolManagementSystem:
        "Système de gestion scolaire",
},
} as const

export const translations = {
    en: english,
    ar: arabic,
    fr: french,
} as const

export type TranslationTree =
    typeof translations.en


/** Labels used by the Finance and grouped navigation UI. Kept beside the
 * application's existing locale dictionaries so all screens share one i18n source. */
export const financeUiTranslations = {
    en: {
        "School administration": "School administration",
        "Finance & Accounting": "Finance & Accounting",
        "Collect student payments and pay staff salaries.": "Collect student payments and pay staff salaries.",
        "Student fees, staff payroll, income, expenses and cash movement.": "Student fees, staff payroll, income, expenses and cash movement.",
        "Simple": "Simple",
        "Advanced": "Advanced",
        "Home": "Home",
        "Student payments": "Student payments",
        "Staff salaries": "Staff salaries",
        "Overview": "Overview",
        "Student Fees": "Student Fees",
        "Staff Payroll": "Staff Payroll",
        "Settings": "Settings",
        "Find a student, receive a full or partial payment, and print the receipt.": "Find a student, receive a full or partial payment, and print the receipt.",
        "Open student payments": "Open student payments",
        "View monthly salaries, record payments, and track what remains unpaid.": "View monthly salaries, record payments, and track what remains unpaid.",
        "Open staff salaries": "Open staff salaries",
        "Student balances and payments": "Student balances and payments",
        "Receive student payment": "Receive student payment",
        "Payment history and receipts": "Payment history and receipts",
        "Receipt": "Receipt",
        "Print": "Print",
        "No payments recorded.": "No payments recorded.",
        "Financial and salary report": "Financial and salary report",
        "Salary history": "Salary history",
        "Total due": "Total due",
        "Total paid": "Total paid",
        "Outstanding": "Outstanding",
        "Create student charge": "Create student charge",
        "Create a student fee first, then record one or more instalments against its balance.": "Create a student fee first, then record one or more instalments against its balance.",
        "Student charge created.": "Student charge created.",
        "Select student": "Select student",
        "Description": "Description",
        "Amount": "Amount",
        "Payment receipt": "Payment receipt",
        "Admission no.": "Admission no.",
        "Set up cash account": "Set up cash account",
        "Create one cash account before recording student or salary payments. You can add bank accounts later in Advanced mode.": "Create one cash account before recording student or salary payments. You can add bank accounts later in Advanced mode.",
        "Cash account name": "Cash account name",
        "Create cash account": "Create cash account",
        "Cash account created.": "Cash account created.",
        "Allow pop-ups to print the receipt.": "Allow pop-ups to print the receipt.",
        "Salary payment receipt": "Salary payment receipt",
        "Salary payment recorded.": "Salary payment recorded.",
        "Print receipt": "Print receipt",
        "Prepare staff salaries": "Prepare staff salaries",
        "Set each staff member's monthly salary once. Then create the payroll for the month.": "Set each staff member's monthly salary once. Then create the payroll for the month.",
        "Staff salary saved.": "Staff salary saved.",
        "Basic monthly salary": "Basic monthly salary",
        "Effective from": "Effective from",
        "Save staff salary": "Save staff salary",
        "Create monthly payroll": "Create monthly payroll",
        "Monthly payroll created.": "Monthly payroll created.",
        "Save at least one staff salary before creating monthly payroll.": "Save at least one staff salary before creating monthly payroll.",
        "Select staff": "Select staff",
        "Month": "Month",
        "Year": "Year",
        "Date": "Date",
        "Student": "Student",
        "Payment method": "Payment method",
        "Account": "Account",
        "Thank you.": "Thank you.",
        "Cashbook": "Cashbook",
        "Finance interface mode": "Finance interface mode",
        "Invoice": "Invoice",
        "Total": "Total",
        "Paid": "Paid",
        "Balance": "Balance",
        "Action": "Action",
        "Receive payment": "Receive payment",
        "Void": "Void",
        "No invoices have been issued.": "No invoices have been issued.",
        "Select outstanding invoice": "Select outstanding invoice",
        "Select account": "Select account",
        "Method": "Method",
        "Cash": "Cash",
        "Bank transfer": "Bank transfer",
        "Mobile money": "Mobile money",
        "Card": "Card",
        "Other": "Other",
        "Record payment": "Record payment",
        "Create an active financial account in Settings before receiving payments.": "Create an active financial account in Settings before receiving payments.",
        "Period": "Period",
        "Salary": "Salary",
        "Pay": "Pay",
        "Record salary payment": "Record salary payment",
        "No payroll periods created.": "No payroll periods created.",
        "Monthly staff payments": "Monthly staff payments",
        "Payroll periods and salary payments": "Payroll periods and salary payments",
        "Basic": "Basic",
        "Allowances": "Allowances",
        "Deductions": "Deductions",
        "Net salary": "Net salary",
        "Payment": "Payment",
        "Status": "Status",
        "Draft": "Draft",
        "Approve payroll": "Approve payroll",
        "Staff": "Staff",
        "Loading finance data…": "Loading finance data…",
        "Account / method": "Account / method",
        "In": "In",
        "Out": "Out",
        "Create cash / bank account": "Create cash / bank account",
        "Account name": "Account name",
        "Record": "Record",
        "Actor": "Actor",
        "Student payment reversed.": "Student payment reversed.",
        "Salary payment reversed.": "Salary payment reversed.",
        "Staff advance reversed.": "Staff advance reversed.",
        "Expense reversed.": "Expense reversed.",
        "Other income reversed.": "Other income reversed.",
        "Fee category created.": "Fee category created.",
        "Fee structure saved.": "Fee structure saved.",
        "Invoice generation completed.": "Invoice generation completed.",
        "Individual invoice issued.": "Individual invoice issued.",
        "Invoice voided.": "Invoice voided.",
        "Payment received and receipt recorded.": "Payment received and receipt recorded.",
        "Salary structure saved. Existing payroll snapshots remain unchanged.": "Salary structure saved. Existing payroll snapshots remain unchanged.",
        "Payroll draft generated from effective salary structures.": "Payroll draft generated from effective salary structures.",
        "Staff advance issued and recorded as cash outflow.": "Staff advance issued and recorded as cash outflow.",
        "Payroll approved. Salary records are now ready for payment.": "Payroll approved. Salary records are now ready for payment.",
        "Payroll period closed.": "Payroll period closed.",
        "Payroll adjustment added to the snapshot.": "Payroll adjustment added to the snapshot.",
        "Advance repayment scheduled as a payroll deduction.": "Advance repayment scheduled as a payroll deduction.",
        "Expense recorded in the cashbook.": "Expense recorded in the cashbook.",
        "Expense category created.": "Expense category created.",
        "Finance settings saved.": "Finance settings saved.",
        "Financial account created.": "Financial account created.",
        "Account status updated.": "Account status updated.",
    },
    ar: {
        "School administration": "إدارة المدرسة",
        "Finance & Accounting": "الحسابات والمالية",
        "Collect student payments and pay staff salaries.": "تحصيل مدفوعات الطلاب وصرف مرتبات المعلمين والموظفين.",
        "Student fees, staff payroll, income, expenses and cash movement.": "رسوم الطلاب ومرتبات الموظفين والإيرادات والمصروفات وحركة النقدية.",
        "Simple": "بسيط",
        "Advanced": "متقدم",
        "Home": "الرئيسية",
        "Student payments": "مدفوعات الطلاب",
        "Staff salaries": "مرتبات الموظفين",
        "Overview": "نظرة عامة",
        "Student Fees": "رسوم الطلاب",
        "Staff Payroll": "مرتبات الموظفين",
        "Settings": "الإعدادات",
        "Find a student, receive a full or partial payment, and print the receipt.": "ابحث عن الطالب، وسجّل دفعة كاملة أو جزئية، ثم اطبع الإيصال.",
        "Open student payments": "فتح مدفوعات الطلاب",
        "View monthly salaries, record payments, and track what remains unpaid.": "عرض المرتبات الشهرية وتسجيل المدفوعات ومتابعة المبالغ المتبقية.",
        "Open staff salaries": "فتح مرتبات الموظفين",
        "Student balances and payments": "أرصدة ومدفوعات الطلاب",
        "Receive student payment": "استلام دفعة طالب",
        "Payment history and receipts": "سجل المدفوعات والإيصالات",
        "Receipt": "الإيصال",
        "Print": "طباعة",
        "No payments recorded.": "لا توجد مدفوعات مسجلة.",
        "Financial and salary report": "التقرير المالي والمرتبات",
        "Salary history": "سجل المرتبات",
        "Total due": "إجمالي المستحق",
        "Total paid": "إجمالي المدفوع",
        "Outstanding": "المتبقي",
        "Create student charge": "إضافة رسوم للطالب",
        "Create a student fee first, then record one or more instalments against its balance.": "أضف رسوم الطالب أولاً، ثم سجّل دفعة واحدة أو عدة أقساط من رصيدها.",
        "Student charge created.": "تمت إضافة رسوم الطالب.",
        "Select student": "اختر الطالب",
        "Description": "الوصف",
        "Amount": "المبلغ",
        "Payment receipt": "إيصال دفع",
        "Admission no.": "رقم القيد",
        "Set up cash account": "إعداد الحساب النقدي",
        "Create one cash account before recording student or salary payments. You can add bank accounts later in Advanced mode.": "أنشئ حساباً نقدياً واحداً قبل تسجيل مدفوعات الطلاب أو المرتبات. يمكنك إضافة حسابات بنكية لاحقاً من النموذج المتقدم.",
        "Cash account name": "اسم الحساب النقدي",
        "Create cash account": "إنشاء حساب نقدي",
        "Cash account created.": "تم إنشاء الحساب النقدي.",
        "Allow pop-ups to print the receipt.": "يرجى السماح بالنوافذ المنبثقة لطباعة الإيصال.",
        "Salary payment receipt": "إيصال صرف المرتب",
        "Salary payment recorded.": "تم تسجيل صرف المرتب.",
        "Print receipt": "طباعة الإيصال",
        "Prepare staff salaries": "إعداد مرتبات الموظفين",
        "Set each staff member's monthly salary once. Then create the payroll for the month.": "حدد المرتب الشهري لكل موظف مرة واحدة، ثم أنشئ كشف مرتبات الشهر.",
        "Staff salary saved.": "تم حفظ مرتب الموظف.",
        "Basic monthly salary": "الراتب الشهري الأساسي",
        "Effective from": "ساري اعتباراً من",
        "Save staff salary": "حفظ مرتب الموظف",
        "Create monthly payroll": "إنشاء كشف مرتبات الشهر",
        "Monthly payroll created.": "تم إنشاء كشف المرتبات الشهري.",
        "Save at least one staff salary before creating monthly payroll.": "احفظ مرتب موظف واحد على الأقل قبل إنشاء كشف المرتبات.",
        "Select staff": "اختر الموظف",
        "Month": "الشهر",
        "Year": "السنة",
        "Date": "التاريخ",
        "Student": "الطالب",
        "Payment method": "طريقة الدفع",
        "Account": "الحساب",
        "Thank you.": "شكراً لكم.",
        "Cashbook": "دفتر النقدية",
        "Finance interface mode": "نمط واجهة الحسابات",
        "Invoice": "الفاتورة",
        "Total": "الإجمالي",
        "Paid": "مدفوع",
        "Balance": "الرصيد",
        "Action": "الإجراء",
        "Receive payment": "استلام دفعة",
        "Void": "إلغاء",
        "No invoices have been issued.": "لم تصدر أي فواتير بعد.",
        "Select outstanding invoice": "اختر فاتورة مستحقة",
        "Select account": "اختر الحساب",
        "Method": "الطريقة",
        "Cash": "نقداً",
        "Bank transfer": "تحويل بنكي",
        "Mobile money": "نقود عبر الهاتف",
        "Card": "بطاقة",
        "Other": "أخرى",
        "Record payment": "تسجيل الدفعة",
        "Create an active financial account in Settings before receiving payments.": "أنشئ حساباً مالياً نشطاً من الإعدادات قبل استلام المدفوعات.",
        "Period": "الفترة",
        "Salary": "الراتب",
        "Pay": "دفع",
        "Record salary payment": "تسجيل صرف المرتب",
        "No payroll periods created.": "لم يتم إنشاء فترات مرتبات بعد.",
        "Monthly staff payments": "مدفوعات الموظفين الشهرية",
        "Payroll periods and salary payments": "فترات المرتبات ومدفوعاتها",
        "Basic": "الأساسي",
        "Allowances": "البدلات",
        "Deductions": "الاستقطاعات",
        "Net salary": "صافي المرتب",
        "Payment": "الدفع",
        "Status": "الحالة",
        "Draft": "مسودة",
        "Approve payroll": "اعتماد المرتبات",
        "Staff": "الموظف",
        "Loading finance data…": "جارٍ تحميل البيانات المالية…",
        "Add account": "إضافة حساب",
        "Add category": "إضافة فئة",
        "Additional charges / individual invoice": "رسوم إضافية / فاتورة فردية",
        "Adjust": "تعديل",
        "All classes": "كل الفصول",
        "Allowance": "بدل",
        "Allowance amount": "قيمة البدل",
        "Allowance name": "اسم البدل",
        "Apply adjustment": "تطبيق التعديل",
        "Apply deduction": "تطبيق الاستقطاع",
        "Bank": "بنك",
        "Basic salary": "الراتب الأساسي",
        "Cancel": "إلغاء",
        "Cash and bank accounts": "الحسابات النقدية والبنكية",
        "Cashbook transactions": "حركات دفتر النقدية",
        "Category": "الفئة",
        "Class (blank = all classes)": "الفصل (اتركه فارغاً لكل الفصول)",
        "Close period": "إغلاق الفترة",
        "Components": "المكونات",
        "Correction": "تصحيح",
        "Create a cash or bank account in Finance Settings to start recording transactions.": "أنشئ حساباً نقدياً أو بنكياً من إعدادات الحسابات لبدء تسجيل العمليات.",
        "Create fee structure": "إنشاء هيكل رسوم",
        "Currency and document numbering": "العملة وترقيم المستندات",
        "Currency code": "رمز العملة",
        "Daily cash movement · last 30 days": "حركة النقدية اليومية · آخر 30 يوماً",
        "Decimal places": "المنازل العشرية",
        "Deduction / absence adjustment": "استقطاع / تعديل غياب",
        "Deduction amount": "قيمة الاستقطاع",
        "Deduction name": "اسم الاستقطاع",
        "Deposit to": "الإيداع في",
        "Discount": "الخصم",
        "Due date": "تاريخ الاستحقاق",
        "Effective to": "ساري حتى",
        "Fee categories": "فئات الرسوم",
        "Fee name": "اسم الرسوم",
        "Finance audit history": "سجل تدقيق الحسابات",
        "Financial accounts": "الحسابات المالية",
        "Frequency": "التكرار",
        "Generate draft": "إنشاء مسودة",
        "Generate invoices": "إنشاء الفواتير",
        "Generate monthly payroll": "إنشاء مرتبات الشهر",
        "Generate student invoices": "إنشاء فواتير الطلاب",
        "Income description": "وصف الإيراد",
        "Invoice prefix": "بادئة الفاتورة",
        "Issue advance": "صرف سلفة",
        "Issue invoice": "إصدار فاتورة",
        "Issue staff advance": "صرف سلفة موظف",
        "Issued": "صادر",
        "Mobile wallet": "محفظة إلكترونية",
        "Monthly": "شهري",
        "Monthly cash movement": "حركة النقدية الشهرية",
        "Net": "الصافي",
        "No audit entries recorded yet.": "لا توجد سجلات تدقيق بعد.",
        "No cashbook entries yet.": "لا توجد قيود في دفتر النقدية بعد.",
        "No daily data yet.": "لا توجد بيانات يومية بعد.",
        "No financial accounts configured.": "لم يتم إعداد حسابات مالية.",
        "No financial transactions recorded yet.": "لا توجد عمليات مالية مسجلة بعد.",
        "No monthly data yet.": "لا توجد بيانات شهرية بعد.",
        "No open advances.": "لا توجد سلف مفتوحة.",
        "No salary structures saved.": "لم يتم حفظ هياكل المرتبات.",
        "One time": "مرة واحدة",
        "One-time payroll adjustment": "تعديل لمرة واحدة على المرتب",
        "Open advance": "سلفة مفتوحة",
        "Open staff advances": "سلف الموظفين المفتوحة",
        "Opening balance": "الرصيد الافتتاحي",
        "Paid out": "المدفوع",
        "Pay from": "الدفع من",
        "Per term": "لكل فصل دراسي",
        "Purpose": "الغرض",
        "Receipt prefix": "بادئة الإيصال",
        "Received": "المستلم",
        "Recent cashbook transactions": "أحدث حركات دفتر النقدية",
        "Record expense": "تسجيل مصروف",
        "Record income": "تسجيل إيراد",
        "Record other income": "تسجيل إيراد آخر",
        "Record school expense": "تسجيل مصروف مدرسي",
        "Reference": "المرجع",
        "Refresh": "تحديث",
        "Repaid": "المسدد",
        "Repay advance": "سداد السلفة",
        "Reverse": "عكس العملية",
        "Salary structure history": "سجل هياكل المرتبات",
        "Save fee structure": "حفظ هيكل الرسوم",
        "Save salary structure": "حفظ هيكل المرتب",
        "Save settings": "حفظ الإعدادات",
        "Schedule advance repayment from this payroll": "جدولة سداد السلفة من هذا المرتب",
        "Select advance": "اختر السلفة",
        "Select category": "اختر الفئة",
        "Select fee structure": "اختر هيكل الرسوم",
        "Staff member": "الموظف",
        "Staff salary structure": "هيكل مرتب الموظف",
        "Term / cycle": "الفصل / الدورة",
        "There is no active academic year.": "لا توجد سنة دراسية نشطة.",
        "Type": "النوع",
        "Yearly": "سنوي",
        "Active": "نشط",
        "Inactive": "غير نشط",
        "Deactivate": "تعطيل",
        "Activate": "تفعيل",
        "Main cash box": "الصندوق النقدي الرئيسي",
        "Books / exam fee": "رسوم الكتب / الامتحان",
        "Unpaid leave / overtime": "إجازة بدون راتب / عمل إضافي",
        "Account / method": "الحساب / الطريقة",
        "In": "وارد",
        "Out": "صادر",
        "Create cash / bank account": "إنشاء حساب نقدي / بنكي",
        "Account name": "اسم الحساب",
        "Record": "السجل",
        "Actor": "المنفذ",
        "Student payment reversed.": "تم عكس دفعة الطالب.",
        "Salary payment reversed.": "تم عكس دفعة المرتب.",
        "Staff advance reversed.": "تم عكس سلفة الموظف.",
        "Expense reversed.": "تم عكس المصروف.",
        "Other income reversed.": "تم عكس الإيراد الآخر.",
        "Fee category created.": "تم إنشاء فئة الرسوم.",
        "Fee structure saved.": "تم حفظ هيكل الرسوم.",
        "Invoice generation completed.": "اكتمل إنشاء الفواتير.",
        "Individual invoice issued.": "تم إصدار الفاتورة الفردية.",
        "Invoice voided.": "تم إلغاء الفاتورة.",
        "Payment received and receipt recorded.": "تم استلام الدفعة وتسجيل الإيصال.",
        "Salary structure saved. Existing payroll snapshots remain unchanged.": "تم حفظ هيكل المرتب دون تغيير كشوف المرتبات السابقة.",
        "Payroll draft generated from effective salary structures.": "تم إنشاء مسودة المرتبات وفق هياكل المرتبات السارية.",
        "Staff advance issued and recorded as cash outflow.": "تم صرف سلفة الموظف وتسجيلها كمدفوع نقدي.",
        "Payroll approved. Salary records are now ready for payment.": "تم اعتماد المرتبات وأصبحت جاهزة للصرف.",
        "Payroll period closed.": "تم إغلاق فترة المرتبات.",
        "Payroll adjustment added to the snapshot.": "تمت إضافة تعديل المرتب إلى السجل المحفوظ.",
        "Advance repayment scheduled as a payroll deduction.": "تمت جدولة سداد السلفة كاستقطاع من المرتب.",
        "Expense recorded in the cashbook.": "تم تسجيل المصروف في دفتر النقدية.",
        "Expense category created.": "تم إنشاء فئة المصروفات.",
        "Finance settings saved.": "تم حفظ إعدادات الحسابات.",
        "Financial account created.": "تم إنشاء الحساب المالي.",
        "Account status updated.": "تم تحديث حالة الحساب.",
    },
    fr: {
        "School administration": "Administration scolaire",
        "Finance & Accounting": "Finance et comptabilité",
        "Collect student payments and pay staff salaries.": "Encaisser les paiements des élèves et verser les salaires du personnel.",
        "Student fees, staff payroll, income, expenses and cash movement.": "Frais des élèves, paie du personnel, revenus, dépenses et mouvements de trésorerie.",
        "Simple": "Simple",
        "Advanced": "Avancé",
        "Home": "Accueil",
        "Student payments": "Paiements des élèves",
        "Staff salaries": "Salaires du personnel",
        "Overview": "Vue d'ensemble",
        "Student Fees": "Frais des élèves",
        "Staff Payroll": "Paie du personnel",
        "Settings": "Paramètres",
        "Find a student, receive a full or partial payment, and print the receipt.": "Recherchez un élève, enregistrez un paiement total ou partiel et imprimez le reçu.",
        "Open student payments": "Ouvrir les paiements des élèves",
        "View monthly salaries, record payments, and track what remains unpaid.": "Consultez les salaires mensuels, enregistrez les paiements et suivez les montants restants.",
        "Open staff salaries": "Ouvrir les salaires du personnel",
        "Student balances and payments": "Soldes et paiements des élèves",
        "Receive student payment": "Recevoir un paiement d'élève",
        "Payment history and receipts": "Historique des paiements et reçus",
        "Receipt": "Reçu",
        "Print": "Imprimer",
        "No payments recorded.": "Aucun paiement enregistré.",
        "Financial and salary report": "Rapport financier et salaires",
        "Salary history": "Historique des salaires",
        "Total due": "Total dû",
        "Total paid": "Total payé",
        "Outstanding": "Solde restant",
        "Create student charge": "Créer des frais pour l'élève",
        "Create a student fee first, then record one or more instalments against its balance.": "Créez d'abord les frais de l'élève, puis enregistrez un ou plusieurs versements sur le solde.",
        "Student charge created.": "Frais de l'élève créés.",
        "Select student": "Sélectionner un élève",
        "Description": "Description",
        "Amount": "Montant",
        "Payment receipt": "Reçu de paiement",
        "Admission no.": "N° d'admission",
        "Set up cash account": "Configurer le compte espèces",
        "Create one cash account before recording student or salary payments. You can add bank accounts later in Advanced mode.": "Créez un compte espèces avant d’enregistrer les paiements des élèves ou les salaires. Vous pourrez ajouter des comptes bancaires en mode avancé.",
        "Cash account name": "Nom du compte espèces",
        "Create cash account": "Créer un compte espèces",
        "Cash account created.": "Compte espèces créé.",
        "Allow pop-ups to print the receipt.": "Autorisez les fenêtres contextuelles pour imprimer le reçu.",
        "Salary payment receipt": "Reçu de paiement du salaire",
        "Salary payment recorded.": "Paiement du salaire enregistré.",
        "Print receipt": "Imprimer le reçu",
        "Prepare staff salaries": "Préparer les salaires du personnel",
        "Set each staff member's monthly salary once. Then create the payroll for the month.": "Définissez le salaire mensuel de chaque membre une seule fois, puis créez la paie du mois.",
        "Staff salary saved.": "Salaire du personnel enregistré.",
        "Basic monthly salary": "Salaire mensuel de base",
        "Effective from": "Applicable à partir du",
        "Save staff salary": "Enregistrer le salaire",
        "Create monthly payroll": "Créer la paie mensuelle",
        "Monthly payroll created.": "Paie mensuelle créée.",
        "Save at least one staff salary before creating monthly payroll.": "Enregistrez au moins un salaire avant de créer la paie mensuelle.",
        "Select staff": "Sélectionner un membre",
        "Month": "Mois",
        "Year": "Année",
        "Date": "Date",
        "Student": "Élève",
        "Payment method": "Mode de paiement",
        "Account": "Compte",
        "Thank you.": "Merci.",
        "Cashbook": "Journal de caisse",
        "Finance interface mode": "Mode de l'interface financière",
        "Invoice": "Facture",
        "Total": "Total",
        "Paid": "Payé",
        "Balance": "Solde",
        "Action": "Action",
        "Receive payment": "Recevoir le paiement",
        "Void": "Annuler",
        "No invoices have been issued.": "Aucune facture n’a été émise.",
        "Select outstanding invoice": "Sélectionner une facture impayée",
        "Select account": "Sélectionner un compte",
        "Method": "Mode",
        "Cash": "Espèces",
        "Bank transfer": "Virement bancaire",
        "Mobile money": "Paiement mobile",
        "Card": "Carte",
        "Other": "Autre",
        "Record payment": "Enregistrer le paiement",
        "Create an active financial account in Settings before receiving payments.": "Créez un compte financier actif dans les paramètres avant de recevoir des paiements.",
        "Period": "Période",
        "Salary": "Salaire",
        "Pay": "Payer",
        "Record salary payment": "Enregistrer le paiement du salaire",
        "No payroll periods created.": "Aucune période de paie créée.",
        "Monthly staff payments": "Paiements mensuels du personnel",
        "Payroll periods and salary payments": "Périodes de paie et paiements",
        "Basic": "Base",
        "Allowances": "Indemnités",
        "Deductions": "Retenues",
        "Net salary": "Salaire net",
        "Payment": "Paiement",
        "Status": "Statut",
        "Draft": "Brouillon",
        "Approve payroll": "Approuver la paie",
        "Staff": "Personnel",
        "Loading finance data…": "Chargement des données financières…",
        "Add account": "Ajouter un compte",
        "Add category": "Ajouter une catégorie",
        "Additional charges / individual invoice": "Frais supplémentaires / facture individuelle",
        "Adjust": "Ajuster",
        "All classes": "Toutes les classes",
        "Allowance": "Indemnité",
        "Allowance amount": "Montant de l’indemnité",
        "Allowance name": "Nom de l’indemnité",
        "Apply adjustment": "Appliquer l’ajustement",
        "Apply deduction": "Appliquer la retenue",
        "Bank": "Banque",
        "Basic salary": "Salaire de base",
        "Cancel": "Annuler",
        "Cash and bank accounts": "Comptes espèces et bancaires",
        "Cashbook transactions": "Opérations du journal de caisse",
        "Category": "Catégorie",
        "Class (blank = all classes)": "Classe (vide = toutes les classes)",
        "Close period": "Clôturer la période",
        "Components": "Éléments",
        "Correction": "Correction",
        "Create a cash or bank account in Finance Settings to start recording transactions.": "Créez un compte espèces ou bancaire dans les paramètres financiers pour commencer à enregistrer des opérations.",
        "Create fee structure": "Créer une structure de frais",
        "Currency and document numbering": "Devise et numérotation des documents",
        "Currency code": "Code devise",
        "Daily cash movement · last 30 days": "Mouvements quotidiens · 30 derniers jours",
        "Decimal places": "Décimales",
        "Deduction / absence adjustment": "Retenue / ajustement d’absence",
        "Deduction amount": "Montant de la retenue",
        "Deduction name": "Nom de la retenue",
        "Deposit to": "Déposer sur",
        "Discount": "Remise",
        "Due date": "Date d’échéance",
        "Effective to": "Valable jusqu’au",
        "Fee categories": "Catégories de frais",
        "Fee name": "Nom des frais",
        "Finance audit history": "Journal d’audit financier",
        "Financial accounts": "Comptes financiers",
        "Frequency": "Fréquence",
        "Generate draft": "Générer un brouillon",
        "Generate invoices": "Générer les factures",
        "Generate monthly payroll": "Générer la paie mensuelle",
        "Generate student invoices": "Générer les factures des élèves",
        "Income description": "Description du revenu",
        "Invoice prefix": "Préfixe de facture",
        "Issue advance": "Verser une avance",
        "Issue invoice": "Émettre la facture",
        "Issue staff advance": "Verser une avance au personnel",
        "Issued": "Émis",
        "Mobile wallet": "Portefeuille mobile",
        "Monthly": "Mensuel",
        "Monthly cash movement": "Mouvements mensuels de trésorerie",
        "Net": "Net",
        "No audit entries recorded yet.": "Aucune entrée d’audit pour le moment.",
        "No cashbook entries yet.": "Aucune écriture dans le journal de caisse.",
        "No daily data yet.": "Aucune donnée quotidienne.",
        "No financial accounts configured.": "Aucun compte financier configuré.",
        "No financial transactions recorded yet.": "Aucune opération financière enregistrée.",
        "No monthly data yet.": "Aucune donnée mensuelle.",
        "No open advances.": "Aucune avance en cours.",
        "No salary structures saved.": "Aucune structure salariale enregistrée.",
        "One time": "Unique",
        "One-time payroll adjustment": "Ajustement ponctuel de paie",
        "Open advance": "Avance en cours",
        "Open staff advances": "Avances du personnel en cours",
        "Opening balance": "Solde initial",
        "Paid out": "Décaissé",
        "Pay from": "Payer depuis",
        "Per term": "Par trimestre",
        "Purpose": "Motif",
        "Receipt prefix": "Préfixe de reçu",
        "Received": "Reçu",
        "Recent cashbook transactions": "Opérations récentes du journal de caisse",
        "Record expense": "Enregistrer une dépense",
        "Record income": "Enregistrer un revenu",
        "Record other income": "Enregistrer un autre revenu",
        "Record school expense": "Enregistrer une dépense scolaire",
        "Reference": "Référence",
        "Refresh": "Actualiser",
        "Repaid": "Remboursé",
        "Repay advance": "Rembourser l’avance",
        "Reverse": "Annuler par contrepassation",
        "Salary structure history": "Historique des structures salariales",
        "Save fee structure": "Enregistrer la structure des frais",
        "Save salary structure": "Enregistrer la structure salariale",
        "Save settings": "Enregistrer les paramètres",
        "Schedule advance repayment from this payroll": "Programmer le remboursement de l’avance sur cette paie",
        "Select advance": "Sélectionner une avance",
        "Select category": "Sélectionner une catégorie",
        "Select fee structure": "Sélectionner une structure de frais",
        "Staff member": "Membre du personnel",
        "Staff salary structure": "Structure salariale du personnel",
        "Term / cycle": "Trimestre / cycle",
        "There is no active academic year.": "Aucune année scolaire active.",
        "Type": "Type",
        "Yearly": "Annuel",
        "Active": "Actif",
        "Inactive": "Inactif",
        "Deactivate": "Désactiver",
        "Activate": "Activer",
        "Main cash box": "Caisse principale",
        "Books / exam fee": "Frais de livres / examen",
        "Unpaid leave / overtime": "Congé sans solde / heures supplémentaires",
        "Account / method": "Compte / mode",
        "In": "Entrées",
        "Out": "Sorties",
        "Create cash / bank account": "Créer un compte espèces / bancaire",
        "Account name": "Nom du compte",
        "Record": "Enregistrement",
        "Actor": "Auteur",
        "Student payment reversed.": "Le paiement de l’élève a été contrepassé.",
        "Salary payment reversed.": "Le paiement du salaire a été contrepassé.",
        "Staff advance reversed.": "L’avance du personnel a été contrepassée.",
        "Expense reversed.": "La dépense a été contrepassée.",
        "Other income reversed.": "L’autre revenu a été contrepassé.",
        "Fee category created.": "Catégorie de frais créée.",
        "Fee structure saved.": "Structure de frais enregistrée.",
        "Invoice generation completed.": "Génération des factures terminée.",
        "Individual invoice issued.": "Facture individuelle émise.",
        "Invoice voided.": "Facture annulée.",
        "Payment received and receipt recorded.": "Paiement reçu et reçu enregistré.",
        "Salary structure saved. Existing payroll snapshots remain unchanged.": "Structure salariale enregistrée. Les anciennes fiches de paie restent inchangées.",
        "Payroll draft generated from effective salary structures.": "Brouillon de paie généré selon les structures salariales en vigueur.",
        "Staff advance issued and recorded as cash outflow.": "Avance versée au personnel et enregistrée comme sortie de trésorerie.",
        "Payroll approved. Salary records are now ready for payment.": "Paie approuvée. Les salaires sont prêts à être payés.",
        "Payroll period closed.": "Période de paie clôturée.",
        "Payroll adjustment added to the snapshot.": "Ajustement ajouté à la fiche de paie enregistrée.",
        "Advance repayment scheduled as a payroll deduction.": "Remboursement de l’avance programmé comme retenue sur salaire.",
        "Expense recorded in the cashbook.": "Dépense enregistrée dans le journal de caisse.",
        "Expense category created.": "Catégorie de dépense créée.",
        "Finance settings saved.": "Paramètres financiers enregistrés.",
        "Financial account created.": "Compte financier créé.",
        "Account status updated.": "Statut du compte mis à jour.",
    },
} as const;

export const sidebarUiTranslations = {
    en: { Overview: "Overview", Academic: "Academic", People: "People", Administration: "Administration", "Attendance & Assessment": "Attendance & Assessment", Finance: "Finance", Reports: "Reports", Certificates: "Certificates", Settings: "Settings", Account: "Account", Teaching: "Teaching", Department: "Department", Class: "Class", Assessment: "Assessment", "My family": "My family", Learning: "Learning" },
    ar: { Overview: "نظرة عامة", Academic: "الشؤون الأكاديمية", People: "الأعضاء", Administration: "الإدارة", "Attendance & Assessment": "الحضور والتقييم", Finance: "الشؤون المالية", Reports: "التقارير", Certificates: "الشهادات", Settings: "الإعدادات", Account: "الحساب", Teaching: "التدريس", Department: "القسم", Class: "الفصل", Assessment: "التقييم", "My family": "أسرتي", Learning: "التعلم" },
    fr: { Overview: "Vue d'ensemble", Academic: "Scolarité", People: "Membres", Administration: "Administration", "Attendance & Assessment": "Présence et évaluations", Finance: "Finances", Reports: "Rapports", Certificates: "Certificats", Settings: "Paramètres", Account: "Compte", Teaching: "Enseignement", Department: "Département", Class: "Classe", Assessment: "Évaluation", "My family": "Ma famille", Learning: "Apprentissage" },
} as const;

export const sidebarLabelTranslations = {
    en: { "Finance Overview": "Finance Overview", "Student Fees": "Student Fees", "Staff Payroll": "Staff Payroll", Cashbook: "Cashbook", "Finance Settings": "Finance Settings", "Teacher Assignments": "Teacher Assignments", Parents: "Parents", "Student History": "Student History", Graduates: "Graduates", Promotion: "Promotion", Tests: "Tests", "My Assignments": "My Assignments", "My Children": "My Children", "Report Cards": "Report Cards", "School History": "School History", "School Certificates": "School Certificates", "Server Settings": "Server Settings", Assignments: "Assignments", Performance: "Performance" },
    ar: { "Finance Overview": "ملخص الحسابات", "Student Fees": "رسوم الطلاب", "Staff Payroll": "مرتبات الموظفين", Cashbook: "دفتر النقدية", "Finance Settings": "إعدادات الحسابات", "Teacher Assignments": "تكليفات المعلمين", Parents: "أولياء الأمور", "Student History": "سجل الطلاب", Graduates: "الخريجون", Promotion: "ترفيع الطلاب", Tests: "الاختبارات", "My Assignments": "تكليفاتي", "My Children": "أبنائي", "Report Cards": "بطاقات النتائج", "School History": "سجل المدرسة", "School Certificates": "شهادات المدرسة", "Server Settings": "إعدادات الخادم", Assignments: "التكليفات", Performance: "الأداء" },
    fr: { "Finance Overview": "Aperçu financier", "Student Fees": "Frais des élèves", "Staff Payroll": "Paie du personnel", Cashbook: "Journal de caisse", "Finance Settings": "Paramètres financiers", "Teacher Assignments": "Affectations des enseignants", Parents: "Parents", "Student History": "Historique des élèves", Graduates: "Diplômés", Promotion: "Passage de classe", Tests: "Tests", "My Assignments": "Mes affectations", "My Children": "Mes enfants", "Report Cards": "Bulletins", "School History": "Historique de l'école", "School Certificates": "Certificats scolaires", "Server Settings": "Paramètres du serveur", Assignments: "Affectations", Performance: "Performance" },
} as const;

export const classesUiTranslations = {
    en: { title: "Classes", description: "Manage your school classes and organize students by grade level.", management: "Class Management", createView: "Create and view classes organized by grade.", classCount: "class", classesCount: "classes", addNew: "Add New Class", enterDetails: "Enter the class name and its corresponding grade level.", className: "Class Name", classPlaceholder: "e.g. Class A", gradeLevel: "Grade Level", grade: "Grade", gradePlaceholder: "Grade", addClass: "Add Class", creating: "Creating...", existing: "Existing Classes", currentlyRegistered: "Classes currently registered in your school.", noClasses: "No classes found", addFirst: "Add your first class using the form above.", academicClass: "Academic class", failed: "Failed to create class" },
    ar: { title: "الفصول", description: "إدارة فصول المدرسة وتنظيم الطلاب حسب المرحلة الدراسية.", management: "إدارة الفصول", createView: "إنشاء الفصول وعرضها حسب المرحلة الدراسية.", classCount: "فصل", classesCount: "فصول", addNew: "إضافة فصل جديد", enterDetails: "أدخل اسم الفصل والمرحلة الدراسية التابعة له.", className: "اسم الفصل", classPlaceholder: "مثال: الفصل أ", gradeLevel: "المرحلة الدراسية", grade: "المرحلة", gradePlaceholder: "المرحلة", addClass: "إضافة الفصل", creating: "جارٍ الإنشاء...", existing: "الفصول الحالية", currentlyRegistered: "الفصول المسجلة حالياً في المدرسة.", noClasses: "لا توجد فصول", addFirst: "أضف أول فصل باستخدام النموذج أعلاه.", academicClass: "فصل دراسي", failed: "فشل إنشاء الفصل" },
    fr: { title: "Classes", description: "Gérez les classes de l'école et organisez les élèves par niveau.", management: "Gestion des classes", createView: "Créer et afficher les classes par niveau.", classCount: "classe", classesCount: "classes", addNew: "Ajouter une classe", enterDetails: "Saisissez le nom de la classe et son niveau scolaire.", className: "Nom de la classe", classPlaceholder: "Ex. : Classe A", gradeLevel: "Niveau scolaire", grade: "Niveau", gradePlaceholder: "Niveau", addClass: "Ajouter la classe", creating: "Création...", existing: "Classes existantes", currentlyRegistered: "Classes actuellement enregistrées dans votre école.", noClasses: "Aucune classe trouvée", addFirst: "Ajoutez votre première classe avec le formulaire ci-dessus.", academicClass: "Classe scolaire", failed: "Échec de la création de la classe" },
} as const;

export const gradesUiTranslations = {
    en: {
        title: "Grades",
        description: "Enter and update student assessment scores.",
        classes: "Classes",
        enterGrades: "Enter grades",
        chooseClass: "Choose a class",
        chooseClassDescription: "Select a class to see assessments with grades still to enter.",
        allComplete: "All assessments are complete",
        noMissingGrades: "There are no students with missing grades for this class.",
        assessment: "Assessment",
        selectAssessment: "Select an assessment",
        test: "Test",
        exam: "Exam",
        maxScore: "Maximum score",
        pending: "pending",
        student: "Student",
        score: "Score",
        leaveBlank: "Leave a score blank to skip that student.",
        saving: "Saving...",
        saveGrades: "Save grades",
        unknownSubject: "Unknown subject",
        invalidScore: "Enter a valid score for {student}.",
        saveFailed: "Failed to save grade",
    },
    ar: {
        title: "الدرجات",
        description: "أدخل درجات تقييم الطلاب أو حدّثها.",
        classes: "الفصول",
        enterGrades: "إدخال الدرجات",
        chooseClass: "اختر فصلًا",
        chooseClassDescription: "اختر فصلًا لعرض التقييمات التي ما زالت بحاجة إلى درجات.",
        allComplete: "اكتملت درجات جميع التقييمات",
        noMissingGrades: "لا يوجد طلاب لديهم درجات ناقصة في هذا الفصل.",
        assessment: "التقييم",
        selectAssessment: "اختر تقييمًا",
        test: "اختبار",
        exam: "امتحان",
        maxScore: "الدرجة القصوى",
        pending: "متبقٍ",
        student: "الطالب",
        score: "الدرجة",
        leaveBlank: "اترك الدرجة فارغة لتخطي هذا الطالب.",
        saving: "جارٍ الحفظ...",
        saveGrades: "حفظ الدرجات",
        unknownSubject: "مادة غير معروفة",
        invalidScore: "أدخل درجة صحيحة للطالب {student}.",
        saveFailed: "تعذر حفظ الدرجة",
    },
    fr: {
        title: "Notes",
        description: "Saisissez ou mettez à jour les notes des élèves.",
        classes: "Classes",
        enterGrades: "Saisie des notes",
        chooseClass: "Choisir une classe",
        chooseClassDescription: "Sélectionnez une classe pour voir les évaluations dont les notes restent à saisir.",
        allComplete: "Toutes les évaluations sont notées",
        noMissingGrades: "Aucun élève n'a de note manquante dans cette classe.",
        assessment: "Évaluation",
        selectAssessment: "Sélectionner une évaluation",
        test: "Test",
        exam: "Examen",
        maxScore: "Note maximale",
        pending: "en attente",
        student: "Élève",
        score: "Note",
        leaveBlank: "Laissez une note vide pour ignorer cet élève.",
        saving: "Enregistrement...",
        saveGrades: "Enregistrer les notes",
        unknownSubject: "Matière inconnue",
        invalidScore: "Saisissez une note valide pour {student}.",
        saveFailed: "Échec de l'enregistrement de la note",
    },
} as const;

export const academicYearsUiTranslations = {
    en: {
        title: "Academic years",
        description: "Create and review the school year calendar.",
        summary: "Academic year summary",
        totalYears: "Total academic years",
        activeYears: "Active academic years",
        createTitle: "Create an academic year",
        createDescription: "Add a school year to the register.",
        nameLabel: "Academic year name",
        required: "Required",
        namePlaceholder: "e.g. 2026 / 2027",
        nameHelper: "Start and end dates are generated automatically.",
        create: "Register academic year",
        creating: "Creating...",
        registeredTitle: "Academic year register",
        registeredDescription: "School years configured for this school.",
        oneRecord: "record",
        records: "records",
        yearColumn: "Academic year",
        startDate: "Start date",
        endDate: "End date",
        status: "Status",
        active: "Active",
        closed: "Closed",
        errorHeading: "Could not create academic year",
        successHeading: "Academic year created",
        requiredError: "Enter an academic year name.",
        createFailed: "Failed to create academic year.",
        invalidResponse: "The server returned an invalid response.",
        created: "Academic year created successfully.",
        emptyTitle: "No academic years yet",
        emptyDescription: "Create the first academic year to start the register.",
        footerLabel: "Academic year management",
        registered: "registered",
    },
    ar: {
        title: "السنوات الدراسية",
        description: "أنشئ تقويم السنوات الدراسية وراجعه.",
        summary: "ملخص السنوات الدراسية",
        totalYears: "إجمالي السنوات الدراسية",
        activeYears: "السنوات الدراسية النشطة",
        createTitle: "إنشاء سنة دراسية",
        createDescription: "أضف سنة دراسية إلى السجل.",
        nameLabel: "اسم السنة الدراسية",
        required: "مطلوب",
        namePlaceholder: "مثال: 2026 / 2027",
        nameHelper: "سيتم إنشاء تاريخي البداية والنهاية تلقائيًا.",
        create: "تسجيل السنة الدراسية",
        creating: "جارٍ الإنشاء...",
        registeredTitle: "سجل السنوات الدراسية",
        registeredDescription: "السنوات الدراسية المسجلة لهذه المدرسة.",
        oneRecord: "سجل",
        records: "سجلات",
        yearColumn: "السنة الدراسية",
        startDate: "تاريخ البداية",
        endDate: "تاريخ النهاية",
        status: "الحالة",
        active: "نشطة",
        closed: "مغلقة",
        errorHeading: "تعذر إنشاء السنة الدراسية",
        successHeading: "تم إنشاء السنة الدراسية",
        requiredError: "أدخل اسم السنة الدراسية.",
        createFailed: "فشل إنشاء السنة الدراسية.",
        invalidResponse: "أعاد الخادم استجابة غير صالحة.",
        created: "تم إنشاء السنة الدراسية بنجاح.",
        emptyTitle: "لا توجد سنوات دراسية بعد",
        emptyDescription: "أنشئ السنة الدراسية الأولى لبدء السجل.",
        footerLabel: "إدارة السنوات الدراسية",
        registered: "مسجلة",
    },
    fr: {
        title: "Années scolaires",
        description: "Créez et consultez le calendrier scolaire.",
        summary: "Récapitulatif des années scolaires",
        totalYears: "Total des années scolaires",
        activeYears: "Années scolaires actives",
        createTitle: "Créer une année scolaire",
        createDescription: "Ajoutez une année scolaire au registre.",
        nameLabel: "Nom de l'année scolaire",
        required: "Obligatoire",
        namePlaceholder: "Ex. : 2026 / 2027",
        nameHelper: "Les dates de début et de fin sont générées automatiquement.",
        create: "Enregistrer l'année scolaire",
        creating: "Création...",
        registeredTitle: "Registre des années scolaires",
        registeredDescription: "Années scolaires configurées pour cette école.",
        oneRecord: "enregistrement",
        records: "enregistrements",
        yearColumn: "Année scolaire",
        startDate: "Date de début",
        endDate: "Date de fin",
        status: "Statut",
        active: "Active",
        closed: "Clôturée",
        errorHeading: "Impossible de créer l'année scolaire",
        successHeading: "Année scolaire créée",
        requiredError: "Saisissez le nom de l'année scolaire.",
        createFailed: "Échec de la création de l'année scolaire.",
        invalidResponse: "Le serveur a renvoyé une réponse invalide.",
        created: "L'année scolaire a été créée.",
        emptyTitle: "Aucune année scolaire pour le moment",
        emptyDescription: "Créez la première année scolaire pour démarrer le registre.",
        footerLabel: "Gestion des années scolaires",
        registered: "enregistrées",
    },
} as const;

export const studentsUiTranslations = {
    en: {
        Students: "Students", Student: "Student", Parent: "Parent", student: "student", students: "students", registered: "registered", "Active academic year:": "Active academic year:", "Manage students within your authorized school scope.": "Manage students within your authorized school scope.",
        "Add Student": "Add Student", "New Grade 1 Admission": "New Grade 1 Admission", "Import CSV": "Import CSV", "Grade 1 CSV": "Grade 1 CSV", "All classes": "All classes",
        "No students found": "No students found", "Try changing your search or filter.": "Try changing your search or filter.", "Student Information": "Student Information", "Parent Information": "Parent Information",
        "Parent phone": "Parent phone", "Student phone": "Student phone", "Select class": "Select class", "Select gender": "Select gender", "Existing parent found": "Existing parent found", "Create New Parent": "Create New Parent",
        "Actions": "Actions", Edit: "Edit", Delete: "Delete", Cancel: "Cancel", Female: "Female", Male: "Male", Other: "Other", "Search students...": "Search students...",
        "Admission number": "Admission number", "First name": "First name", "Middle name": "Middle name", "Last name": "Last name", "Date of birth": "Date of birth", Gender: "Gender", Nationality: "Nationality", "National ID": "National ID", "Phone number": "Phone number", Email: "Email", Address: "Address", City: "City", "Photo URL": "Photo URL", Notes: "Notes", Optional: "Optional", "Parent name": "Parent name", Class: "Class", Enrollment: "Enrollment", Link: "Link", "ID:": "ID:",
        "Admission number is required.": "Admission number is required.", "First name is required.": "First name is required.", "Middle name is required.": "Middle name is required.", "Last name is required.": "Last name is required.", "Date of birth is required.": "Date of birth is required.", "Gender is required.": "Gender is required.", "Nationality is required.": "Nationality is required.", "Student phone is required.": "Student phone is required.", "Address is required.": "Address is required.", "City is required.": "City is required.", "Parent name is required.": "Parent name is required.", "Parent phone is required.": "Parent phone is required.", "Please select a class.": "Please select a class.",
        Grade: "Grade", "Edit Student": "Edit Student", "Update student information.": "Update student information.", "Add a new student to your school.": "Add a new student to your school.", "e.g. ADM-001": "e.g. ADM-001", "Additional notes...": "Additional notes...", "Updating...": "Updating...", "Checking...": "Checking...", "Update Student": "Update Student", "Are you sure you want to delete this student?": "Are you sure you want to delete this student?", "A parent with this name already exists. Choose whether to link the student to an existing parent or create a new one.": "A parent with this name already exists. Choose whether to link the student to an existing parent or create a new one.", Close: "Close", "Not enrolled": "Not enrolled", "Failed to check parent": "Failed to check parent.", "Failed to create student": "Failed to create student.", "Failed to link parent": "Failed to link parent.", "Failed to create parent": "Failed to create parent.", "Failed to update student": "Failed to update student.", "Failed to delete student": "Failed to delete student.",
    },
    ar: {
        Students: "الطلاب", Student: "الطالب", Parent: "ولي الأمر", student: "طالب", students: "طلاب", registered: "مسجل", "Active academic year:": "السنة الدراسية النشطة:", "Manage students within your authorized school scope.": "إدارة الطلاب ضمن نطاق الصلاحيات الممنوحة لك في المدرسة.",
        "Add Student": "إضافة طالب", "New Grade 1 Admission": "قبول جديد للصف الأول", "Import CSV": "استيراد CSV", "Grade 1 CSV": "ملف CSV للصف الأول", "All classes": "كل الفصول",
        "No students found": "لم يتم العثور على طلاب", "Try changing your search or filter.": "جرّب تغيير البحث أو عامل التصفية.", "Student Information": "بيانات الطالب", "Parent Information": "بيانات ولي الأمر",
        "Parent phone": "هاتف ولي الأمر", "Student phone": "هاتف الطالب", "Select class": "اختر الفصل", "Select gender": "اختر النوع", "Existing parent found": "تم العثور على ولي أمر موجود", "Create New Parent": "إنشاء ولي أمر جديد",
        "Actions": "الإجراءات", Edit: "تعديل", Delete: "حذف", Cancel: "إلغاء", Female: "أنثى", Male: "ذكر", Other: "أخرى", "Search students...": "ابحث عن الطلاب...",
        "Admission number": "رقم القيد", "First name": "الاسم الأول", "Middle name": "الاسم الأوسط", "Last name": "اسم العائلة", "Date of birth": "تاريخ الميلاد", Gender: "النوع", Nationality: "الجنسية", "National ID": "الرقم الوطني", "Phone number": "رقم الهاتف", Email: "البريد الإلكتروني", Address: "العنوان", City: "المدينة", "Photo URL": "رابط الصورة", Notes: "ملاحظات", Optional: "اختياري", "Parent name": "اسم ولي الأمر", Class: "الفصل", Enrollment: "التسجيل", Link: "ربط", "ID:": "المعرّف:",
        "Admission number is required.": "رقم القيد مطلوب.", "First name is required.": "الاسم الأول مطلوب.", "Middle name is required.": "الاسم الأوسط مطلوب.", "Last name is required.": "اسم العائلة مطلوب.", "Date of birth is required.": "تاريخ الميلاد مطلوب.", "Gender is required.": "النوع مطلوب.", "Nationality is required.": "الجنسية مطلوبة.", "Student phone is required.": "هاتف الطالب مطلوب.", "Address is required.": "العنوان مطلوب.", "City is required.": "المدينة مطلوبة.", "Parent name is required.": "اسم ولي الأمر مطلوب.", "Parent phone is required.": "هاتف ولي الأمر مطلوب.", "Please select a class.": "يرجى اختيار الفصل.",
        Grade: "الصف", "Edit Student": "تعديل الطالب", "Update student information.": "حدّث بيانات الطالب.", "Add a new student to your school.": "أضف طالبًا جديدًا إلى مدرستك.", "e.g. ADM-001": "مثال: ADM-001", "Additional notes...": "ملاحظات إضافية...", "Updating...": "جارٍ التحديث...", "Checking...": "جارٍ التحقق...", "Update Student": "تحديث الطالب", "Are you sure you want to delete this student?": "هل أنت متأكد أنك تريد حذف هذا الطالب؟", "A parent with this name already exists. Choose whether to link the student to an existing parent or create a new one.": "يوجد ولي أمر بهذا الاسم بالفعل. اختر ما إذا كنت تريد ربط الطالب بولي أمر موجود أو إنشاء ولي أمر جديد.", Close: "إغلاق", "Not enrolled": "غير مسجل", "Failed to check parent": "تعذر التحقق من ولي الأمر.", "Failed to create student": "تعذر إنشاء الطالب.", "Failed to link parent": "تعذر ربط ولي الأمر.", "Failed to create parent": "تعذر إنشاء ولي الأمر.", "Failed to update student": "تعذر تحديث الطالب.", "Failed to delete student": "تعذر حذف الطالب.",
    },
    fr: {
        Students: "Élèves", Student: "Élève", Parent: "Parent", student: "élève", students: "élèves", registered: "inscrits", "Active academic year:": "Année scolaire active :", "Manage students within your authorized school scope.": "Gérez les élèves dans le périmètre autorisé de votre établissement.",
        "Add Student": "Ajouter un élève", "New Grade 1 Admission": "Nouvelle admission en première année", "Import CSV": "Importer CSV", "Grade 1 CSV": "CSV première année", "All classes": "Toutes les classes",
        "No students found": "Aucun élève trouvé", "Try changing your search or filter.": "Modifiez votre recherche ou votre filtre.", "Student Information": "Informations sur l'élève", "Parent Information": "Informations sur le parent",
        "Parent phone": "Téléphone du parent", "Student phone": "Téléphone de l’élève", "Select class": "Sélectionner une classe", "Select gender": "Sélectionner le sexe", "Existing parent found": "Parent existant trouvé", "Create New Parent": "Créer un nouveau parent",
        "Actions": "Actions", Edit: "Modifier", Delete: "Supprimer", Cancel: "Annuler", Female: "Féminin", Male: "Masculin", Other: "Autre", "Search students...": "Rechercher des élèves...",
        "Admission number": "Numéro d'admission", "First name": "Prénom", "Middle name": "Deuxième prénom", "Last name": "Nom", "Date of birth": "Date de naissance", Gender: "Sexe", Nationality: "Nationalité", "National ID": "Identifiant national", "Phone number": "Téléphone", Email: "E-mail", Address: "Adresse", City: "Ville", "Photo URL": "URL de la photo", Notes: "Notes", Optional: "Facultatif", "Parent name": "Nom du parent", Class: "Classe", Enrollment: "Inscription", Link: "Lier", "ID:": "ID :",
        "Admission number is required.": "Le numéro d'admission est obligatoire.", "First name is required.": "Le prénom est obligatoire.", "Middle name is required.": "Le deuxième prénom est obligatoire.", "Last name is required.": "Le nom est obligatoire.", "Date of birth is required.": "La date de naissance est obligatoire.", "Gender is required.": "Le sexe est obligatoire.", "Nationality is required.": "La nationalité est obligatoire.", "Student phone is required.": "Le téléphone de l'élève est obligatoire.", "Address is required.": "L'adresse est obligatoire.", "City is required.": "La ville est obligatoire.", "Parent name is required.": "Le nom du parent est obligatoire.", "Parent phone is required.": "Le téléphone du parent est obligatoire.", "Please select a class.": "Veuillez sélectionner une classe.",
        Grade: "Niveau", "Edit Student": "Modifier l’élève", "Update student information.": "Mettre à jour les informations de l’élève.", "Add a new student to your school.": "Ajouter un nouvel élève à votre établissement.", "e.g. ADM-001": "ex. : ADM-001", "Additional notes...": "Notes supplémentaires...", "Updating...": "Mise à jour...", "Checking...": "Vérification...", "Update Student": "Mettre à jour l’élève", "Are you sure you want to delete this student?": "Voulez-vous vraiment supprimer cet élève ?", "A parent with this name already exists. Choose whether to link the student to an existing parent or create a new one.": "Un parent portant ce nom existe déjà. Choisissez de lier l’élève à ce parent ou d’en créer un nouveau.", Close: "Fermer", "Not enrolled": "Non inscrit", "Failed to check parent": "Impossible de vérifier le parent.", "Failed to create student": "Impossible de créer l’élève.", "Failed to link parent": "Impossible de lier le parent.", "Failed to create parent": "Impossible de créer le parent.", "Failed to update student": "Impossible de mettre à jour l’élève.", "Failed to delete student": "Impossible de supprimer l’élève.",
    },
} as const;
