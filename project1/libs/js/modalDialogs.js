// libs/js/modalDialogs.js

// Function to display modal dialogs with country data
function displayCountryData(countryCode) {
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
}
