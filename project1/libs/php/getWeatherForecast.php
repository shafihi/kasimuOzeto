<?php
require_once __DIR__ . '/getSecret.php';

// WeatherAPI.com API key
$apiKey = getSecret('WEATHERAPI_KEY');

// Function to fetch weather forecast data for a specific location using latitude and longitude
function fetchWeatherForecast($latitude, $longitude) {
    global $apiKey;

    // Constructing the API URL
    $url = "http://api.weatherapi.com/v1/forecast.json?key={$apiKey}&q={$latitude},{$longitude}&days=3";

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

    // Decode the response
    $data = json_decode($response, true);

    // Extract necessary information
    $location = array(
        'name' => $data['location']['name'],
        'region' => $data['location']['region'],
        'country' => $data['location']['country'],
        'lat' => $data['location']['lat'],
        'lon' => $data['location']['lon']
    );

    $current = array(
        'temp_c' => $data['current']['temp_c'],
        'condition' => array(
            'text' => $data['current']['condition']['text'],
            'icon' => $data['current']['condition']['icon']
        ),
        'is_day' => $data['current']['is_day']
    );

    $forecast = array();
    foreach ($data['forecast']['forecastday'] as $day) {
        $forecast[] = array(
            'date' => $day['date'],
            'day' => array(
                'maxtemp_c' => $day['day']['maxtemp_c'],
                'mintemp_c' => $day['day']['mintemp_c'],
                'condition' => array(
                    'text' => $day['day']['condition']['text'],
                    'icon' => $day['day']['condition']['icon']
                )
            )
        );
    }

    // Combine data into final array
    $weatherData = array(
        'location' => $location,
        'current' => $current,
        'forecast' => $forecast
    );

    // Return JSON-encoded data
    return json_encode($weatherData);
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
