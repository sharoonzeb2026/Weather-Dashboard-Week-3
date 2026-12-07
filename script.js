
// 1. API URLS

const GEOCODING_API =
    "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";

// 2. HTML ELEMENTS

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const errorMessage = document.getElementById("errorMessage");
const searchButton = searchForm.querySelector("button");

const cityName = document.getElementById("cityName");
const temperature = document.getElementById("temperature");
const weatherCondition = document.getElementById("weatherCondition");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");

const forecastContainer =
    document.getElementById("forecastContainer");

const unitToggle = document.getElementById("unitToggle");

// 3. WEATHER VARIABLES

let weatherData = null;
let unit = "C";

// 4. TEMPERATURE CONVERSION

function convertTemp(celsius) {

    if (unit === "F") {
        return Math.round((celsius * 9 / 5) + 32);
    }

    return Math.round(celsius);
}

// 5. WEATHER CODE DESCRIPTIONS
// Open-Meteo uses WMO weather codes

function getWeatherDescription(code) {

    const descriptions = {
        0: "Clear Sky",
        1: "Mainly Clear",
        2: "Partly Cloudy",
        3: "Cloudy",

        45: "Fog",
        48: "Depositing Rime Fog",

        51: "Light Drizzle",
        53: "Moderate Drizzle",
        55: "Dense Drizzle",

        56: "Light Freezing Drizzle",
        57: "Dense Freezing Drizzle",

        61: "Slight Rain",
        63: "Moderate Rain",
        65: "Heavy Rain",

        66: "Light Freezing Rain",
        67: "Heavy Freezing Rain",

        71: "Slight Snow",
        73: "Moderate Snow",
        75: "Heavy Snow",
        77: "Snow Grains",

        80: "Slight Rain Showers",
        81: "Moderate Rain Showers",
        82: "Violent Rain Showers",

        85: "Slight Snow Showers",
        86: "Heavy Snow Showers",

        95: "Thunderstorm",
        96: "Thunderstorm with Slight Hail",
        99: "Thunderstorm with Heavy Hail"
    };

    return descriptions[code] || "Unknown Weather";
}

// 6. WEATHER EMOJIS

function getWeatherIcon(condition) {

    const icons = {
        "Clear Sky": "☀️",
        "Mainly Clear": "🌤️",
        "Partly Cloudy": "⛅",
        "Cloudy": "☁️",

        "Fog": "🌫️",
        "Depositing Rime Fog": "🌫️",

        "Light Drizzle": "🌦️",
        "Moderate Drizzle": "🌦️",
        "Dense Drizzle": "🌧️",

        "Light Freezing Drizzle": "🌧️",
        "Dense Freezing Drizzle": "🌧️",

        "Slight Rain": "🌦️",
        "Moderate Rain": "🌧️",
        "Heavy Rain": "🌧️",

        "Light Freezing Rain": "🌧️",
        "Heavy Freezing Rain": "🌧️",

        "Slight Snow": "🌨️",
        "Moderate Snow": "❄️",
        "Heavy Snow": "❄️",
        "Snow Grains": "❄️",

        "Slight Rain Showers": "🌦️",
        "Moderate Rain Showers": "🌧️",
        "Violent Rain Showers": "⛈️",

        "Slight Snow Showers": "🌨️",
        "Heavy Snow Showers": "❄️",

        "Thunderstorm": "⛈️",
        "Thunderstorm with Slight Hail": "⛈️",
        "Thunderstorm with Heavy Hail": "⛈️"
    };

    return icons[condition] || "🌡️";
}

// 7. GEOCODING API
// City name -> Latitude and Longitude

async function getCoordinates(city) {

    const url =
        `${GEOCODING_API}?name=${encodeURIComponent(city)}&count=1`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to find city information.");
    }

    const data = await response.json();

    console.log("Geocoding API JSON:", data);

    if (!data.results || data.results.length === 0) {
        return null;
    }

    return data.results[0];
}

// 8. WEATHER API
// Latitude and Longitude -> Weather JSON

async function getWeather(lat, lon) {

    const params = new URLSearchParams({

        latitude: lat,
        longitude: lon,

        current:
            "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m",

        daily:
            "weather_code,temperature_2m_max,temperature_2m_min",

        timezone: "auto"

    });

    const url = `${WEATHER_API}?${params}`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to get weather information.");
    }

    const data = await response.json();

    console.log("Weather API JSON:", data);

    return data;
}

