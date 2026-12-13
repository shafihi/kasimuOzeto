<?php
require_once __DIR__ . '/getSecret.php';
// libs/php/getNews.php

// Function to fetch news from an API
function fetchNews($countryCode) {
    //  API endpoint URL for fetching news
    $apiKey = getSecret('NEWSAPI_KEY');
    if (!$apiKey) {
        return json_encode(['error' => 'News API key is not configured']);
    }
    $url = "https://newsapi.org/v2/top-headlines?country={$countryCode}&apiKey={$apiKey}";

    // Initialises cURL session
    $curl = curl_init();

    // Sets User-Agent header
    $userAgent = 'Gazetteer/1.0'; 
    curl_setopt($curl, CURLOPT_USERAGENT, $userAgent);

    // Sets cURL options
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

    // Executes cURL request
    $response = curl_exec($curl);

    // Checks for errors
    if ($response === false) {
        return json_encode(['error' => 'Failed to fetch news']);
    } else {
        // Decode the response to an associative array
        $newsData = json_decode($response, true);

        // Check if the 'articles' key exists in the response
        if (isset($newsData['articles'])) {
            // Iterate through articles and add the 'urlToImage' property
            foreach ($newsData['articles'] as &$article) {
                // Check if 'urlToImage' exists before adding it
                if (!isset($article['urlToImage'])) {
                    $article['urlToImage'] = ''; // Set a default value if 'urlToImage' is missing
                }
            }
        }

        // Outputs the modified news data as JSON
        header('Content-Type: application/json');
        return json_encode($newsData);
    }

    // Closes cURL session
    curl_close($curl);
}

// Checks if country code is provided
if (isset($_GET['countryCode'])) {
    $countryCode = $_GET['countryCode'];
    
    // Fetches news for the specified country code
    $newsData = fetchNews($countryCode);

    // Outputs the news data as JSON
    echo $newsData;
} else {
    // If Country code parameter is missing
    echo json_encode(['error' => 'Country code is required.']);
}

?>
