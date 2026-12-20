import type { IncomingMessage, ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function getClientIdFromCookie(
  req: IncomingMessage,
): string | undefined {
  const cookie = req.headers.cookie;
  if (!cookie) {
    return undefined;
  }

  const parsedCookies = cookie
    .split(";")
    .map((element) => element.trim())
    .find((element) => element.startsWith("client_id="))
    ?.slice("client_id=".length);
  return parsedCookies === undefined
    ? undefined
    : uuidRegex.test(parsedCookies)
      ? parsedCookies
      : undefined;
}

export function getOrCreateClientId(
  req: IncomingMessage,
  res: ServerResponse,
): string {
  const clientIdFromCookie = getClientIdFromCookie(req);

  if (clientIdFromCookie !== undefined) {
    return clientIdFromCookie;
  }

  const uuid = randomUUID();

  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  res.setHeader(
    "Set-Cookie",
    `client_id=${uuid}; HttpOnly; Path=/; Max-Age=2592000; SameSite=Lax${secure}`,
  );

  return uuid;
}
