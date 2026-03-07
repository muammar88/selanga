export function getApiBaseUrl() {
  const protocol = window.location.protocol;
  const host = window.location.hostname;

  return `${protocol}//api.${host}`;
}
