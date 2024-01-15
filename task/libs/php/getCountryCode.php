<?php
// getCountryCode.php

// CORS headers 
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Getting parameters from the request
$lat = isset($_GET['lat']) ? $_GET['lat'] : null;
$lng = isset($_GET['lng']) ? $_GET['lng'] : null;

// Validating parameters
if (!$lat || !$lng) {
    echo json_encode(array('status' => array('code' => '400', 'name' => 'error', 'description' => 'Invalid parameters')));
    exit();
}

// Making API call to GeoNames CountryCode API using cURL
$apiUrl = "http://api.geonames.org/countryCodeJSON?lat=$lat&lng=$lng&username=shafihi";

$ch = curl_init(); // Initialising cURL session

// Setting cURL options
curl_setopt($ch, CURLOPT_URL, $apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);

// Executing cURL session and fetch the response
$response = curl_exec($ch);

// Checking for cURL errors
if (curl_errno($ch)) {
    $error = array('status' => array('code' => '500', 'name' => 'error', 'description' => 'cURL error', 'curl_error' => curl_error($ch)));
    echo json_encode($error);
    exit();
}

// Closing cURL session
curl_close($ch);

// Decoding the response
$decodedResponse = json_decode($response, true);

// Checking for JSON decoding errors
if ($decodedResponse === null && json_last_error() !== JSON_ERROR_NONE) {
    echo json_encode(array('status' => array('code' => '500', 'name' => 'error', 'description' => 'JSON decoding error', 'json_error' => json_last_error_msg())));
    exit();
}

// Outputting the result
echo json_encode($decodedResponse);
?>
