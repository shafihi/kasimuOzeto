<?php
    // libs/php/deleteLocation/php
    
    // Include the configuration file
    require_once 'libs/php/config.php';

    // Check if the form was submitted
    if ($_SERVER["REQUEST_METHOD"] == "POST") {
        // Get the location ID from the form
        $location_id = $_POST['location_id'];

        // Create a prepared statement to delete the location
        $stmt = $conn->prepare("DELETE FROM locations WHERE id = ?");

        // Bind the location ID to the prepared statement
        $stmt->bind_param("i", $location_id);

        // Execute the prepared statement
        $stmt->execute();

        // Close the prepared statement
        $stmt->close();

        // Redirect the user back to the locations page
        header("Location: locations.php");
}
?>