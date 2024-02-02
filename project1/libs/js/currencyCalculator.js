// libs/js/currencyCalculator.js

(function(map) {
    var currencyExchangeRates; // Variable to store currency exchange rates
    var currencyCode; // Variable to store the currency code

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
            currencyCode = countryData.currencyCode;

            // AJAX call to get currency exchange information based on the currency code
            const currencyExchangeData = await $.ajax({
                url: 'libs/php/currencyExchange.php',
                data: { countryCode: currencyCode },
                dataType: 'json'
            });

            // To Extract exchange rate from the currency data
            const exchangeRateToUSD = parseFloat(currencyExchangeData[currencyCode].exchangeRateToUSD);

            return exchangeRateToUSD;
        } catch (error) {
            console.error('Error fetching currency exchange data:', error);
            return null;
        }
    }

    // Function to handle currency conversion and populate the modal dialog
    async function displayCurrencyCalculatorModal() {
        // Fetch currency exchange rates based on the selected country code
        var selectedCountryCode = $('#countrySelect').val();
        if (selectedCountryCode && selectedCountryCode !== 'Select a Country') {
            // Show loader overlay with spinner only if a country is selected
            showLoaderWithSpinner();

            currencyExchangeRates = await fetchCurrencyExchangeInfo(selectedCountryCode);

            if (currencyExchangeRates !== null) {
                // Update modal title
                $('#countryInfoModalLabel').text('Currency Calculator');

                // Create HTML content for modal body
                var htmlContent = `
                    <div class="form-group">
                        <label for="usdInput">USD:</label>
                        <input type="number" class="form-control" id="usdInput" placeholder="Enter USD amount" step="0.01">
                    </div>
                    <div class="form-group">
                        <label for="countryCurrencyInput">Country Currency (${currencyCode}):</label>
                        <input type="number" class="form-control" id="countryCurrencyInput" placeholder="Converted amount" step="0.01" readonly>
                    </div>
                `;

                // Update modal body with HTML content
                $('#countryInfoModalBody').html(htmlContent);

                // Show the modal
                $('#countryInfoModal').addClass('currency-calculator-modal').modal('show');

                // Hide previous and next buttons when currency calculator modal is shown
                $('#previousDayButton, #nextDayButton').hide();

                // Hide loader once the currency calculator modal is shown
                hideLoader();
            }
        } else {
            // Alert the user to select a country from the list
            alert('Please select a country from the list.');
        }
    }

    // Add Currency Calculator Button for displaying currency conversion modal
    var currencyCalculatorButton = L.easyButton({
        states: [{
            stateName: 'default',
            icon: '<img src="libs/img/currency.gif" style="width: 25px; height: 25px;">', // Path to the currency calculator icon image
            title: 'Currency Calculator',
            onClick: function(btn, map) {
                console.log('Currency Calculator Button clicked!');
                // Call the function to display currency conversion modal
                displayCurrencyCalculatorModal();
            }
        }]
    }).addTo(map);

    // Calculate the vertical offset to position the button under existing easy buttons
    var offset = $('.leaflet-bar').height() + 10; // Adjust this value as needed

    // Set the position of currencyCalculatorButton to top left with vertical offset
    currencyCalculatorButton.setPosition('topleft');
    currencyCalculatorButton.options.positionCustom = { y: offset };

    // Event listener for USD input box
    $('#countryInfoModalBody').on('input', '#usdInput', function() {
        // Get USD amount entered
        var usdAmount = parseFloat($(this).val());

        if (currencyExchangeRates !== undefined) {
            // Perform currency conversion and update country currency input box
            var countryCurrencyAmount = (usdAmount * currencyExchangeRates).toFixed(2);
            $('#countryCurrencyInput').val(countryCurrencyAmount);
        }
    });

    // Hide previous and next buttons on currency calculator modal open
    $('#countryInfoModal.currency-calculator-modal').on('shown.bs.modal', function () {
        $('#previousDayButton, #nextDayButton').hide();
    });

})(map); // Pass the map object to the main function
