var streets = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, Esri Japan, METI, Esri China (Hong Kong), Esri (Thailand), TomTom, 2012'
});

var satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
});

var basemaps = {
    "Streets": streets,
    "Satellite": satellite
};

// Define the bounds for the map to restrict panning
var southWest = L.latLng(-90, -180); // Southwest corner of the map
var northEast = L.latLng(90, 180);   // Northeast corner of the map
var bounds = L.latLngBounds(southWest, northEast);

// Initialize the map with maxBounds option
var map = L.map('map', {
    layers: [streets],
    minZoom: 2,                     // Sets the minimum zoom level
    maxZoom: 18,                    // Sets the maximum zoom level 
    worldCopyJump: true,            // Allows seamless wrapping of the map horizontally
    maxBounds: bounds,              // Restricts panning beyond the specified bounds
    maxBoundsViscosity: 1.0         // Limits movement of the map within the specified bounds
}).setView([54.5, -4], 6);

// Country Info Modal button
L.easyButton("fa-info fa-lg", function (btn, map) {
    $('#countryInfoModal').modal("show");
}).addTo(map);

// Weather Modal button
L.easyButton("fa-cloud", function (btn, map) {
    $('#weatherModal').modal("show");
}).addTo(map);

// Currency Modal button
L.easyButton("fa-solid fa-dollar-sign fa-lg", function (btn, map) {
    $('#currencyModal').modal("show");
}).addTo(map);

// Wiki Modal button
L.easyButton("fa-solid fa-brands fa-wikipedia-w ", function (btn, map) {
    // Get the selected country code from the dropdown
    var selectedCountryCode = $('#countrySelect').val();
    // Populate the Wikipedia summary modal based on the selected country code
    populateWikiModal(selectedCountryCode);
    // Show the Wiki modal
    $('#wikiModal').modal("show");
}).addTo(map);

// News Modal button
L.easyButton("fa-solid fa-newspaper fa-lg", function (btn, map) {
    $('#newsModal').modal("show");
}).addTo(map);

var airports = L.markerClusterGroup({
    polygonOptions: {
        fillColor: '#3386FF',
        color: '#3386FF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.5
    }
}).addTo(map);

var cities = L.markerClusterGroup({
    polygonOptions: {
        fillColor: '#3386FF',
        color: '#3386FF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.5
    }
}).addTo(map);

var overlays = {
    "Airports": airports,
    "Cities": cities
};

var layerControl = L.control.layers(basemaps, overlays).addTo(map);

var airportIcon = L.ExtraMarkers.icon({
    prefix: 'fa',
    icon: 'fa-plane',
    iconColor: 'black',
    markerColor: 'white',
    shape: 'square'
});

var cityIcon = L.ExtraMarkers.icon({
    prefix: 'fa',
    icon: 'fa-city',
    markerColor: 'blue',
    shape: 'square'
});

// Function to get user's current location and update the map
function getUserLocationAndUpdateMap() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(position) {
            var latitude = position.coords.latitude;
            var longitude = position.coords.longitude;

            // AJAX call to get country code from coordinates
            $.ajax({
                url: 'libs/php/getCountryInfo.php',
                type: 'GET',
                data: {
                    latitude: latitude,
                    longitude: longitude
                },
                dataType: 'json',
                success: function(data) {
                    if (!data.error) {
                        // Set the value of the dropdown to the country code
                        $('#countrySelect').val(data.countryCode).trigger('change');
                        // Hide the main pre-loader
                        $('#main-pre-load').addClass('fadeOut');
                    } else {
                        console.error('Error getting country code:', data.error);
                    }
                },
                error: function(jqXHR, textStatus, errorThrown) {
                    console.error('Error getting country code:', errorThrown);
                }
            });
        }, function(error) {
            console.error('Error getting user location:', error);
        });
    } else {
        console.error('Geolocation is not supported by this browser.');
    }
}

function getSelectedCountryInfoCode() {
    var selectedOption = $('#countrySelect option:selected');
    return selectedOption.data('infoCode') || selectedOption.val();
}

