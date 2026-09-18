<?php
$urls = [
    'https://api.frankfurter.app/latest?from=USD',
    'https://open.er-api.com/v6/latest/USD',
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
    'http://api.geonames.org/countryInfoJSON?country=GB&username=shafihi'
];

foreach ($urls as $url) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 5);
    $result = curl_exec($ch);
    $error = curl_errno($ch);
    echo $url . ' → ' . ($error ? 'FAILED: ' . curl_error($ch) : 'OK: ' . substr($result, 0, 80)) . "\n\n";
    curl_close($ch);
}
?>