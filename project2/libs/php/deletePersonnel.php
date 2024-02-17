<?php
    // libs/php/deletePersonnel.php

    // Include the database connection file
    include_once("config.php");

    try {
        // Check if ID is provided
        if (isset($_GET['id'])) {
            // Establish a connection to the database using PDO
            $pdo = new PDO("mysql:host=$cd_host;port=$cd_port;dbname=$cd_dbname", $cd_user, $cd_password);
            // Set the PDO error mode to exception
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

            // Prepare SQL statement to delete the personnel record
            $sql = "DELETE FROM personnel WHERE id = ?";

            // Prepare the SQL statement
            $stmt = $pdo->prepare($sql);

            // Bind parameters
            $stmt->bindParam(1, $_GET['id'], PDO::PARAM_INT);

            // Execute the statement
            if ($stmt->execute()) {
                // Return success response
                echo json_encode(array("status" => array("code" => 200, "message" => "Personnel record deleted successfully")));
            } else {
                // Return error response
                echo json_encode(array("status" => array("code" => 500, "message" => "Error deleting personnel record")));
            }
        } else {
            // Return error response if ID is not provided
            echo json_encode(array("status" => array("code" => 400, "message" => "ID not provided")));
        }
    } catch (Exception $e) {
        // Return error response if an exception occurs
        echo json_encode(array("status" => array("code" => 500, "message" => "Error: " . $e->getMessage())));
    }
?>
