import { isLocalRequest } from "../../../scripts/local-only.mjs";

export default defineEventHandler((event) => {
  if (!event.path.startsWith("/api/")) return;
  const allowed = isLocalRequest({
    host: getHeader(event, "host"),
    origin: getHeader(event, "origin"),
    secFetchSite: getHeader(event, "sec-fetch-site"),
    remoteAddress: event.node.req.socket?.remoteAddress,
  });
  if (!allowed) throw createError({ statusCode: 403, statusMessage: "Only this machine can use the workbench API" });
});
