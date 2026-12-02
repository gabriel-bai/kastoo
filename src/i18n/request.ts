import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_TIMEZONE, LOCALE_COOKIE, resolveLocale } from "./config";

export default getRequestConfig(async () => {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  // Slice 1 adds the signed-in user's stored preference ahead of the cookie.
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
  return {
    locale,
    timeZone: DEFAULT_TIMEZONE,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
