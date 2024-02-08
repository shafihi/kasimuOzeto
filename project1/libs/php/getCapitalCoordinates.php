<?php
// libs/php/getCapitalCoordinates

// Function to fetch the coordinates of the capital city based on the country code
function getCapitalCoordinates($countryCode) {
    $geoNamesUsername = 'shafihi';

    if (!$countryCode) {
        return ['error' => 'Country code not provided.'];
    }

    // GeoNames API endpoint for country information with additional details
    $apiEndpoint = "http://api.geonames.org/searchJSON?country=$countryCode&featureCode=PPLC&maxRows=1&username=$geoNamesUsername";

    // Initialises cURL session
    $ch = curl_init($apiEndpoint);

    // Set cURL options
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

    // Executes cURL session and get the response
    $response = curl_exec($ch);

    // Checks for cURL errors
    if (curl_errno($ch)) {
        // Handle cURL error
        return json_encode(['error' => 'Failed to fetch capital city coordinates.']);
    }

    // Closes cURL session
    curl_close($ch);

    // Decodes the JSON response
    $cityInfo = json_decode($response, true);

    if (!isset($cityInfo['geonames'][0]['lat']) || !isset($cityInfo['geonames'][0]['lng'])) {
        return json_encode(['error' => 'Capital city coordinates not found.']);
    }

    // Extracts the latitude and longitude of the capital city
    $coordinates = [
        'latitude' => $cityInfo['geonames'][0]['lat'],
        'longitude' => $cityInfo['geonames'][0]['lng']
    ];

    return json_encode($coordinates);
}

// Check if countryCode is provided in the query string
if (isset($_GET['countryCode'])) {
    $countryCode = $_GET['countryCode'];
    // Fetch capital coordinates for the provided country code
    echo getCapitalCoordinates($countryCode);
} else {
    // If countryCode is not provided, return an error message
    echo json_encode(['error' => 'Country code not provided.']);
}

?>
