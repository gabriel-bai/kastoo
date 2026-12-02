"use client";

import { organizationClient, twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ac, orgRoles } from "./permissions";

export const authClient = createAuthClient({
  plugins: [
    organizationClient({ ac, roles: orgRoles }),
    twoFactorClient({
      onTwoFactorRedirect() {
        // Outside React: a full navigation is intended so the server sees the new 2FA cookie.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/two-factor";
      },
    }),
  ],
});
