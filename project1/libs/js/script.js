//libs/js/script.js

// Variable to track if map rendering is complete
var mapRendered = false;

// Function to show loader for 5 seconds
function showLoader() {
    var loaderOverlay = document.getElementById('loaderOverlay');
    loaderOverlay.style.display = 'flex';

    // Hide loader after 5 seconds
    setTimeout(function () {
        hideLoader();
    }, 5000); // 5000 milliseconds = 5 seconds
}


// Function to hide loader
function hideLoader() {
    var loaderOverlay = document.getElementById('loaderOverlay');
    loaderOverlay.style.display = 'none';
}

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

        },
        error: function (error) {
            console.error('Error fetching country data:', error);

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

        },
        error: function (error) {
            console.error('Error fetching country list:', error);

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

    // To Add each country to the dropdown
    features.forEach(function (country) {
        var option = document.createElement('option');
        option.text = country.properties.name;
        option.value = country.properties.iso_a2;
        selectElement.add(option);
    });
}

// Function to show loader overlay with spinner
function showLoaderWithSpinner() {
    var loaderOverlay = document.getElementById('loaderOverlay');
    loaderOverlay.innerHTML = '<div id="loaderSpinner"></div>'; // Add spinner to loader overlay
    loaderOverlay.style.display = 'flex';
}

// Function to create and show country info button
function createCountryInfoButton() {
    console.log('createCountryInfoButton function called!');

    // To Add click event listener to the existing button
    var countryInfoButton = document.getElementById('countryInfoButton');
    if (countryInfoButton) {
        countryInfoButton.addEventListener('click', function () {
            console.log('Button clicked!');

            // To Show loader overlay with spinner
            showLoaderWithSpinner();

            // To Get the selected country code from the dropdown
            var selectedCountryCode = document.getElementById('countrySelect').value;

            // To Call the function to display the modal with country data after a delay
            setTimeout(function () {
                displayCountryData(selectedCountryCode);
            }, 1000); // To Adjust the delay
        });
    } else {
        console.error('Button not found.');
    }
}



// Function to close the modal
function closeModal() {
    $('#countryInfoModal').modal('hide');
}

// To Call the functions when the DOM content is loaded
document.addEventListener('DOMContentLoaded', function () {
    createCountryInfoButton();
    fetchCountryList();

    // To Add click event listener to close button in the modal header
    var closeModalButton = document.getElementById('countryInfoModal').querySelector('.close');
    if (closeModalButton) {
        closeModalButton.addEventListener('click', closeModal);
    } else {
        console.error('Close button not found.');
    }
});
