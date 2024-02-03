<?php
// libs/php/weatherInfo.php

// OpenWeather API key
$apiKey = '5fc7d66a1cc0c2041e1a08c18dcbd51a';

// Function to fetch weather data for a specific location using latitude and longitude
function fetchWeatherData($latitude, $longitude) {
    global $apiKey;

    // Constructs the API URL
    $url = "https://api.openweathermap.org/data/2.5/weather?lat={$latitude}&lon={$longitude}&appid={$apiKey}";

    // Initialises cURL session
    $ch = curl_init();

    // Sets cURL options
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); 

    // Executes the cURL request
    $response = curl_exec($ch);

    // Checks for errors
    if (curl_errno($ch)) {
        $error = curl_error($ch);
        curl_close($ch);
        return json_encode(array('error' => 'Failed to fetch weather data: ' . $error));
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

    // Fetches weather data for the specified location
    $weatherData = fetchWeatherData($latitude, $longitude);

    // Outputs the weather data as JSON
    header('Content-Type: application/json');
    echo $weatherData;
} else {
    // Latitude and/or longitude parameters are missing
    echo json_encode(array('error' => 'Latitude and longitude are required.'));
}

?>
