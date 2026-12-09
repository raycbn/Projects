/**
 * Cuentas automáticas de Google Play: el informe previo al lanzamiento instala cada versión
 * subida en dispositivos de Test Lab y entra con «Iniciar sesión con Google» usando cuentas
 * `@cloudtestlabaccounts.com` y Gmail del tipo `nombreapellido.12345@gmail.com`.
 * No son probadores (Play no las cuenta) y no deben gastar el premio de la beta, contar como
 * altas en el embudo ni recibir emails.
 */
const TEST_LAB_GMAIL = /^[a-z]+\.\d{5}@gmail\.com$/

export function isAutomatedTestAccount(email: string | null | undefined): boolean {
  const e = String(email ?? '').trim().toLowerCase()
  if (!e) return false
  return e.endsWith('@cloudtestlabaccounts.com') || TEST_LAB_GMAIL.test(e)
}
