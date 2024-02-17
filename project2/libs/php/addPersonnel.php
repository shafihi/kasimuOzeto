<?php
    // libs/php/addPersonnel.php
    
    // Include config file
    require_once 'config.php';

    // Check if form data is received
    if ($_SERVER["REQUEST_METHOD"] == "POST") {
        // Retrieve data from POST request
        $firstName = $_POST['firstName'];
        $lastName = $_POST['lastName'];
        $jobTitle = $_POST['jobTitle'];
        $email = $_POST['email'];
        $departmentID = $_POST['departmentID']; // Assuming departmentID is selected from a dropdown

        // Establish a connection to the database using PDO
        try {
            $db = new PDO("mysql:host=$cd_host;dbname=$cd_dbname", $cd_user, $cd_password);
            $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

            // Prepare your SQL statement
            $sql = "INSERT INTO personnel (firstName, lastName, jobTitle, email, departmentID) 
                    VALUES (?, ?, ?, ?, ?)";
            
            // Prepare the statement
            $stmt = $db->prepare($sql);

            // Bind parameters and execute the statement
            $stmt->execute([$firstName, $lastName, $jobTitle, $email, $departmentID]);

            // Check if insertion was successful
            if ($stmt->rowCount() > 0) {
                // Insertion successful
                echo "Personnel added successfully";
            } else {
                // Insertion failed
                echo "Error adding personnel";
            }
        } catch(PDOException $e) {
            // Database connection error
            echo "Connection failed: " . $e->getMessage();
        }

        // Close the connection
        $db = null;
    }
?>
