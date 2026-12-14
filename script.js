
/* ==================================
   AEROVISTA - LIVE WEATHER DASHBOARD
================================== */

/* API URLS - KEEPED IN ONE PLACE */

const API = {
    geocoding: "https://geocoding-api.open-meteo.com/v1/search",
    forecast: "https://api.open-meteo.com/v1/forecast"
};


/* DOM ELEMENTS */

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const refreshBtn = document.getElementById("refreshBtn");

const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const errorText = document.getElementById("errorText");
const emptyState = document.getElementById("emptyState");
const weatherContent = document.getElementById("weatherContent");

const suggestions = document.getElementById("suggestions");
const forecastGrid = document.getElementById("forecastGrid");


/* STORE LAST SEARCHED CITY */

let currentLocation = null;
let debounceTimer = null;


/* WEATHER CODE INFORMATION */

function getWeatherInfo(code) {

    const weatherCodes = {
        0:  { icon: "☀️", description: "Clear sky" },
        1:  { icon: "🌤️", description: "Mainly clear" },
        2:  { icon: "⛅", description: "Partly cloudy" },
        3:  { icon: "☁️", description: "Overcast" },
        45: { icon: "🌫️", description: "Foggy" },
        48: { icon: "🌫️", description: "Rime fog" },
        51: { icon: "🌦️", description: "Light drizzle" },
        53: { icon: "🌦️", description: "Moderate drizzle" },
        55: { icon: "🌧️", description: "Dense drizzle" },
        56: { icon: "🌧️", description: "Freezing drizzle" },
        57: { icon: "🌧️", description: "Heavy freezing drizzle" },
        61: { icon: "🌧️", description: "Light rain" },
        63: { icon: "🌧️", description: "Moderate rain" },
        65: { icon: "🌧️", description: "Heavy rain" },
        66: { icon: "🌧️", description: "Freezing rain" },
        67: { icon: "🌧️", description: "Heavy freezing rain" },
        71: { icon: "❄️", description: "Light snowfall" },
        73: { icon: "❄️", description: "Moderate snowfall" },
        75: { icon: "🌨️", description: "Heavy snowfall" },
        77: { icon: "🌨️", description: "Snow grains" },
        80: { icon: "🌦️", description: "Rain showers" },
        81: { icon: "🌧️", description: "Moderate showers" },
        82: { icon: "⛈️", description: "Heavy showers" },
        85: { icon: "🌨️", description: "Snow showers" },
        86: { icon: "🌨️", description: "Heavy snow showers" },
        95: { icon: "⛈️", description: "Thunderstorm" },
        96: { icon: "⛈️", description: "Thunderstorm with hail" },
        99: { icon: "⛈️", description: "Severe thunderstorm" }
    };

    return weatherCodes[code] || {
        icon: "🌡️",
        description: "Weather unavailable"
    };
}


/* DISPLAY STATES */

function showLoading() {
    loadingState.hidden = false;
    errorState.hidden = true;
    emptyState.hidden = true;
    weatherContent.hidden = true;
    suggestions.innerHTML = "";
}

function showError(message) {
    loadingState.hidden = true;
    errorState.hidden = false;
    emptyState.hidden = true;
    weatherContent.hidden = true;

    errorText.textContent = message;
}

function showEmpty() {
    loadingState.hidden = true;
    errorState.hidden = true;
    emptyState.hidden = false;
    weatherContent.hidden = true;
}


/* FETCH CITY DETAILS */

async function searchCity(city) {

    const url = new URL(API.geocoding);

    url.search = new URLSearchParams({
        name: city,
        count: 5,
        language: "en",
        format: "json"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for this city.");
    }

    const data = await response.json();

    return data.results || [];
}


/* SEARCH SUGGESTIONS WITH DEBOUNCING */

cityInput.addEventListener("input", () => {

    clearTimeout(debounceTimer);

    const city = cityInput.value.trim();

    suggestions.innerHTML = "";

    if (city.length < 2) return;

    debounceTimer = setTimeout(async () => {

        try {

            const results = await searchCity(city);

            suggestions.innerHTML = "";

            results.forEach(place => {

                const button = document.createElement("button");

                button.type = "button";
                button.className = "suggestion-item";

                const label = [
                    place.name,
                    place.admin1,
                    place.country
                ].filter(Boolean).join(", ");

                button.textContent = label;

                button.addEventListener("click", () => {

                    cityInput.value = place.name;
                    suggestions.innerHTML = "";

                    loadWeather(place);

                });

                suggestions.appendChild(button);

            });

        } catch (error) {
            suggestions.innerHTML = "";
            console.error("Suggestion error:", error);
        }

    }, 450);

});


/* FETCH WEATHER DATA */

async function getWeather(latitude, longitude) {

    const url = new URL(API.forecast);

    url.search = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "is_day",
            "precipitation",
            "weather_code",
            "cloud_cover",
            "wind_speed_10m"
        ].join(","),
        daily: [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min"
        ].join(","),
        timezone: "auto",
        forecast_days: 6
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Weather service is currently unavailable.");
    }

    return await response.json();
}