// 9. CONVERT API JSON INTO OUR DATA FORMAT

function formatWeatherData(cityInfo, apiData) {

    const current = apiData.current;
    const daily = apiData.daily;

    const forecast = daily.time.map((date, index) => {

        const condition =
            getWeatherDescription(daily.weather_code[index]);

        const dayName = new Date(
            date + "T00:00:00"
        ).toLocaleDateString("en-US", {
            weekday: "long"
        });

        return {
            day: dayName,
            date: date,

            maxTemp: daily.temperature_2m_max[index],
            minTemp: daily.temperature_2m_min[index],

            condition: condition
        };

    });

    return {

        city: cityInfo.name,

        temperature: current.temperature_2m,

        condition: getWeatherDescription(
            current.weather_code
        ),

        humidity: current.relative_humidity_2m,

        wind: current.wind_speed_10m,

        forecast: forecast

    };
}


// 10. DISPLAY CURRENT WEATHER

function renderCurrentWeather(data) {

    cityName.textContent = data.city;

    temperature.textContent =
        `${convertTemp(data.temperature)}°${unit}`;

    weatherCondition.textContent =
        `${getWeatherIcon(data.condition)} ${data.condition}`;

    humidity.textContent =
        `${data.humidity}%`;

    windSpeed.textContent =
        `${data.wind} km/h`;
}

// 11. DISPLAY 7-DAY FORECAST

function renderForecast(days) {

    forecastContainer.innerHTML = "";

    days.forEach(day => {

        const icon = getWeatherIcon(day.condition);

        const card = document.createElement("div");
        card.className = "card";

        card.innerHTML = `

            <div class="card-body">

                <h3 class="card-title">
                    ${day.day}
                </h3>

                <div class="card-icon">
                    ${icon}
                </div>

                <p class="card-text">
                    ${day.condition}
                </p>

                <h4>
                    High: ${convertTemp(day.maxTemp)}°${unit}
                </h4>

                <small>
                    Low: ${convertTemp(day.minTemp)}°${unit}
                </small>

            </div>

        `;

        forecastContainer.appendChild(card);

    });
}

// 12. LOAD WEATHER
// Connect both APIs together

async function loadWeather(city) {

    errorMessage.textContent = "Loading weather...";
    errorMessage.style.color = "#38bdf8";

    searchButton.disabled = true;

    try {

        // First API: Get city coordinates

        const cityInfo = await getCoordinates(city);

        if (!cityInfo) {

            throw new Error(
                "City not found. Please enter a valid city."
            );

        }

        // Second API: Get weather using coordinates

        const apiData = await getWeather(
            cityInfo.latitude,
            cityInfo.longitude
        );

        // Convert API data into our format

        weatherData = formatWeatherData(
            cityInfo,
            apiData
        );

        // Display weather

        renderCurrentWeather(weatherData);

        renderForecast(weatherData.forecast);

        errorMessage.textContent = "";

    }

    catch (error) {

        console.error("Weather Error:", error);

        errorMessage.textContent =
            error.message === "Failed to fetch"
                ? "Network error. Please check your internet connection."
                : error.message;

        errorMessage.style.color = "#ef4444";

    }

    finally {

        searchButton.disabled = false;

    }
}

// 13. SEARCH FORM

searchForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const city = cityInput.value.trim();

    if (city === "") {

        errorMessage.textContent =
            "Please enter a city name.";

        errorMessage.style.color = "#ef4444";

        return;

    }

    loadWeather(city);

    cityInput.value = "";

});

// 14. CELSIUS / FAHRENHEIT TOGGLE

unitToggle.addEventListener("click", function() {

    if (!weatherData) {
        return;
    }

    if (unit === "C") {

        unit = "F";
        unitToggle.textContent = "Switch to °C";

    } else {

        unit = "C";
        unitToggle.textContent = "Switch to °F";

    }

    renderCurrentWeather(weatherData);

    renderForecast(weatherData.forecast);

});

// 15. LOAD DEFAULT CITY
loadWeather("Peshawar");
