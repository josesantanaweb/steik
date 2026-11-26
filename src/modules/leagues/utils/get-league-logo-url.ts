import { ASSETS } from "@/constants";

export const getLeagueLogoUrl = (logo: string | null): string => {
  if (!logo) {
    return "";
  }

  if (logo.startsWith("/") || /^https?:\/\//.test(logo)) {
    return logo;
  }

  return `${ASSETS.IMAGES.LEAGUES}/${logo}`;
};
