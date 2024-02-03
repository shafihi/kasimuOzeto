<?php

// WeatherAPI.com API key
$apiKey = 'dfc3972720fe4d44873161240240102';

// Function to fetch weather forecast data for a specific location using latitude and longitude
function fetchWeatherForecast($latitude, $longitude) {
    global $apiKey;

    // Constructing the API URL
    $url = "http://api.weatherapi.com/v1/forecast.json?key={$apiKey}&q={$latitude},{$longitude}&days=8";

    // Initialises cURL session
    $ch = curl_init();

    // Sets cURL options
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); 

    // Executes cURL session
    $response = curl_exec($ch);

    // Checks for errors
    if (curl_errno($ch)) {
        $error = curl_error($ch);
        curl_close($ch);
        return json_encode(array('error' => 'Failed to fetch weather forecast data: ' . $error));
    }

    // Closes cURL session
    curl_close($ch);

    // Returns the response
    return $response;
}

// Checks if latitude and longitude are provided
if (isset($_GET['latitude']) && isset($_GET['longitude'])) {
    $latitude = $_GET['latitude'];
    $longitude = $_GET['longitude'];

    // Fetches weather forecast data for the specified location
    $weatherForecastData = fetchWeatherForecast($latitude, $longitude);

    // Outputs the weather forecast data as JSON
    header('Content-Type: application/json');
    echo $weatherForecastData;
} else {
    // If Latitude and/or longitude parameters are missing
    echo json_encode(array('error' => 'Latitude and longitude are required.'));
}

?>
