<?php
    //libs/php/addDepartment.php
    
    include 'config.php';

    // Check if form data is submitted
    if ($_SERVER["REQUEST_METHOD"] == "POST") {
        // Retrieve department name and location ID from POST data
        $departmentName = $_POST['departmentName'];
        $locationID = $_POST['locationID'];

        // Establish database connection
        $conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

        // Check connection
        if ($conn->connect_error) {
            $response = array("status" => "error", "message" => "Connection failed: " . $conn->connect_error);
            echo json_encode($response);
            die(); // Stop script execution
        }

        // Prepare INSERT statement
        $sql = "INSERT INTO department (name, locationID) VALUES (?, ?)";
        
        // Prepare and bind parameters
        if ($stmt = $conn->prepare($sql)) {
            $stmt->bind_param("si", $departmentName, $locationID); // Assuming locationID is an integer
            if ($stmt->execute()) {
                // Check if insertion was successful
                if ($stmt->affected_rows > 0) {
                    // Insertion successful
                    $response = array("status" => "success");
                    echo json_encode($response);
                } else {
                    // Insertion failed
                    $response = array("status" => "error", "message" => "Failed to add department.");
                    echo json_encode($response);
                }
            } else {
                // SQL execution failed
                $response = array("status" => "error", "message" => "SQL execution failed: " . $stmt->error);
                echo json_encode($response);
            }
            // Close statement
            $stmt->close();
        } else {
            // Error preparing statement
            $response = array("status" => "error", "message" => "Failed to prepare statement: " . $conn->error);
            echo json_encode($response);
        }
        

        // Close connection
        $conn->close();
    } else {
        // If data is not submitted via POST method
        $response = array("status" => "error", "message" => "Invalid request method.");
        echo json_encode($response);
    }
?>
