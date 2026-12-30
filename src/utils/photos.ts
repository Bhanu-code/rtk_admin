// Same folders as lib/photos.ts in the website, which makes the small copies
const PHOTO = /^\/(products\/(images|lab-certificates|details-cards)|product-images|gemstone-images|banners)\/(?!.*-certificate\.jpg$)/;

/**
 * The website's small copy of a photo, from the full-size signed link the API returns.
 * Widths: 160, 320, 640, 1080, 1600. Anything else, such as a file just chosen, is returned as it is.
 */
export const smallPhoto = (url: string, width: 160 | 320 | 640 | 1080 | 1600) => {
  if (!/^https?:/.test(url)) return url;
  const { pathname } = new URL(url);
  return PHOTO.test(pathname) ? new URL(`/img/${width}${pathname}`, import.meta.env.VITE_PROXY_URL).href : url;
};
