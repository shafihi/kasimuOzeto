<?php
    // libs/php/getAllLocations.php

    // Include the configuration file
    include_once("config.php");

    // Create connection
    $conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

    // Check connection
    if ($conn->connect_error) {
        die("Connection failed: " . $conn->connect_error);
    }

    // SQL query to select all locations
    $sql = "SELECT * FROM location";

    $result = $conn->query($sql);

    if ($result->num_rows > 0) {
        // Store locations in an array
        $locations = array();

        while($row = $result->fetch_assoc()) {
            $locations[] = $row;
        }

        // Return locations data as JSON
        echo json_encode(array("status" => array("code" => 200, "description" => "Success"), "data" => $locations));
    } else {
        // If no locations found
        echo json_encode(array("status" => array("code" => 404, "description" => "No locations found")));
    }

    // Close connection
    $conn->close();
?>
