<?php

header('Content-Type: application/json');

if (!isset($_GET['currency'])) {
    echo json_encode([
        'error' => 'Currency parameter missing'
    ]);
    exit;
}

$currencyCode = strtoupper($_GET['currency']);

$exchangeUrl = "https://api.frankfurter.dev/v1/latest?base=USD";
$currenciesUrl = "https://api.frankfurter.dev/v1/currencies";

$chExchange = curl_init($exchangeUrl);
$chCurrencies = curl_init($currenciesUrl);

curl_setopt($chExchange, CURLOPT_RETURNTRANSFER, true);
curl_setopt($chCurrencies, CURLOPT_RETURNTRANSFER, true);

$responseExchange = curl_exec($chExchange);
$responseCurrencies = curl_exec($chCurrencies);

if (curl_errno($chExchange)) {
    echo json_encode([
        'error' => curl_error($chExchange)
    ]);
    exit;
}

if (curl_errno($chCurrencies)) {
    echo json_encode([
        'error' => curl_error($chCurrencies)
    ]);
    exit;
}

curl_close($chExchange);
curl_close($chCurrencies);

$exchangeData = json_decode($responseExchange, true);
$currenciesData = json_decode($responseCurrencies, true);

if (!isset($exchangeData['rates'])) {

    echo json_encode([
        'error' => 'Exchange data unavailable',
        'rawResponse' => $responseExchange
    ]);

    exit;
}

// Add USD manually
$exchangeData['rates']['USD'] = 1.0;
$currenciesData['USD'] = 'US Dollar';

if (!isset($exchangeData['rates'][$currencyCode])) {
    echo json_encode([
        'error' => 'Currency not found'
    ]);
    exit;
}

echo json_encode([
    'rate' => $exchangeData['rates'][$currencyCode],
    'currencyName' => $currenciesData[$currencyCode] ?? $currencyCode
]);

?>