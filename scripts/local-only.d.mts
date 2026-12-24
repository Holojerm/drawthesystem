export function isLocalRequest(request: {
  host?: string;
  origin?: string;
  secFetchSite?: string;
  remoteAddress?: string;
}): boolean;
