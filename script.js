
// WEEK 4: SAVED CITIES + LOCAL STORAGE

const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const errorMessage = document.getElementById("errorMessage");
const loadingMessage = document.getElementById("loadingMessage");

const cityName = document.getElementById("cityName");
const temperature = document.getElementById("temperature");
const weatherCondition = document.getElementById("weatherCondition");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");

const forecastContainer = document.getElementById("forecastContainer");
const unitToggle = document.getElementById("unitToggle");
const saveCityButton = document.getElementById("saveCityButton");
const savedCitiesContainer = document.getElementById("savedCitiesContainer");
const favouritesEmpty = document.getElementById("favouritesEmpty");

const STORAGE_KEYS = {
  cities: "weatherDashboardSavedCities",
  lastCity: "weatherDashboardLastCity",
  unit: "weatherDashboardUnit"
};

let weatherData = null;
let currentCityInfo = null;
let savedCities = loadSavedCities();
let unit = localStorage.getItem(STORAGE_KEYS.unit) === "F" ? "F" : "C";

// 1. LOAD SAVED CITIES SAFELY

function loadSavedCities() {
  try {
    const storedCities = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.cities) || "[]"
    );

    if (!Array.isArray(storedCities)) return [];

    return storedCities.filter(city =>
      city &&
      typeof city.name === "string" &&
      Number.isFinite(Number(city.latitude)) &&
      Number.isFinite(Number(city.longitude))
    );
  } catch (error) {
    console.warn("Saved cities could not be read:", error);
    return [];
  }
}

// 2. SAVE APP PREFERENCES

function savePreferences() {
  localStorage.setItem(STORAGE_KEYS.cities, JSON.stringify(savedCities));
  localStorage.setItem(STORAGE_KEYS.unit, unit);
}

function saveLastCity(cityInfo) {
  localStorage.setItem(STORAGE_KEYS.lastCity, JSON.stringify({
    name: cityInfo.name,
    latitude: cityInfo.latitude,
    longitude: cityInfo.longitude
  }));
}

// 3. TEMPERATURE + WEATHER DESCRIPTIONS

function convertTemp(celsius) {
  const value = unit === "F" ? (celsius * 9 / 5) + 32 : celsius;
  return Math.round(value);
}

function getWeatherDescription(code) {
  const descriptions = {
    0: "Clear Sky", 1: "Mainly Clear", 2: "Partly Cloudy", 3: "Cloudy",
    45: "Fog", 48: "Depositing Rime Fog",
    51: "Light Drizzle", 53: "Moderate Drizzle", 55: "Dense Drizzle",
    56: "Light Freezing Drizzle", 57: "Dense Freezing Drizzle",
    61: "Slight Rain", 63: "Moderate Rain", 65: "Heavy Rain",
    66: "Light Freezing Rain", 67: "Heavy Freezing Rain",
    71: "Slight Snow", 73: "Moderate Snow", 75: "Heavy Snow", 77: "Snow Grains",
    80: "Slight Rain Showers", 81: "Moderate Rain Showers", 82: "Violent Rain Showers",
    85: "Slight Snow Showers", 86: "Heavy Snow Showers",
    95: "Thunderstorm", 96: "Thunderstorm with Slight Hail",
    99: "Thunderstorm with Heavy Hail"
  };
  return descriptions[code] || "Unknown Weather";
}

function getWeatherIcon(condition) {
  const icons = {
    "Clear Sky": "☀️", "Mainly Clear": "🌤️", "Partly Cloudy": "⛅", "Cloudy": "☁️",
    "Fog": "🌫️", "Depositing Rime Fog": "🌫️",
    "Light Drizzle": "🌦️", "Moderate Drizzle": "🌦️", "Dense Drizzle": "🌧️",
    "Light Freezing Drizzle": "🌧️", "Dense Freezing Drizzle": "🌧️",
    "Slight Rain": "🌦️", "Moderate Rain": "🌧️", "Heavy Rain": "🌧️",
    "Light Freezing Rain": "🌧️", "Heavy Freezing Rain": "🌧️",
    "Slight Snow": "🌨️", "Moderate Snow": "❄️", "Heavy Snow": "❄️", "Snow Grains": "❄️",
    "Slight Rain Showers": "🌦️", "Moderate Rain Showers": "🌧️",
    "Violent Rain Showers": "⛈️", "Slight Snow Showers": "🌨️", "Heavy Snow Showers": "❄️",
    "Thunderstorm": "⛈️", "Thunderstorm with Slight Hail": "⛈️",
    "Thunderstorm with Heavy Hail": "⛈️"
  };
  return icons[condition] || "🌡️";
}

