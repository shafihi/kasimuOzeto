// Function to show loader
function showLoader() {
    var loaderOverlay = document.getElementById('loaderOverlay');
    loaderOverlay.style.display = 'flex';
}

// Function to hide loader
function hideLoader() {
    var loaderOverlay = document.getElementById('loaderOverlay');
    loaderOverlay.style.display = 'none';
}

// Calling the function to show the loader when the page starts loading
showLoader();

// Function to fetch country data
function fetchCountryData(countryCode) {
    // To show loader while fetching data
    showLoader();

    // AJAX call to get country information
    $.ajax({
        url: 'libs/php/countryInfo.php',
        data: { countryCode: countryCode },
        dataType: 'json',
        success: function (data) {
            // To update modal dialogs with country data
            displayCountryData(data);

            // To hide loader after fetching data
            hideLoader();
        },
        error: function (error) {
            console.error('Error fetching country data:', error);
            // To hide loader in case of an error
            hideLoader();
        }
    });

    // Additional AJAX call to get country borders
    $.ajax({
        url: 'libs/php/countryBorders.php',
        dataType: 'json',
        success: function (borders) {
            // To update the map with country borders
            updateCountryBorders(borders);
        },
        error: function (error) {
            console.error('Error fetching country borders:', error);
        }
    });
}

// Function to fetch country list
function fetchCountryList() {
    // Shows loader while fetching data
    showLoader();

    // AJAX call to get the list of countries
    $.ajax({
        url: 'libs/php/countryBorders.php',
        dataType: 'json',
        success: function (countryList) {
            console.log('Fetched Country List:', countryList); // Logs the fetched country list
            // Updates the country select dropdown
            updateCountrySelect(countryList);

            // Hides loader after fetching data
            hideLoader();
        },
        error: function (error) {
            console.error('Error fetching country list:', error);
            // Hides loader in case of an error
            hideLoader();
        }
    });
}

// Function to update country select dropdown
function updateCountrySelect(countryList) {
    var selectElement = document.getElementById('countrySelect');

    // Clears existing options
    selectElement.innerHTML = '';

    // Adds a default option
    var defaultOption = document.createElement('option');
    defaultOption.text = 'Select a Country';
    defaultOption.value = '';
    selectElement.add(defaultOption);

    // Extracts the features array and sort it by country name
    var features = countryList.features;
    features.sort((a, b) => a.properties.name.localeCompare(b.properties.name));

    // Adds each country to the dropdown
    features.forEach(function (country) {
        var option = document.createElement('option');
        option.text = country.properties.name;
        option.value = country.properties.iso_a2;
        selectElement.add(option);
    });
}

// Calls the function to fetch and populate the country select dropdown
fetchCountryList();