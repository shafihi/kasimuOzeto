$(document).ready(function () {
    $('#preloader').show();

    $(window).on('load', function () {
        if ($('#preloader').length) {
            $('#preloader').delay(1000).fadeOut('slow', function () {
                $(this).remove();
            });
        }
    });

    window.runApi = function (apiIdentifier) {
        // API call logic for each API
        switch (apiIdentifier) {
            case 'geoNamesTimezone':
                callGeoNamesTimezone();
                break;
            case 'countryCode':
                callCountryCode();
                break;
            case 'neighbours':
                callNeighbours();
                break;
        }
    };

    function hidePreloader() {
        $('#preloader').hide();
    }

    // GeoNames Timezone API call function
    function callGeoNamesTimezone() {
        var lat = $('#geoNamesLat').val(); // Get latitude value
        var lng = $('#geoNamesLng').val(); // Get longitude value

        $.ajax({
            url: "libs/php/getGeoNamesTimezone.php", // URL to the PHP file
            type: 'GET',
            dataType: 'json',
            data: {
                lat: lat,
                lng: lng
            },
            success: function (result) {
                // Check if the result is a string (possible PHP error response)
                if (typeof result === 'string') {
                    // Parse the JSON string into an object
                    try {
                        result = JSON.parse(result);
                    } catch (e) {
                        console.error('Error parsing JSON:', e);
                        hidePreloader();
                        return;
                    }
                }

                // Call the function to handle the result
                handleApiResult(result, 'resultGeoNamesTimezone', 'geoNamesTimezone');
            },
            error: function (jqXHR, textStatus, errorThrown) {
                // Handling error
                console.error('Error calling GeoNames Timezone API:', errorThrown);
                hidePreloader();
            }
        });
    }


    // CountryCode API call function
    function callCountryCode() {
        var lat = $('#countryCodeLat').val(); // Get latitude value
        var lng = $('#countryCodeLng').val(); // Get longitude value

        $.ajax({
            url: "libs/php/getCountryCode.php", // Updated URL to the PHP file
            type: 'GET',
            dataType: 'json',
            data: {
                lat: lat,
                lng: lng
            },
            success: function (result) {
                // Check if the result is a string (possible PHP error response)
                if (typeof result === 'string') {
                    // Parse the JSON string into an object
                    try {
                        result = JSON.parse(result);
                    } catch (e) {
                        console.error('Error parsing JSON:', e);
                        hidePreloader();
                        return;
                    }
                }

                // Call the function to handle the result
                handleApiResult(result, 'resultCountryCode', 'countryCode');
            },
            error: function (jqXHR, textStatus, errorThrown) {
                // Handling error
                console.error('Error calling CountryCode API:', errorThrown);
                hidePreloader();
            }
        });
    }

    // Neighbours API call function
    function callNeighbours() {
        var country = $('#neighboursCountry').val(); // Get country code

        $.ajax({
            url: "libs/php/getNeighbours.php", // PHP file for Neighbours API
            type: 'GET',
            dataType: 'json',
            data: {
                country: country
            },
            success: function (result) {
                // Check if the result is a string (possible PHP error response)
                if (typeof result === 'string') {
                    // Parse the JSON string into an object
                    try {
                        result = JSON.parse(result);
                    } catch (e) {
                        console.error('Error parsing JSON:', e);
                        hidePreloader();
                        return;
                    }
                }

                // Call the function to handle the result
                handleApiResult(result, 'resultNeighbours', 'neighbours');
            },
            error: function (jqXHR, textStatus, errorThrown) {
                // Handling error
                console.error('Error calling Neighbours API:', errorThrown);
                hidePreloader();
            }
        });
    }


    // Function to handle API result and update HTML
    function handleApiResult(result, resultElementId, apiIdentifier) {
    console.log(JSON.stringify(result));
    console.log(result);

    // Check if the API call was successful based on the API identifier
    if (result) {
        // Update HTML with API data based on the API identifier
        switch (apiIdentifier) {
            case 'geoNamesTimezone':
                if (result.timezoneId) {
                    $('#' + resultElementId).html('Timezone: ' + result.timezoneId);
                } else {
                    handleApiError(resultElementId);
                }
                break;

            case 'countryCode':
                if (result.countryCode) {
                    $('#' + resultElementId).html('Country Code: ' + result.countryCode);
                } else {
                    handleApiError(resultElementId);
                }
                break;

            case 'neighbours':
                if (result.geonames && result.geonames.length > 0) {
                    var neighbours = result.geonames.map(function (neighbor) {
                        return neighbor.name;
                    });
                    $('#' + resultElementId).html('Neighbours: ' + neighbours.join(', '));
                } else {
                    handleApiError(resultElementId);
                }
                break;

            default:
                // Handling the case where the API call was not successful or unknown
                handleApiError(resultElementId);
                break;
        }
    } else {
        // Handling the case where the API call was not successful or unknown
        handleApiError(resultElementId);
    }

    // To Hide preloader after API call is completed
    hidePreloader();
    }

    // Function to handle API error
    function handleApiError(resultElementId) {
        console.error('Error in API call: Unknown error');
        $('#' + resultElementId).html('Error in API call: Unknown error');
    }

    


});
