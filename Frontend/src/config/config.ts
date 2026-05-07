const getRootDomain = (hostname: string) => {
  const parts = hostname.split('.');

  if (parts.length <= 2) {
    return hostname;
  }

  const specialTlds = ['co.id', 'sch.id', 'ac.id'];

  const lastTwo = parts.slice(-2).join('.');
  const lastThree = parts.slice(-3).join('.');

  if (specialTlds.includes(lastTwo)) {
    return lastThree;
  }

  return lastTwo;
};

const rootDomain = getRootDomain(window.location.hostname);

export const API_URL =
  import.meta.env.MODE === 'development'
    ? `${window.location.protocol}//api.${rootDomain}:3000`
    : `${window.location.protocol}//api.${rootDomain}`;