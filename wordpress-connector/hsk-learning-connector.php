<?php
/**
 * Plugin Name: CinaHSK — Hệ Thống Học Tiếng Trung Trực Tuyến HSK
 * Description: Hệ thống quản lý học viên, xác thực số điện thoại và phòng học trực tuyến HSK 1-6 trên nền tảng WordPress CinaHSK.
 * Version: 3.2.0
 * Author: CinaHSK
 */

if (!defined('ABSPATH')) {
    exit;
}

define('HSK_DEFAULT_SHARED_SECRET', 'hsk_super_secret_bridge_key_2026');
define('HSK_DB_VERSION', '3.2.0');

// ============================================================================
// 1. KHỞI TẠO & CẬP NHẬT BẢNG DATABASE (CÓ SỐ ĐIỆN THOẠI & TRẠNG THÁI XÁC THỰC GỌI ĐIỆN)
// ============================================================================
function hsk_install_database_tables() {
    global $wpdb;
    $charset_collate = $wpdb->get_charset_collate();

    $table_progress = $wpdb->prefix . 'hsk_student_progress';
    $table_history  = $wpdb->prefix . 'hsk_learning_history';

    require_once ABSPATH . 'wp-admin/includes/upgrade.php';

    $sql_progress = "CREATE TABLE $table_progress (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        user_id bigint(20) unsigned NOT NULL,
        phone varchar(32) NOT NULL DEFAULT '',
        phone_verified varchar(24) NOT NULL DEFAULT 'pending_call',
        selected_level varchar(32) NOT NULL DEFAULT 'HSK 1',
        level_title varchar(120) NOT NULL DEFAULT 'Thư Sinh Nhập Môn',
        xp int(11) NOT NULL DEFAULT 100,
        streak_days int(11) NOT NULL DEFAULT 1,
        total_study_seconds int(11) NOT NULL DEFAULT 0,
        average_score int(11) NOT NULL DEFAULT 95,
        completed_lessons longtext NOT NULL,
        collected_characters longtext NOT NULL,
        lesson_evaluations longtext NOT NULL,
        last_study_date date DEFAULT NULL,
        updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY  (id),
        UNIQUE KEY user_id (user_id)
    ) $charset_collate;";

    $sql_history = "CREATE TABLE $table_history (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        user_id bigint(20) unsigned NOT NULL,
        course_id varchar(64) NOT NULL DEFAULT 'hsk1',
        lesson_id varchar(64) NOT NULL DEFAULT '',
        activity_type varchar(50) NOT NULL DEFAULT 'lesson_study',
        activity_detail text NOT NULL,
        score int(11) NOT NULL DEFAULT 100,
        xp_earned int(11) NOT NULL DEFAULT 0,
        duration_seconds int(11) NOT NULL DEFAULT 0,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY  (id),
        KEY user_id (user_id),
        KEY lesson_id (lesson_id)
    ) $charset_collate;";

    dbDelta($sql_progress);
    dbDelta($sql_history);
    update_option('hsk_lms_db_version', HSK_DB_VERSION);
}

register_activation_hook(__FILE__, 'hsk_install_database_tables');

add_action('init', function () {
    if (get_option('hsk_lms_db_version') !== HSK_DB_VERSION) {
        hsk_install_database_tables();
    }
});

// ============================================================================
// 2. ĐỌC & CẬP NHẬT HỒ SƠ HỌC VIÊN TRÊN WORDPRESS
// ============================================================================
function hsk_get_wp_student_profile($user_id) {
    global $wpdb;
    $table_progress = $wpdb->prefix . 'hsk_student_progress';
    $table_history  = $wpdb->prefix . 'hsk_learning_history';

    $user = get_userdata($user_id);
    if (!$user) return null;

    $row = $wpdb->get_row($wpdb->prepare("SELECT * FROM $table_progress WHERE user_id = %d", $user_id), ARRAY_A);
    $meta_phone    = get_user_meta($user_id, 'hsk_phone', true) ?: '';
    $meta_verified = get_user_meta($user_id, 'hsk_phone_verified', true) ?: 'pending_call';

    if (!$row) {
        $initial = [
            'user_id'              => $user_id,
            'phone'                => $meta_phone,
            'phone_verified'       => $meta_verified,
            'selected_level'       => 'HSK 1',
            'level_title'          => 'Thư Sinh Nhập Môn',
            'xp'                   => 100,
            'streak_days'          => 1,
            'total_study_seconds'  => 0,
            'average_score'        => 95,
            'completed_lessons'    => wp_json_encode([]),
            'collected_characters' => wp_json_encode(['你', '好']),
            'lesson_evaluations'   => wp_json_encode([]),
            'last_study_date'      => current_time('Y-m-d')
        ];
        $wpdb->insert($table_progress, $initial);
        $row = $initial;
    }

    $history_logs = $wpdb->get_results(
        $wpdb->prepare("SELECT activity_type, lesson_id, activity_detail, score, xp_earned, duration_seconds, created_at FROM $table_history WHERE user_id = %d ORDER BY id DESC LIMIT 15", $user_id),
        ARRAY_A
    );

    return [
        'userId'              => 'wp_' . $user_id,
        'wpUserId'            => intval($user_id),
        'studentName'         => $user->display_name ?: $user->user_login,
        'email'               => $user->user_email,
        'phone'               => $row['phone'] ?: $meta_phone,
        'phoneVerified'       => $row['phone_verified'] ?: $meta_verified,
        'selectedLevel'       => $row['selected_level'],
        'levelTitle'          => $row['level_title'],
        'xp'                  => intval($row['xp']),
        'streakDays'          => intval($row['streak_days']),
        'totalStudySeconds'   => intval($row['total_study_seconds']),
        'averageScore'        => intval($row['average_score']),
        'completedLessons'    => json_decode($row['completed_lessons'] ?: '[]', true),
        'collectedCharacters' => json_decode($row['collected_characters'] ?: '[]', true),
        'lessonEvaluations'   => json_decode($row['lesson_evaluations'] ?: '{}', true),
        'historyLogs'         => $history_logs ?: [],
        'lastStudyDate'       => $row['last_study_date']
    ];
}

