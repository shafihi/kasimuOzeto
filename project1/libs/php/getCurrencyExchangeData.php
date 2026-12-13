<?php
require_once __DIR__ . '/getSecret.php';

header('Content-Type: application/json');

function respondWithError($message, $statusCode = 502, $details = null) {
    http_response_code($statusCode);
    header('Cache-Control: no-store');

    $response = ['error' => $message];
    if ($details !== null) {
        $response['details'] = $details;
    }

    echo json_encode($response);
    exit;
}

function fetchJsonResponse($url, $headers = []) {
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => $headers
    ]);

    $body = curl_exec($curl);
    $curlError = $body === false ? curl_error($curl) : null;
    $statusCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);

    if ($body === false) {
        return [
            'statusCode' => $statusCode,
            'error' => $curlError,
            'data' => null
        ];
    }

    $data = json_decode($body, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($data)) {
        return [
            'statusCode' => $statusCode,
            'error' => 'Invalid JSON response from exchange-rate provider',
            'data' => null
        ];
    }

    return [
        'statusCode' => $statusCode,
        'error' => null,
        'data' => $data
    ];
}

if (!isset($_GET['currency']) || !is_string($_GET['currency'])) {
    respondWithError('Currency parameter missing', 400);
}

$currencyCode = strtoupper($_GET['currency']);
if (!preg_match('/^[A-Z]{3,4}$/', $currencyCode)) {
    respondWithError('Invalid currency code', 400);
}

$currencyName = $currencyCode;
if ($currencyCode === 'USD') {
    $currencyName = 'US Dollar';
    $rate = 1.0;
} else {
    $symbolsResponse = fetchJsonResponse('https://allratestoday.com/api/v1/symbols');
    if (
        $symbolsResponse['error'] !== null ||
        $symbolsResponse['statusCode'] !== 200 ||
        !isset($symbolsResponse['data']['currencies']) ||
        !is_array($symbolsResponse['data']['currencies'])
    ) {
        respondWithError(
            'Currency list unavailable',
            502,
            $symbolsResponse['error'] ?? 'Unexpected response from currency list'
        );
    }

    $currencyFound = false;
    foreach ($symbolsResponse['data']['currencies'] as $currency) {
        if (($currency['code'] ?? null) === $currencyCode) {
            $currencyFound = true;
            $currencyName = $currency['name'] ?? $currencyCode;
            break;
        }
    }

    if (!$currencyFound) {
        respondWithError('Currency not found', 404);
    }

$apiKey = getSecret('ALLRATESTODAY_API_KEY');
    if (!$apiKey) {
        respondWithError('AllRatesToday API key is not configured', 500);
    }

    $ratesUrl = 'https://allratestoday.com/api/v1/rates?' . http_build_query([
        'source' => 'USD',
        'target' => $currencyCode
    ]);
    $ratesResponse = fetchJsonResponse($ratesUrl, [
        'Accept: application/json',
        'Authorization: Bearer ' . $apiKey
    ]);

    if ($ratesResponse['error'] !== null) {
        respondWithError('Exchange data unavailable', 502, $ratesResponse['error']);
    }

    if ($ratesResponse['statusCode'] === 401) {
        respondWithError('AllRatesToday rejected the API key', 502);
    }

    if ($ratesResponse['statusCode'] === 429) {
        respondWithError('AllRatesToday API request limit reached', 502);
    }

    $rateData = $ratesResponse['data'][0] ?? null;
    if (
        $ratesResponse['statusCode'] !== 200 ||
        !is_array($rateData) ||
        ($rateData['source'] ?? null) !== 'USD' ||
        ($rateData['target'] ?? null) !== $currencyCode ||
        !isset($rateData['rate']) ||
        !is_numeric($rateData['rate'])
    ) {
        respondWithError(
            'Exchange data unavailable',
            502,
            $ratesResponse['data']['error'] ?? 'Unexpected response from exchange-rate provider'
        );
    }

    $rate = (float) $rateData['rate'];
}

header('Cache-Control: public, max-age=60');
echo json_encode([
    'rate' => $rate,
    'currencyName' => $currencyName
]);
