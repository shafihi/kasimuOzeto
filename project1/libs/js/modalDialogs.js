// libs/js/modalDialogs.js

// Function to display modal dialogs with country data
async function displayCountryData(countryCode) {
    if (countryCode) {
        await fetchAdditionalCountryInfo(countryCode);
        hideLoader(); // To Hide loader after rendering modal
    } else {
        await setCurrentLocationForModal();
        hideLoader(); // To Hide loader after rendering modal
    }
}


// Function to fetch flag URL for a given country code
async function fetchFlagUrl(countryCode) {
    try {
        const response = await $.ajax({
            url: 'libs/php/flagInfo.php',
            data: { countryCode: countryCode },
            dataType: 'json'
        });
        return response.flagUrl;
    } catch (error) {
        console.error('Error fetching flag URL:', error);
        return null;
    }
}

// Function to fetch additional country information, including weather, currency exchange details, Wikipedia link, and flag
async function fetchAdditionalCountryInfo(countryCode) {
    try {
        // AJAX call to get additional country information
        const countryData = await $.ajax({
            url: 'libs/php/countryInfo.php',
            data: { countryCode: countryCode },
            dataType: 'json'
        });

        // To Extract country name from the country data
        const countryName = countryData.geonames && countryData.geonames[0] && countryData.geonames[0].countryName;

        // To Update the modal title with the selected country's name
        const modalTitle = document.getElementById('countryInfoModalLabel');
        modalTitle.innerText = (countryName !== undefined) ? countryName : 'Unknown';

        // To Update the modal body with country information
        const modalBody = document.getElementById('countryInfoModalBody');
        const continentName = countryData.continentName !== undefined ? countryData.continentName : 'Unknown';
        const capital = countryData.capital !== undefined ? countryData.capital : 'Unknown';
        const population = countryData.population !== undefined ? countryData.population : 'Unknown';

        modalBody.innerHTML = `
            <p><strong>Continent:</strong> ${continentName}</p>
            <p><strong>Capital:</strong> ${capital}</p>
            <p><strong>Population:</strong> ${population}</p>
        `;

        // To Fetch weather information based on the latitude and longitude
        let latitude, longitude;

        // To Handle special cases where manual coordinates need to be specified
        if (countryName === 'N. Cyprus') {
            // Set coordinates for N. Cyprus
            latitude = 35.1753;
            longitude = 33.3653;
        } else {
            // To Fetch coordinates for the country
            const coordinates = await fetchCoordinates(countryName);
            if (coordinates) {
                latitude = coordinates.latitude;
                longitude = coordinates.longitude;
            } else {
                throw new Error('Coordinates not found for the country.');
            }
        }

        await fetchWeatherInfo(latitude, longitude);

        // To Fetch currency exchange information based on the selected country code
        await fetchCurrencyExchangeInfo(countryCode, countryName);

        // To Fetch Wikipedia link for the country
        const wikipediaLink = await fetchWikipediaLink(countryName);
        console.log('Wikipedia Link:', wikipediaLink); // Log the Wikipedia link response

        // To Render Wikipedia link in the modal body
        if (wikipediaLink) {
            modalBody.innerHTML += `<p><strong>Wikipedia:</strong> <a href="${wikipediaLink}" target="_blank">${countryName}</a></p>`;
        }

        // To Fetch flag URL for the country
        const flagUrl = await fetchFlagUrl(countryCode);

        // To Render flag in the modal body
        if (flagUrl) {
            modalBody.innerHTML += `<p><strong>Flag:</strong> <img src="${flagUrl}" alt="${countryName} Flag"></p>`;
        }

        // To Show the modal
        $('#countryInfoModal').modal('show');
    } catch (error) {
        console.error('Error fetching additional country data:', error);
    }
}


async function fetchWikipediaLink(countryName) {
    try {
        // To Replace spaces with underscores
        const formattedCountryName = countryName.replace(/\s+/g, '_');

        const response = await $.ajax({
            url: 'libs/php/wikipediaInfo.php',
            data: { countryName: formattedCountryName },
            dataType: 'json'
        });

    
        return response.wikipediaLink;
    } catch (error) {
        console.error('Error fetching Wikipedia link:', error);
        return null;
    }
}



// Function to fetch currency exchange information based on the selected country code
async function fetchCurrencyExchangeInfo(countryCode, countryName) {
    try {
        // AJAX call to get currency exchange information
        const countryData = await $.ajax({
            url: 'libs/php/countryInfo.php',
            data: { countryCode: countryCode },
            dataType: 'json'
        });

        // To Extract currency details from the country data
        const currencyCode = countryData.currencyCode;

        // AJAX call to get currency exchange information based on the currency code
        const currencyExchangeData = await $.ajax({
            url: 'libs/php/currencyExchange.php',
            data: { countryCode: currencyCode },
            dataType: 'json'
        });

        // To Extract currency name and exchange rate from the currency data
        const currencyName = currencyExchangeData[currencyCode].currency;
        const exchangeRateToUSD = parseFloat(currencyExchangeData[currencyCode].exchangeRateToUSD).toFixed(2);

        // To Update the modal body with currency information
        const modalBody = document.getElementById('countryInfoModalBody');
        modalBody.innerHTML += `
            <p><strong>Currency:</strong> ${currencyName}</p>
            <p><strong>Exchange Rate to USD:</strong> ${exchangeRateToUSD}</p>
        `;
    } catch (error) {
        console.error('Error fetching currency exchange data:', error);
    }
}

