<?php
// libs/php/updateDepartment.php

// Include the configuration file
include_once("config.php");

// Check if the request method is POST
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Check if all required parameters are present
    if (isset($_POST["originalID"]) && isset($_POST["originalName"]) && isset($_POST["originalLocationID"]) && isset($_POST["updatedName"]) && isset($_POST["updatedLocationID"])) {
        // Extract the parameters from the POST request
        $originalID = $_POST["originalID"];
        $originalName = $_POST["originalName"];
        $originalLocationID = $_POST["originalLocationID"];
        $updatedName = $_POST["updatedName"];
        $updatedLocationID = $_POST["updatedLocationID"];

        try {
            // Create a new PDO instance
            $pdo = new PDO("mysql:host=$cd_host;port=$cd_port;dbname=$cd_dbname", $cd_user, $cd_password);
            // Set the PDO error mode to exception
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

            // Prepare the SQL statement to update the department
            $sql = "UPDATE department SET name = :updatedName, locationID = :updatedLocationID WHERE id = :originalID AND name = :originalName AND locationID = :originalLocationID";
            $stmt = $pdo->prepare($sql);
            // Bind parameters to the statement
            $stmt->bindParam(":originalID", $originalID);
            $stmt->bindParam(":originalName", $originalName);
            $stmt->bindParam(":originalLocationID", $originalLocationID);
            $stmt->bindParam(":updatedName", $updatedName);
            $stmt->bindParam(":updatedLocationID", $updatedLocationID);

            // Execute the statement
            $stmt->execute();

            // Return a success message
            echo json_encode(array("status" => "success"));
        } catch (PDOException $e) {
            // Return an error message if the update fails
            echo json_encode(array("status" => "error", "message" => $e->getMessage()));
        }

        // Close the connection
        $pdo = null;
    } else {
        // Return an error message if any required parameter is missing
        echo json_encode(array("status" => "error", "message" => "Missing parameters"));
    }
} else {
    // Return an error message if the request method is not POST
    echo json_encode(array("status" => "error", "message" => "Invalid request method"));
}
?>
