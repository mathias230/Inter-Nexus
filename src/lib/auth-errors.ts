export function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (m.includes('email not confirmed')) {
    return 'Debes confirmar tu correo electrónico antes de iniciar sesión (revisa tu bandeja de entrada).';
  }
  if (m.includes('user already registered') || m.includes('already been registered')) {
    return 'Este correo ya está registrado. Intenta iniciar sesión.';
  }
  if (m.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (m.includes('rate limit') || m.includes('too many requests')) {
    return 'Demasiados intentos seguidos. Espera un momento e inténtalo de nuevo.';
  }
  if (m.includes('unable to validate email address') || m.includes('invalid email')) {
    return 'El formato del correo electrónico no es válido.';
  }
  return message;
}
