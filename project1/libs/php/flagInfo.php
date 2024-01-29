<?php

function fetchFlagImageUrl($countryCode) {
    // Base URL for the flag API
    $baseUrl = 'https://flagcdn.com/';

    // Convert country code to lowercase
    $countryCode = strtolower($countryCode);

    // Size of the flag (e.g., 64x48)
    $size = '64x48';

    // Construct the URL for the flag image
    $url = "{$baseUrl}{$size}/{$countryCode}.png";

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
        return ['error' => 'Failed to fetch flag image'];
    } else {
        // Close cURL session
        curl_close($curl);

        // Return the flag image URL in a JSON response
        return ['flagUrl' => $url];
    }
}

// Example usage:
$countryCode = $_GET['countryCode']; // Assuming the country code is passed as a GET parameter
$response = fetchFlagImageUrl($countryCode);
echo json_encode($response);
?>