/* FORMAT DATE */

function formatDate(dateString, options) {

    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    return date.toLocaleDateString("en-IN", options);
}


/* DISPLAY CURRENT WEATHER */

function displayCurrentWeather(place, data) {

    const current = data.current;

    const weather = getWeatherInfo(current.weather_code);

    document.getElementById("cityName").textContent =
        [place.name, place.country].filter(Boolean).join(", ");

    document.getElementById("dateTime").textContent =
        "Updated: " + new Date().toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });

    document.getElementById("temperature").textContent =
        Math.round(current.temperature_2m) + "°";

    document.getElementById("weatherIcon").textContent =
        weather.icon;

    document.getElementById("weatherDescription").textContent =
        weather.description;

    document.getElementById("feelsLike").textContent =
        Math.round(current.apparent_temperature) + "°C";

    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";

    document.getElementById("windSpeed").textContent =
        Math.round(current.wind_speed_10m) + " km/h";

    document.getElementById("apparentTemp").textContent =
        Math.round(current.apparent_temperature) + "°C";

    document.getElementById("cloudCover").textContent =
        current.cloud_cover + "%";

    document.getElementById("weatherCode").textContent =
        current.is_day ? "DAY" : "NIGHT";
}


/* DISPLAY FIVE-DAY FORECAST */

function displayForecast(data) {

    forecastGrid.innerHTML = "";

    const daily = data.daily;

    // Skip today and display the next five days.
    for (let i = 1; i < 6; i++) {

        const weather = getWeatherInfo(daily.weather_code[i]);

        const card = document.createElement("article");

        card.className = "forecast-card";

        const day = formatDate(daily.time[i], {
            weekday: "short"
        });

        const date = formatDate(daily.time[i], {
            day: "numeric",
            month: "short"
        });

        card.innerHTML = `
            <p class="day">${day}, ${date}</p>

            <div class="forecast-icon">${weather.icon}</div>

            <p class="condition">${weather.description}</p>

            <p class="high">
                ${Math.round(daily.temperature_2m_max[i])}°C
            </p>

            <p class="low">
                Low ${Math.round(daily.temperature_2m_min[i])}°C
            </p>
        `;

        forecastGrid.appendChild(card);
    }
}


/* MAIN WEATHER FUNCTION */

async function loadWeather(place) {

    showLoading();

    try {

        const data = await getWeather(
            place.latitude,
            place.longitude
        );

        if (!data.current || !data.daily) {
            throw new Error("Weather information is incomplete.");
        }

        currentLocation = place;

        displayCurrentWeather(place, data);
        displayForecast(data);

        loadingState.hidden = true;
        errorState.hidden = true;
        emptyState.hidden = true;
        weatherContent.hidden = false;

    } catch (error) {

        console.error(error);

        showError(
            error.message ||
            "We couldn't load the weather. Please try again."
        );
    }
}


/* SEARCH BUTTON */

async function handleSearch() {

    const city = cityInput.value.trim();

    suggestions.innerHTML = "";

    if (!city) {
        showError("Please enter a city name before searching.");
        return;
    }

    if (!/^[\p{L}\p{M} .'-]+$/u.test(city) || city.length > 80) {
        showError("Please enter a valid city name.");
        return;
    }

    showLoading();

    try {

        const results = await searchCity(city);

        if (results.length === 0) {
            throw new Error(
                "We couldn't find that city. Check the spelling and try again."
            );
        }

        if (results.length > 1) {
            suggestions.innerHTML = "";

            results.forEach(place => {

                const button = document.createElement("button");

                button.type = "button";
                button.className = "suggestion-item";
                button.textContent = [
                    place.name,
                    place.admin1,
                    place.country
                ].filter(Boolean).join(", ");

                button.addEventListener("click", () => {
                    cityInput.value = place.name;
                    suggestions.innerHTML = "";
                    loadWeather(place);
                });

                suggestions.appendChild(button);

            });

            showEmpty();

            return;
        }

        loadWeather(results[0]);

    } catch (error) {

        console.error(error);

        showError(
            error.message ||
            "Something went wrong. Please try another city."
        );
    }
}

searchBtn.addEventListener("click", handleSearch);

cityInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        handleSearch();
    }

    if (event.key === "Escape") {
        suggestions.innerHTML = "";
    }
});


/* REFRESH WEATHER */

refreshBtn.addEventListener("click", () => {

    if (currentLocation) {
        loadWeather(currentLocation);
    } else {
        showError("Search for a city first to refresh its weather.");
    }

});


/* INITIAL STATE */

showEmpty();
