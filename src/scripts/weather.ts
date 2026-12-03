/**
 * Local time and live weather for the desktop's corner, e.g.
 * "4:12 PM in Enugu · 29°C, partly cloudy".
 *
 * Weather comes from Open-Meteo (free, no API key) and refreshes every 15
 * minutes; the clock ticks every 30 seconds. If the weather request fails,
 * the line simply shows the time.
 */

const WEATHER_REFRESH_MS = 15 * 60 * 1000;
const CLOCK_REFRESH_MS = 30 * 1000;

// WMO weather interpretation codes, as used by Open-Meteo.
const CONDITIONS: Record<number, string> = {
  0: "clear sky",
  1: "mainly clear",
  2: "partly cloudy",
  3: "overcast",
  45: "foggy",
  48: "foggy",
  51: "light drizzle",
  53: "drizzle",
  55: "heavy drizzle",
  56: "freezing drizzle",
  57: "freezing drizzle",
  61: "light rain",
  63: "rain",
  65: "heavy rain",
  66: "freezing rain",
  67: "freezing rain",
  71: "light snow",
  73: "snow",
  75: "heavy snow",
  77: "snow grains",
  80: "rain showers",
  81: "rain showers",
  82: "heavy rain showers",
  85: "snow showers",
  86: "snow showers",
  95: "thunderstorms",
  96: "thunderstorms with hail",
  99: "thunderstorms with hail",
};

export function initWeather() {
  const el = document.querySelector<HTMLElement>("[data-weather]");
  if (!el) return;
  const { place = "", lat, lon, tz = "UTC" } = el.dataset;

  const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz });
  let weather = "";

  const render = () => {
    el.textContent = `${clock.format(new Date())} in ${place}${weather ? ` · ${weather}` : ""}`;
    el.hidden = false;
  };

  const refresh = async () => {
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,weather_code&timezone=${encodeURIComponent(tz)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const { current } = await res.json();
      const temp = Math.round(current.temperature_2m);
      const condition = CONDITIONS[current.weather_code];
      weather = condition ? `${temp}°C, ${condition}` : `${temp}°C`;
    } catch {
      // Offline or the service is down: keep showing the time on its own.
    }
    render();
  };

  render();
  void refresh();
  setInterval(render, CLOCK_REFRESH_MS);
  setInterval(() => void refresh(), WEATHER_REFRESH_MS);
}
