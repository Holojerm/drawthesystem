/**
 * The voice bridge and the workbench API hold the candidate's words and feed them
 * to a coding agent, so only this machine, and only their own pages, may call them.
 * A browser lets any website send requests to localhost: the Origin and
 * Sec-Fetch-Site checks refuse those, and the Host check refuses a foreign
 * hostname that has been pointed at 127.0.0.1.
 */
const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

export function isLocalRequest({ host, origin, secFetchSite, remoteAddress }) {
  if (remoteAddress && !LOOPBACK.has(remoteAddress)) return false;
  if (!isLoopbackHost(host)) return false;
  if (origin && origin !== `http://${host}` && origin !== `https://${host}`) return false;
  return !secFetchSite || secFetchSite === "same-origin" || secFetchSite === "none";
}

function isLoopbackHost(host) {
  if (!host || !URL.canParse(`http://${host}`)) return false;
  const { hostname } = new URL(`http://${host}`);
  return hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1" || hostname === "[::1]";
}
