<?php
// libs/php/countryInfo.php

// Function to fetch country information by latitude and longitude
function getCountryInfo($latitude, $longitude) {
    $geoNamesUsername = 'shafihi';

    if (!$latitude || !$longitude) {
        return ['error' => 'Latitude and longitude not provided.'];
    }

    // GeoNames API endpoint for reverse geocoding
    $apiEndpoint = "http://api.geonames.org/countryCodeJSON?lat=$latitude&lng=$longitude&username=$geoNamesUsername";

    // Initializes cURL session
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

    if (!isset($countryInfo['countryCode'])) {
        return ['error' => 'Country information not found.'];
    }

    // Get additional country details
    $countryDetails = getCountryDetails($countryInfo['countryCode']);

    // Merge the details into the original response
    return array_merge($countryInfo, $countryDetails);
}



// Function to fetch additional country details by country code
// Function to fetch additional country details by country code
function getCountryDetails($countryCode) {
    $geoNamesUsername = 'shafihi';

    if (!$countryCode) {
        return ['error' => 'Country code not provided.'];
    }

    // GeoNames API endpoint for country information with additional details
    $apiEndpoint = "http://api.geonames.org/countryInfoJSON?country=$countryCode&formatted=true&username=$geoNamesUsername";

    // Initialize cURL session
    $ch = curl_init($apiEndpoint);

    // Set cURL options
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

    // Execute cURL session and get the response
    $response = curl_exec($ch);

    // Check for cURL errors
    if (curl_errno($ch)) {
        // Handle cURL error
        return ['error' => 'Failed to fetch country information.'];
    }

    // Close cURL session
    curl_close($ch);

    // Decode the JSON response
    $countryInfo = json_decode($response, true);

    // Extract the required details (capital, population, continentName, currencyCode)
    $details = [
        'capital' => $countryInfo['geonames'][0]['capital'] ?? null,
        'population' => $countryInfo['geonames'][0]['population'] ?? null,
        'continentName' => $countryInfo['geonames'][0]['continentName'] ?? null,
        'currencyCode' => $countryInfo['geonames'][0]['currencyCode'] ?? null,
    ];

    return array_merge($countryInfo, $details);
}


// Checks if latitude and longitude are provided in the request
if (isset($_GET['latitude']) && isset($_GET['longitude'])) {
    $latitude = $_GET['latitude'];
    $longitude = $_GET['longitude'];
    
    $countryInfo = getCountryInfo($latitude, $longitude);

    // Returns JSON response
    header('Content-Type: application/json');
    echo json_encode($countryInfo);
} elseif (isset($_GET['countryCode'])) {
    // Checks if country code is provided in the request
    $countryCode = $_GET['countryCode'];

    $countryDetails = getCountryDetails($countryCode);

    // Returns JSON response
    header('Content-Type: application/json');
    echo json_encode($countryDetails);
} else {
    // Handles the case when latitude, longitude, and country code are not provided
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Latitude and longitude not provided. Country code not provided.']);
}
?>
