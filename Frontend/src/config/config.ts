export const API_URL =
  import.meta.env.MODE === 'development'
    ? `${window.location.protocol}//api.${window.location.hostname}:3000`
    : `${window.location.protocol}//api.${window.location.hostname}`;