function hsk_update_wp_student_progress($user_id, $payload) {
    global $wpdb;
    $table_progress = $wpdb->prefix . 'hsk_student_progress';
    $table_history  = $wpdb->prefix . 'hsk_learning_history';

    $profile = hsk_get_wp_student_profile($user_id);
    if (!$profile) return null;

    $xp                  = $profile['xp'] + intval($payload['addXp'] ?? 0);
    $total_study_seconds = $profile['totalStudySeconds'] + intval($payload['addStudySeconds'] ?? 0);
    $selected_level      = !empty($payload['selectedLevel']) ? sanitize_text_field($payload['selectedLevel']) : $profile['selectedLevel'];
    $phone               = isset($payload['phone']) ? sanitize_text_field($payload['phone']) : $profile['phone'];
    $phone_verified      = isset($payload['phoneVerified']) ? sanitize_text_field($payload['phoneVerified']) : $profile['phoneVerified'];
    $completed_lessons   = $profile['completedLessons'];
    $collected_chars     = $profile['collectedCharacters'];
    $evaluations         = $profile['lessonEvaluations'];

    $today     = current_time('Y-m-d');
    $last_date = $profile['lastStudyDate'];
    $streak    = $profile['streakDays'];
    if ($last_date && $last_date !== $today) {
        $diff = (strtotime($today) - strtotime($last_date)) / 86400;
        if ($diff == 1) $streak += 1;
        elseif ($diff > 1) $streak = 1;
    }

    if (!empty($payload['completedLessonId']) && !in_array($payload['completedLessonId'], $completed_lessons, true)) {
        $completed_lessons[] = sanitize_text_field($payload['completedLessonId']);
    }

    if (!empty($payload['newCharacters']) && is_array($payload['newCharacters'])) {
        foreach ($payload['newCharacters'] as $ch) {
            if (!in_array($ch, $collected_chars, true)) {
                $collected_chars[] = sanitize_text_field($ch);
            }
        }
    }

    if (!empty($payload['evaluation']) && !empty($payload['evaluation']['lessonId'])) {
        $lid = sanitize_text_field($payload['evaluation']['lessonId']);
        $evaluations[$lid] = array_merge($evaluations[$lid] ?? [], $payload['evaluation'], [
            'updatedAt' => current_time('mysql')
        ]);
    }

    if ($xp >= 1500) $level_title = 'Đại Sư Hán Ngữ';
    elseif ($xp >= 900) $level_title = 'Trạng Nguyên Khoa Bảng';
    elseif ($xp >= 600) $level_title = 'Hàn Lâm Học Sĩ';
    elseif ($xp >= 400) $level_title = 'Cống Sinh Khoa Bảng';
    else $level_title = 'Thư Sinh Nhập Môn';

    $wpdb->update(
        $table_progress,
        [
            'phone'                => $phone,
            'phone_verified'       => $phone_verified,
            'selected_level'       => $selected_level,
            'level_title'          => $level_title,
            'xp'                   => $xp,
            'streak_days'          => $streak,
            'total_study_seconds'  => $total_study_seconds,
            'completed_lessons'    => wp_json_encode($completed_lessons),
            'collected_characters' => wp_json_encode($collected_chars),
            'lesson_evaluations'   => wp_json_encode($evaluations),
            'last_study_date'      => $today
        ],
        ['user_id' => $user_id]
    );

    update_user_meta($user_id, 'hsk_phone', $phone);
    update_user_meta($user_id, 'hsk_phone_verified', $phone_verified);
    update_user_meta($user_id, 'hsk_selected_level', $selected_level);
    update_user_meta($user_id, 'hsk_level_title', $level_title);
    update_user_meta($user_id, 'hsk_xp', $xp);
    update_user_meta($user_id, 'hsk_streak', $streak);
    update_user_meta($user_id, 'hsk_total_study_seconds', $total_study_seconds);
    update_user_meta($user_id, 'hsk_completed_lessons', $completed_lessons);
    update_user_meta($user_id, 'hsk_collected_chars', $collected_chars);

    if (!empty($payload['activityLog']) || intval($payload['addXp'] ?? 0) > 0) {
        $act = $payload['activityLog'] ?? [];
        $wpdb->insert($table_history, [
            'user_id'          => $user_id,
            'course_id'        => sanitize_text_field($act['courseId'] ?? 'hsk1'),
            'lesson_id'        => sanitize_text_field($act['lessonId'] ?? ($payload['completedLessonId'] ?? '')),
            'activity_type'    => sanitize_text_field($act['type'] ?? 'interactive_study'),
            'activity_detail'  => sanitize_text_field($act['detail'] ?? 'Hoàn thành bài tập (+' . intval($payload['addXp'] ?? 0) . ' XP)'),
            'score'            => intval($act['score'] ?? 100),
            'xp_earned'        => intval($payload['addXp'] ?? 0),
            'duration_seconds' => intval($payload['addStudySeconds'] ?? 0),
            'created_at'       => current_time('mysql')
        ]);
    }

    return hsk_get_wp_student_profile($user_id);
}

