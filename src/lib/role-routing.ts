export function getRoleHomeRoute(role: string | null): string {
  switch (role) {
    case "principal":
    case "deputy":
      return "/dashboard";

    case "accountant":
      return "/finance";

    case "teacher":
      return "/teacher";

    case "head_of_class":
      return "/head-of-class";

    case "head_of_department":
      return "/head-of-department";

    case "parent":
      return "/parent";

    case "student":
      return "/student";

    default:
      return "/login";
  }
}