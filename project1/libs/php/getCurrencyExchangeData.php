<?php
//libs/php/getCurrencyExchange.php

// Enables error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Function to fetch currency and exchange rate details for a specific country
function getCurrencyExchangeDetails() {
    
    $appId = 'd3b99d7548d24eeba6a035f31b964ba9';

    // API endpoint for currency and exchange rate data
    $exchangeApiEndpoint = "https://openexchangerates.org/api/latest.json?app_id=$appId&base=USD";
    // API endpoint for currency list
    $currenciesApiEndpoint = "https://openexchangerates.org/api/currencies.json";

    // Initialises cURL session for exchange data
    $chExchange = curl_init($exchangeApiEndpoint);
    // Initialises cURL session for currencies list
    $chCurrencies = curl_init($currenciesApiEndpoint);

    // Sets cURL options for exchange data
    curl_setopt($chExchange, CURLOPT_RETURNTRANSFER, true);
    // Sets cURL options for currencies list
    curl_setopt($chCurrencies, CURLOPT_RETURNTRANSFER, true);

    // Executes cURL session for exchange data and get the response
    $responseExchange = curl_exec($chExchange);
    // Executes cURL session for currencies list and get the response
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

    // Merges the exchange rates with currency codes
    $mergedData = [];
    foreach ($exchangeData['rates'] as $currencyCode => $exchangeRate) {
        if (isset($currenciesData[$currencyCode])) {
            $mergedData[$currencyCode] = [
                'currency' => $currenciesData[$currencyCode],
                'exchangeRateToUSD' => $exchangeRate
            ];
        }
    }

    // To Return the merged data
    return $mergedData;
}

// Example usage:
$result = getCurrencyExchangeDetails();
// To Set the header to indicate JSON content
header('Content-Type: application/json');
// To Return the result as JSON
echo json_encode($result);
?>
