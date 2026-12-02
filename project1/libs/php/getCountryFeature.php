<?php
// libs/php/getCountryFeature.php

// Function to get the feature for a selected country
function getCountryFeature($selectedIso, $filePath, $selectedName = null) {
    // Read the geoJSON data from the file
    $jsonData = file_get_contents($filePath);

    if ($jsonData === false) {
        // Handles file read error
        return ['error' => 'Failed to read GeoJSON file.'];
    }

    // Decode the JSON data
    $data = json_decode($jsonData, true);

    if ($data === null) {
        // Handles JSON decoding error
        return ['error' => 'Failed to decode GeoJSON data.'];
    }

    // Initialize a variable to store the selected feature
    $selectedFeature = null;

    // Iterate through the features to find the selected country feature
    foreach ($data['features'] as $feature) {
        $properties = $feature['properties'];
        $matchesSelection = $properties['iso_a2'] === $selectedIso;
        if ($selectedIso === '-99') {
            $matchesSelection = $matchesSelection && $properties['name'] === $selectedName;
        }

        if ($matchesSelection) {
            $selectedFeature = $feature;
            break;
        }
    }

    return $selectedFeature;
}

// Specifies the path to the geoJSON file
$filePath = '../countryBorders.geo.json'; // Update the path as needed

// Read the country code sent via POST request
$selectedIso = $_POST['iso'];
$selectedName = $_POST['name'] ?? null;

// Get the feature for the selected country
$selectedFeature = getCountryFeature($selectedIso, $filePath, $selectedName);

// Output the selected feature as JSON
header('Content-Type: application/json');
echo json_encode($selectedFeature);
?>