// Call the function to get user's location and update the map on page load
$(document).ready(function() {
    // Show the main pre-loader on page load
    $('#main-pre-load').removeClass('fadeOut');

    getUserLocationAndUpdateMap();


    // Fetch country data via AJAX
    $.ajax({
        url: "libs/php/getCountryCodesAndNames.php",
        dataType: 'json',
        success: function(data) {
            // Sort the country data alphabetically by country name
            data.sort((a, b) => (a.name > b.name) ? 1 : -1);

            // Populate the country select dropdown
            var select = $('#countrySelect');
            $.each(data, function(index, country) {
                select.append('<option value="' + country.iso_a2 + '" data-info-code="' + country.info_code + '">' + country.name + '</option>');
            });
        },
        error: function(jqXHR, textStatus, errorThrown) {
            console.error("Error fetching country data:", errorThrown);
        }
    });



    // Event listener for country select dropdown change
    $('#countrySelect').change(function() {
        var selectedIso = $(this).val();
        if (selectedIso) {
            var selectedCountryName = $(this).find('option:selected').text();
            // Use the selected label to distinguish features sharing the -99 code.
            updateMap(selectedIso, selectedCountryName);
            // Fetch data for the selected country
            fetchData(selectedIso);
        }
    });
});

// Function to fetch airport and city data for the selected country
function fetchData(countryCode) {
    // Clear previous markers
    airports.clearLayers();
    cities.clearLayers();

    $.ajax({
        url: "libs/php/getAirports.php",
        type: 'POST',
        dataType: 'json',
        data: {
            iso: countryCode
        },
        success: function (result) {
            if (result.status.code == 200) {
                result.data.forEach(function(item) {
                    L.marker([item.lat, item.lng], {icon: airportIcon})
                        .bindTooltip(item.name, {direction: 'top', sticky: true})
                        .addTo(airports);
                });
            } else {
                showToast("Error retrieving airport data", 4000, false);
            }
        },
        error: function (jqXHR, textStatus, errorThrown) {
            showToast("Airports - server error", 4000, false);
        }
    });

    $.ajax({
        url: "libs/php/getCities.php",
        type: 'POST',
        dataType: 'json',
        data: {
            iso: countryCode
        },
        success: function (result) {
            if (result.status.code == 200) {
                result.data.forEach(function(item) {
                    L.marker([item.lat, item.lng], {icon: cityIcon})
                        .bindTooltip("<div class='col text-center'><strong>" + item.name + "</strong><br><i>(" + numeral(item.population).format("0,0") + ")</i></div>", {direction: 'top', sticky: true})
                        .addTo(cities);
                });
            } else {
                showToast("Error retrieving city data", 4000, false);
            }
        },
        error: function (jqXHR, textStatus, errorThrown) {
            showToast("Cities - server error", 4000, false);
        }
    });
}

// Function to update map with country borders and additional layers
function updateMap(countryCode, countryName) {
    // To Check if countryCode is null, indicating that this is a page load
    var isPageLoad = countryCode === null;

    // To Show loader only on page load
    if (isPageLoad) {
        showLoader();
    }

    // To Clear previous borders
    map.eachLayer(layer => {
        if (layer instanceof L.GeoJSON) {
            map.removeLayer(layer);
        }
    });

    // AJAX call to get specific country borders
    $.ajax({
        url: 'libs/php/getCountryFeature.php',
        type: 'POST',
        dataType: 'json',
        data: { iso: countryCode, name: countryName },
        success: function (feature) {
            if (feature) {
                // To Create a Leaflet GeoJSON layer from the received data
                var bordersLayer = L.geoJSON(feature, {
                    style: {
                        color: '#3388ff',  // Border color for highlighted country
                        weight: 2          // Border weight for highlighted country
                    }
                });

                // To Add the GeoJSON layer to the map
                bordersLayer.addTo(map);

                // Highlight the selected country
                L.geoJSON(feature, {
                    style: {
                        color: '#ff0000',  // Highlights color for selected country
                        weight: 3          // Highlights weight for selected country
                    }
                }).addTo(map);

                // To Calculate bounds based on the selected country feature
                var bounds = bordersLayer.getBounds();

                // To Zoom and pan the map 
                map.fitBounds(bounds, { padding: [10, 10], maxZoom: 12 }); 

                // To Set map rendering flag to true only on page load
                if (isPageLoad) {
                    mapRendered = true;
                }

                // To Hide loader only on page load
                if (isPageLoad) {
                    hideLoader();
                }
            } else {
                console.error('Error: No feature data received');
            }
        },
        error: function (error) {
            console.error('Error fetching country feature:', error);
        }
    });
}

