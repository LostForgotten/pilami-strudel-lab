<?php
if (!defined('ABSPATH')) {
    exit;
}

function pilami_tempera_control_enqueue_assets() {
    if (!is_singular()) {
        return;
    }

    $page = get_post();
    if (!$page || !has_shortcode($page->post_content, 'pilami_tempera_control')) {
        return;
    }

    $plugin_file = dirname(__DIR__) . '/pilami-tempera-control.php';
    $plugin_url = plugin_dir_url($plugin_file);
    wp_enqueue_style(
        'pilami-tempera-feedback',
        $plugin_url . 'assets/tempera-feedback-0.1.0.css',
        array(),
        '0.1.0'
    );
    wp_enqueue_script(
        'pilami-tempera-particles-party',
        $plugin_url . 'assets/tempera-particles-party-0.1.0.js',
        array(),
        '0.1.0',
        true
    );
    wp_enqueue_script(
        'pilami-tempera-shader-presets',
        $plugin_url . 'assets/tempera-shader-presets-0.1.0.js',
        array(),
        '0.1.0',
        true
    );
    wp_enqueue_script(
        'pilami-tempera-feedback',
        $plugin_url . 'assets/tempera-feedback-0.1.0.js',
        array('pilami-tempera-shader-presets', 'pilami-tempera-particles-party'),
        '0.1.0',
        true
    );
}
add_action('wp_enqueue_scripts', 'pilami_tempera_control_enqueue_assets');

function pilami_tempera_control_shortcode() {
    ob_start();
    ?>
    <main class="pilami-tempera" data-tempera-feedback>
        <header class="pt-header">
            <div>
                <p class="pt-kicker">PILAMI · EXPÉRIMENTAL</p>
                <h1>Tempera <span>Feedback</span></h1>
                <p class="pt-subtitle">Matrice MIDI et propagation particulaire en direct</p>
            </div>
            <div class="pt-top-actions">
                <div class="pt-status-wrap">
                    <span class="pt-status-dot" data-status-dot></span>
                    <span data-midi-status>En attente du MIDI</span>
                </div>
                <button type="button" class="pt-account-indicator" data-tempera-account data-account-api="<?php echo esc_url(admin_url('admin-ajax.php')); ?>" data-account-login="<?php echo esc_url(wp_login_url(get_permalink())); ?>" data-state="unknown" title="Connexion WordPress à vérifier" aria-label="Connexion WordPress à vérifier" hidden>
                    <span class="pt-account-led" aria-hidden="true"></span>
                    <span class="pt-account-label" data-account-label role="status" aria-live="polite">Connexion WordPress à vérifier</span>
                </button>
            </div>
        </header>

        <section class="pt-stage">
            <aside class="pt-panel">
                <div class="pt-panel-title">
                    <div>
                        <h2>Matrice Tempera</h2>
                        <p>8 × 8 · cellules reçues par MIDI</p>
                    </div>
                    <span class="pt-live-mark">LIVE</span>
                </div>

                <div class="pt-grid" data-tempera-grid aria-label="Matrice Tempera 8 par 8"></div>

                <div class="pt-emitters">
                    <span class="pt-label">ÉMETTEUR ACTIF</span>
                    <div class="pt-emitter-buttons">
                        <button type="button" data-emitter="0" aria-pressed="true"><i></i>E1</button>
                        <button type="button" data-emitter="1" aria-pressed="false"><i></i>E2</button>
                        <button type="button" data-emitter="2" aria-pressed="false"><i></i>E3</button>
                        <button type="button" data-emitter="3" aria-pressed="false"><i></i>E4</button>
                    </div>
                    <div class="pt-parameter-readout" aria-live="polite">
                        <span class="pt-label" data-parameter-emitter>PARAMÈTRES · E1</span>
                        <div class="pt-parameter-values">
                            <span>Grain <b data-parameter="grainLength">—</b></span>
                            <span>Densité <b data-parameter="grainDensity">—</b></span>
                            <span>Spray X <b data-parameter="sprayX">—</b></span>
                            <span>Spray Y <b data-parameter="sprayY">—</b></span>
                            <span>Rel. X <b data-parameter="relativeX">—</b></span>
                            <span>Rel. Y <b data-parameter="relativeY">—</b></span>
                        </div>
                    </div>
                </div>

                <div class="pt-midi">
                    <label for="pt-midi-input">ENTRÉE MIDI</label>
                    <select id="pt-midi-input" data-midi-input disabled>
                        <option>Connecte le MIDI pour choisir un port</option>
                    </select>
                    <button type="button" class="pt-connect" data-midi-connect>Connecter le MIDI</button>
                    <p class="pt-midi-help" data-midi-help>Choisis l’entrée LoopMIDI qui reçoit Tempera depuis Ableton.</p>
                </div>

                <div class="pt-footer-actions">
                    <button type="button" class="pt-test" data-test-cell>Tester une cellule</button>
                    <button type="button" class="pt-fullscreen" data-fullscreen aria-label="Plein écran">⛶</button>
                </div>
            </aside>

            <section class="pt-visual-panel" aria-label="Feedback particulaire">
                <div class="pt-visual-meta">
                    <div>
                        <span class="pt-label">FEEDBACK VISUEL</span>
                        <span class="pt-visual-caption">les notes deviennent matière</span>
                    </div>
                    <div class="pt-visual-tools">
                        <label class="pt-preset-label" for="pt-visual-preset">PRESET</label>
                        <select id="pt-visual-preset" data-visual-preset aria-label="Preset visuel">
                            <option value="particles-party">Particles Party · Shadertoy</option>
                            <option value="particles-party-tempera" selected>Particles Party · Tempera</option>
                            <option value="tempera-particles">Particules Tempera</option>
                        </select>
                        <button type="button" class="pt-import-preset" data-import-visual title="Importer un fichier Image.txt, ou sélectionner ensemble Buffer A.txt, Common.txt et Image.txt">Importer .txt</button>
                        <input type="file" accept=".txt,text/plain" data-visual-import-file multiple hidden>
                        <span data-particle-count>0 particule</span>
                    </div>
                </div>
                <details class="pt-uniform-panel" data-shader-controls hidden>
                    <summary>Paramètres du shader · MIDI Learn</summary>
                    <div class="pt-uniform-list" data-shader-control-list></div>
                </details>
                <canvas class="pt-shader-canvas" data-shader-canvas aria-hidden="true"></canvas>
                <canvas class="pt-canvas" data-particle-canvas></canvas>
                <div class="pt-shader-error" data-shader-error role="status" hidden></div>
                <div class="pt-visual-hint">Note ON → émission · Note OFF → dispersion des particules</div>
            </section>
        </section>
    </main>
    <?php
    return ob_get_clean();
}
add_shortcode('pilami_tempera_control', 'pilami_tempera_control_shortcode');

