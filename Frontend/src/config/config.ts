// export const API_URL = window.location.protocol + '//' + window.location.hostname + `:3000`;
// export const API_URL = window.location.protocol + '//' + `api.selanga.com`;
//
export const API_URL =
  import.meta.env.VITE_API_URL || window.location.protocol + '//' + 'api.selanga.com';