// ============================================================================
// 3. REST API ĐỒNG BỘ TIẾN TRÌNH HỌC VIÊN
// ============================================================================
add_action('rest_api_init', function () {
    register_rest_route('hsk-academy/v1', '/student-profile', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function (WP_REST_Request $request) {
            $user_id = get_current_user_id();
            if (!$user_id) {
                $token    = $request->get_header('x-hsk-token') ?: $request->get_param('sso_token');
                $verified = hsk_verify_sso_token($token);
                if ($verified && !empty($verified['wp_id'])) $user_id = intval($verified['wp_id']);
            }
            if (!$user_id) return new WP_REST_Response(['error' => 'Unauthorized'], 401);

            return new WP_REST_Response([
                'success' => true,
                'profile' => hsk_get_wp_student_profile($user_id)
            ], 200);
        }
    ]);

    register_rest_route('hsk-academy/v1', '/student-progress', [
        'methods'             => 'POST',
        'permission_callback' => '__return_true',
        'callback'            => function (WP_REST_Request $request) {
            $user_id = get_current_user_id();
            if (!$user_id) {
                $token    = $request->get_header('x-hsk-token') ?: $request->get_param('sso_token');
                $verified = hsk_verify_sso_token($token);
                if ($verified && !empty($verified['wp_id'])) $user_id = intval($verified['wp_id']);
            }
            if (!$user_id) return new WP_REST_Response(['error' => 'Unauthorized'], 401);

            $body    = json_decode($request->get_body(), true) ?: [];
            $updated = hsk_update_wp_student_progress($user_id, $body);

            return new WP_REST_Response([
                'success'  => true,
                'progress' => $updated
            ], 200);
        }
    ]);

    register_rest_route('hsk-academy/v1', '/webhook-sync', [
        'methods'             => 'POST',
        'permission_callback' => '__return_true',
        'callback'            => function (WP_REST_Request $request) {
            $secret    = get_option('hsk_shared_secret', HSK_DEFAULT_SHARED_SECRET);
            $raw_body  = $request->get_body();
            $signature = $request->get_header('x-hsk-signature');
            $expected  = hash_hmac('sha256', $raw_body, $secret);

            if (!$signature || !hash_equals($expected, $signature)) {
                return new WP_REST_Response(['error' => 'Invalid signature'], 403);
            }

            $payload = json_decode($raw_body, true);
            $event   = $payload['event'] ?? 'unknown';
            $data    = $payload['data'] ?? [];

            update_option('hsk_last_webhook_sync', current_time('mysql') . ' (' . $event . ')');

            if (in_array($event, ['course_curriculum_updated', 'full_course_sync', 'lesson_reviewed_and_published'], true)) {
                update_option('hsk_synced_curriculum', $data);
            }

            if ($event === 'student_progress_updated' && !empty($data['userId'])) {
                $wp_uid = intval(str_replace('wp_', '', $data['userId']));
                if ($wp_uid > 0) hsk_update_wp_student_progress($wp_uid, $data);
            }

            return new WP_REST_Response(['success' => true, 'event' => $event], 200);
        }
    ]);
});

// ============================================================================
// 4. KÝ & XÁC THỰC SSO TOKEN
// ============================================================================
function hsk_create_sso_token_for_current_user() {
    if (!is_user_logged_in()) return '';
    $user    = wp_get_current_user();
    $profile = hsk_get_wp_student_profile($user->ID);
    $secret  = get_option('hsk_shared_secret', HSK_DEFAULT_SHARED_SECRET);

    $payload = [
        'uid'           => 'wp_' . $user->ID,
        'wp_id'         => $user->ID,
        'name'          => $user->display_name ?: $user->user_login,
        'email'         => $user->user_email,
        'phone'         => $profile['phone'] ?? '',
        'phoneVerified' => $profile['phoneVerified'] ?? 'pending_call',
        'wp_api'        => rest_url('hsk-academy/v1'),
        'role'          => 'hsk_student',
        'exp'           => (time() + 86400) * 1000
    ];

    $b64_payload = rtrim(strtr(base64_encode(wp_json_encode($payload)), '+/', '-_'), '=');
    $raw_sig     = hash_hmac('sha256', $b64_payload, $secret, true);
    $b64_sig     = rtrim(strtr(base64_encode($raw_sig), '+/', '-_'), '=');

    return $b64_payload . '.' . $b64_sig;
}

function hsk_verify_sso_token($token) {
    if (!$token || strpos($token, '.') === false) return null;
    list($b64_payload, $b64_sig) = explode('.', $token, 2);
    $secret   = get_option('hsk_shared_secret', HSK_DEFAULT_SHARED_SECRET);
    $raw_sig  = hash_hmac('sha256', $b64_payload, $secret, true);
    $expected = rtrim(strtr(base64_encode($raw_sig), '+/', '-_'), '=');
    if (!hash_equals($expected, $b64_sig)) return null;

    $json = base64_decode(strtr($b64_payload, '-_', '+/'));
    $data = json_decode($json, true);
    if (!$data || (!empty($data['exp']) && (time() * 1000) > $data['exp'])) return null;
    return $data;
}

// ============================================================================
// 5. TRANG QUẢN TRỊ HỌC VIÊN & XÁC THỰC GỌI ĐIỆN TRONG WP-ADMIN
// ============================================================================
add_action('admin_menu', function () {
    add_menu_page(
        'CinaHSK — Quản Lý Học Viên & Xác Thực SĐT',
        '📜 Học Viên HSK',
        'manage_options',
        'hsk-ai-academy',
        'hsk_ai_academy_settings_page',
        'dashicons-welcome-learn-more',
        30
    );
});

add_action('admin_init', function () {
    register_setting('hsk_ai_academy_group', 'hsk_coolify_app_url');
    register_setting('hsk_ai_academy_group', 'hsk_shared_secret');
    register_setting('hsk_ai_academy_group', 'hsk_require_phone_approval');

    // Xử lý nút Duyệt Xác Thực SĐT ngay trong wp-admin
    if (!empty($_GET['hsk_verify_uid']) && current_user_can('manage_options')) {
        $uid    = intval($_GET['hsk_verify_uid']);
        $status = sanitize_text_field($_GET['status'] ?? 'verified');
        hsk_update_wp_student_progress($uid, ['phoneVerified' => $status]);
        wp_safe_redirect(admin_url('admin.php?page=hsk-ai-academy'));
        exit;
    }
});

