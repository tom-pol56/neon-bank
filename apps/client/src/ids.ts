/*
 * Ids made by the phone. Not `crypto.randomUUID`: it is missing over plain http, where the app is tried on a phone in
 * the local network.
 */
const random = () => crypto.getRandomValues(new Uint32Array(1))[0]!.toString(16).padStart(8, "0").toUpperCase()

export const newApplicationId = () => `NB-${random()}`
/** One per payment, kept through Try Again: the bank takes the same id only once. */
export const newPaymentId = () => `T-${random()}`
