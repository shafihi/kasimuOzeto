
<?php
// libs/php/getCountryCodesAndNames.php

// Read the countryBorders.geo.json file
$jsonData = file_get_contents('../countryBorders.geo.json');

// Decode the JSON data
$data = json_decode($jsonData, true);

// Initialize an array to store country codes and names
$countryData = array();
$countryInfoCodes = array(
    'Kosovo' => 'XK',
    'N. Cyprus' => 'X-NC',
    'Somaliland' => 'X-SO'
);

// Iterate through the features and extract country code and name
foreach ($data['features'] as $feature) {
    $properties = $feature['properties'];
    $countryData[] = array(
        'iso_a2' => $properties['iso_a2'],
        'info_code' => $countryInfoCodes[$properties['name']] ?? $properties['iso_a2'],
        'name' => $properties['name']
    );
}

// Convert the array to JSON and output it
echo json_encode($countryData);
?>
