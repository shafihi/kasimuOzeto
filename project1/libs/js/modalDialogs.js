// libs/js/modalDialogs.js

// Function to display modal dialogs with country data
function displayCountryData() {
    // Get the highlighted country feature
    var highlightedLayer = map._layers[L.Util.stamp(highlightedLayer)]; // Assuming highlightedLayer is the variable storing the highlighted GeoJSON layer
    var highlightedCountryCode = highlightedLayer.feature.properties.iso_a2;

    // AJAX call to get country information
    $.ajax({
        url: 'libs/php/countryInfo.php',
        data: { countryCode: highlightedCountryCode },
        dataType: 'json',
        success: function (data) {
            // Update the modal title with the highlighted country's name
            var modalTitle = document.getElementById('countryInfoModalLabel');
            modalTitle.innerText = data.countryName; // Assuming the country name is in the 'countryName' property of the data

            // Show the modal
            $('#countryInfoModal').modal('show');

            // Rest of your code to populate modal content...
        },
        error: function (error) {
            console.error('Error fetching country information:', error);
        }
    });
}