$('#countryInfoModal').on('show.bs.modal', function() {
                   
    $.ajax({
        url: "libs/php/getCountryInfo.php",
        type: 'GET', // Changed to GET method since we're not sending any data
        dataType: 'json',
        data: {
            countryCode: getSelectedCountryInfoCode()
        },
        success: function(result) {
            if (!result.error) {
                $('#capitalCity').html(result.capital || "n/a");
                $('#continent').html(result.continentName || "n/a");
                $('#languages').html(result.languages || "n/a");
                $('#currency').html(result.currencyCode || "n/a");
                $('#isoAlpha2').html(result.isoAlpha2 || "n/a");
                $('#isoAlpha3').html(result.isoAlpha3 || "n/a");
                $('#population').html(result.population !== null && result.population !== undefined ? numeral(result.population).format("0,0") : "n/a");
                $('#areaInSqKm').html(result.area !== null && result.area !== undefined ? numeral(result.area).format("0,0") : "n/a");
                $('#postalCodeFormat').html(result.postalCodeFormat || "n/a");
    
                $('#pre-load').addClass("fadeOut");
            } else {
                showToast("Error retrieving country data", 4000, false);
            }
        },
        error: function(jqXHR, textStatus, errorThrown) {
            showToast("Country info - server error", 4000, false);
        }
    });
          
                                       
});

$('#countryInfoModal').on('hidden.bs.modal', function (e) {
  
    $('#pre-load').removeClass("fadeOut");
    
});

$('#weatherModal').on('show.bs.modal', function(e) {
                   
    // Get the selected country code
    var countryCode = $('#countrySelect').val();

    // AJAX request to fetch the capital city coordinates
    $.ajax({
        url: 'libs/php/getCapitalCoordinates.php',
        type: 'GET',
        data: { countryCode: countryCode },
        dataType: 'json',
        success: function(data) {
            if (!data.error) {
                // Fetch weather forecast data using the capital city coordinates
                fetchWeatherForecast(data.latitude, data.longitude);
            } else {
                showToast("Error retrieving capital city coordinates", 4000, false);
            }
        },
        error: function(jqXHR, textStatus, errorThrown) {
            console.error('Error fetching capital city coordinates:', errorThrown);
        }
    });
});

// Function to fetch weather forecast data
function fetchWeatherForecast(latitude, longitude) {
    $.ajax({
        url: 'libs/php/getWeatherForecast.php',
        type: 'GET',
        data: {
            latitude: latitude,
            longitude: longitude
        },
        dataType: 'json',
        success: function(result) {

            const day1Date = Date.parse(result.forecast[1].date);
            const day2Date = Date.parse(result.forecast[2].date);

            $('#weatherModalLabel').html(result.location.name + ", " + result.location.country);

            // Handle success, update modal with weather forecast data
            $('#todayConditions').html(result.current.condition.text);
            $('#todayIcon').attr("src", result.current.condition.icon);
            $('#todayMaxTemp').html(Math.round(result.forecast[0].day.maxtemp_c));
            $('#todayMinTemp').html(Math.round(result.forecast[0].day.mintemp_c));
            
            $('#day1Date').text(day1Date.toString('ddd dS'));
            $('#day1Icon').attr("src", result.forecast[1].day.condition.icon);
            $('#day1MaxTemp').text(Math.round(result.forecast[1].day.maxtemp_c));
            $('#day1MinTemp').text(Math.round(result.forecast[1].day.mintemp_c));
            
            $('#day2Date').text(day2Date.toString('ddd dS'));
            $('#day2Icon').attr("src", result.forecast[2].day.condition.icon);
            $('#day2MaxTemp').text(Math.round(result.forecast[2].day.maxtemp_c));
            $('#day2MinTemp').text(Math.round(result.forecast[2].day.mintemp_c));
            $('#lastUpdated').text(result.current.last_updated);
            
            $('#weather-pre-load').addClass("fadeOut");
        },
        error: function(jqXHR, textStatus, errorThrown) {
            console.error('Error fetching weather forecast data:', errorThrown);
            showToast("Error retrieving weather forecast data", 4000, false);
        }
    });
}

