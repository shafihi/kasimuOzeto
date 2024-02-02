<?php
// libs/news.php

// Function to fetch news from an API
function fetchNews($countryCode) {
    // Your API endpoint URL for fetching news
    $apiKey = '409912cac1304dbb964d62e51f49a057';
    $url = "https://newsapi.org/v2/top-headlines?country={$countryCode}&apiKey={$apiKey}";

    // Initialize cURL session
    $curl = curl_init();

    // Set User-Agent header
    $userAgent = 'Gazetteer/1.0'; // Replace 'YourAppName' with your application name
    curl_setopt($curl, CURLOPT_USERAGENT, $userAgent);

    // Set cURL options
    curl_setopt_array($curl, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 10,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
        CURLOPT_CUSTOMREQUEST => "GET",
        CURLOPT_HTTPHEADER => [
            "cache-control: no-cache"
        ],
    ]);

    // Execute cURL request
    $response = curl_exec($curl);

    // Check for errors
    if ($response === false) {
        return json_encode(['error' => 'Failed to fetch news']);
    } else {
        return $response;
    }

    // Close cURL session
    curl_close($curl);
}


// Check if country code is provided
if (isset($_GET['countryCode'])) {
    $countryCode = $_GET['countryCode'];
    
    // Fetch news for the specified country code
    $newsData = fetchNews($countryCode);

    // Output the news data as JSON
    header('Content-Type: application/json');
    echo $newsData;
} else {
    // Country code parameter is missing
    echo json_encode(['error' => 'Country code is required.']);
}
?>
