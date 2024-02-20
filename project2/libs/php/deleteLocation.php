<?php 

    // libs/php/deleteLocation.php

    // Include the configuration file
    include 'config.php';

    // Establish the $conn variable
    $conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

    // Check if the form was submitted
    if ($_SERVER["REQUEST_METHOD"] == "POST") {
        // Get the location ID from the form
        $location_id = $_POST['location_id'];

        // Create a prepared statement to delete the location
        $stmt = $conn->prepare("DELETE FROM location WHERE id = ?");

        // Bind the location ID to the prepared statement
        $stmt->bind_param("i", $location_id);

        // Execute the prepared statement
        $stmt->execute();

        // Close the prepared statement
        $stmt->close();

        // Redirect the user back to the locations page
        header("Location: locations.php");
    } else {
        // Return an error response if the request method is not POST
        header("HTTP/1.1 400 Bad Request");
        echo json_encode(array("status" => array("code" => 400, "description" => "Bad Request")));
    }
?>