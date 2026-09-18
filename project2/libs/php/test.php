<?php
// libs/php/test.php

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

echo "Testing PHP execution<br>";

include("config.php");

echo "Config loaded<br>";
echo "Host: " . $cd_host . "<br>";
echo "DB Name: " . $cd_dbname . "<br>";

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

if ($conn->connect_error) {
    echo "Connection failed: " . $conn->connect_error;
} else {
    echo "Database connected successfully!";
    $conn->close();
}
?>