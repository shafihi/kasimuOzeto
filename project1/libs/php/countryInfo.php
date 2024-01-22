<?php
// libs/php/countryInfo.php

// Function to fetch country information by latitude and longitude
function getCountryInfo($latitude, $longitude) {
    $geoNamesUsername = 'shafihi';

    // GeoNames API endpoint for reverse geocoding
    $apiEndpoint = "http://api.geonames.org/countryCodeJSON?lat=$latitude&lng=$longitude&username=$geoNamesUsername";

    // Initialises cURL session
    $ch = curl_init($apiEndpoint);

    // Set cURL options
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

    // Executes cURL session and get the response
    $response = curl_exec($ch);

    // Checks for cURL errors
    if (curl_errno($ch)) {
        // Handles cURL error
        return ['error' => 'Failed to fetch country information.'];
    }

    // Closes cURL session
    curl_close($ch);

    // Decodes the JSON response
    $countryInfo = json_decode($response, true);

    return $countryInfo;
}

// Checks if latitude and longitude are provided in the request
if (isset($_GET['latitude']) && isset($_GET['longitude'])) {
    $latitude = $_GET['latitude'];
    $longitude = $_GET['longitude'];
    
    $countryInfo = getCountryInfo($latitude, $longitude);

    // Returns JSON response
    header('Content-Type: application/json');
    echo json_encode($countryInfo);
} else {
    // Handles the case when latitude and longitude are not provided
    echo 'Latitude and longitude not provided.';
}
?>
