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

