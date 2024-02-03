// libs/js/leafletMap.js

// Variable to track if map rendering is complete
var mapRendered = false;

// Declares map as a global variable
var map;

// To keep track of the current tile layer
var currentTileLayer;

// To keep track of the airports layer
var airportsLayer;

// Function to show loader for 5 seconds only on page load
function showLoader() {
    var loaderOverlay = document.getElementById('loaderOverlay');
    if (!mapRendered) { // Checks if map rendering is complete
        loaderOverlay.style.display = 'flex';
        // Hides loader after 5 seconds only on page load
        setTimeout(function () {
            hideLoader();
        }, 5000); // 5000 milliseconds = 5 seconds
    }
}

// Function to hide loader
function hideLoader() {
    var loaderOverlay = document.getElementById('loaderOverlay');
    loaderOverlay.style.display = 'none';
}

// Initialising the Leaflet map
map = L.map('map', {
    maxBounds: [
        [-90, -180], // Southwest coordinates (bottom-left)
        [90, 180]    // Northeast coordinates (top-right)
    ],
    minZoom: 2,    // Sets the minimum zoom level
    maxZoom: 18,   // Sets the maximum zoom level 
    worldCopyJump: false, // Prevents duplication of maps on the horizontal plane
    maxBoundsViscosity: 1.0 // Limits movement of the map within the specified bounds
});

// To Add a tile layer (default: OpenStreetMap)
var defaultTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Assigns the default tile layer as the current tile layer
currentTileLayer = defaultTileLayer;

// Adds EasyButton for additional functionality - Country Info
var countryInfoBtn = L.easyButton({
    states: [{
        stateName: 'default',
        icon: '<img src="libs/img/info.gif" style="width: 25px; height: 25px;">', // Path to the icon image
        title: 'Show Country Info',
        onClick: function(btn, map) {
            console.log('Country Info button clicked!');

            // Gets the selected country code from the dropdown
            var selectedCountryCode = document.getElementById('countrySelect').value;

            // Checks if a country is selected
            if (!selectedCountryCode || selectedCountryCode === 'Select a Country') {
                displayCountrySelectAlert();
                return; // Stops execution if no country is selected
            }

            // Shows loader overlay with spinner
            showLoaderWithSpinner();

            // Calls the function to display the modal with country data after a delay
            setTimeout(function () {
                displayCountryData(selectedCountryCode);
            }, 1000); // Adjusts the delay if needed
        }
    }]
}).addTo(map);

// Adds EasyButton for toggling map views
var mapToggleBtn = L.easyButton({
    states: [{
        stateName: 'default',
        icon: '<img src="libs/img/map_view.png" style="width: 25px; height: 25px;">', // Path to the icon image
        title: 'Toggle Map View',
        onClick: function(btn, map) {
            console.log('Toggle Map View button clicked!');
            toggleMapView();
        }
    }]
}).addTo(map);

// Sets position of mapToggleBtn to top right
mapToggleBtn.setPosition('topright');

// Adds EasyButton for toggling airports layer visibility
var airportsToggleBtn = L.easyButton({
    states: [{
        stateName: 'default',
        icon: '<img src="libs/img/airport.png" style="width: 25px; height: 25px;">', // Path to the icon image
        title: 'Toggle Airports',
        onClick: function(btn, map) {
            console.log('Toggle Airports button clicked!');
            toggleAirportsLayer();
        }
    }]
}).addTo(map);

// Sets position of airportsToggleBtn to top right
airportsToggleBtn.setPosition('topright');

// Function to toggle map view between default and satellite
function toggleMapView() {
    if (currentTileLayer === defaultTileLayer) {
        // To switch to satellite view
        map.removeLayer(defaultTileLayer);
        var satelliteTileLayer = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains:['mt0','mt1','mt2','mt3']
        }).addTo(map);
        currentTileLayer = satelliteTileLayer;
    } else {
        // To switch back to default view
        map.removeLayer(currentTileLayer);
        defaultTileLayer.addTo(map);
        currentTileLayer = defaultTileLayer;
    }
}