function pilami_tempera_control_connection() {
    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0');
    $authenticated = is_user_logged_in();
    wp_send_json_success(array(
        'authenticated' => $authenticated,
        'admin' => $authenticated && current_user_can('manage_options'),
    ));
}
add_action('wp_ajax_pilami_tempera_control_connection', 'pilami_tempera_control_connection');
add_action('wp_ajax_nopriv_pilami_tempera_control_connection', 'pilami_tempera_control_connection');


function pilami_tempera_control_create_page() {
    if (!current_user_can('manage_options') || get_page_by_path('tempera', OBJECT, 'page')) {
        return;
    }
    wp_insert_post(array(
        'post_type' => 'page',
        'post_status' => 'publish',
        'post_title' => 'Tempera Control',
        'post_name' => 'tempera',
        'post_content' => '[pilami_tempera_control]',
    ));
}
add_action('admin_init', 'pilami_tempera_control_create_page');


function pilami_tempera_control_hide_admin_bar() {
    if (is_admin() || !is_singular()) {
        return;
    }

    $page = get_queried_object();
    if ($page instanceof WP_Post && has_shortcode($page->post_content, 'pilami_tempera_control')) {
        show_admin_bar(false);
    }
}
add_action('wp', 'pilami_tempera_control_hide_admin_bar');

add_filter('body_class', function ($classes) {
    if (is_singular()) {
        $page = get_post();
        if ($page && has_shortcode($page->post_content, 'pilami_tempera_control')) {
            $classes[] = 'pilami-tempera-control-page';
        }
    }
    return $classes;
});
