export function getWorkspacePath(role) {
  switch (role) {
    case "ADMIN":
    case "admin":
      return "/admin";

    case "EMPLOYER":
    case "employer":
      return "/employer";

    case "DEVELOPER":
    case "candidate":
      return "/applications";

    default:
      return "/";
  }
}