// Function to toggle visibility of airports layer
function toggleAirportsLayer() {
    if (map.hasLayer(airportsLayer)) {
        map.removeLayer(airportsLayer);
    } else {
        map.addLayer(airportsLayer);
    }
}

// Function to update map with country borders and additional layers
function updateMap(countryCode) {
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
        url: 'libs/php/countryBorders.php',
        dataType: 'json',
        success: function (bordersData) {
            // To Create a Leaflet GeoJSON layer from the received data
            var bordersLayer = L.geoJSON(bordersData, {
                style: {
                    color: '#3388ff',  // Border color for highlighted country
                    weight: 2          // Border weight for highlighted country
                }
            });

            // To Add the GeoJSON layer to the map
            bordersLayer.addTo(map);

            if (countryCode) {
                // To Find the selected country feature
                var selectedCountry = bordersData.features.find(country => country.properties.iso_a2 === countryCode);

                if (selectedCountry) {
                    // Highlights the selected country
                    L.geoJSON(selectedCountry, {
                        style: {
                            color: '#ff0000',  // Highlights color for selected country
                            weight: 3          // Highlights weight for selected country
                        }
                    }).addTo(map);

                    // To Calculate bounds based on the selected country feature
                    var bounds = L.geoJSON(selectedCountry).getBounds();

                    // To Zoom and pan the map 
                    map.fitBounds(bounds, { padding: [10, 10], maxZoom: 12 }); 
                }
            }

            // To Set map rendering flag to true only on page load
            if (isPageLoad) {
                mapRendered = true;
            }

            // To Hide loader only on page load
            if (isPageLoad) {
                hideLoader();
            }

        },
        error: function (error) {
            console.error('Error fetching country borders:', error);

        }
    });

   // Adding a GeoJSON layer for airports or other features
$.ajax({
    url: 'libs/osm-world-airports@babel.geojson', // Path to the GeoJSON file
    dataType: 'json',
    success: function (airportData) {
        // Creates a Leaflet GeoJSON layer for airports
        airportsLayer = L.geoJSON(airportData, {
            pointToLayer: function (feature, latlng) {
                return L.circleMarker(latlng, {
                    radius: 8,
                    fillColor: "#ff7800",
                    color: "#000",
                    weight: 1,
                    opacity: 1,
                    fillOpacity: 0.8
                }).bindPopup(feature.properties.name);
            }
        });

        // Adds the GeoJSON layer to the map
        // To make the airport markers initially hidden
        airportsLayer.addTo(map);
        map.removeLayer(airportsLayer);
    },
    error: function (error) {
        console.error('Error fetching airport data:', error);
    }
});

}

// Function to set the user's current location on page load
function setCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                const { latitude, longitude } = position.coords;

                // Adds marker for current location
                var marker = L.marker([latitude, longitude]).addTo(map);
                
                // Fetches city name using reverse geocoding
                $.ajax({
                    url: 'https://nominatim.openstreetmap.org/reverse',
                    data: {
                        format: 'json',
                        lat: latitude,
                        lon: longitude,
                        zoom: 18
                    },
                    dataType: 'json',
                    success: function (data) {
                        const cityName = data.address.city || data.address.town || data.address.village || data.address.hamlet;
                        marker.bindPopup(`<b>Your current location:</b><br>${cityName}`).openPopup();
                    },
                    error: function (error) {
                        console.error('Error fetching city data:', error);
                        marker.bindPopup("<b>Your current location</b>").openPopup(); // Shows default popup if city name not available
                    }
                });

                $.ajax({
                    url: 'libs/php/countryInfo.php',
                    data: { latitude: latitude, longitude: longitude },
                    dataType: 'json',
                    success: function (data) {
                        const countryCode = data.countryCode;
                        updateMap(countryCode);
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

// Event listener for country select change
document.getElementById('countrySelect').addEventListener('change', function () {
    var selectedCountryCode = this.value;
    updateMap(selectedCountryCode);
});

// Function to determine and set the user's current location on page load
document.addEventListener('DOMContentLoaded', function () {
    setCurrentLocation();
    updateMap(null); // Triggers initial map update without highlighting any country
});
