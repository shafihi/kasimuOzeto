<?php
// Enable error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Function to fetch currency and exchange rate details for a specific country
function getCurrencyExchangeDetails($countryCode) {
    // Replace 'YOUR_APP_ID' with your actual App ID from Open Exchange Rates
    $appId = 'd3b99d7548d24eeba6a035f31b964ba9';

    // Check if country code is provided
    if (!$countryCode) {
        return ['error' => 'Country code not provided.'];
    }

    // API endpoint for currency and exchange rate data
    $exchangeApiEndpoint = "https://openexchangerates.org/api/latest.json?app_id=$appId&base=USD";
    // API endpoint for currency list
    $currenciesApiEndpoint = "https://openexchangerates.org/api/currencies.json";

    // Initialize cURL session for exchange data
    $chExchange = curl_init($exchangeApiEndpoint);
    // Initialize cURL session for currencies list
    $chCurrencies = curl_init($currenciesApiEndpoint);

    // Set cURL options for exchange data
    curl_setopt($chExchange, CURLOPT_RETURNTRANSFER, true);
    // Set cURL options for currencies list
    curl_setopt($chCurrencies, CURLOPT_RETURNTRANSFER, true);

    // Execute cURL session for exchange data and get the response
    $responseExchange = curl_exec($chExchange);
    // Execute cURL session for currencies list and get the response
    $responseCurrencies = curl_exec($chCurrencies);

    // Checks for cURL errors for exchange data
    if (curl_errno($chExchange)) {
        // Handles cURL error
        return ['error' => 'Failed to fetch currency exchange data.'];
    }
    // Checks for cURL errors for currencies list
    if (curl_errno($chCurrencies)) {
        // Handles cURL error
        return ['error' => 'Failed to fetch currencies list.'];
    }

    // Closes cURL session for exchange data
    curl_close($chExchange);
    // Closes cURL session for currencies list
    curl_close($chCurrencies);

    // Decodes the JSON responses
    $exchangeData = json_decode($responseExchange, true);
    $currenciesData = json_decode($responseCurrencies, true);

    if (!isset($exchangeData['rates'])) {
        return ['error' => 'Currency exchange data not found.'];
    }

    // Extracts the currency and exchange rate for the provided country code
    $currency = isset($exchangeData['rates'][$countryCode]) ? $exchangeData['rates'][$countryCode] : null;

    // Return currency and currencies list
    return ['currency' => $currency, 'currenciesList' => $currenciesData];
}

// Example usage:
$countryCode = 'USD'; // Replace with the actual country code
$result = getCurrencyExchangeDetails($countryCode);
print_r($result);

?>