// 4. API FUNCTIONS

async function getCoordinates(city) {
  const url = `${GEOCODING_API}?name=${encodeURIComponent(city)}&count=1`;
  const response = await fetch(url);

  if (!response.ok) throw new Error("Unable to search for this city.");

  const data = await response.json();
  console.log("Geocoding API JSON:", data);

  if (!data.results || data.results.length === 0) return null;
  return data.results[0];
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto"
  });

  const response = await fetch(`${WEATHER_API}?${params}`);
  if (!response.ok) throw new Error("Unable to retrieve weather data.");

  const data = await response.json();
  console.log("Weather API JSON:", data);
  return data;
}

// 5. CONVERT API RESPONSE TO APP DATA

function formatWeatherData(cityInfo, apiData) {
  const current = apiData.current;
  const daily = apiData.daily;

  const forecast = daily.time.map((date, index) => ({
    day: new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
      weekday: "long"
    }),
    date,
    maxTemp: daily.temperature_2m_max[index],
    minTemp: daily.temperature_2m_min[index],
    condition: getWeatherDescription(daily.weather_code[index])
  }));

  return {
    city: cityInfo.name,
    temperature: current.temperature_2m,
    condition: getWeatherDescription(current.weather_code),
    humidity: current.relative_humidity_2m,
    wind: current.wind_speed_10m,
    forecast
  };
}

// 6. RENDER WEATHER

function renderCurrentWeather(data) {
  cityName.textContent = data.city;
  temperature.textContent = `${convertTemp(data.temperature)}°${unit}`;
  weatherCondition.textContent = `${getWeatherIcon(data.condition)} ${data.condition}`;
  humidity.textContent = `${data.humidity}%`;
  windSpeed.textContent = `${data.wind} km/h`;
  updateSaveButton();
}

function renderForecast(days) {
  forecastContainer.innerHTML = "";

  days.forEach(day => {
    const card = document.createElement("article");
    card.className = "card";

    const title = document.createElement("h4");
    title.className = "card-title";
    title.textContent = day.day;

    const icon = document.createElement("div");
    icon.className = "card-icon";
    icon.textContent = getWeatherIcon(day.condition);
    icon.setAttribute("aria-hidden", "true");

    const condition = document.createElement("p");
    condition.className = "card-text";
    condition.textContent = day.condition;

    const high = document.createElement("p");
    high.className = "card-temp";
    high.textContent = `High: ${convertTemp(day.maxTemp)}°${unit}`;

    const low = document.createElement("p");
    low.className = "card-low";
    low.textContent = `Low: ${convertTemp(day.minTemp)}°${unit}`;

    card.append(title, icon, condition, high, low);
    forecastContainer.appendChild(card);
  });
}

// 7. FAVOURITES: SAVE, DISPLAY, REMOVE

function cityIsSaved(cityInfo) {
  return savedCities.some(city =>
    city.name.toLowerCase() === cityInfo.name.toLowerCase()
  );
}

function updateSaveButton() {
  if (!currentCityInfo) {
    saveCityButton.disabled = true;
    saveCityButton.textContent = "＋ Save city";
    return;
  }

  const alreadySaved = cityIsSaved(currentCityInfo);
  saveCityButton.disabled = alreadySaved;
  saveCityButton.textContent = alreadySaved ? "✓ Saved" : "＋ Save city";
}

