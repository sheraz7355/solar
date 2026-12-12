<?php

use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('falls back to the built-in media when nothing is set', function () {
    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('site.heroImage', null)
            ->where('site.heroVideo', null)
            ->where('site.heroVideoPoster', null)
            ->where('site.bankLogos', null)
            ->where('site.partnerLogos', null));
});

it('shares the hero image and video chosen in admin settings', function () {
    Setting::set('hero_image_url', '/storage/media/new-hero.webp');
    Setting::set('hero_video_url', '/storage/media/new-hero.mp4');
    Setting::set('hero_video_poster', '/storage/media/new-hero.jpg');

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('site.heroImage', '/storage/media/new-hero.webp')
            ->where('site.heroVideo', '/storage/media/new-hero.mp4')
            ->where('site.heroVideoPoster', '/storage/media/new-hero.jpg'));
});

it('treats cleared media as the built-in default', function () {
    Setting::set('hero_image_url', '');
    Setting::set('hero_video_url', '   ');
    Setting::set('bank_logos', '');

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('site.heroImage', null)
            ->where('site.heroVideo', null)
            ->where('site.bankLogos', null));
});

it('shares the bank and partner logo lists, skipping rows without an image', function () {
    Setting::set('bank_logos', json_encode([
        ['name' => 'Test Bank', 'logo' => '/storage/media/test-bank.png'],
        ['name' => 'No Image Bank', 'logo' => ''],
    ]));
    Setting::set('partner_logos', json_encode([
        ['name' => 'Acme Panels', 'logo' => '/storage/media/acme.png'],
    ]));

    $this->get('/solutions')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('site.bankLogos', [['name' => 'Test Bank', 'logo' => '/storage/media/test-bank.png']])
            ->where('site.partnerLogos', [['name' => 'Acme Panels', 'logo' => '/storage/media/acme.png']]));
});

it('ignores a logo list that is not valid JSON', function () {
    Setting::set('bank_logos', 'not json');
    Setting::set('partner_logos', '[]');

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('site.bankLogos', null)
            ->where('site.partnerLogos', null));
});

it('lets a signed-in admin save media settings', function () {
    $this->actingAs(App\Models\User::factory()->create())
        ->putJson('/api/settings', ['settings' => [
            'hero_image_url' => '/storage/media/x.webp',
            'bank_logos' => json_encode([['name' => 'A', 'logo' => '/storage/media/a.png']]),
        ]])
        ->assertOk();

    expect(Setting::get('hero_image_url'))->toBe('/storage/media/x.webp');
    $this->putJson('/api/settings', ['settings' => ['hero_image_url' => '']])->assertOk();
    expect(Setting::get('hero_image_url'))->toBeNull();
});
