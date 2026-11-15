import type { Locale } from "./config";

const en = {
  common: {
    appName: "Parar-Dokan",
    toggleTheme: "Toggle dark mode",
    showPassword: "Show password",
    hidePassword: "Hide password",
    or: "or",
    loading: "Please wait...",
    backToLogin: "Back to login",
    continue: "Continue",
  },
  brand: {
    tagline: "Your neighborhood shops, now online.",
    description:
      "Shop from your own para and get it delivered to your doorstep.",
    points: [
      "See nearby shops on the map",
      "Every shop sets its own delivery range",
      "Order with cash on delivery",
    ],
  },
  auth: {
    email: "Email",
    emailPlaceholder: "you@example.com",
    password: "Password",
    passwordHint: "At least 8 characters",
    fullName: "Full name",
    continueWithGoogle: "Continue with Google",
    login: {
      title: "Welcome back",
      subtitle: "Log in to your account",
      submit: "Log in",
      forgot: "Forgot password?",
      noAccount: "Don't have an account?",
      signupLink: "Sign up",
    },
    signup: {
      title: "Create your account",
      subtitle: "Join your neighborhood marketplace",
      iAmCustomer: "I'm a customer",
      iAmShopkeeper: "I'm a shopkeeper",
      submit: "Sign up",
      haveAccount: "Already have an account?",
      loginLink: "Log in",
      checkEmailTitle: "Check your email",
      checkEmailBody:
        "We sent a confirmation link to {email}. Click it to activate your account, then log in.",
    },
    forgot: {
      title: "Forgot password?",
      subtitle: "Enter your email and we'll send you a reset link",
      submit: "Send reset link",
      sentTitle: "Check your email",
      sentBody:
        "If an account exists for {email}, a password reset link is on its way. Open it in this same browser.",
    },
    reset: {
      title: "Set a new password",
      subtitle: "Choose a strong password you haven't used before",
      newPassword: "New password",
      confirmPassword: "Confirm new password",
      submit: "Update password",
      checking: "Verifying your link...",
      expiredTitle: "Link expired or invalid",
      expiredBody:
        "This reset link can't be used anymore. Please request a new one.",
      requestNew: "Request a new link",
      successTitle: "Password updated",
      successBody: "Your password has been changed successfully.",
    },
    errors: {
      invalidCredentials: "Incorrect email or password.",
      emailNotConfirmed: "Please confirm your email first. Check your inbox.",
      userExists: "An account with this email already exists.",
      weakPassword: "That password is too weak. Use at least 8 characters.",
      samePassword: "New password must be different from your old one.",
      passwordMismatch: "Passwords don't match.",
      oauth: "Google sign-in failed. Please try again.",
      rateLimit: "Too many attempts. Please wait a bit and try again.",
      generic: "Something went wrong. Please try again.",
    },
  },
};

export type Dictionary = typeof en;

const bn: Dictionary = {
  common: {
    appName: "পাড়ার দোকান",
    toggleTheme: "ডার্ক মোড পরিবর্তন করুন",
    showPassword: "পাসওয়ার্ড দেখুন",
    hidePassword: "পাসওয়ার্ড লুকান",
    or: "অথবা",
    loading: "অপেক্ষা করুন...",
    backToLogin: "লগইনে ফিরে যান",
    continue: "চালিয়ে যান",
  },
  brand: {
    tagline: "আপনার পাড়ার দোকান, এখন অনলাইনে।",
    description:
      "নিজের পাড়ার দোকান থেকে সহজে কেনাকাটা করুন, ঘরে বসেই ডেলিভারি পান।",
    points: [
      "ম্যাপে কাছের দোকান দেখুন",
      "প্রতিটি দোকান নিজের ডেলিভারি রেঞ্জ ঠিক করে",
      "ক্যাশ অন ডেলিভারিতে অর্ডার করুন",
    ],
  },
  auth: {
    email: "ইমেইল",
    emailPlaceholder: "you@example.com",
    password: "পাসওয়ার্ড",
    passwordHint: "কমপক্ষে ৮ অক্ষর",
    fullName: "পুরো নাম",
    continueWithGoogle: "Google দিয়ে চালিয়ে যান",
    login: {
      title: "আবার স্বাগতম",
      subtitle: "আপনার অ্যাকাউন্টে লগইন করুন",
      submit: "লগইন",
      forgot: "পাসওয়ার্ড ভুলে গেছেন?",
      noAccount: "অ্যাকাউন্ট নেই?",
      signupLink: "সাইন আপ করুন",
    },
    signup: {
      title: "নতুন অ্যাকাউন্ট খুলুন",
      subtitle: "আপনার পাড়ার মার্কেটপ্লেসে যোগ দিন",
      iAmCustomer: "আমি কাস্টমার",
      iAmShopkeeper: "আমি দোকানদার",
      submit: "সাইন আপ",
      haveAccount: "আগে থেকেই অ্যাকাউন্ট আছে?",
      loginLink: "লগইন করুন",
      checkEmailTitle: "ইমেইল চেক করুন",
      checkEmailBody:
        "{email} ঠিকানায় একটি কনফার্মেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে অ্যাকাউন্ট চালু করুন, তারপর লগইন করুন।",
    },
    forgot: {
      title: "পাসওয়ার্ড ভুলে গেছেন?",
      subtitle: "আপনার ইমেইল দিন, আমরা রিসেট লিংক পাঠিয়ে দেব",
      submit: "রিসেট লিংক পাঠান",
      sentTitle: "ইমেইল চেক করুন",
      sentBody:
        "{email} ঠিকানায় অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। লিংকটি এই একই ব্রাউজারে খুলুন।",
    },
    reset: {
      title: "নতুন পাসওয়ার্ড দিন",
      subtitle: "আগে ব্যবহার করেননি এমন একটি শক্তিশালী পাসওয়ার্ড বেছে নিন",
      newPassword: "নতুন পাসওয়ার্ড",
      confirmPassword: "নতুন পাসওয়ার্ড আবার লিখুন",
      submit: "পাসওয়ার্ড আপডেট করুন",
      checking: "লিংক যাচাই করা হচ্ছে...",
      expiredTitle: "লিংকের মেয়াদ শেষ বা লিংকটি সঠিক নয়",
      expiredBody:
        "এই রিসেট লিংকটি আর ব্যবহার করা যাবে না। অনুগ্রহ করে নতুন লিংক চেয়ে নিন।",
      requestNew: "নতুন লিংক চান",
      successTitle: "পাসওয়ার্ড আপডেট হয়েছে",
      successBody: "আপনার পাসওয়ার্ড সফলভাবে বদলানো হয়েছে।",
    },
    errors: {
      invalidCredentials: "ইমেইল বা পাসওয়ার্ড ভুল।",
      emailNotConfirmed: "আগে ইমেইল কনফার্ম করুন। ইনবক্স চেক করুন।",
      userExists: "এই ইমেইলে আগেই অ্যাকাউন্ট আছে।",
      weakPassword: "পাসওয়ার্ডটি দুর্বল। কমপক্ষে ৮ অক্ষর দিন।",
      samePassword: "নতুন পাসওয়ার্ড আগেরটার থেকে আলাদা হতে হবে।",
      passwordMismatch: "দুটো পাসওয়ার্ড মেলেনি।",
      oauth: "Google দিয়ে লগইন করা যায়নি। আবার চেষ্টা করুন।",
      rateLimit: "অনেকবার চেষ্টা হয়েছে। একটু অপেক্ষা করে আবার চেষ্টা করুন।",
      generic: "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
    },
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, bn };