$('#weatherModal').on('hidden.bs.modal', function (e) {
  
    $('#weather-pre-load').removeClass("fadeOut");

    $('#todayConditions').html("");
    $('#todayIcon').attr("src", "");
    $('#todayMaxTemp').html("");
    $('#todayMinTemp').html("");
          
    $('#day1Date').text("");
    $('#day1Icon').attr("src", "");
    $('#day1MinTemp').text("");
    $('#day1MaxTemp').text("");
          
    $('#day2Date').text("");
    $('#day2Icon').attr("src", "");
    $('#day2MinTemp').text("");
    $('#day2MaxTemp').text("");
          
    $('#lastUpdated').text("");
    
});

$('#currencyModal').on('show.bs.modal', function(e) {

    // Show pre-loader
    $('#currency-pre-load').removeClass("fadeOut");

    // Function to retrieve country info based on country code
    function getCountryInfo(countryCode) {
        return $.ajax({
            url: 'libs/php/getCountryInfo.php',
            type: 'GET',
            dataType: 'json',
            data: {
                countryCode: countryCode
            }
        });
    }

    // Function to populate currency data in the currency modal
    function populateCurrencyModal(countryCode) {
        // AJAX call to get country info based on country code
        getCountryInfo(countryCode)
            .then(function(countryInfo) {
                if (!countryInfo.error) {
                    // Extract currency code from country info
                    var currencyCode = countryInfo.currencyCode;
						console.log('Country info received:', JSON.stringify(countryInfo));
						console.log('Currency code:', currencyCode);

                    $.ajax({
                        url: 'libs/php/getCurrencyExchangeData.php',
                        type: 'GET',
                        dataType: 'json',
                        data: {
                            currency: currencyCode
                        },
                        success: function(data) {
                            console.log('RAW PHP RESPONSE:', data);
                            console.log('Currency API response:', data);

                            if (!data.error && data.rate) {

                                $('#countryCurrency').val(data.currencyName);

                                var fromAmountValue = parseFloat($('#fromAmount').val()) || 1;

                                var resultantValue = fromAmountValue * data.rate;

                                $('#toAmount').val(resultantValue.toFixed(2));

                            } else {

                                $('#countryCurrency').val(currencyCode);

                                $('#toAmount').val('Unavailable');

                                showToast("Currency conversion unavailable", 4000, false);

                            }

                            $('#currency-pre-load').addClass("fadeOut");
                        },
                        error: function(jqXHR, textStatus, errorThrown) {

                            console.log(jqXHR.responseText);

                            showToast("Currency data - server error", 4000, false);

                            $('#currency-pre-load').addClass("fadeOut");
                        }
                    });
                } else {
                    showToast("Error retrieving country info", 4000, false);
                }
            })
            .fail(function(jqXHR, textStatus, errorThrown) {
                showToast("Failed to retrieve country info", 4000, false);
            });
    }

    // Event listener for changes in the country select dropdown
    $('#countrySelect').on('change', function() {
        // Get the selected country code from the dropdown
        var selectedCountryCode = getSelectedCountryInfoCode();
        // Populate the currency modal based on the selected country code
        populateCurrencyModal(selectedCountryCode);
    });

    // Event listener for changes in the fromAmount input field
    $('#fromAmount').on('input', function() {
        // Re-populate the currency modal whenever the fromAmount input field changes
        var selectedCountryCode = getSelectedCountryInfoCode();
        populateCurrencyModal(selectedCountryCode);
    });

    // Get the selected country code from the dropdown
    var selectedCountryCode = getSelectedCountryInfoCode();
    // Populate the currency modal based on the selected country code
    populateCurrencyModal(selectedCountryCode);
});

// Event listener for when the currency modal is hidden
$('#currencyModal').on('hidden.bs.modal', function(e) {

    // Clear the input fields when the modal is hidden
    $('#fromAmount').val('1');
    $('#countryCurrency').val('');
    $('#toAmount').val('');

    // Hide pre-loader
    $('#currency-pre-load').addClass("fadeOut");
    // Hide modal content
    $('#currency-modal-content').addClass("d-none");
});

// Variable to store fetched Wikipedia summary data
var wikiSummaryData = {};

// Function to fetch Wikipedia summary for the selected country
function getWikiSummary(countryName) {
    return $.ajax({
        url: 'libs/php/getWikiInfo.php',
        type: 'GET',
        dataType: 'json',
        data: {
            countryName: countryName
        }
    });
}

