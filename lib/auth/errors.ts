import type { Dictionary } from "@/lib/i18n/dictionaries";

export function authErrorMessage(
  code: string | undefined,
  errors: Dictionary["auth"]["errors"],
): string {
  switch (code) {
    case "invalid_credentials":
      return errors.invalidCredentials;
    case "email_not_confirmed":
      return errors.emailNotConfirmed;
    case "user_already_exists":
    case "email_exists":
      return errors.userExists;
    case "weak_password":
      return errors.weakPassword;
    case "same_password":
      return errors.samePassword;
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return errors.rateLimit;
    default:
      return errors.generic;
  }
}
