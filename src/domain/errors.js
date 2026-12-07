export class DomainError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export const Errors = {
  soldOut: () => new DomainError("SOLD_OUT", "No seats left for this tier."),
  notFound: (what = "Item") => new DomainError("NOT_FOUND", `${what} was not found.`),
  validation: (message) => new DomainError("VALIDATION_ERROR", message),
  forbidden: () => new DomainError("FORBIDDEN", "You are not allowed to do this."),
  notAssigned: () => new DomainError("FORBIDDEN", "You are not assigned to this event."),
  unauthorized: () => new DomainError("UNAUTHORIZED", "Please sign in first."),
  invalidCredentials: () => new DomainError("INVALID_CREDENTIALS", "Invalid email or password."),
  invalidResetToken: () => new DomainError("INVALID_RESET_TOKEN", "This password reset link is invalid or expired."),
  expired: () => new DomainError("EXPIRED", "This booking or offer has expired."),
  alreadyCheckedIn: () => new DomainError("ALREADY_CHECKED_IN", "This ticket was already checked in."),
  alreadyInWaitlist: () => new DomainError("ALREADY_IN_WAITLIST", "You are already on this waitlist."),
  paymentFailed: () => new DomainError("PAYMENT_FAILED", "Mock payment failed. Please try again."),
  badSignature: () => new DomainError("BAD_SIGNATURE", "This QR code is not valid."),
  notSoldOut: () => new DomainError("NOT_SOLD_OUT", "This ticket tier still has seats available."),
  offerExpired: () => new DomainError("OFFER_EXPIRED", "This waitlist offer has expired."),
};