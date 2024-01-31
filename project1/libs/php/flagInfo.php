<?php
// libs/php/flagInfo.php
function fetchFlagImageUrl($countryCode) {
    // Base URL for the flag API
    $baseUrl = 'https://flagcdn.com/';

    // Converts country code to lowercase
    $countryCode = strtolower($countryCode);

    // Size of the flag (e.g., 64x48)
    $size = '64x48';

    // Construct the URL for the flag image
    $url = "{$baseUrl}{$size}/{$countryCode}.png";

    // Initialises cURL session
    $curl = curl_init();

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
        return ['error' => 'Failed to fetch flag image'];
    } else {
        // Closes cURL session
        curl_close($curl);

        // Returns the flag image URL in a JSON response
        return ['flagUrl' => $url];
    }
}

// Example usage:
$countryCode = $_GET['countryCode']; 
$response = fetchFlagImageUrl($countryCode);
echo json_encode($response);
?>
