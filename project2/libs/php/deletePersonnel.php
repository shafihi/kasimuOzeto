<?php

    // Include the database connection file
    include_once("config.php");

    try {
        // Check if ID is provided
        if (isset($_GET['id'])) {
            // Ensure $pdo is properly initialized from config.php
            if (!isset($pdo)) {
                // If $pdo is not set, include config.php to initialize it
                include_once("config.php");
            }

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
