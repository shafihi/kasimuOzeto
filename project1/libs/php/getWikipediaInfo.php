<?php
// libs/php/getWikipediaInfo.php

// Gets the country name from the request
$countryName = $_GET['countryName'];

// URL to fetch Wikipedia data for the country
$url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' . urlencode($countryName);

// Initialises cURL session
$curl = curl_init();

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

// Executes cURL request
$response = curl_exec($curl);

// Checks for errors
if ($response === false) {
    echo json_encode(['error' => 'Failed to fetch Wikipedia data']);
} else {
    // Parses response and extract the Wikipedia link and summary
    $data = json_decode($response, true);
    if (isset($data['content_urls']['desktop']['page']) && isset($data['extract'])) {
        // Extracts the Wikipedia link and summary
        $wikipediaLink = $data['content_urls']['desktop']['page'];
        $summary = $data['extract'];
        
        // Return the Wikipedia link and summary as JSON
        echo json_encode(['wikipediaLink' => $wikipediaLink, 'summary' => $summary]);
    } else {
        echo json_encode(['error' => 'Wikipedia data not found']);
    }
}

// Closes cURL session
curl_close($curl);
?>
