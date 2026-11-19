export type PasswordChecks = {
  length: boolean;
  lower: boolean;
  upper: boolean;
  number: boolean;
  symbol: boolean;
  notCommon: boolean;
};

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4;
  checks: PasswordChecks;
  ok: boolean;
};

const COMMON = [
  "password",
  "123456",
  "qwerty",
  "abc123",
  "iloveyou",
  "admin",
  "welcome",
  "letmein",
  "111111",
  "000000",
  "bangladesh",
  "dhaka",
  "kacherdokan",
  "pardokan",
];

export function checkPassword(
  password: string,
  personal: string[] = [],
): PasswordStrength {
  const lower = /[a-z]/.test(password);
  const upper = /[A-Z]/.test(password);
  const number = /\d/.test(password);
  const symbol = /[^A-Za-z0-9]/.test(password);
  const length = password.length >= 8;

  const lc = password.toLowerCase();
  const hasCommon = COMMON.some((c) => lc.includes(c));
  const hasPersonal = personal.some(
    (p) => p.trim().length >= 3 && lc.includes(p.trim().toLowerCase()),
  );
  const notCommon = password.length === 0 || !(hasCommon || hasPersonal);

  const variety = [lower, upper, number, symbol].filter(Boolean).length;

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (variety >= 3) score++;
  if (variety === 4 && password.length >= 10) score++;
  if (!notCommon) score = Math.min(score, 1);
  if (password.length < 8) score = 0;

  return {
    score: score as PasswordStrength["score"],
    checks: { length, lower, upper, number, symbol, notCommon },
    ok: length && lower && upper && number && symbol && notCommon,
  };
}
