<?php
declare(strict_types=1);

const ADMIN_SALT = 'pereezd_krasnoyarsk_2026';
const ADMIN_PASSWORD_HASH = '002110c23dafc567eef3d3bf3ae1bc3157f4bfebe4658c6d0eccc17c16d39718';

const GALLERY_JSON = __DIR__ . '/../data/gallery.json';
const GALLERY_UPLOAD_DIR = __DIR__ . '/../images/gallery/';
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

function verify_admin_password(string $password): bool
{
    $hash = hash('sha256', ADMIN_SALT . $password);
    return hash_equals(ADMIN_PASSWORD_HASH, $hash);
}

function json_response(array $data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function read_gallery_data(): array
{
    if (!is_file(GALLERY_JSON)) {
        return ['items' => []];
    }

    $raw = file_get_contents(GALLERY_JSON);
    $data = json_decode($raw ?: '', true);

    if (!is_array($data) || !isset($data['items']) || !is_array($data['items'])) {
        return ['items' => []];
    }

    return $data;
}

function write_gallery_data(array $data): bool
{
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    if ($json === false) {
        return false;
    }

    return file_put_contents(GALLERY_JSON, $json . PHP_EOL, LOCK_EX) !== false;
}

function is_admin_authenticated(): bool
{
    return !empty($_SESSION['admin_auth']) && $_SESSION['admin_auth'] === true;
}

function require_admin(): void
{
    if (!is_admin_authenticated()) {
        json_response(['ok' => false, 'error' => 'Требуется авторизация'], 401);
    }
}

function sanitize_gallery_file(string $file): ?string
{
    $file = str_replace('\\', '/', $file);
    if (strpos($file, '..') !== false || strpos($file, '/') === 0) {
        return null;
    }

    if (!preg_match('#^images/(gallery/|gallery-)#', $file)) {
        return null;
    }

    return $file;
}

function generate_gallery_id(): string
{
    return 'g' . bin2hex(random_bytes(6));
}
