<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

session_name('pereezd_admin');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();

$input = json_decode(file_get_contents('php://input') ?: '', true);
$action = $_GET['action'] ?? ($input['action'] ?? '');

if ($action === 'check') {
    json_response([
        'ok' => true,
        'authenticated' => is_admin_authenticated(),
    ]);
}

if ($action === 'login') {
    $password = (string)($input['password'] ?? '');

    if ($password === '' || !verify_admin_password($password)) {
        json_response(['ok' => false, 'error' => 'Неверный пароль'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['admin_auth'] = true;
    $_SESSION['admin_login_at'] = time();

    json_response(['ok' => true, 'authenticated' => true]);
}

if ($action === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();

    json_response(['ok' => true, 'authenticated' => false]);
}

json_response(['ok' => false, 'error' => 'Неизвестное действие'], 400);
