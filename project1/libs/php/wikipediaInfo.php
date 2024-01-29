<?php
// Get the country name from the request
$countryName = $_GET['countryName'];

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
        "cache-control: no-cache"
    ],
]);

// Execute cURL request
$response = curl_exec($curl);

// Check for errors
if ($response === false) {
    echo json_encode(['error' => 'Failed to fetch Wikipedia data']);
} else {
    // Parse response and extract the Wikipedia link
    $data = json_decode($response, true);
    if (isset($data['content_urls']['desktop']['page'])) {
        // Extract the Wikipedia link
        $wikipediaLink = $data['content_urls']['desktop']['page'];
        echo json_encode(['wikipediaLink' => $wikipediaLink]);
    } else {
        echo json_encode(['error' => 'Wikipedia link not found']);
    }
}

// Close cURL session
curl_close($curl);
?>
