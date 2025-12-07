export const roleRedirect = (user) => {
  switch (user.role) {
    case "admin":
      return "/admin/schedule";
    case "doctor":
      return `/doctors/${user.id}/schedule`;
    case "patient":
      return `/patients/${user.id}/schedule`;
    default:
      return "/guest";
  }
};
