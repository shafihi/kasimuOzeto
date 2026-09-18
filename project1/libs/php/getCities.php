<?php
// libs/php/getCities.php
// Replaces the dead coding.itcareerswitch.co.uk endpoint
// Uses GeoNames API - requires free account with web services enabled at geonames.org

header('Content-Type: application/json');

$geoNamesUsername = 'shafihi';

$countryCode = isset($_POST['iso']) ? $_POST['iso'] : '';

if (!$countryCode) {
    echo json_encode(['status' => ['code' => 400, 'message' => 'Country code not provided'], 'data' => []]);
    exit;
}

// featureCode PPL = populated place, orderby population to get significant cities first
$url = "http://api.geonames.org/searchJSON?country=" . urlencode($countryCode) . "&featureClass=P&orderby=population&maxRows=50&username=" . $geoNamesUsername;

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$response = curl_exec($ch);

if (curl_errno($ch)) {
    echo json_encode(['status' => ['code' => 500, 'message' => 'Failed to fetch city data'], 'data' => []]);
    curl_close($ch);
    exit;
}

curl_close($ch);

$data = json_decode($response, true);

if (!isset($data['geonames'])) {
    echo json_encode(['status' => ['code' => 500, 'message' => 'Invalid response from GeoNames'], 'data' => []]);
    exit;
}

// Format to match what script.js expects: item.lat, item.lng, item.name, item.population
$cities = [];
foreach ($data['geonames'] as $place) {
    if (isset($place['lat']) && isset($place['lng']) && isset($place['name'])) {
        $cities[] = [
            'name'       => $place['name'],
            'lat'        => $place['lat'],
            'lng'        => $place['lng'],
            'population' => isset($place['population']) ? $place['population'] : 0
        ];
    }
}

echo json_encode([
    'status' => ['code' => 200, 'message' => 'OK'],
    'data'   => $cities
]);
?>
