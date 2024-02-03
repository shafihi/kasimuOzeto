// libs/js/weatherButton.js

// Adds Weather Button for displaying weather information
var weatherButton = L.easyButton({
    states: [{
        stateName: 'default',
        icon: '<img src="libs/img/weather.gif" style="width: 25px; height: 25px;">', // Path to the weather icon image
        title: 'Show Weather',
        onClick: async function(btn, map) {
            console.log('Weather Button clicked!');
            // To Show loader overlay with spinner
            showLoaderWithSpinner();

            // To Get the selected country name from the dropdown
            var selectedCountryName = $('#countrySelect option:selected').text();

            // Checks if a country is selected
            if (!selectedCountryName || selectedCountryName === 'Select a Country') {
                alert('Please select a country from the list.'); // Returns alert if no country is selected
                hideLoader(); // Hides loader overlay
                return;
            }

            try {
                // Fetches coordinates for the selected country
                var coordinates = await fetchCoordinates(selectedCountryName);

                if (coordinates) {
                    // Calls the function to fetch weather data
                    fetchWeatherData(coordinates.latitude, coordinates.longitude);
                } else {
                    // Hides loader overlay
                    hideLoader();
                    // Displays error message
                    alert('Failed to fetch coordinates for the selected country.');
                }
            } catch (error) {
                // Hides loader overlay
                hideLoader();
                // Displays error message
                alert('Failed to fetch coordinates: ' + error.message);
            }
        }
    }]
}).addTo(map);

// Function to fetch coordinates of a country
async function fetchCoordinates(countryName) {
    try {
        let latitude, longitude;

        // To Handle special cases where manual coordinates need to be specified
        if (countryName === 'N. Cyprus') {
            // To Set coordinates for N. Cyprus
            latitude = 35.1753;
            longitude = 33.3653;
        } else {
            const response = await $.ajax({
                url: 'https://nominatim.openstreetmap.org/search',
                data: {
                    format: 'json',
                    q: countryName
                },
                dataType: 'json'
            });

            if (response.length > 0) {
                latitude = response[0].lat;
                longitude = response[0].lon;
            } else {
                throw new Error('Coordinates not found for the country.');
            }
        }

        return { latitude, longitude };
    } catch (error) {
        console.error('Error fetching coordinates:', error);
        throw error;
    }
}

// Function to fetch weather data based on latitude and longitude
function fetchWeatherData(latitude, longitude) {
    // AJAX call to fetch weather forecast information
    $.ajax({
        url: 'libs/php/weatherForecast.php',
        type: 'GET',
        data: {
            latitude: latitude,
            longitude: longitude
        },
        success: function(response) {
            // Hides loader overlay
            hideLoader();
            // Displays weather information in modal dialog
            displayWeatherModal(response);
        },
        error: function(xhr, status, error) {
            // Hides loader overlay
            hideLoader();
            // Displays error message
            alert('Failed to fetch weather forecast information: ' + error);
        }
    });
}

