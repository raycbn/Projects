/**
 * S12 · Prueba inversa: 14 días de Premium al crear la cuenta (lo concede el Worker
 * solo con `REVERSE_TRIAL_ENABLED="true"`). Aquí solo se presenta en la web.
 */

/** Días que quedan (redondeando hacia arriba); 0 si ya acabó o la fecha no vale. */
export function reverseTrialDaysLeft(until: string | null | undefined, nowMs = Date.now()): number {
  if (!until) return 0
  const end = Date.parse(until)
  if (!Number.isFinite(end) || end <= nowMs) return 0
  return Math.ceil((end - nowMs) / 86_400_000)
}

/**
 * Premium «propio» (pagado, regalo, Play…): la prueba inversa no cuenta, así que quien
 * la está disfrutando puede contratar ya sin esperar a que acabe.
 */
export function ownsPaidPremium(isPremium: boolean, trialUntil: string | null | undefined, nowMs = Date.now()): boolean {
  return isPremium && reverseTrialDaysLeft(trialUntil, nowMs) === 0
}
