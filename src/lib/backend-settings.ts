/** Public configuration only. Never put a secret/service key here. */
export const INDEPENDENT_BACKEND = {
  origin: "https://fqgohrfbqqjtbkublkss.supabase.co",
  key: "sb_publishable_f9lOg2KF7MKlDWyqtIhtnQ_EZxiR6F6",
};

export function usesIndependentBackend(hostname: string) {
  const host = hostname.toLowerCase();
  return host === "sungroup.biz" || host.endsWith(".sungroup.biz") || host === "www.sungroup.biz" || host === "workers.dev" || host.endsWith(".workers.dev");
}