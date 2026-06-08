<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

session_name('pereezd_admin');
session_start();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    json_response([
        'ok' => true,
        'gallery' => read_gallery_data(),
    ]);
}

if ($method !== 'POST') {
    json_response(['ok' => false, 'error' => 'Метод не поддерживается'], 405);
}

require_admin();

$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$isMultipart = strpos($contentType, 'multipart/form-data') !== false;
$input = $isMultipart ? $_POST : (json_decode(file_get_contents('php://input') ?: '', true) ?? []);
$action = (string)($input['action'] ?? ($_POST['action'] ?? ''));

if ($action === 'upload') {
    if (!isset($_FILES['photo']) || !is_array($_FILES['photo'])) {
        json_response(['ok' => false, 'error' => 'Файл не передан'], 400);
    }

    $file = $_FILES['photo'];

    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        json_response(['ok' => false, 'error' => 'Ошибка загрузки файла'], 400);
    }

    if (($file['size'] ?? 0) > MAX_UPLOAD_BYTES) {
        json_response(['ok' => false, 'error' => 'Файл слишком большой (макс. 8 МБ)'], 400);
    }

    $originalName = (string)($file['name'] ?? '');
    $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

    if (!in_array($extension, ALLOWED_EXTENSIONS, true)) {
        json_response(['ok' => false, 'error' => 'Допустимы только JPG, PNG, WEBP'], 400);
    }

    $imageInfo = @getimagesize((string)$file['tmp_name']);
    if ($imageInfo === false) {
        json_response(['ok' => false, 'error' => 'Файл не является изображением'], 400);
    }

    if (!is_dir(GALLERY_UPLOAD_DIR) && !mkdir(GALLERY_UPLOAD_DIR, 0755, true)) {
        json_response(['ok' => false, 'error' => 'Не удалось создать папку для загрузки'], 500);
    }

    $filename = 'gallery-' . time() . '-' . bin2hex(random_bytes(4)) . '.' . $extension;
    $relativePath = 'images/gallery/' . $filename;
    $targetPath = GALLERY_UPLOAD_DIR . $filename;

    if (!move_uploaded_file((string)$file['tmp_name'], $targetPath)) {
        json_response(['ok' => false, 'error' => 'Не удалось сохранить файл'], 500);
    }

    $alt = trim((string)($input['alt'] ?? 'Наша работа'));
    if ($alt === '') {
        $alt = 'Наша работа';
    }
    $alt = mb_substr($alt, 0, 120);

    $data = read_gallery_data();
    $item = [
        'id' => generate_gallery_id(),
        'file' => $relativePath,
        'alt' => $alt,
    ];
    $data['items'][] = $item;

    if (!write_gallery_data($data)) {
        @unlink($targetPath);
        json_response(['ok' => false, 'error' => 'Не удалось обновить список галереи'], 500);
    }

    json_response(['ok' => true, 'item' => $item, 'gallery' => $data]);
}

if ($action === 'delete') {
    $id = trim((string)($input['id'] ?? ''));
    if ($id === '') {
        json_response(['ok' => false, 'error' => 'Не указан id'], 400);
    }

    $data = read_gallery_data();
    $found = null;
    $foundIndex = -1;

    foreach ($data['items'] as $index => $item) {
        if (($item['id'] ?? '') === $id) {
            $found = $item;
            $foundIndex = $index;
            break;
        }
    }

    if ($found === null) {
        json_response(['ok' => false, 'error' => 'Фото не найдено'], 404);
    }

    $safeFile = sanitize_gallery_file((string)($found['file'] ?? ''));
    if ($safeFile !== null) {
        $fullPath = __DIR__ . '/../' . $safeFile;
        if (is_file($fullPath)) {
            @unlink($fullPath);
        }
    }

    array_splice($data['items'], $foundIndex, 1);

    if (!write_gallery_data($data)) {
        json_response(['ok' => false, 'error' => 'Не удалось обновить список галереи'], 500);
    }

    json_response(['ok' => true, 'gallery' => $data]);
}

json_response(['ok' => false, 'error' => 'Неизвестное действие'], 400);
