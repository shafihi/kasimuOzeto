// libs/js/modalDialogs.js

// Function to display modal dialogs with country data
async function displayCountryData(countryCode) {
    if (countryCode) {
        // Use the provided country code to fetch additional information
        await fetchAdditionalCountryInfo(countryCode);
    } else {
        // Use the user's current location to set the initial modal title and body
        await setCurrentLocationForModal();
    }
}

// Function to fetch additional country information and currency exchange details
async function fetchAdditionalCountryInfo(countryCode) {
    try {
        // AJAX call to get additional country information
        const countryData = await $.ajax({
            url: 'libs/php/countryInfo.php',
            data: { countryCode: countryCode },
            dataType: 'json'
        });

        // Update the modal title with the selected country's name
        const modalTitle = document.getElementById('countryInfoModalLabel');
        const countryName = countryData.geonames && countryData.geonames[0] && countryData.geonames[0].countryName;
        modalTitle.innerText = (countryName !== undefined) ? countryName : 'Unknown';

        // Update the modal body with country information
        const modalBody = document.getElementById('countryInfoModalBody');
        const continentName = countryData.continentName !== undefined ? countryData.continentName : 'Unknown';
        const capital = countryData.capital !== undefined ? countryData.capital : 'Unknown';
        const population = countryData.population !== undefined ? countryData.population : 'Unknown';

        modalBody.innerHTML = `
            <p><strong>Continent:</strong> ${continentName}</p>
            <p><strong>Capital:</strong> ${capital}</p>
            <p><strong>Population:</strong> ${population}</p>
        `;

        // Fetch currency exchange information based on the selected country code
        await fetchCurrencyExchangeInfo(countryCode, countryName);

        // Show the modal
        $('#countryInfoModal').modal('show');
    } catch (error) {
        console.error('Error fetching additional country data:', error);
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

        // Extract currency details from the country data
        const currencyCode = countryData.currencyCode;

        // AJAX call to get currency exchange information based on the currency code
        const currencyExchangeData = await $.ajax({
            url: 'libs/php/currencyExchange.php',
            data: { countryCode: currencyCode },
            dataType: 'json'
        });

        // Extract currency name and exchange rate from the currency data
        const currencyName = currencyExchangeData[currencyCode].currency;
        const exchangeRateToUSD = currencyExchangeData[currencyCode].exchangeRateToUSD;

        // Update the modal body with currency information
        const modalBody = document.getElementById('countryInfoModalBody');
        modalBody.innerHTML += `
            <p><strong>Currency:</strong> ${currencyName}</p>
            <p><strong>Exchange Rate to USD:</strong> ${exchangeRateToUSD}</p>
        `;
    } catch (error) {
        console.error('Error fetching currency exchange data:', error);
    }
}

// Function to set the user's current location for modal title and body
async function setCurrentLocationForModal() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async position => {
                const { latitude, longitude } = position.coords;
                try {
                    const data = await $.ajax({
                        url: 'libs/php/countryInfo.php',
                        data: { latitude: latitude, longitude: longitude },
                        dataType: 'json'
                    });

                    // Set the modal title with the user's current country name
                    const modalTitle = document.getElementById('countryInfoModalLabel');
                    modalTitle.innerText = 'Your current location is ' + data.countryName;

                    // Set the modal body with additional details
                    const modalBody = document.getElementById('countryInfoModalBody');
                    modalBody.innerHTML = `
                        <p><strong>Continent:</strong> ${data.continentName}</p>
                        <p><strong>Capital:</strong> ${data.capital}</p>
                        <p><strong>Population:</strong> ${data.population}</p>
                    `;

                    // Fetch currency exchange information for the user's current location
                    await fetchCurrencyExchangeForCurrentLocation();

                    // Show the modal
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
        navigator.geolocation.getCurrentPosition(
            async position => {
                const { latitude, longitude } = position.coords;
                try {
                    const countryData = await $.ajax({
                        url: 'libs/php/countryInfo.php',
                        data: { latitude: latitude, longitude: longitude },
                        dataType: 'json'
                    });

                    // Extract currency code for the user's current location
                    const currencyCode = countryData.currencyCode;

                    // Fetch currency exchange information based on the currency code
                    const currencyExchangeData = await $.ajax({
                        url: 'libs/php/currencyExchange.php',
                        data: { countryCode: currencyCode },
                        dataType: 'json'
                    });

                    // Extract currency name and exchange rate from the currency exchange data
                    const currencyName = currencyExchangeData[currencyCode].currency;
                    const exchangeRateToUSD = currencyExchangeData[currencyCode].exchangeRateToUSD;

                    // Update the modal body with currency information
                    const modalBody = document.getElementById('countryInfoModalBody');
                    modalBody.innerHTML += `
                        <p><strong>Currency:</strong> ${currencyName}</p>
                        <p><strong>Exchange Rate to USD:</strong> ${exchangeRateToUSD}</p>
                    `;

                    // Show the modal after updating all information
                    $('#countryInfoModal').modal('show');
                } catch (error) {
                    console.error('Error fetching currency exchange data for current location:', error);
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



