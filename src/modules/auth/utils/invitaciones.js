/** Enlace que se comparte con la persona invitada. */
export function enlaceInvitacion(token) {
  return `${window.location.origin}/registro?token=${encodeURIComponent(token)}`;
}