// Function to fetch country codes and names
function getCountryCodesAndNames() {
    return $.ajax({
        url: 'libs/php/getCountryCodesAndNames.php',
        type: 'GET',
        dataType: 'json'
    });
}

// Function to populate the Wikipedia summary in the modal
function populateWikiModal(countryCode) {
    // Show pre-loader
    $('#wiki-pre-load').removeClass("fadeOut");
    $('#wiki-modal-body').html('');

    console.log("Looking up country code:", countryCode);

    // Get country name from GeoNames
    $.ajax({
        url: 'libs/php/getCountryInfo.php',
        type: 'GET',
        dataType: 'json',
        data: { countryCode: countryCode },
        success: function(countryInfo) {
            console.log("Country info from getCountryInfo.php:", countryInfo);
            
            if (countryInfo.error || !countryInfo.countryName) {
                console.log("No country name from getCountryInfo, trying fallback...");
                // Fall back: use country code to get name from your country codes file
                $.ajax({
                    url: 'libs/php/getCountryCodesAndNames.php',
                    type: 'GET',
                    dataType: 'json',
                    success: function(countries) {
                        console.log("Got countries list, looking for code:", countryCode);
                        var country = countries.find(c => c.iso_a2 === countryCode);
                        if (country && country.name) {
                            console.log("Found country name from codes file:", country.name);
                            fetchWiki(country.name);
                        } else {
                            console.log("Country not found in codes file");
                            $('#wiki-modal-body').html('<p class="text-center text-muted">Wikipedia summary not available for this country.</p>');
                            $('#wiki-pre-load').addClass("fadeOut");
                        }
                    },
                    error: function(err) {
                        console.error("Error fetching country codes:", err);
                        $('#wiki-modal-body').html('<p class="text-center text-muted">Wikipedia summary not available for this country.</p>');
                        $('#wiki-pre-load').addClass("fadeOut");
                    }
                });
            } else {
                console.log("Got country name from getCountryInfo:", countryInfo.countryName);
                fetchWiki(countryInfo.countryName);
            }
        },
        error: function(err) {
            console.error("Error in getCountryInfo:", err);
            $('#wiki-modal-body').html('<p class="text-center text-muted">Wikipedia summary not available for this country.</p>');
            $('#wiki-pre-load').addClass("fadeOut");
        }
    });

    function fetchWiki(name) {
        console.log("Fetching Wikipedia for name:", name);
        var formattedName = name.replace(/\s+/g, '_');
        console.log("Formatted name for URL:", formattedName);
        
        getWikiSummary(formattedName).done(function(data) {
            console.log("Wikipedia API response:", data);
            
            // Check if the response has a summary property
            if (!data.error && data.summary) {
                wikiSummaryData[formattedName] = data.summary;
                // Create HTML with both summary and Wikipedia link
                var wikiHtml = '<div class="wiki-summary">';
                wikiHtml += '<p>' + data.summary + '</p>';
                if (data.wikipediaLink) {
                    wikiHtml += '<hr>';
                    wikiHtml += '<p class="text-center">';
                    wikiHtml += '<a href="' + data.wikipediaLink + '" target="_blank" class="btn btn-outline-primary btn-sm">';
                    wikiHtml += '<i class="fab fa-wikipedia-w"></i> Read full article on Wikipedia';
                    wikiHtml += '</a>';
                    wikiHtml += '</p>';
                }
                wikiHtml += '</div>';
                $('#wiki-modal-body').html(wikiHtml);
            } else if (!data.error && data.extract) {
                // Alternative property name that might be returned
                wikiSummaryData[formattedName] = data.extract;
                $('#wiki-modal-body').html('<p>' + data.extract + '</p>');
            } else {
                console.log("Error or no summary in response:", data.error || "No summary property");
                $('#wiki-modal-body').html('<p class="text-center text-muted">Wikipedia summary not available for this country.</p>');
            }
        }).fail(function(err) {
            console.error("AJAX fail:", err);
            $('#wiki-modal-body').html('<p class="text-center text-danger">Error: Failed to fetch Wikipedia data.</p>');
        }).always(function() {
            $('#wiki-pre-load').addClass("fadeOut");
        });
    }
}
// Event listener for when the Wiki modal is shown
$('#wikiModal').on('show.bs.modal', function() {
    // Get the selected country code from the dropdown
    var selectedCountryCode = $('#countrySelect').val();
    // Populate the Wikipedia summary modal based on the selected country code
    populateWikiModal(selectedCountryCode);
});

