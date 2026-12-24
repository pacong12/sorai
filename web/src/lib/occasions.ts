import { isOccasion, OCCASIONS, type Occasion, type PageKind } from "@domain/occasions"

/** Invitations and greeting cards are separate products, so lists of occasions are always one or the other. */
export const occasionsOf = (kind: PageKind): Occasion[] => Object.keys(OCCASIONS).filter(isOccasion).filter((occasion) => OCCASIONS[occasion].kind === kind)