// Function to display weather information in a modal dialog
function displayWeatherModal(weatherData) {
    try {
        // Checks for errors
        if (weatherData.error) {
            alert(weatherData.error);
            return;
        }

        // To Get the selected country name from the dropdown
        var selectedCountryName = $('#countrySelect option:selected').text();

        // Updates the modal title with the selected country name
        const modalTitle = document.getElementById('countryInfoModalLabel');
        modalTitle.innerText = selectedCountryName + ' Weather Forecast';

        // Creates HTML content for weather information
        var htmlContent = '';

        // Gets the current hour
        var currentHour = new Date().getHours();

        // To determine whether it's day or night
        var isDay = currentHour >= 6 && currentHour < 18; // Assuming day is from 6:00 to 17:59

        // Initialises index to keep track of the current forecast day
        var currentIndex = 0;

        // Function to update the modal content based on the current index
        function updateModalContent() {
            var forecastDay = weatherData.forecast.forecastday[currentIndex];

            // Gets the date of the forecast
            var date = new Date(forecastDay.date);
            var dateString = date.toDateString();

            // Determines the weather condition to display based on time of day
            var weatherCondition = isDay ? forecastDay.day.condition.text : forecastDay.day.condition.text;

            // Special handling for code 1000 during night
            if (!isDay && forecastDay.day.condition.code === 1000) {
                weatherCondition = 'Clear';
            }

            // Construction of the HTML content for the current forecast day
            htmlContent = '<div class="weather-day">' +
                '<h2>' + dateString + '</h2>' +
                '<img src="' + getWeatherIconUrl(forecastDay.day.condition.code, isDay) + '" alt="Weather Icon">' +
                '<span>&nbsp' + weatherCondition + '</span><br>' +
                '<p>H: ' + forecastDay.day.maxtemp_c + '°C  &nbsp&nbsp  L: ' + forecastDay.day.mintemp_c + '°C</p>' +
                '<span></span>' +
                '<p>Average Temperature: ' + forecastDay.day.avgtemp_c + '°C</p>' +
                '<p>Max Wind Speed: ' + forecastDay.day.maxwind_kph + ' km/h</p>' +
                '<p>Total Precipitation: ' + forecastDay.day.totalprecip_mm + ' mm</p><br>' +
                '</div>';

            // Opens modal dialog with updated content
            $('#countryInfoModalBody').html(htmlContent);

            // Show/hide previous and next buttons based on current index
            $('#previousDayButton').toggle(currentIndex > 0);
            $('#nextDayButton').toggle(currentIndex < weatherData.forecast.forecastday.length - 1);
        }

        // Initial update of modal content
        updateModalContent();

        // Adds event listeners for previous and next buttons
        $('#previousDayButton').on('click', function() {
            // Decrement index
            if (currentIndex > 0) {
                currentIndex--;
                updateModalContent();
            }
        });

        $('#nextDayButton').on('click', function() {
            // Increment index
            if (currentIndex < weatherData.forecast.forecastday.length - 1) {
                currentIndex++;
                updateModalContent();
            }
        });

        // Opens modal dialog
        $('#countryInfoModal').modal('show');
    } catch (error) {
        console.error('Error displaying weather data:', error);
        alert('Error displaying weather data');
    }
}

// Function to get the URL of the weather icon based on the condition code and time of day
function getWeatherIconUrl(conditionCode, isDay) {
    // Base URL where weather icons are stored in your project
    var baseUrl = 'libs/img/weather/64x64/';

    // To determine the folder based on the time of day (day or night)
    var folder = isDay ? 'day/' : 'night/';

    // To define the icon map based on the provided condition codes and their corresponding icon codes
    var iconMap = {
        '1000': '113.png',
        '1003': '116.png',
        '1006': '119.png',
        '1009': '122.png',
        '1030': '143.png',
        '1063': '176.png',
        '1066': '179.png',
        '1069': '182.png',
        '1072': '185.png',
        '1087': '200.png',
        '1114': '227.png',
        '1117': '230.png',
        '1135': '248.png',
        '1147': '260.png',
        '1150': '263.png',
        '1153': '266.png',
        '1168': '281.png',
        '1171': '284.png',
        '1180': '293.png',
        '1183': '296.png',
        '1186': '299.png',
        '1189': '302.png',
        '1192': '305.png',
        '1195': '308.png',
        '1198': '311.png',
        '1201': '314.png',
        '1204': '317.png',
        '1207': '320.png',
        '1210': '323.png',
        '1213': '326.png',
        '1216': '329.png',
        '1219': '332.png',
        '1222': '335.png',
        '1225': '338.png',
        '1237': '350.png',
        '1240': '353.png',
        '1243': '356.png',
        '1246': '359.png',
        '1249': '362.png',
        '1252': '365.png',
        '1255': '368.png',
        '1258': '371.png',
        '1261': '374.png',
        '1264': '377.png',
        '1273': '386.png',
        '1276': '389.png',
        '1279': '392.png',
        '1282': '395.png'
    };

    // Gets the icon filename for the given condition code
    var iconFilename = iconMap[conditionCode];

    // Construction of the complete URL
    var iconUrl = baseUrl + folder + iconFilename;

    return iconUrl;
}
