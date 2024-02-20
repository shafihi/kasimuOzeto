<?php
    // libs/php/updateLocation.php

    // Include the config file to establish the database connection
    require_once 'config.php';

    // Get the original location ID, original location name, and updated location name from the request
    $originalLocationID = $_POST['originalLocationID'];
    $originalLocationName = $_POST['originalLocationName'];
    $updatedLocationName = $_POST['updatedLocationName'];

    // Create connection
    $conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

    // Check connection
    if ($conn->connect_error) {
        die("Connection failed: " . $conn->connect_error);
    }

    // Prepare the SQL statement to update the location name
    $stmt = $conn->prepare("UPDATE location SET name = ? WHERE id = ?");

    // Bind the parameters
    $stmt->bind_param("si", $updatedLocationName, $originalLocationID);

    // Execute the statement
    $result = $stmt->execute();

    // Check for errors
    if ($result === false) {
        // Error occurred
        echo "Error: " . $stmt->error;
    } else {
        // Success
        echo "Location updated successfully";
    }

    // Close the statement and the connection
    $stmt->close();
    $conn->close();
?>