function saveCurrentCity() {
  if (!currentCityInfo || cityIsSaved(currentCityInfo)) return;

  savedCities.push({
    name: currentCityInfo.name,
    latitude: currentCityInfo.latitude,
    longitude: currentCityInfo.longitude
  });

  savePreferences();
  renderSavedCities();
  updateSaveButton();
}

function removeSavedCity(cityNameToRemove) {
  savedCities = savedCities.filter(city =>
    city.name.toLowerCase() !== cityNameToRemove.toLowerCase()
  );

  savePreferences();
  renderSavedCities();
  updateSaveButton();
}

function renderSavedCities() {
  savedCitiesContainer.innerHTML = "";
  favouritesEmpty.hidden = savedCities.length > 0;

  savedCities.forEach(city => {
    const chip = document.createElement("div");
    chip.className = "city-chip";

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.className = "city-chip-load";
    loadButton.textContent = city.name;
    loadButton.setAttribute("aria-label", `Load weather for ${city.name}`);
    loadButton.addEventListener("click", () => {
      loadWeather(city.name, city);
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "city-chip-remove";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Remove ${city.name} from favourites`);
    removeButton.addEventListener("click", () => {
      removeSavedCity(city.name);
    });

    chip.append(loadButton, removeButton);
    savedCitiesContainer.appendChild(chip);
  });
}

// 8. LOAD WEATHER BY SEARCH OR SAVED COORDS

async function loadWeather(city, savedCityInfo = null) {
  errorMessage.textContent = "";
  loadingMessage.textContent = "Loading weather...";
  searchButton.disabled = true;

  try {
    let cityInfo;

    if (savedCityInfo) {
      // Saved city already has coordinates; no geocoding request needed.
      cityInfo = savedCityInfo;
    } else {
      cityInfo = await getCoordinates(city);
    }

    if (!cityInfo) {
      throw new Error("City not found. Please enter a valid city name.");
    }

    const apiData = await getWeather(cityInfo.latitude, cityInfo.longitude);

    currentCityInfo = {
      name: cityInfo.name,
      latitude: Number(cityInfo.latitude),
      longitude: Number(cityInfo.longitude)
    };

    weatherData = formatWeatherData(currentCityInfo, apiData);

    renderCurrentWeather(weatherData);
    renderForecast(weatherData.forecast);
    saveLastCity(currentCityInfo);
  } catch (error) {
    console.error("Weather Error:", error);

    if (error.message === "Failed to fetch") {
      errorMessage.textContent = "Network error. Please check your internet connection.";
    } else {
      errorMessage.textContent = error.message;
    }
  } finally {
    loadingMessage.textContent = "";
    searchButton.disabled = false;
  }
}

// 9. SEARCH FORM

searchForm.addEventListener("submit", event => {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (!city) {
    errorMessage.textContent = "Please enter a city name.";
    cityInput.focus();
    return;
  }

  loadWeather(city);
  cityInput.value = "";
});

// 10. SAVE CITY BUTTON

saveCityButton.addEventListener("click", saveCurrentCity);

// 11. TEMPERATURE UNIT + LOCAL STORAGE

function updateUnitButton() {
  unitToggle.textContent = unit === "C" ? "Switch to °F" : "Switch to °C";
}

unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  savePreferences();
  updateUnitButton();

  if (weatherData) {
    renderCurrentWeather(weatherData);
    renderForecast(weatherData.forecast);
  }
});


// 12. START APP: RESTORE LAST CITY


renderSavedCities();
updateUnitButton();

let lastCity = null;

try {
  lastCity = JSON.parse(localStorage.getItem(STORAGE_KEYS.lastCity) || "null");
} catch (error) {
  console.warn("Last city could not be restored:", error);
}

if (
  lastCity &&
  typeof lastCity.name === "string" &&
  Number.isFinite(Number(lastCity.latitude)) &&
  Number.isFinite(Number(lastCity.longitude))
) {
  loadWeather(lastCity.name, lastCity);
} else {
  loadWeather("Peshawar");
}
