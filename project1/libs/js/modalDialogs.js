// libs/js/modalDialogs.js

// Function to display modal dialogs with country data
function displayCountryData(countryCode) {
    if (countryCode) {
        // Use the provided country code to fetch additional information
        fetchAdditionalCountryInfo(countryCode);
    } else {
        // Use the user's current location to set the initial modal title and body
        setCurrentLocationForModal();
    }
}

// Function to fetch additional country information and currency exchange details
function fetchAdditionalCountryInfo(countryCode) {
    // AJAX call to get additional country information
    $.ajax({
        url: 'libs/php/countryInfo.php',
        data: { countryCode: countryCode },
        dataType: 'json',
        success: function (countryData) {
            try {
                // Update the modal title with the selected country's name
                var modalTitle = document.getElementById('countryInfoModalLabel');
                var countryName = countryData.geonames && countryData.geonames[0] && countryData.geonames[0].countryName;
                modalTitle.innerText = (countryName !== undefined) ? countryName : 'Unknown';

                // Update the modal body with country information
                var modalBody = document.getElementById('countryInfoModalBody');
                var continentName = countryData.continentName !== undefined ? countryData.continentName : 'Unknown';
                var capital = countryData.capital !== undefined ? countryData.capital : 'Unknown';
                var population = countryData.population !== undefined ? countryData.population : 'Unknown';

                modalBody.innerHTML = `
                    <p><strong>Continent:</strong> ${continentName}</p>
                    <p><strong>Capital:</strong> ${capital}</p>
                    <p><strong>Population:</strong> ${population}</p>
                `;

                // Fetch currency exchange information based on the selected country code
                fetchCurrencyExchangeInfo(countryCode, countryName);

                // Show the modal
                $('#countryInfoModal').modal('show');
            } catch (error) {
                console.error('Error updating modal content:', error);
            }
        },
        error: function (error) {
            console.error('Error fetching additional country data:', error);
        }
    });
}

// Function to fetch currency exchange information based on the selected country code
function fetchCurrencyExchangeInfo(countryCode, countryName) {
    // AJAX call to get currency exchange information
    $.ajax({
        url: 'libs/php/countryInfo.php',
        data: { countryCode: countryCode },
        dataType: 'json',
        success: function (countryData) {
            try {
                // Extract currency details from the country data
                var currencyCode = countryData.currencyCode;
                
                // AJAX call to get currency exchange information based on the currency code
                $.ajax({
                    url: 'libs/php/currencyExchange.php',
                    data: { countryCode: currencyCode },
                    dataType: 'json',
                    success: function (currencyData) {
                        console.log('Currency Data:', currencyData); // Log the retrieved currency data
                        try {
                            // Extract currency name and exchange rate from the currency data
                            var currencyName = currencyData[currencyCode].currency;
                            var exchangeRateToUSD = currencyData[currencyCode].exchangeRateToUSD;

                            // Update the modal body with currency information
                            var modalBody = document.getElementById('countryInfoModalBody');
                            modalBody.innerHTML += `
                                <p><strong>Currency:</strong> ${currencyName}</p>
                                <p><strong>Exchange Rate to USD:</strong> ${exchangeRateToUSD}</p>
                            `;
                        } catch (error) {
                            console.error('Error updating modal content with currency information:', error);
                        }
                    },
                    error: function (error) {
                        console.error('Error fetching currency exchange data:', error);
                    }
                });
            } catch (error) {
                console.error('Error extracting currency code from country data:', error);
            }
        },
        error: function (error) {
            console.error('Error fetching country data for currency exchange:', error);
        }
    });
}


// Function to set the user's current location for modal title and body
function setCurrentLocationForModal() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                const { latitude, longitude } = position.coords;
                $.ajax({
                    url: 'libs/php/countryInfo.php',
                    data: { latitude: latitude, longitude: longitude },
                    dataType: 'json',
                    success: function (data) {
                        // Set the modal title with the user's current country name
                        var modalTitle = document.getElementById('countryInfoModalLabel');
                        modalTitle.innerText = 'Your current location is ' + data.countryName;

                        // Set the modal body with additional details
                        var modalBody = document.getElementById('countryInfoModalBody');
                        modalBody.innerHTML = `
                            <p><strong>Continent:</strong> ${data.continentName}</p>
                            <p><strong>Capital:</strong> ${data.capital}</p>
                            <p><strong>Population:</strong> ${data.population}</p>
                        `;

                        // Show the modal
                        $('#countryInfoModal').modal('show');
                    },
                    error: function (error) {
                        console.error('Error fetching current location data:', error);
                    }
                });
            },
            error => {
                console.error('Error getting current location:', error);
            }
        );
    } else {
        console.error('Geolocation is not supported by this browser.');
    }
}