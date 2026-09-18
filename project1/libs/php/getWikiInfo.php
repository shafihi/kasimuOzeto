<?php
// libs/php/getWikiInfo.php

header('Content-Type: application/json');

// Get the country name from the request
$countryName = isset($_GET['countryName']) ? $_GET['countryName'] : '';

if (empty($countryName)) {
    echo json_encode(['error' => 'No country name provided']);
    exit;
}

// URL to fetch Wikipedia data for the country
$url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' . urlencode($countryName);

// Initialize cURL session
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
        "cache-control: no-cache",
        "User-Agent: GazetteerWebPortfolio/1.0 (https://yourwebsite.com; your-email@example.com)"
    ],
]);

// Execute cURL request
$response = curl_exec($curl);
$httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);

// Check for cURL errors
if ($response === false) {
    $error = curl_error($curl);
    curl_close($curl);
    echo json_encode(['error' => 'Failed to fetch Wikipedia data: ' . $error]);
    exit;
}

curl_close($curl);

// Check HTTP response code
if ($httpCode !== 200) {
    echo json_encode(['error' => 'Wikipedia page not found (HTTP ' . $httpCode . ')']);
    exit;
}

// Parse response
$data = json_decode($response, true);

// Check if we have the required data
if (isset($data['extract'])) {
    $result = [
        'summary' => $data['extract']
    ];
    
    // Add Wikipedia link if available
    if (isset($data['content_urls']['desktop']['page'])) {
        $result['wikipediaLink'] = $data['content_urls']['desktop']['page'];
    }
    
    echo json_encode($result);
} else {
    echo json_encode(['error' => 'Wikipedia summary not found for this country']);
}
?>