function hsk_ai_academy_settings_page() {
    global $wpdb;
    $app_url        = esc_attr(get_option('hsk_coolify_app_url', 'http://localhost:3000'));
    $secret         = esc_attr(get_option('hsk_shared_secret', HSK_DEFAULT_SHARED_SECRET));
    $table_progress = $wpdb->prefix . 'hsk_student_progress';
    $table_history  = $wpdb->prefix . 'hsk_learning_history';
    $students       = $wpdb->get_results("SELECT * FROM $table_progress ORDER BY id DESC LIMIT 100", ARRAY_A);
    $inspect_uid    = !empty($_GET['inspect_uid']) ? intval($_GET['inspect_uid']) : 0;
    ?>
    <div class="wrap">
        <h1>📜 Quản Lý Học Viên, Xác Thực Số Điện Thoại & Lịch Sử Thời Lượng Học</h1>
        <p>Toàn bộ tiến trình, thời lượng học tập (tính theo từng 30 giây thực tế) và lịch sử làm bài của học viên được lưu trữ trực tiếp trong Database WordPress (bảng <code><?php echo esc_html($table_progress); ?></code> và <code><?php echo esc_html($table_history); ?></code>).</p>

        <?php if ($inspect_uid > 0):
            $stu_profile = hsk_get_wp_student_profile($inspect_uid);
            $logs = $wpdb->get_results(
                $wpdb->prepare("SELECT * FROM $table_history WHERE user_id = %d ORDER BY id DESC LIMIT 100", $inspect_uid),
                ARRAY_A
            );
        ?>
            <div style="background:#fff;border:2px solid #b91c1c;border-radius:10px;padding:20px;margin:16px 0 24px;box-shadow:0 4px 14px rgba(0,0,0,0.06);">
                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #eee;padding-bottom:12px;margin-bottom:14px;">
                    <div>
                        <h2 style="margin:0;color:#b91c1c;">
                            📊 Nhật Ký Lịch Sử & Tiến Trình Chi Tiết: <?php echo esc_html($stu_profile['studentName'] ?? ('User #' . $inspect_uid)); ?>
                        </h2>
                        <p style="margin:4px 0 0;color:#555;">
                            SĐT: <strong><?php echo esc_html($stu_profile['phone'] ?: 'Chưa cập nhật'); ?></strong>
                            &nbsp;|&nbsp; Trình độ: <strong><?php echo esc_html($stu_profile['selectedLevel'] ?? 'HSK 1'); ?></strong>
                            &nbsp;|&nbsp; Tổng thời lượng: <strong><?php echo round(($stu_profile['totalStudySeconds'] ?? 0) / 60); ?> phút</strong> (<?php echo intval($stu_profile['totalStudySeconds'] ?? 0); ?> giây)
                            &nbsp;|&nbsp; Chữ Hán đã viết: <strong><?php echo esc_html(implode(', ', $stu_profile['collectedCharacters'] ?? [])); ?></strong>
                        </p>
                    </div>
                    <a class="button" href="<?php echo esc_url(admin_url('admin.php?page=hsk-ai-academy')); ?>">✕ Đóng chi tiết</a>
                </div>

                <table class="wp-list-table widefat fixed striped">
                    <thead>
                        <tr>
                            <th style="width:160px;">Thời Gian Ghi Nhận</th>
                            <th style="width:140px;">Loại Hoạt Động</th>
                            <th style="width:130px;">Mã Bài Học</th>
                            <th>Chi Tiết Hoạt Động & Kỹ Năng</th>
                            <th style="width:100px;">Điểm Số</th>
                            <th style="width:90px;">XP Cộng</th>
                            <th style="width:110px;">Thời Lượng</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php if (empty($logs)): ?>
                            <tr><td colspan="7">Chưa có bản ghi lịch sử chi tiết nào.</td></tr>
                        <?php else: foreach ($logs as $lg): ?>
                            <tr>
                                <td><code><?php echo esc_html($lg['created_at']); ?></code></td>
                                <td><strong><?php echo esc_html($lg['activity_type']); ?></strong></td>
                                <td><?php echo esc_html($lg['lesson_id'] ?: 'hsk1'); ?></td>
                                <td><?php echo esc_html($lg['activity_detail']); ?></td>
                                <td><strong style="color:#166534;"><?php echo intval($lg['score']); ?>/100</strong></td>
                                <td>+<?php echo intval($lg['xp_earned']); ?> XP</td>
                                <td><?php echo intval($lg['duration_seconds']); ?> giây</td>
                            </tr>
                        <?php endforeach; endif; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>

        <table class="wp-list-table widefat fixed striped" style="margin-top:16px;margin-bottom:28px;">
            <thead>
                <tr>
                    <th>Học Viên / Email</th>
                    <th>Số Điện Thoại</th>
                    <th>Trạng Thái Xác Thực SĐT</th>
                    <th>Trình Độ & Cấp Bậc</th>
                    <th>Thời Lượng Học Thực Tế</th>
                    <th>Tiến Độ Hoàn Thành</th>
                    <th>Thao Tác Quản Trị</th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($students)): ?>
                    <tr><td colspan="7">Chưa có học viên nào đăng ký.</td></tr>
                <?php else: foreach ($students as $st):
                    $u        = get_userdata($st['user_id']);
                    $done     = json_decode($st['completed_lessons'] ?: '[]', true);
                    $chars    = json_decode($st['collected_characters'] ?: '[]', true);
                    $secs     = intval($st['total_study_seconds']);
                    $mins     = round($secs / 60);
                    $phone    = $st['phone'] ?: get_user_meta($st['user_id'], 'hsk_phone', true);
                    $verified = $st['phone_verified'] ?: 'pending_call';
                ?>
                    <tr>
                        <td>
                            <strong><?php echo esc_html($u ? $u->display_name : 'User #' . $st['user_id']); ?></strong><br/>
                            <span style="color:#666;font-size:12px;"><?php echo esc_html($u ? $u->user_email : ''); ?></span>
                        </td>
                        <td><strong style="font-size:14px;color:#b91c1c;"><?php echo esc_html($phone ?: 'Chưa cập nhật'); ?></strong></td>
                        <td>
                            <?php if ($verified === 'verified'): ?>
                                <span style="background:#dcfce7;color:#166534;padding:4px 10px;border-radius:99px;font-weight:bold;font-size:12px;">✓ Đã gọi xác thực</span>
                            <?php else: ?>
                                <span style="background:#fef3c7;color:#92400e;padding:4px 10px;border-radius:99px;font-weight:bold;font-size:12px;">⏳ Chờ gọi xác thực (Học thử Bài 1)</span>
                            <?php endif; ?>
                        </td>
                        <td>
                            <strong><?php echo esc_html($st['selected_level']); ?></strong><br/>
                            <span style="font-size:12px;color:#666;"><?php echo esc_html($st['level_title']); ?> (<?php echo intval($st['xp']); ?> XP)</span>
                        </td>
                        <td>
                            <strong style="color:#b91c1c;font-size:14px;"><?php echo $mins; ?> phút</strong>
                            <span style="color:#666;font-size:12px;">(<?php echo $secs; ?>s • 🔥 <?php echo intval($st['streak_days']); ?> ngày)</span>
                        </td>
                        <td>
                            <strong><?php echo count($done); ?> bài</strong> • <strong><?php echo count($chars); ?> chữ Hán</strong>
                        </td>
                        <td>
                            <a class="button" style="margin-right:4px;" href="<?php echo esc_url(admin_url('admin.php?page=hsk-ai-academy&inspect_uid=' . $st['user_id'])); ?>">
                                📜 Xem Lịch Sử Học
                            </a>
                            <?php if ($verified !== 'verified'): ?>
                                <a class="button button-primary" href="<?php echo esc_url(admin_url('admin.php?page=hsk-ai-academy&hsk_verify_uid=' . $st['user_id'] . '&status=verified')); ?>">
                                    📞 Duyệt Xác Thực
                                </a>
                            <?php else: ?>
                                <a class="button" href="<?php echo esc_url(admin_url('admin.php?page=hsk-ai-academy&hsk_verify_uid=' . $st['user_id'] . '&status=pending_call')); ?>">
                                    Khóa lại
                                </a>
                            <?php endif; ?>
                        </td>
                    </tr>
                <?php endforeach; endif; ?>
            </tbody>
        </table>

        <form method="post" action="options.php">
            <?php settings_fields('hsk_ai_academy_group'); ?>
            <h2>⚙️ Cấu Hình Kết Nối Hệ Thống Bài Giảng</h2>
            <table class="form-table">
                <tr>
                    <th scope="row">URL Hệ Thống Bài Giảng</th>
                    <td><input type="url" name="hsk_coolify_app_url" value="<?php echo $app_url; ?>" class="regular-text" /></td>
                </tr>
                <tr>
                    <th scope="row">Khóa Bảo Mật Kết Nối</th>
                    <td><input type="text" name="hsk_shared_secret" value="<?php echo $secret; ?>" class="regular-text" /></td>
                </tr>
            </table>
            <?php submit_button('Lưu Cấu Hình'); ?>
        </form>
    </div>
    <?php
}

