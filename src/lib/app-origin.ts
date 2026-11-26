const LOCAL_APP_ORIGIN = "http://localhost:5173";

export type AppOriginEnvironment = {
  NEXT_PUBLIC_APP_URL?: string;
  NODE_ENV?: string;
};

export type AppOriginHeaders = {
  origin?: string | null;
  forwardedHost?: string | null;
  host?: string | null;
};

function hasInvalidHeaderCharacter(value: string): boolean {
  return (
    value.includes(",") ||
    Array.from(value).some((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return codePoint <= 31 || codePoint === 127;
    })
  );
}

export function configuredAppOrigin(value: string | undefined): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    const isOriginOnly =
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.username === "" &&
      url.password === "" &&
      url.pathname === "/" &&
      url.search === "" &&
      url.hash === "";
    return isOriginOnly ? url.origin : null;
  } catch {
    return null;
  }
}

function requestOrigin(value: string | null | undefined): URL | null {
  if (!value || value !== value.trim() || hasInvalidHeaderCharacter(value)) {
    return null;
  }

  try {
    const url = new URL(value);
    const isOriginOnly =
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.username === "" &&
      url.password === "" &&
      url.pathname === "/" &&
      url.search === "" &&
      url.hash === "";
    return isOriginOnly ? url : null;
  } catch {
    return null;
  }
}

function normalizedAuthority(
  value: string | null | undefined,
  protocol: string,
): string | null {
  if (
    !value ||
    value !== value.trim() ||
    hasInvalidHeaderCharacter(value) ||
    /[\s@/?#\\]/.test(value)
  ) {
    return null;
  }

  try {
    const url = new URL(`${protocol}//${value}`);
    const isAuthorityOnly =
      url.username === "" &&
      url.password === "" &&
      url.pathname === "/" &&
      url.search === "" &&
      url.hash === "";
    return isAuthorityOnly ? url.host : null;
  } catch {
    return null;
  }
}

export function resolveAppOrigin(
  headers: AppOriginHeaders,
  environment: AppOriginEnvironment = process.env,
): string | null {
  const configured = configuredAppOrigin(environment.NEXT_PUBLIC_APP_URL);
  if (configured) return configured;

  const origin = requestOrigin(headers.origin);
  const authority = headers.forwardedHost ?? headers.host;
  if (origin && normalizedAuthority(authority, origin.protocol) === origin.host) {
    return origin.origin;
  }

  return environment.NODE_ENV === "development" ? LOCAL_APP_ORIGIN : null;
}
