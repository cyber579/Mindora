<?php

test('the application serves the integrated Mindora Blade view with all nine screens', function () {
    $response = $this->get('/');

    $response->assertStatus(200)
        ->assertSee('name="csrf-token"', false)
        ->assertDontSee('fillDemoBtn')
        ->assertDontSee('@vite');

    foreach ([
        'page-login',
        'page-register',
        'page-dashboard',
        'page-mood',
        'page-journal',
        'page-journal-editor',
        'page-history',
        'page-statistics',
        'page-profile',
    ] as $screenId) {
        $response->assertSee('id="'.$screenId.'"', false);
    }
});
