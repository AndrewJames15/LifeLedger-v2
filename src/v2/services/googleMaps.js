const shortLink = /^https:\/\/(?:maps\.app\.goo\.gl\/|goo\.gl\/maps\/)[a-z0-9_-]+\/?(?:[?#].*)?$/i;
const longLink = /^https:\/\/(?:(?:www\.|maps\.)?google\.com(?:\.ph)?\/maps(?:[/?#]|$)|maps\.google\.com(?:\.ph)?\/\?[^#])/i;
const pathTraversal = /\/(?:\.|%2e){1,2}(?:\/|$)/i;

export function googleMapsUrl(value) {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (!url || url.length > 2048 || /[\s\\\u0000-\u001f\u007f]/u.test(url)) return null;
  if (pathTraversal.test(url.split(/[?#]/, 1)[0])) return null;
  return shortLink.test(url) || longLink.test(url) ? url : null;
}

export function coordinatesMapsUrl(latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(latitude + ',' + longitude);
}
