const mapsBase = "https://www.google.com/maps/";

export function googleMapsSearch(location: string) {
  return mapsBase + "search/?" + new URLSearchParams({ api: "1", query: location.trim() });
}

export function googleMapsDirections(location: string) {
  return mapsBase + "dir/?" + new URLSearchParams({ api: "1", destination: location.trim() });
}

export function googleMapsCoordinates(latitude: number, longitude: number) {
  return googleMapsSearch(`${latitude.toFixed(5)},${longitude.toFixed(5)}`);
}

export function googleMapsPin(value: string) {
  const input = value.trim();
  if (!input || input.length > 500 || /\s/u.test(input)) return null;
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;

    const isShortLink = url.hostname === "maps.app.goo.gl" && /^\/[A-Za-z0-9_-]+\/?$/u.test(url.pathname);
    const isMapsLink = ["google.com", "www.google.com", "maps.google.com"].includes(url.hostname)
      && (/^\/maps(?:\/|$)/u.test(url.pathname) || (url.hostname === "maps.google.com" && url.pathname === "/" && url.searchParams.has("q")));

    return isShortLink || isMapsLink ? url.href : null;
  } catch {
    return null;
  }
}
