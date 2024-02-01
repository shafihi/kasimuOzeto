<?php

// WeatherAPI.com API key
$apiKey = 'dfc3972720fe4d44873161240240102';

// Function to fetch weather forecast data for a specific location using latitude and longitude
function fetchWeatherForecast($latitude, $longitude) {
    global $apiKey;

    // Construct the API URL
    $url = "http://api.weatherapi.com/v1/forecast.json?key={$apiKey}&q={$latitude},{$longitude}&days=3";

    // Initialize cURL session
    $ch = curl_init();

    // Set cURL options
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); 

    // Execute cURL session
    $response = curl_exec($ch);

    // Check for errors
    if (curl_errno($ch)) {
        $error = curl_error($ch);
        curl_close($ch);
        return json_encode(array('error' => 'Failed to fetch weather forecast data: ' . $error));
    }

    // Close cURL session
    curl_close($ch);

    // Return the response
    return $response;
}

// Check if latitude and longitude are provided
if (isset($_GET['latitude']) && isset($_GET['longitude'])) {
    $latitude = $_GET['latitude'];
    $longitude = $_GET['longitude'];

    // Fetch weather forecast data for the specified location
    $weatherForecastData = fetchWeatherForecast($latitude, $longitude);

    // Output the weather forecast data as JSON
    header('Content-Type: application/json');
    echo $weatherForecastData;
} else {
    // Latitude and/or longitude parameters are missing
    echo json_encode(array('error' => 'Latitude and longitude are required.'));
}

?>
