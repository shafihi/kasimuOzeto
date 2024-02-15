<?php
    // libs/php/getIDByEmail.php

    // Include the configuration file
    include 'config.php';

    // Create connection
    $conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

    // Check connection
    if ($conn->connect_error) {
        die("Connection failed: " . $conn->connect_error);
    }

    // Retrieve parameters from the request
    $email = $_GET['email'];
    $firstName = $_GET['firstName'];
    $lastName = $_GET['lastName'];

    // Prepare SQL statement to retrieve the ID based on email, first name, and last name
    $sql = "SELECT id FROM personnel WHERE email = ? AND firstName = ? AND lastName = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sss", $email, $firstName, $lastName);

    // Execute the statement
    $stmt->execute();

    // Get the result
    $result = $stmt->get_result();

    // Initialize an empty array to store the result
    $data = array();

    // Check if there is a result
    if ($result->num_rows > 0) {
        // Fetch the row
        $row = $result->fetch_assoc();
        // Store the ID in the data array
        $data['id'] = $row['id'];
    } else {
        // If no matching record is found, set the ID to null
        $data['id'] = null;
    }

    // Close statement and connection
    $stmt->close();
    $conn->close();

    // Output the data array as JSON
    echo json_encode($data);

?>
