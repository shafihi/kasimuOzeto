<?php
// libs/php/getCountryInfo.php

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

    // Decodes the JSON response
    $countryInfo = json_decode($response, true);

    if (!isset($countryInfo['countryCode'])) {
        return ['error' => 'Country information not found.'];
    }

    // To Get additional country details
    $countryDetails = getCountryDetails($countryInfo['countryCode']);

    // To Merge the details into the original response
    return array_merge($countryInfo, $countryDetails);
}

// Function to fetch additional country details by country code
function getCountryDetails($countryCode) {
    $specialCountryDetails = [
        'X-NC' => [
            'countryName' => 'Northern Cyprus',
            'capital' => 'North Nicosia (Lefkoşa)',
            'continentName' => 'Europe',
            'languages' => 'Turkish',
            'currencyCode' => 'TRY',
            'isoAlpha2' => null,
            'isoAlpha3' => null,
            'population' => null,
            'area' => null,
            'postalCodeFormat' => null
        ],
        'X-SO' => [
            'countryName' => 'Somaliland',
            'capital' => 'Hargeisa',
            'continentName' => 'Africa',
            'languages' => 'Somali, Arabic',
            'currencyCode' => 'SLSH',
            'isoAlpha2' => null,
            'isoAlpha3' => null,
            'population' => null,
            'area' => null,
            'postalCodeFormat' => null
        ]
    ];

    if (isset($specialCountryDetails[$countryCode])) {
        return $specialCountryDetails[$countryCode];
    }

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
        // Handle cURL error
        return ['error' => 'Failed to fetch country information.'];
    }

    // Decodes the JSON response
    $countryInfo = json_decode($response, true);

    // Extracts the required details
    $details = [
        'countryName' => $countryInfo['geonames'][0]['countryName'] ?? null,
        'capital' => $countryInfo['geonames'][0]['capital'] ?? null,
        'continentName' => $countryInfo['geonames'][0]['continentName'] ?? null,
        'languages' => $countryInfo['geonames'][0]['languages'] ?? null,
        'currencyCode' => $countryInfo['geonames'][0]['currencyCode'] ?? null,
        'isoAlpha2' => $countryInfo['geonames'][0]['countryCode'] ?? null,
        'isoAlpha3' => $countryInfo['geonames'][0]['isoAlpha3'] ?? null,
        'population' => $countryInfo['geonames'][0]['population'] ?? null,
        'area' => $countryInfo['geonames'][0]['areaInSqKm'] ?? null,
        'postalCodeFormat' => $countryInfo['geonames'][0]['postalCodeFormat'] ?? null,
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
