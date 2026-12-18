<?php

use App\Models\Setting;
use App\Models\User;
use App\Support\SiteContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->create();
});

it('keeps the content editor behind the admin login', function () {
    $this->getJson('/api/content')->assertUnauthorized();
    $this->putJson('/api/content/calculator', ['values' => ['title' => 'Hacked']])->assertUnauthorized();

    expect(SiteContent::overrides())->toBe([]);
});

it('saves the calculator and shares only the changed fields with the public pages', function () {
    $this->actingAs($this->admin)
        ->putJson('/api/content/calculator', ['values' => [
            ...SiteContent::defaults()['calculator'],
            'title' => 'New Title',
            'offsetPercent' => '80',
            'peakSunHours' => 'lots',
            'tariffs' => [['units' => '0', 'rate' => '30'], ['units' => '500', 'rate' => '62.5']],
        ]])
        ->assertOk()
        ->assertJsonPath('peakSunHours', 4.8);

    $this->get('/solutions')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('content.calculator', [
            'title' => 'New Title',
            'offsetPercent' => 80,
            'tariffs' => [['units' => 0, 'rate' => 30], ['units' => 500, 'rate' => 62.5]],
        ]));
});

it('forgets the changes once they match the built-in text again', function () {
    Setting::set('content.calculator', json_encode(['title' => 'Temporary']));

    $this->actingAs($this->admin)
        ->putJson('/api/content/calculator', ['values' => SiteContent::defaults()['calculator']])
        ->assertOk();

    expect(Setting::query()->where('key', 'content.calculator')->exists())->toBeFalse();
});

it('rejects a section that does not exist', function () {
    $this->actingAs($this->admin)->putJson('/api/content/nope', ['values' => []])->assertNotFound();
});

it('keeps website content out of the settings screen', function () {
    Setting::set('content.calculator', json_encode(['title' => 'Kept']));

    $this->actingAs($this->admin)->getJson('/api/settings')->assertJsonMissing(['content.calculator']);
    $this->actingAs($this->admin)
        ->putJson('/api/settings', ['settings' => ['content.calculator' => '{"title":"Overwritten"}']])
        ->assertOk();

    expect(SiteContent::section('calculator')['title'])->toBe('Kept');
});
