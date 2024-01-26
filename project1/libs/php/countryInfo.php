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

// Function to fetch country name by country code
function getCountryNameByCode($countryCode) {
    $geoNamesUsername = 'shafihi';

    if (!$countryCode) {
        return ['error' => 'Country code not provided.'];
    }

    // GeoNames API endpoint for country information
    $apiEndpoint = "http://api.geonames.org/countryInfoJSON?country=$countryCode&username=$geoNamesUsername";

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

    // Extracts and returns the country name
    return isset($countryInfo['countryName']) ? ['countryName' => $countryInfo['countryName']] : ['error' => 'Country name not found.'];
}

// Function to fetch additional country details by country code
function getCountryDetailsByCode($countryCode) {
    $geoNamesUsername = 'shafihi';

    if (!$countryCode) {
        return ['error' => 'Country code not provided.'];
    }

    // GeoNames API endpoint for country information with additional details
    $apiEndpoint = "http://api.geonames.org/countryInfoJSON?country=$countryCode&formatted=true&username=$geoNamesUsername";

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

    // Extracts the required details (capital, population, continentName)
    $details = [
        'capital' => $countryInfo['geonames'][0]['capital'] ?? null,
        'population' => $countryInfo['geonames'][0]['population'] ?? null,
        'continentName' => $countryInfo['geonames'][0]['continentName'] ?? null,
    ];

    return $details;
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

    $countryDetails = getCountryDetailsByCode($countryCode);

    // Returns JSON response
    header('Content-Type: application/json');
    echo json_encode($countryDetails);
} else {
    // Handles the case when latitude, longitude, and country code are not provided
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Latitude and longitude not provided. Country code not provided.']);
}
?>
