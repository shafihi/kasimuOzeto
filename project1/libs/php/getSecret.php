<?php
// Reads a secret from an environment variable first, then from the untracked config.php.
function getSecret($name) {
    $fromEnv = getenv($name);
    if ($fromEnv !== false && trim($fromEnv) !== '') {
        return $fromEnv;
    }

    $configPath = __DIR__ . '/config.php';
    if (is_file($configPath)) {
        $config = require $configPath;
        if (is_array($config) && !empty($config[$name])) {
            return $config[$name];
        }
    }

    return null;
}
