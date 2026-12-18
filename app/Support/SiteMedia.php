<?php

namespace App\Support;

use App\Models\Setting;

/**
 * Site-wide media the admin can swap in Website Pages: the home hero image and
 * video, and the bank / partner logo lists. An empty value means "use the
 * built-in default", which lives in resources/js/data/siteMedia.js.
 */
class SiteMedia
{
    public const KEYS = [
        'hero_image_url',
        'hero_video_url',
        'hero_video_poster',
        'bank_logos',
        'partner_logos',
    ];

    /** @return array<string, mixed> */
    public static function shared(): array
    {
        $values = Setting::query()->whereIn('key', self::KEYS)->pluck('value', 'key');

        return [
            'heroImage' => self::text($values['hero_image_url'] ?? null),
            'heroVideo' => self::text($values['hero_video_url'] ?? null),
            'heroVideoPoster' => self::text($values['hero_video_poster'] ?? null),
            'bankLogos' => self::logos($values['bank_logos'] ?? null),
            'partnerLogos' => self::logos($values['partner_logos'] ?? null),
        ];
    }

    private static function text(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }

    /**
     * Decode a JSON list of {name, logo}. Returns null (use the defaults)
     * when nothing usable is stored.
     *
     * @return list<array{name: string, logo: string}>|null
     */
    private static function logos(?string $json): ?array
    {
        $rows = json_decode((string) $json, true);

        if (! is_array($rows)) {
            return null;
        }

        $logos = [];
        foreach ($rows as $row) {
            $logo = is_array($row) ? trim((string) ($row['logo'] ?? '')) : '';
            if ($logo === '') {
                continue;
            }
            $logos[] = ['name' => trim((string) ($row['name'] ?? '')), 'logo' => $logo];
        }

        return $logos === [] ? null : $logos;
    }
}