// Event listener for when the Wiki modal is hidden
$('#wikiModal').on('hidden.bs.modal', function(e) {
    // Clear modal content
    $('#wiki-modal-body').html('');
});

/* Commented out as this API (newsapi) does not contain news thumbnail images.
// Function to fetch news for the selected country
function fetchNews(countryCode) {
    return $.ajax({
        url: 'libs/php/getNews.php',
        type: 'GET',
        dataType: 'json',
        data: {
            countryCode: countryCode
        }
    });
}

// Function to populate the news modal with fetched news data
function populateNewsModal(countryCode) {
    // Show pre-loader while fetching news
    $('#news-pre-load').removeClass("fadeOut");

    // Fetch news for the selected country
    fetchNews(countryCode).done(function(data) {
        if (!data.error) {
            // Update the news items in the modal
            for (var i = 0; i < Math.min(5, data.articles.length); i++) {
                var article = data.articles[i];
                $('#articleImage' + (i + 1)).attr('src', article.urlToImage);
                $('#articleHeadline' + (i + 1)).attr('href', article.url).text(article.title);
                $('#articleSource' + (i + 1)).text(article.source.name);
            }
        } else {
            // Display error message if news not found
            $('#news-modal-body').html('<p>Error: News data not found</p>');
        }
    }).fail(function(jqXHR, textStatus, errorThrown) {
        // Display error message if request fails
        $('#news-modal-body').html('<p>Error: Failed to fetch news data</p>');
    }).always(function() {
        // Hide pre-loader after fetching news
        $('#news-pre-load').addClass("fadeOut");
    });
}

// Event listener for when the news modal is shown
$('#newsModal').on('show.bs.modal', function() {
    // Get the selected country code from the dropdown
    var selectedCountryCode = $('#countrySelect').val();
    // Populate the news modal based on the selected country code
    populateNewsModal(selectedCountryCode);
}); */

// Function to preload images
function preloadImages(articles) {
    var images = [];
    for (var i = 0; i < articles.length; i++) {
        if (articles[i].image_url) {
            images[i] = new Image();
            images[i].src = articles[i].image_url;
        }
    }
}

// Function to fetch news for the selected country
function fetchNews(countryCode) {
    return $.ajax({
        url: 'libs/php/getNewsData.php',
        type: 'GET',
        dataType: 'json',
        data: {
            country: countryCode
        }
    });
}

// Function to populate the news modal with fetched news data
function populateNewsModal(countryCode) {
    // Show pre-loader while fetching news
    $('#news-pre-load').removeClass("fadeOut");

    // Fetch news for the selected country
    fetchNews(countryCode).done(function(data) {
        if (!data.error) {
            // Preload images
            preloadImages(data.results);

            // Update the news items in the modal
            for (var i = 0; i < Math.min(5, data.results.length); i++) {
                var article = data.results[i];
                $('#articleImage' + (i + 1)).attr('src', article.image_url);
                $('#articleHeadline' + (i + 1)).attr('href', article.link).text(article.title);
                $('#articleSource' + (i + 1)).text(article.source_id);
            }
        } else {
            // Display error message if news not found
            $('#news-modal-body').html('<p>Error: News data not found</p>');
        }
    }).fail(function(jqXHR, textStatus, errorThrown) {
        // Display error message if request fails
        $('#news-modal-body').html('<p>Error: Failed to fetch news data</p>');
    }).always(function() {
        // Hide pre-loader after fetching news
        $('#news-pre-load').addClass("fadeOut");
    });
}

// Event listener for when the news modal is shown
$('#newsModal').on('show.bs.modal', function() {
    // Get the selected country code from the dropdown
    var selectedCountryCode = $('#countrySelect').val();
    // Populate the news modal based on the selected country code
    populateNewsModal(selectedCountryCode);
});



// Function to display toast messages
function showToast(message, duration, close) {
    Toastify({
        text: message,
        duration: duration,
        newWindow: true,
        close: close,
        gravity: "top", // `top` or `bottom`
        position: "center", // `left`, `center` or `right`
        stopOnFocus: true, // Prevents dismissing of toast on hover
        style: {
            background: "#004687"
        },
        onClick: function () {} // Callback after click
    }).showToast();
}
