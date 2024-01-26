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

// Function to fetch additional country information by country code
function fetchAdditionalCountryInfo(countryCode) {
    // AJAX call to get additional country information
    $.ajax({
        url: 'libs/php/countryInfo.php',
        data: { countryCode: countryCode },
        dataType: 'json',
        success: function (countryData) {
            // Update the modal title with the selected country's name
            var modalTitle = document.getElementById('countryInfoModalLabel');
            modalTitle.innerText = countryData.countryName;

            // Update the modal body with country information
            var modalBody = document.getElementById('countryInfoModalBody');
            modalBody.innerHTML = `
                <p><strong>Continent:</strong> ${countryData.continentName}</p>
                <p><strong>Capital:</strong> ${countryData.capital}</p>
                <p><strong>Population:</strong> ${countryData.population}</p>
            `;

            // Show the modal
            $('#countryInfoModal').modal('show');c
        },
        error: function (error) {
            console.error('Error fetching additional country data:', error);
        }
    });
}

// Function to set the user's current location for modal title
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
                        // Set the modal title with the message and the user's current country name
                        var modalTitle = document.getElementById('countryInfoModalLabel');
                        modalTitle.innerText = 'Your current location is ' + data.countryName;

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
