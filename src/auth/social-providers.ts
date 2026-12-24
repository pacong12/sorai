export const SOCIAL_PROVIDERS = ["google", "apple"] as const;
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

export type SocialEnv = {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_CLIENT_SECRET?: string;
};

type Credentials = { clientId: string; clientSecret: string };

function credentials(clientId: string | undefined, clientSecret: string | undefined): Credentials | undefined {
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

/** A provider is offered only when both its client id and secret are configured. */
export function configuredProviders(env: SocialEnv): Partial<Record<SocialProvider, Credentials>> {
  const google = credentials(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
  const apple = credentials(env.APPLE_CLIENT_ID, env.APPLE_CLIENT_SECRET);
  return { ...(google ? { google } : {}), ...(apple ? { apple } : {}) };
}

export function isSocialProvider(value: string): value is SocialProvider {
  return (SOCIAL_PROVIDERS as readonly string[]).includes(value);
}
