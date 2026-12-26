// 1. Grab references to HTML elements
const form = document.getElementById("weather-form");
const cityInput = document.getElementById("city-input");
const statusMessage = document.getElementById("status-message");
const currentSection = document.getElementById("current-weather");
const forecastSection = document.getElementById("forecast-section");
const forecastGrid = document.getElementById("forecast-grid");

// Populate footer dates
document.getElementById("current-year").textContent = new Date().getFullYear();
document.getElementById("last-modified").textContent = document.lastModified;

// 2. Translate Open-Meteo numeric weather codes into readable labels and icons
function getWeatherInfo(code) {
  if (code === 0) return { label: "Clear sky", icon: "☀️" };
  if (code <= 3) return { label: "Partly cloudy", icon: "⛅" };
  if (code === 45 || code === 48) return { label: "Foggy", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { label: "Snow", icon: "❄️" };
  if (code >= 80 && code <= 82) return { label: "Rain showers", icon: "🌦️" };
  if (code >= 95) return { label: "Thunderstorm", icon: "⛈️" };
  return { label: "Cloudy", icon: "☁️" };
}

// 3. Step A: Turn a city name into latitude and longitude
async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Could not reach the location service.");
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error(`No city found matching "${city}".`);
  }

  return data.results[0];
}

// 4. Step B: Fetch current conditions and 5-day daily forecast
async function getWeatherData(latitude, longitude) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto&forecast_days=5`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not fetch weather data.");
  }

  return response.json();
}

// 5. Render current weather into the top card
function displayCurrentWeather(location, current) {
  const weather = getWeatherInfo(current.weather_code);

  document.getElementById("city-name").textContent = `${location.name}, ${location.country}`;
  document.getElementById("weather-icon").textContent = weather.icon;
  document.getElementById("temperature").textContent = `${Math.round(current.temperature_2m)}°C`;
  document.getElementById("description").textContent = weather.label;
  document.getElementById("humidity").textContent = `${current.relative_humidity_2m}%`;
  document.getElementById("wind-speed").textContent = `${Math.round(current.wind_speed_10m)} km/h`;

  currentSection.classList.remove("hidden");
}

// 6. Render 5-day forecast cards dynamically
function displayForecast(daily) {
  forecastGrid.innerHTML = ""; // Clear previous search results

  for (let i = 0; i < daily.time.length; i++) {
    const date = new Date(`${daily.time[i]}T00:00:00`);
    const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
    const weather = getWeatherInfo(daily.weather_code[i]);
    const high = Math.round(daily.temperature_2m_max[i]);
    const low = Math.round(daily.temperature_2m_min[i]);

    const card = document.createElement("article");
    card.className = "forecast-card";
    card.innerHTML = `
      <p class="forecast-day">${dayName}</p>
      <p class="forecast-icon" aria-hidden="true">${weather.icon}</p>
      <p class="forecast-temps"><strong>${high}°</strong> / ${low}°</p>
    `;

    forecastGrid.appendChild(card);
  }

  forecastSection.classList.remove("hidden");
}

// 7. Coordinate the full flow with error handling
async function loadWeather(city) {
  statusMessage.textContent = "Loading weather...";

  try {
    const location = await getCoordinates(city);
    const weatherData = await getWeatherData(location.latitude, location.longitude);

    displayCurrentWeather(location, weatherData.current);
    displayForecast(weatherData.daily);
    statusMessage.textContent = "";
  } catch (error) {
    currentSection.classList.add("hidden");
    forecastSection.classList.add("hidden");
    statusMessage.textContent = error.message;
  }
}

// 8. Listen for form submission
form.addEventListener("submit", (event) => {
  event.preventDefault(); // Stops the browser from reloading the page
  const city = cityInput.value.trim();
  if (city) {
    loadWeather(city);
  }
});

// Load a default city on startup so the page isn't blank
loadWeather("Lagos");