// ============================================================================
// 6. XỬ LÝ FORM ĐĂNG NHẬP & ĐĂNG KÝ (BẮT BUỘC SỐ ĐIỆN THOẠI HỢP LỆ)
// ============================================================================
add_action('init', function () {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_POST['hsk_portal_action'])) return;
    if (!isset($_POST['hsk_portal_nonce']) || !wp_verify_nonce($_POST['hsk_portal_nonce'], 'hsk_portal_auth_action')) return;

    $action = sanitize_text_field($_POST['hsk_portal_action']);

    if ($action === 'login') {
        $login_input = sanitize_text_field($_POST['log'] ?? '');
        $password    = $_POST['pwd'] ?? '';

        // Cho phép đăng nhập bằng cả Số điện thoại, Email hoặc Tên tài khoản
        $user_to_login = $login_input;
        if (preg_match('/^[0-9+\-\s]{9,15}$/', $login_input)) {
            $users_by_phone = get_users([
                'meta_key'   => 'hsk_phone',
                'meta_value' => preg_replace('/\s+/', '', $login_input),
                'number'     => 1
            ]);
            if (!empty($users_by_phone)) {
                $user_to_login = $users_by_phone[0]->user_login;
            }
        }

        $user = wp_signon([
            'user_login'    => $user_to_login,
            'user_password' => $password,
            'remember'      => true
        ], is_ssl());

        if (is_wp_error($user)) {
            set_transient('hsk_portal_auth_error', 'Thông tin đăng nhập hoặc mật khẩu chưa chính xác.', 30);
            set_transient('hsk_portal_active_tab', 'login', 30);
        } else {
            wp_safe_redirect($_SERVER['REQUEST_URI']);
            exit;
        }
    }

    if ($action === 'register') {
        $display_name = sanitize_text_field($_POST['reg_fullname'] ?? '');
        $phone_raw    = sanitize_text_field($_POST['reg_phone'] ?? '');
        $phone        = preg_replace('/[^0-9+]/', '', $phone_raw);
        $email        = sanitize_email($_POST['reg_email'] ?? '');
        $password     = $_POST['reg_password'] ?? '';
        $init_level   = sanitize_text_field($_POST['reg_level'] ?? 'HSK 1');

        if (empty($display_name) || empty($phone) || empty($email) || empty($password)) {
            set_transient('hsk_portal_auth_error', 'Vui lòng điền đầy đủ Họ tên, Số điện thoại, Email và Mật khẩu.', 30);
            set_transient('hsk_portal_active_tab', 'register', 30);
            return;
        }

        if (!preg_match('/^(0|\+84)[0-9]{8,10}$/', $phone)) {
            set_transient('hsk_portal_auth_error', 'Số điện thoại không hợp lệ. Vui lòng nhập đúng số điện thoại đang hoạt động để bộ phận giáo vụ gọi điện xác thực.', 30);
            set_transient('hsk_portal_active_tab', 'register', 30);
            return;
        }

        // Tạo username tự động từ email hoặc số điện thoại để học viên không phải nghĩ username
        $base_username = sanitize_user(current(explode('@', $email)), true);
        if (empty($base_username) || username_exists($base_username)) {
            $base_username = 'hsk_' . substr($phone, -6) . '_' . wp_rand(10, 99);
        }

        $user_id = wp_create_user($base_username, $password, $email);
        if (is_wp_error($user_id)) {
            set_transient('hsk_portal_auth_error', $user_id->get_error_message(), 30);
            set_transient('hsk_portal_active_tab', 'register', 30);
            return;
        }

        wp_update_user(['ID' => $user_id, 'display_name' => $display_name]);
        update_user_meta($user_id, 'hsk_phone', $phone);
        update_user_meta($user_id, 'hsk_phone_verified', 'pending_call');

        hsk_update_wp_student_progress($user_id, [
            'phone'         => $phone,
            'phoneVerified' => 'pending_call',
            'selectedLevel' => $init_level,
            'addXp'         => 0,
            'activityLog'   => [
                'type'   => 'account_created',
                'detail' => 'Đăng ký tài khoản học viên (' . $init_level . ') — SĐT: ' . $phone
            ]
        ]);

        // Đồng bộ ngay thông tin học viên mới & SĐT sang Backend Quản trị
        $base_url = rtrim(get_option('hsk_coolify_app_url', 'http://localhost:3000'), '/');
        wp_remote_post($base_url . '/api/progress', [
            'timeout' => 3,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode([
                'userId'        => 'wp_' . $user_id,
                'studentName'   => $display_name,
                'email'         => $email,
                'phone'         => $phone,
                'phoneVerified' => 'pending_call',
                'selectedLevel' => $init_level,
                'addXp'         => 0
            ])
        ]);

        wp_set_current_user($user_id);
        wp_set_auth_cookie($user_id, true);
        wp_safe_redirect($_SERVER['REQUEST_URI']);
        exit;
    }
});

