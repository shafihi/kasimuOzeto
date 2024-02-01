// libs/js/weatherButton.js

// Add Weather Button for displaying weather information
var weatherButton = L.easyButton({
    states: [{
        stateName: 'default',
        icon: '<img src="libs/img/weather.svg" style="width: 15px; height: 25px;">', // Path to the weather icon image
        title: 'Show Weather',
        onClick: async function(btn, map) {
            console.log('Weather Button clicked!');
            // To Show loader overlay with spinner
            showLoaderWithSpinner();

            // To Get the selected country name from the dropdown
            var selectedCountryName = $('#countrySelect option:selected').text();

            try {
                // Fetch coordinates for the selected country
                var coordinates = await fetchCoordinates(selectedCountryName);

                if (coordinates) {
                    // Call the function to fetch weather data
                    fetchWeatherData(coordinates.latitude, coordinates.longitude);
                } else {
                    // Hide loader overlay
                    hideLoader();
                    // Display error message
                    alert('Failed to fetch coordinates for the selected country.');
                }
            } catch (error) {
                // Hide loader overlay
                hideLoader();
                // Display error message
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
            // Hide loader overlay
            hideLoader();
            // Display weather information in modal dialog
            displayWeatherModal(response);
        },
        error: function(xhr, status, error) {
            // Hide loader overlay
            hideLoader();
            // Display error message
            alert('Failed to fetch weather forecast information: ' + error);
        }
    });
}

// Function to display weather information in a modal dialog
function displayWeatherModal(weatherData) {
    try {
        // Check for errors
        if (weatherData.error) {
            alert(weatherData.error);
            return;
        }

        // Update the modal title with the location name
        const modalTitle = document.getElementById('countryInfoModalLabel');
        modalTitle.innerText = weatherData.location.name;

        // Create HTML content for weather information
        var htmlContent = '<h5>Weather Forecast Information</h5>' +
            '<p>Region: ' + weatherData.location.region + '</p>' +
            '<p>Country: ' + weatherData.location.country + '</p>' +
            '<p>Latitude: ' + weatherData.location.lat + '</p>' +
            '<p>Longitude: ' + weatherData.location.lon + '</p>' +
            '<p>Timezone: ' + weatherData.location.tz_id + '</p>' +
            '<p>Current Temperature: ' + weatherData.current.temp_c + '°C</p>' +
            '<p>Current Condition: ' + weatherData.current.condition.text + '</p>';

        // Open modal dialog with weather forecast information
        $('#countryInfoModalBody').html(htmlContent);
        $('#countryInfoModal').modal('show');
    } catch (error) {
        console.error('Error displaying weather data:', error);
        alert('Error displaying weather data');
    }
}

