export function getApiBaseUrl() {
  if (import.meta.env.MODE === 'development') {
    return `${window.location.protocol}//${window.location.hostname}:3000`;
  }

  return `${window.location.origin}/api`;
}