// ============================================================================
// 7. GIAO DIỆN ĐĂNG KÝ / ĐĂNG NHẬP & PHÒNG HỌC CHUẨN CHỈ CHO HỌC VIÊN
// ============================================================================
add_shortcode('hsk_academy_portal', function ($atts) {
    $atts = shortcode_atts([
        'course'        => 'hsk1',
        'height'        => '90vh',
        'require_login' => 'true'
    ], $atts);

    $base_url      = rtrim(get_option('hsk_coolify_app_url', 'http://localhost:3000'), '/');
    $require_login = ($atts['require_login'] !== 'false');

    ob_start();

    // MÀN HÌNH ĐĂNG KÝ / ĐĂNG NHẬP KHI HỌC VIÊN CHƯA LOGIN
    if ($require_login && !is_user_logged_in()) {
        $error_msg  = get_transient('hsk_portal_auth_error');
        $active_tab = get_transient('hsk_portal_active_tab') ?: 'register';
        if ($error_msg) delete_transient('hsk_portal_auth_error');
        delete_transient('hsk_portal_active_tab');
        ?>
        <style>
            .cinahsk-auth-wrapper {
                background: #f5f0e4;
                border: 2px solid #bfa988;
                border-radius: 18px;
                padding: 36px;
                color: #1c1e1d;
                font-family: "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
                max-width: 1120px;
                margin: 24px auto;
                box-shadow: 0 14px 36px rgba(44, 35, 22, 0.09);
            }
            .cinahsk-auth-grid {
                display: grid;
                grid-template-columns: 1.1fr 1fr;
                gap: 36px;
                align-items: center;
            }
            @media (max-width: 900px) {
                .cinahsk-auth-grid { grid-template-columns: 1fr; }
                .cinahsk-auth-wrapper { padding: 22px; }
            }
            .cinahsk-auth-card {
                background: #fbf8f1;
                border: 1.5px solid #bfa988;
                border-radius: 14px;
                padding: 28px;
                box-shadow: 0 6px 20px rgba(44, 35, 22, 0.06);
            }
            .cinahsk-auth-tabs {
                display: grid;
                grid-template-columns: 1fr 1fr;
                background: #f2ead9;
                padding: 4px;
                border-radius: 10px;
                border: 1px solid #d9cdb8;
                margin-bottom: 20px;
            }
            .cinahsk-tab-btn {
                border: none;
                background: transparent;
                padding: 10px;
                font-weight: 700;
                font-size: 14px;
                color: #656159;
                border-radius: 7px;
                cursor: pointer;
                transition: all 0.2s;
            }
            .cinahsk-tab-btn.active {
                background: #b91c1c;
                color: #fffdf9;
                box-shadow: 0 2px 6px rgba(185, 28, 28, 0.25);
            }
            .cinahsk-field { margin-bottom: 14px; }
            .cinahsk-field label {
                display: block;
                font-size: 13px;
                font-weight: 700;
                margin-bottom: 5px;
                color: #2c302e;
            }
            .cinahsk-input {
                width: 100%;
                padding: 11px 14px;
                border: 1.5px solid #bfa988;
                border-radius: 8px;
                background: #fffdf9;
                font-size: 14px;
                color: #1c1e1d;
                box-sizing: border-box;
            }
            .cinahsk-input:focus {
                outline: none;
                border-color: #b91c1c;
            }
            .cinahsk-phone-alert {
                background: #fffbeb;
                border: 1.5px solid #d97706;
                border-left: 5px solid #b91c1c;
                color: #92400e;
                padding: 12px 14px;
                border-radius: 8px;
                font-size: 13px;
                line-height: 1.5;
                margin-bottom: 16px;
            }
            .cinahsk-submit-btn {
                width: 100%;
                padding: 13px;
                background: #b91c1c;
                color: #fffdf9;
                border: none;
                border-radius: 9px;
                font-weight: 700;
                font-size: 15px;
                cursor: pointer;
                transition: background 0.2s;
            }
            .cinahsk-submit-btn:hover { background: #991b1b; }
            .cinahsk-feature-box {
                background: #fbf8f1;
                border: 1px solid #d9cdb8;
                border-left: 4px solid #b91c1c;
                padding: 14px 18px;
                border-radius: 10px;
                margin-bottom: 12px;
                font-size: 14px;
            }
        </style>

        <div class="cinahsk-auth-wrapper">
            <div class="cinahsk-auth-grid">
                <!-- Cột Thông tin Khóa học -->
                <div>
                    <div style="display:inline-block;background:#b91c1c;color:#fffdf9;padding:4px 12px;border-radius:5px;font-weight:700;font-size:12px;letter-spacing:1px;margin-bottom:12px;">
                        CINAHSK • HỆ THỐNG HỌC TRỰC TUYẾN HSK 1 – HSK 6
                    </div>
                    <h2 style="font-size:28px;line-height:1.35;margin:0 0 14px;color:#1c1e1d;font-family:'Georgia',serif;">
                        Rèn Luyện Toàn Diện Nghe • Nói • Đọc • Tập Viết Chữ Hán Theo Chuẩn HSK
                    </h2>
                    <p style="font-size:15px;color:#2c302e;line-height:1.65;margin-bottom:20px;">
                        Hệ thống học tập trực tuyến dành riêng cho học viên CinaHSK. Mỗi bài học tích hợp đầy đủ thẻ từ vựng phát âm chuẩn, băng ghi âm giáo trình, video bài giảng giáo viên, bảng tập viết chữ Hán từng nét và bài tập kiểm tra trình độ.
                    </p>

                    <div class="cinahsk-feature-box">
                        <strong>🎓 Lộ trình cá nhân hóa từ HSK 1 đến HSK 6:</strong> Tự do lựa chọn cấp độ phù hợp với năng lực, theo dõi thời lượng học tập và điểm đánh giá từng kỹ năng.
                    </div>
                    <div class="cinahsk-feature-box" style="border-left-color:#1e5b4f;">
                        <strong>🖌️ Tập viết chữ Hán & Chấm điểm phát âm trực tiếp:</strong> Tương thích hoàn toàn trên cả iPad (bút cảm ứng / ngón tay) và Máy tính.
                    </div>
                    <div class="cinahsk-feature-box" style="border-left-color:#8c5a2b;">
                        <strong>📞 Hỗ trợ & Xác thực học viên 1-1:</strong> Giáo vụ CinaHSK trực tiếp liên hệ qua điện thoại để xác nhận lộ trình và cấp quyền học tập.
                    </div>
                </div>

                <!-- Cột Form Đăng ký / Đăng nhập -->
                <div class="cinahsk-auth-card">
                    <div class="cinahsk-auth-tabs">
                        <button type="button" id="tab-btn-register" class="cinahsk-tab-btn <?php echo $active_tab === 'register' ? 'active' : ''; ?>" onclick="switchCinaAuthTab('register')">
                            Đăng Ký Học Viên Mới
                        </button>
                        <button type="button" id="tab-btn-login" class="cinahsk-tab-btn <?php echo $active_tab === 'login' ? 'active' : ''; ?>" onclick="switchCinaAuthTab('login')">
                            Đăng Nhập Tài Khoản
                        </button>
                    </div>

                    <?php if ($error_msg): ?>
                        <div style="background:#fef2f2;border:1px solid #b91c1c;color:#b91c1c;padding:11px 14px;border-radius:8px;margin-bottom:16px;font-size:13.5px;font-weight:600;">
                            ⚠️ <?php echo esc_html($error_msg); ?>
                        </div>
                    <?php endif; ?>

                    <!-- FORM 1: ĐĂNG KÝ HỌC VIÊN MỚI (CÓ CẢNH BÁO XÁC THỰC SỐ ĐIỆN THOẠI) -->
                    <form id="form-cina-register" method="post" style="display:<?php echo $active_tab === 'register' ? 'block' : 'none'; ?>;">
                        <?php wp_nonce_field('hsk_portal_auth_action', 'hsk_portal_nonce'); ?>
                        <input type="hidden" name="hsk_portal_action" value="register" />

                        <div class="cinahsk-phone-alert">
                            <strong>📞 Lưu ý quan trọng về Xác thực Số điện thoại:</strong><br/>
                            Vui lòng cung cấp <strong>số điện thoại chính xác bạn đang sử dụng</strong>. Bộ phận giáo vụ của chúng tôi sẽ <strong>gọi điện trực tiếp để xác thực thông tin học viên</strong> và kích hoạt lộ trình học cho bạn.
                        </div>

                        <div class="cinahsk-field">
                            <label>Họ và tên học viên <span style="color:#b91c1c;">*</span></label>
                            <input type="text" name="reg_fullname" class="cinahsk-input" required placeholder="Nhập đầy đủ họ và tên của bạn" />
                        </div>

                        <div class="cinahsk-field">
                            <label>Số điện thoại liên hệ (Dùng để gọi xác thực trước khi học) <span style="color:#b91c1c;">*</span></label>
                            <input type="tel" name="reg_phone" class="cinahsk-input" required pattern="^(0|\+84)[0-9\s\.\-]{8,12}$" placeholder="VD: 0912345678" />
                        </div>

                        <div class="cinahsk-field">
                            <label>Địa chỉ Email <span style="color:#b91c1c;">*</span></label>
                            <input type="email" name="reg_email" class="cinahsk-input" required placeholder="email@example.com" />
                        </div>

                        <div class="cinahsk-field">
                            <label>Trình độ bạn muốn đăng ký học <span style="color:#b91c1c;">*</span></label>
                            <select name="reg_level" class="cinahsk-input">
                                <option value="HSK 1">HSK 1 — Sơ Cấp 1 (Nhập môn 150 từ)</option>
                                <option value="HSK 2">HSK 2 — Sơ Cấp 2 (Giao tiếp 300 từ)</option>
                                <option value="HSK 3">HSK 3 — Trung Cấp 1 (600 từ)</option>
                                <option value="HSK 4">HSK 4 — Trung Cấp 2 (1200 từ)</option>
                                <option value="HSK 5">HSK 5 — Cao Cấp 1 (2500 từ)</option>
                                <option value="HSK 6">HSK 6 — Cao Cấp 2 (5000 từ)</option>
                            </select>
                        </div>

                        <div class="cinahsk-field">
                            <label>Mật khẩu đăng nhập <span style="color:#b91c1c;">*</span></label>
                            <input type="password" name="reg_password" class="cinahsk-input" required placeholder="Tối thiểu 6 ký tự" />
                        </div>

                        <div style="margin-bottom:16px;font-size:13px;color:#2c302e;">
                            <label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer;">
                                <input type="checkbox" required style="margin-top:3px;" />
                                <span>Tôi xác nhận số điện thoại trên là chính xác và đồng ý nhận cuộc gọi xác thực học viên từ giáo vụ trước khi học.</span>
                            </label>
                        </div>

                        <button type="submit" class="cinahsk-submit-btn">
                            Đăng Ký Tài Khoản & Vào Phòng Học ➡️
                        </button>
                    </form>

                    <!-- FORM 2: ĐĂNG NHẬP -->
                    <form id="form-cina-login" method="post" style="display:<?php echo $active_tab === 'login' ? 'block' : 'none'; ?>;">
                        <?php wp_nonce_field('hsk_portal_auth_action', 'hsk_portal_nonce'); ?>
                        <input type="hidden" name="hsk_portal_action" value="login" />

                        <div class="cinahsk-field">
                            <label>Số điện thoại, Email hoặc Tên đăng nhập</label>
                            <input type="text" name="log" class="cinahsk-input" required placeholder="Nhập SĐT hoặc Email đã đăng ký" />
                        </div>

                        <div class="cinahsk-field">
                            <label>Mật khẩu</label>
                            <input type="password" name="pwd" class="cinahsk-input" required placeholder="Nhập mật khẩu của bạn" />
                        </div>

                        <button type="submit" class="cinahsk-submit-btn" style="background:#1c1e1d;">
                            Đăng Nhập Vào Phòng Học ➡️
                        </button>
                    </form>
                </div>
            </div>
        </div>

        <script>
            function switchCinaAuthTab(tab) {
                document.getElementById('tab-btn-register').classList.toggle('active', tab === 'register');
                document.getElementById('tab-btn-login').classList.toggle('active', tab === 'login');
                document.getElementById('form-cina-register').style.display = (tab === 'register') ? 'block' : 'none';
                document.getElementById('form-cina-login').style.display = (tab === 'login') ? 'block' : 'none';
            }
        </script>
        <?php
        return ob_get_clean();
    }

    // MÀN HÌNH HỌC VIÊN ĐÃ ĐĂNG NHẬP (SẠCH SẼ, CHUYÊN NGHIỆP, KHÔNG HIỆN CHỮ KỸ THUẬT DB)
    $user      = wp_get_current_user();
    $profile   = hsk_get_wp_student_profile($user->ID);
    $sso_token = hsk_create_sso_token_for_current_user();
    $wp_api    = rest_url('hsk-academy/v1');

    $iframe_src = esc_url(add_query_arg([
        'course'    => $atts['course'],
        'sso_token' => $sso_token,
        'wp_api'    => rawurlencode($wp_api)
    ], $base_url));
    ?>
    <div class="hsk-wp-student-bar" style="max-width:1440px;margin:0 auto 10px;padding:12px 20px;background:#fbf8f1;border:1.5px solid #bfa988;border-radius:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;font-family:'Be Vietnam Pro',sans-serif;font-size:14px;">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span>👤 Học viên: <strong><?php echo esc_html($profile['studentName']); ?></strong></span>
            <?php if (!empty($profile['phone'])): ?>
                <span>• SĐT: <strong><?php echo esc_html($profile['phone']); ?></strong></span>
            <?php endif; ?>
            <?php if (($profile['phoneVerified'] ?? 'pending_call') === 'verified'): ?>
                <span style="background:#dcfce7;color:#166534;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:700;">
                    ✓ Đã xác thực học viên
                </span>
            <?php else: ?>
                <span style="background:#fef3c7;color:#92400e;border:1px solid #f59e0b;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:700;">
                    📞 Đang chờ giáo vụ gọi xác thực SĐT (Bạn đang được học thử Bài 1)
                </span>
            <?php endif; ?>
        </div>
        <div>
            <a href="<?php echo esc_url(wp_logout_url(get_permalink())); ?>" style="color:#b91c1c;text-decoration:none;font-weight:700;">🚪 Đăng xuất</a>
        </div>
    </div>

    <div class="hsk-wp-embed-container" style="width:100%;max-width:1440px;margin:0 auto;border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(44,35,22,0.14);border:2px solid #bfa988;background:#f5f0e4;">
        <iframe
            src="<?php echo $iframe_src; ?>"
            style="width:100%;height:<?php echo esc_attr($atts['height']); ?>;min-height:780px;border:none;display:block;"
            allow="microphone; autoplay; fullscreen; clipboard-write"
            loading="lazy"
            title="CinaHSK — Phòng Học Tiếng Trung Trực Tuyến">
        </iframe>
    </div>
    <?php
    return ob_get_clean();
});
