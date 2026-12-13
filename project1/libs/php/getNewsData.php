<?php
require_once __DIR__ . '/getSecret.php';
// Function to fetch news from NewsData.io API
function fetchNews($country) {
    // Your API key
    $apiKey = getSecret('NEWSDATA_KEY');
    if (!$apiKey) {
        return json_encode(['error' => 'News API key is not configured']);
    }

    // API endpoint URL for fetching news
    $url = "https://newsdata.io/api/1/news?apikey={$apiKey}&country={$country}";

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
        return json_encode(['error' => 'Failed to fetch news']);
    } else {
        // Decode the response to an associative array
        $newsData = json_decode($response, true);

        // Check if the response status is success
        if (isset($newsData['status']) && $newsData['status'] === 'success') {
            // Filter out articles with empty or null 'image_url'
            $filteredArticles = array_filter($newsData['results'], function($article) {
                return !empty($article['image_url']);
            });

            // Assign filtered articles to news data
            $newsData['articles'] = array_values($filteredArticles);

            // Outputs the news data as JSON
            header('Content-Type: application/json');
            return json_encode($newsData);
        } else {
            // If status is not success, return error message
            return json_encode(['error' => 'Failed to fetch news data']);
        }
    }

    // Close cURL session
    curl_close($curl);
}

// Checks if country code is provided
if (isset($_GET['country'])) {
    $country = $_GET['country'];
    
    // Fetch news for the specified country
    $newsData = fetchNews($country);

    // Outputs the news data
    echo $newsData;
} else {
    // If country code parameter is missing
    echo json_encode(['error' => 'Country code is required.']);
}
?>