// Function to fetch weather information based on latitude and longitude
async function fetchWeatherInfo(latitude, longitude) {
    try {
        // AJAX call to get weather information
        const weatherData = await $.ajax({
            url: 'libs/php/weatherInfo.php',
            data: { latitude: latitude, longitude: longitude, appid: '5fc7d66a1cc0c2041e1a08c18dcbd51a' },
            dataType: 'json'
        });

        // To Extract weather details from the weather data
        console.log('Weather data:', weatherData); // Log the weather data to check temperature values
        const weatherDescription = weatherData.weather[0].description;
        // To Convert temperature from Kelvin to Celsius
        const temperatureCelsius = (weatherData.main.temp - 273.15).toFixed(2);
        console.log('Temperature in Celsius:', temperatureCelsius); // Log the converted temperature
        const humidity = weatherData.main.humidity;

        // To Update the modal body with weather information
        const modalBody = document.getElementById('countryInfoModalBody');
        modalBody.innerHTML += `
            <p><strong>Weather Description:</strong> ${weatherDescription}</p>
            <p><strong>Temperature:</strong> ${temperatureCelsius} °C</p>
            <p><strong>Humidity:</strong> ${humidity}%</p>
        `;
    } catch (error) {
        console.error('Error fetching weather data:', error);
    }
}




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
        return null;
    }
}

async function setCurrentLocationForModal() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async position => {
                const { latitude, longitude } = position.coords;
                let wikipediaLink, flagUrl; // Declare both variables here

                try {
                    const data = await $.ajax({
                        url: 'libs/php/countryInfo.php',
                        data: { latitude: latitude, longitude: longitude },
                        dataType: 'json'
                    });

                    // To Format country name (replaces spaces with underscores)
                    const countryName = data.countryName.replace(/\s+/g, '_');

                    // To Set the modal title with the user's current country name
                    const modalTitle = document.getElementById('countryInfoModalLabel');
                    modalTitle.innerText = 'Your current location is ' + data.countryName;

                    // To Set the modal body with additional details
                    const modalBody = document.getElementById('countryInfoModalBody');
                    modalBody.innerHTML = `
                        <p><strong>Continent:</strong> ${data.continentName}</p>
                        <p><strong>Capital:</strong> ${data.capital}</p>
                        <p><strong>Population:</strong> ${data.population}</p>
                    `;

                    // To Fetch currency exchange information for the user's current location
                    const currencyPromise = fetchCurrencyExchangeForCurrentLocation();

                    // To Fetch weather information for the user's current location
                    const weatherPromise = fetchWeatherInfo(latitude, longitude);

                    // To Fetch Wikipedia link for the user's current location
                    wikipediaLink = await fetchWikipediaLink(countryName);

                    // To Fetch flag URL for the user's current location
                    flagUrl = await fetchFlagUrl(data.countryCode.toLowerCase());

                    // To Wait for all promises to resolve
                    await Promise.all([currencyPromise, weatherPromise]);

                    // To Render Wikipedia link in the modal body
                    if (wikipediaLink) {
                        modalBody.innerHTML += `<p><strong>Wikipedia:</strong> <a href="${wikipediaLink}" target="_blank">${data.countryName}</a></p>`;
                    }

                    // To Render flag in the modal body
                    if (flagUrl) {
                        modalBody.innerHTML += `<p><strong>Flag:</strong> <img src="${flagUrl}" alt="${data.countryName} Flag"></p>`;
                    }

                    // To Show the modal after updating all information
                    $('#countryInfoModal').modal('show');
                } catch (error) {
                    console.error('Error fetching current location data:', error);
                }
            },
            error => {
                console.error('Error getting current location:', error);
            }
        );
    } else {
        console.error('Geolocation is not supported by this browser.');
    }
}


// Function to fetch currency exchange information for the user's current location
async function fetchCurrencyExchangeForCurrentLocation() {
    if (navigator.geolocation) {
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject);
            });
            const { latitude, longitude } = position.coords;

            const countryData = await $.ajax({
                url: 'libs/php/countryInfo.php',
                data: { latitude: latitude, longitude: longitude },
                dataType: 'json'
            });

            // To Extract currency code for the user's current location
            const currencyCode = countryData.currencyCode;

            const currencyExchangeData = await $.ajax({
                url: 'libs/php/currencyExchange.php',
                data: { countryCode: currencyCode },
                dataType: 'json'
            });

            // To Extract currency name and exchange rate from the currency exchange data
            const currencyName = currencyExchangeData[currencyCode].currency;
            const exchangeRateToUSD = parseFloat(currencyExchangeData[currencyCode].exchangeRateToUSD).toFixed(2);

            // To Update the modal body with currency information
            const modalBody = document.getElementById('countryInfoModalBody');
            modalBody.innerHTML += `
                <p><strong>Currency:</strong> ${currencyName}</p>
                <p><strong>Exchange Rate to USD:</strong> ${exchangeRateToUSD}</p>
            `;

            // To Show the modal after updating all information
            $('#countryInfoModal').modal('show');
        } catch (error) {
            console.error('Error fetching currency exchange data for current location:', error);
        }
    } else {
        console.error('Geolocation is not supported by this browser.');
    }
}