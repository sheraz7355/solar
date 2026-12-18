<?php

namespace App\Support;

use App\Models\Setting;

/**
 * Website copy the admin can edit (Admin > Website Pages).
 *
 * The built-in text lives in resources/content/site.json, which the frontend
 * imports too. Only fields the admin changed are stored, one settings row per
 * section ("content.<section>"), so improved defaults still reach the fields
 * nobody has touched.
 */
class SiteContent
{
    public const PREFIX = 'content.';

    private const MAX_TEXT = 10000;

    private const MAX_ITEMS = 100;

    /** @var array<string, array<string, mixed>>|null */
    private static ?array $defaults = null;

    /** @return array<string, array<string, mixed>> */
    public static function defaults(): array
    {
        return self::$defaults ??= json_decode(
            file_get_contents(resource_path('content/site.json')), true, 512, JSON_THROW_ON_ERROR,
        );
    }

    /**
     * Saved changes only, keyed by section. Read once per request, because the
     * SEO tags and several page sections all ask for them.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function overrides(): array
    {
        $request = request()->attributes;
        if (! $request->has(self::class)) {
            $request->set(self::class, self::load());
        }

        return $request->get(self::class);
    }

    /** @return array<string, mixed> Defaults with the admin's changes applied. */
    public static function section(string $section): array
    {
        return [...self::defaults()[$section], ...(self::overrides()[$section] ?? [])];
    }

    /** @return array<string, array<string, mixed>> */
    private static function load(): array
    {
        $rows = Setting::query()->where('key', 'like', self::PREFIX.'%')->pluck('value', 'key');

        $sections = [];
        foreach (self::defaults() as $section => $fields) {
            $saved = json_decode((string) ($rows[self::PREFIX.$section] ?? ''), true);
            $clean = is_array($saved) ? self::clean($fields, $saved) : [];
            if ($clean !== []) {
                $sections[$section] = $clean;
            }
        }

        return $sections;
    }

    /**
     * Store a section, keeping only the fields that differ from the defaults.
     * An empty array puts the whole section back to the built-in text.
     *
     * @param  array<string, mixed>  $values
     */
    public static function save(string $section, array $values): void
    {
        request()->attributes->remove(self::class);

        $fields = self::defaults()[$section];
        $changed = array_filter(
            self::clean($fields, $values),
            // Compared as JSON: 75 and 75.0 match, "+92300" and "92300" do not.
            fn ($value, $key) => json_encode($value) !== json_encode($fields[$key]),
            ARRAY_FILTER_USE_BOTH,
        );

        if ($changed === []) {
            Setting::query()->where('key', self::PREFIX.$section)->delete();

            return;
        }

        Setting::set(self::PREFIX.$section, json_encode($changed, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }

    /**
     * Keep only known fields, each forced to the type its default has, so a
     * bad value can never reach (and break) the public pages.
     *
     * @param  array<string, mixed>  $fields
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    private static function clean(array $fields, array $values): array
    {
        $clean = [];
        foreach ($fields as $key => $default) {
            if (! array_key_exists($key, $values)) {
                continue;
            }
            $value = self::coerce($default, $values[$key]);
            if ($value !== null) {
                $clean[$key] = $value;
            }
        }

        return $clean;
    }

    /** Returns null when the value cannot be used as the default's type. */
    private static function coerce(mixed $default, mixed $value): mixed
    {
        if (is_array($default)) {
            return is_array($value) ? self::coerceList($default, $value) : null;
        }

        if (is_int($default) || is_float($default)) {
            return is_numeric($value) ? $value + 0 : null;
        }

        // ConvertEmptyStringsToNull turns a cleared text field into null.
        return is_scalar($value) || $value === null
            ? mb_substr(trim((string) $value), 0, self::MAX_TEXT)
            : null;
    }

    /**
     * @param  list<mixed>  $default
     * @param  array<mixed>  $value
     * @return list<mixed>
     */
    private static function coerceList(array $default, array $value): array
    {
        $shape = $default[0] ?? '';
        $rows = [];

        foreach (array_slice(array_values($value), 0, self::MAX_ITEMS) as $row) {
            if (! is_array($shape)) {
                $row = self::coerce($shape, $row);
                if ($row !== null && $row !== '') {
                    $rows[] = $row;
                }

                continue;
            }
            if (! is_array($row)) {
                continue;
            }

            // Every row gets every field, so the pages never meet a gap.
            $item = [];
            foreach ($shape as $key => $sample) {
                $item[$key] = self::coerce($sample, $row[$key] ?? null)
                    ?? (is_array($sample) ? [] : 0);
            }
            if (array_filter($item, fn ($v) => $v !== '' && $v !== [] && $v !== 0) !== []) {
                $rows[] = $item;
            }
        }

        return $rows;
    }
}
