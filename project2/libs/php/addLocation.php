<?php
    include 'config.php';
    // Establish the $conn variable
    $conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

    if (!$conn) {
        die("Connection failed: " . mysqli_connect_error());
    }

    if ($_SERVER['REQUEST_METHOD'] == 'POST') {
        $location_name = $_POST['location_name'];

        $sql = "INSERT INTO location (name) VALUES (?)";

        $stmt = mysqli_prepare($conn, $sql);

        if ($stmt === false) {
            die('SERVER ERROR');
        }

        mysqli_stmt_bind_param($stmt, 's', $location_name);

        if (mysqli_stmt_execute($stmt)) {
            $response = array(
                'status' => 'success',
                'message' => 'Location added successfully',
            );
        } else {
            $response = array(
                'status' => 'error',
                'message' => 'Location addition failed',
            );
        }

        mysqli_stmt_close($stmt);

        echo json_encode($response);
}
?>