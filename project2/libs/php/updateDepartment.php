<?php
header('Content-Type: application/json');
include 'config.php';

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

$newDepartmentName = $_POST['newDepartmentName'];
$newDepartmentLocation = $_POST['newDepartmentLocation'];
$originalDepartmentName = $_POST['originalDepartmentName'];

$sql = "UPDATE department SET name = ?, locationID = ? WHERE name = ?";

$stmt = $conn->prepare($sql);

// Log the location id
error_log("Location id: " . $newDepartmentLocation);

$stmt->bind_param("sss", $newDepartmentName, $newDepartmentLocation, $originalDepartmentName);

if ($stmt->execute()) {
    echo json_encode(['status' => 'success']);
} else {
    echo json_encode(['status' => 'error', 'message' => $conn->error]);
}

$conn->close();
?>
