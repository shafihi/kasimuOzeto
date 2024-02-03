// libs/js/modalDialogs.js

// Function to display modal dialogs with country data
async function displayCountryData(countryCode) {
    if (countryCode && countryCode !== 'Select a Country') {
        await fetchAdditionalCountryInfo(countryCode);
        hideLoader(); // To Hide loader after rendering modal
    } else {
        await setCurrentLocationForModal();
        hideLoader(); // To Hide loader after rendering modal
    }
}

// Function to display an alert if a country hasn't been selected from the dropdown
function displayCountrySelectAlert() {
    alert('Please select a country from the list.');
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

// Function to fetch additional country information, including currency exchange details, Wikipedia link, and flag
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

        // To Fetch currency exchange information based on the selected country code
        await fetchCurrencyExchangeInfo(countryCode);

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

        // Hides previous and next buttons when country info modal is shown
        $('#previousDayButton, #nextDayButton').hide();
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
async function fetchCurrencyExchangeInfo(countryCode) {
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

async function setCurrentLocationForModal() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async position => {
                const { latitude, longitude } = position.coords;
                try {
                    // Fetches country information based on coordinates
                    const countryData = await $.ajax({
                        url: 'libs/php/countryInfo.php',
                        data: { latitude: latitude, longitude: longitude },
                        dataType: 'json'
                    });

                    // If country data is retrieved, displays modal with country information
                    if (countryData && countryData.countryCode) {
                        await displayCountryData(countryData.countryCode);

                        // Sets the selected option in the dropdown to the current country
                        const countrySelect = document.getElementById('countrySelect');
                        countrySelect.value = countryData.countryCode;
                    } else {
                        console.error('Country data not found.');
                    }
                } catch (error) {
                    console.error('Error fetching country data:', error);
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

// Function to set the selected option in the dropdown based on current location
async function setSelectedOptionForCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async position => {
                const { latitude, longitude } = position.coords;
                try {
                    // Fetches country information based on coordinates
                    const countryData = await $.ajax({
                        url: 'libs/php/countryInfo.php',
                        data: { latitude: latitude, longitude: longitude },
                        dataType: 'json'
                    });

                    // If country data is retrieved, sets the selected option in the dropdown
                    if (countryData && countryData.countryCode) {
                        const countrySelect = document.getElementById('countrySelect');
                        countrySelect.value = countryData.countryCode;
                    } else {
                        console.error('Country data not found.');
                    }
                } catch (error) {
                    console.error('Error fetching country data:', error);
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

// Adds an event listener to call setSelectedOptionForCurrentLocation() when the page is loaded
window.addEventListener('load', setSelectedOptionForCurrentLocation);

// Adds an event listener to display an alert if a country hasn't been selected from the dropdown when the country info button is clicked
$('#countryInfoButton').on('click', function() {
    var selectedCountryCode = $('#countrySelect').val();
    if (!selectedCountryCode || selectedCountryCode === 'Select a Country') {
        displayCountrySelectAlert();
        return; // Added this line to prevent further execution
    }

    // If a country is selected, proceeds to display its data
    displayCountryData(selectedCountryCode);
});
