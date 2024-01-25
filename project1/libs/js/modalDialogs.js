// libs/js/modalDialogs.js

// Function to display modal dialogs with country data
function displayCountryData(countryCode) {
    if (countryCode) {
        // AJAX call to get country information
        $.ajax({
            url: 'libs/php/countryBorders.php',
            dataType: 'json',
            success: function (bordersData) {
                // Finds the selected country feature
                var selectedCountry = bordersData.features.find(country => country.properties.iso_a2 === countryCode);

                if (selectedCountry) {
                    // Update the modal title with the selected country's name
                    var modalTitle = document.getElementById('countryInfoModalLabel');
                    modalTitle.innerText = selectedCountry.properties.name;

                    // Show the modal
                    $('#countryInfoModal').modal('show');
                } else {
                    console.error('Selected country not found.');
                }
            },
            error: function (error) {
                console.error('Error fetching country borders:', error);
            }
        });
    } else {
        // Use the user's current location to set the initial modal title
        setCurrentLocationForModal();
    }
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
