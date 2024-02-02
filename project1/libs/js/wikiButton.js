// libs/js/wikiButton.js

// Function to fetch Wikipedia link and summary for a given country name
async function fetchWikipediaInfo(countryName) {
    try {
        // Replace spaces with underscores in the country name
        const formattedCountryName = countryName.replace(/\s+/g, '_');

        const response = await $.ajax({
            url: 'libs/php/wikipediaInfo.php',
            data: { countryName: formattedCountryName },
            dataType: 'json'
        });

        if (response.wikipediaLink && response.summary) {
            return response;
        } else {
            throw new Error('Wikipedia data not found');
        }
    } catch (error) {
        console.error('Error fetching Wikipedia data:', error);
        return null;
    }
}


// Function to display Wikipedia summary in the modal dialog
async function displayWikipediaSummary() {
    var selectedCountryCode = $('#countrySelect').val();
    if (selectedCountryCode && selectedCountryCode !== 'Select a Country') {
        // Show loader overlay with spinner only if a country is selected
        showLoaderWithSpinner();

        try {
            const countryData = await $.ajax({
                url: 'libs/php/countryInfo.php',
                data: { countryCode: selectedCountryCode },
                dataType: 'json'
            });

            const countryName = countryData.geonames && countryData.geonames[0] && countryData.geonames[0].countryName;

            const wikipediaInfo = await fetchWikipediaInfo(countryName);

            if (wikipediaInfo) {
                const { wikipediaLink, summary } = wikipediaInfo;

                // Update modal title
                $('#countryInfoModalLabel').text(countryName);

                // Update modal body with Wikipedia summary
                $('#countryInfoModalBody').html(summary);

                // Show the modal
                $('#countryInfoModal').modal('show');

                // Hide previous and next buttons when Wikipedia summary modal is shown
                $('#previousDayButton, #nextDayButton').hide();

                // Hide loader once the Wikipedia summary modal is shown
                hideLoader();
            } else {
                throw new Error('Wikipedia data not found.');
            }
        } catch (error) {
            console.error('Error fetching Wikipedia summary:', error);
            hideLoader();
            alert('Error fetching Wikipedia summary. Please try again later.');
        }
    } else {
        // Alert the user to select a country from the list
        alert('Please select a country from the list.');
    }
}


// Add Wikipedia Button for displaying Wikipedia summary modal
var wikipediaButton = L.easyButton({
    states: [{
        stateName: 'default',
        icon: '<img src="libs/img/wiki.png" style="width: 25px; height: 25px;">', // Path to the Wikipedia icon image
        title: 'Wikipedia Summary',
        onClick: function(btn, map) {
            console.log('Wikipedia Button clicked!');
            // Call the function to display Wikipedia summary modal
            displayWikipediaSummary();
        }
    }]
}).addTo(map);

// Calculate the vertical offset to position the button under existing easy buttons
var offset = $('.leaflet-bar').height() + 10; // Adjust this value as needed

// Set the position of wikipediaButton to top left with vertical offset
wikipediaButton.setPosition('topleft');
wikipediaButton.options.positionCustom = { y: offset };
