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
    resendIn: "Try again in {s}s",
    lightMode: "Light mode",
    darkMode: "Dark mode",
  },
  home: {
    login: "Log in",
    signup: "Sign up",
    openApp: "Open app",
    badge: "Hyperlocal marketplace",
    title: "Your para's shops, delivered to your door",
    subtitle:
      "Discover shops near you on the map, see which ones deliver to your location, and order in a few taps.",
    ctaExplore: "Find nearby shops",
    ctaShop: "Open your shop",
    howTitle: "How it works",
    steps: [
      {
        title: "Pick your location",
        body: "Use GPS or drop a pin. The map shows shops around you.",
      },
      {
        title: "Choose a shop",
        body: "You only see shops whose delivery range covers your address.",
      },
      {
        title: "Order and relax",
        body: "Pay cash on delivery and track your order live.",
      },
    ],
    shopsTitle: "Own a shop?",
    shopsBody:
      "Put your shop online in minutes. List your products, set how far you deliver, and receive orders instantly.",
    shopsCta: "Create a shop account",
    footer: "Built for neighborhood shops.",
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
    strength: {
      label: "Password strength",
      levels: ["Too weak", "Weak", "Fair", "Good", "Strong"],
      rules: {
        length: "At least 8 characters",
        lower: "A lowercase letter",
        upper: "An uppercase letter",
        number: "A number",
        symbol: "A symbol (e.g. @ # !)",
        notCommon: "Avoid common words and your own name or email",
      },
    },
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
      tryAgain: "Send again",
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
      disposableEmail:
        "Temporary or disposable email addresses aren't allowed. Please use your real email.",
      captchaFailed: "Verification failed. Please try the check again.",
      tooManyAttempts: "Too many failed attempts. Try again in a moment.",
      passwordTooWeak: "Please choose a stronger password.",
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
    resendIn: "{s} সেকেন্ড পরে আবার চেষ্টা করুন",
    lightMode: "লাইট মোড",
    darkMode: "ডার্ক মোড",
  },
  home: {
    login: "লগইন",
    signup: "সাইন আপ",
    openApp: "অ্যাপ খুলুন",
    badge: "হাইপারলোকাল মার্কেটপ্লেস",
    title: "আপনার পাড়ার দোকান, পৌঁছে যাবে আপনার দরজায়",
    subtitle:
      "ম্যাপে কাছের দোকান খুঁজুন, দেখুন কোন দোকান আপনার এলাকায় ডেলিভারি দেয়, আর কয়েক ট্যাপেই অর্ডার করুন।",
    ctaExplore: "কাছের দোকান খুঁজুন",
    ctaShop: "আপনার দোকান খুলুন",
    howTitle: "কীভাবে কাজ করে",
    steps: [
      {
        title: "লোকেশন বেছে নিন",
        body: "GPS ব্যবহার করুন বা ম্যাপে পিন দিন। আপনার আশেপাশের দোকান ম্যাপে দেখা যাবে।",
      },
      {
        title: "দোকান বেছে নিন",
        body: "শুধু সেই দোকানগুলোই দেখবেন, যাদের ডেলিভারি রেঞ্জ আপনার ঠিকানা ছুঁয়েছে।",
      },
      {
        title: "অর্ডার করে নিশ্চিন্ত থাকুন",
        body: "ক্যাশ অন ডেলিভারিতে দাম দিন আর অর্ডারের অবস্থা লাইভ দেখুন।",
      },
    ],
    shopsTitle: "আপনার কি দোকান আছে?",
    shopsBody:
      "কয়েক মিনিটেই দোকান অনলাইনে তুলুন। পণ্য যোগ করুন, কতদূর ডেলিভারি দেবেন ঠিক করুন, আর সঙ্গে সঙ্গে অর্ডার পান।",
    shopsCta: "দোকানদার অ্যাকাউন্ট খুলুন",
    footer: "পাড়ার দোকানদারদের জন্য তৈরি।",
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
    strength: {
      label: "পাসওয়ার্ডের শক্তি",
      levels: ["খুব দুর্বল", "দুর্বল", "মোটামুটি", "ভালো", "শক্তিশালী"],
      rules: {
        length: "কমপক্ষে ৮ অক্ষর",
        lower: "একটি ছোট হাতের ইংরেজি অক্ষর (a-z)",
        upper: "একটি বড় হাতের ইংরেজি অক্ষর (A-Z)",
        number: "একটি সংখ্যা",
        symbol: "একটি চিহ্ন (যেমন @ # !)",
        notCommon: "সাধারণ শব্দ এবং নিজের নাম বা ইমেইল এড়িয়ে চলুন",
      },
    },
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
      tryAgain: "আবার পাঠান",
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
      disposableEmail:
        "সাময়িক বা ডিসপোজেবল ইমেইল ব্যবহার করা যাবে না। আপনার আসল ইমেইল দিন।",
      captchaFailed: "যাচাই ব্যর্থ হয়েছে। আবার চেষ্টা করুন।",
      tooManyAttempts:
        "অনেকবার ভুল চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
      passwordTooWeak: "আরও শক্তিশালী পাসওয়ার্ড দিন।",
    },
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, bn };
