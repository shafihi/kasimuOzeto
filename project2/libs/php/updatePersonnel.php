<?php
    // libs/php/updatePersonnel.php

    // Include the database connection file
    include_once("config.php");

    try {
        // Create a PDO object for database connection
        $pdo = new PDO("mysql:host=$cd_host;port=$cd_port;dbname=$cd_dbname", $cd_user, $cd_password);

        // Log the received data
        file_put_contents("update_log.txt", json_encode($_POST));

        // Check if the necessary data is provided
        if (isset($_POST['id']) && isset($_POST['firstName']) && isset($_POST['lastName']) && isset($_POST['jobTitle']) && isset($_POST['email']) && isset($_POST['departmentID'])) {
            // Prepare SQL statement to update the personnel record
            $sql = "UPDATE personnel SET firstName=?, lastName=?, jobTitle=?, email=?, departmentID=? WHERE id=?";

            // Prepare the SQL statement
            $stmt = $pdo->prepare($sql);

            // Bind parameters
            $stmt->bindParam(1, $_POST['firstName'], PDO::PARAM_STR);
            $stmt->bindParam(2, $_POST['lastName'], PDO::PARAM_STR);
            $stmt->bindParam(3, $_POST['jobTitle'], PDO::PARAM_STR);
            $stmt->bindParam(4, $_POST['email'], PDO::PARAM_STR);
            $stmt->bindParam(5, $_POST['departmentID'], PDO::PARAM_INT);
            $stmt->bindParam(6, $_POST['id'], PDO::PARAM_INT);

            // Execute the statement
            if ($stmt->execute()) {
                // Return success response
                echo json_encode(array("status" => array("code" => 200, "message" => "Personnel record updated successfully")));
            } else {
                // Return error response
                echo json_encode(array("status" => array("code" => 500, "message" => "Error updating personnel record")));
            }
        } else {
            // Return error response if data is incomplete
            echo json_encode(array("status" => array("code" => 400, "message" => "Incomplete data")));
        }
    } catch (Exception $e) {
        // Return error response if an exception occurs
        echo json_encode(array("status" => array("code" => 500, "message" => "Error: " . $e->getMessage())));
    }
    
?>
