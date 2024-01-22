<?php
// libs/php/countryBorders.php

// Functions to fetch country borders
function getCountryBorders() {
    // Specifies the path to the geoJSON file
    $geoJsonFilePath = '../countryBorders.geo.json'; 

    // Reads and returns country borders from the geoJSON file
    $geoJsonContent = file_get_contents($geoJsonFilePath);

    if ($geoJsonContent === false) {
        // Handles file read error
        return ['error' => 'Failed to read GeoJSON file.'];
    }

    $geoJsonDecoded = json_decode($geoJsonContent, true);

    if ($geoJsonDecoded === null) {
        // Handles JSON decoding error
        return ['error' => 'Failed to decode GeoJSON data.'];
    }

    return $geoJsonDecoded;
}

// Returns country borders as JSON
header('Content-Type: application/json');
echo json_encode(getCountryBorders());
?>
