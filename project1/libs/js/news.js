// Function to fetch news for a given country code
async function fetchCountryNews(countryCode) {
    try {
        // Convert countryCode to lowercase
        const lowerCaseCountryCode = countryCode.toLowerCase();

        const response = await $.ajax({
            url: 'libs/php/news.php',
            data: { countryCode: lowerCaseCountryCode }, // Use the lowercase country code in the query
            dataType: 'json'
        });

        return response;
    } catch (error) {
        console.error('Error fetching country news:', error);
        return null;
    }
}


// Function to display news stories in the modal dialog
async function displayCountryNews() {
    var selectedCountryCode = $('#countrySelect').val();
    if (selectedCountryCode && selectedCountryCode !== 'Select a Country') {
        // Show loader overlay with spinner only if a country is selected
        showLoaderWithSpinner();

        try {
            const newsData = await fetchCountryNews(selectedCountryCode);

            if (newsData && newsData.articles) {
                // Get the country name based on the selected country code
                const countryName = $('#countrySelect option:selected').text();
                let modalTitle = '';

                // Check if the country name ends with 's'
                if (countryName.toLowerCase().endsWith('s')) {
                    modalTitle = `${countryName}' Latest News`;
                } else {
                    modalTitle = `${countryName}'s Latest News`;
                }

                // Update modal title with modified country name and "Latest News"
                $('#countryInfoModalLabel').text(modalTitle);

                // Create HTML content for modal body
                var htmlContent = '<div class="news-container">';

                newsData.articles.forEach(article => {
                    htmlContent += `
                        <div class="news-item">
                            <h3>${article.title}</h3>
                            <p>${article.description ? article.description : ''}</p>
                            <a href="${article.url}" target="_blank">Read More</a><br><br>
                        </div>
                    `;
                });

                htmlContent += '</div>';

                // Update modal body with HTML content
                $('#countryInfoModalBody').html(htmlContent);

                // Show the modal
                $('#countryInfoModal').modal('show');

                // Hide previous and next buttons when news modal is shown
                $('#previousDayButton, #nextDayButton').hide();

                // Hide loader once the news modal is shown
                hideLoader();
            } else {
                throw new Error('No news articles found.');
            }
        } catch (error) {
            console.error('Error displaying country news:', error);
            hideLoader();
            alert('Error fetching country news. Please try again later.');
        }
    } else {
        // Alert the user to select a country from the list
        alert('Please select a country from the list.');
    }
}


// Add News Button for displaying news modal
var newsButton = L.easyButton({
    states: [{
        stateName: 'default',
        icon: '<img src="libs/img/news.png" style="width: 25px; height: 25px;">', // Path to the news icon image
        title: 'Latest News',
        onClick: function(btn, map) {
            console.log('News Button clicked!');
            // Call the function to display news modal
            displayCountryNews();
        }
    }]
}).addTo(map);

// Calculate the vertical offset to position the button under existing easy buttons
var offset = $('.leaflet-bar').height() + 10; // Adjust this value as needed

// Set the position of newsButton to top left with vertical offset
newsButton.setPosition('topleft');
newsButton.options.positionCustom = { y: offset };
