/*
 * What the client sends: the forms' text turns into the codes, ISO days and plain data of @neon/case,
 * here and nowhere else. A missing part throws: an incomplete application must never look like a sent one.
 */
import { codeFrom, COUNTRIES, createApplication, dayFromTyped, faceFrames, FUNDS, GENDERS, readSpecimenProof, type Application } from "@neon/case"
import { newApplicationId } from "@/ids"
import type { Kyc } from "@/kyc/state"

export function toApplication(kyc: Kyc, email: string, confirmedAt: string): Application {
  const { document, faceConsentAt, faceCheckedAt, personal: p, background: b, address: a } = kyc
  if (!email || !document || !faceConsentAt || !faceCheckedAt || !p || !b || !a?.proof) {
    throw new Error("An incomplete verification cannot be sent")
  }
  const now = new Date().toISOString()
  return createApplication(
    {
      id: newApplicationId(),
      email,
      confirmedAt,
      document,
      // The face check asks for the four moves; the prototype keeps a frame of each.
      face: { consentAt: faceConsentAt, checkedAt: faceCheckedAt, image: "specimen", frames: faceFrames("specimen") },
      personal: {
        firstName: p.firstName.trim(),
        middleName: p.middleName.trim(),
        lastName: p.lastName.trim(),
        gender: codeFrom(GENDERS, p.gender),
        dateOfBirth: dayFromTyped(p.dateOfBirth),
      },
      background: {
        residence: codeFrom(COUNTRIES, b.residence),
        citizenship: codeFrom(COUNTRIES, b.citizenship),
        taxCountry: codeFrom(COUNTRIES, b.taxCountry),
        taxId: b.taxId.trim(),
        funds: codeFrom(FUNDS, b.funds),
        pep: b.pep,
      },
      address: {
        line1: a.line1.trim(),
        line2: a.line2.trim(),
        city: a.city.trim(),
        region: a.region.trim(),
        postcode: a.postcode.trim(),
        country: codeFrom(COUNTRIES, a.country),
        proof: { name: a.proof.name, mediaType: a.proof.type, bytes: a.proof.size, read: readSpecimenProof(now) },
      },
    },
    now
  )
}
