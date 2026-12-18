<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Support\SiteContent;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SettingController extends Controller
{
    public function index()
    {
        return response()->json($this->settings());
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'settings' => 'required|array',
            'settings.*' => 'nullable|string',
        ]);

        foreach ($data['settings'] as $key => $value) {
            // Website copy has its own editor (ContentController).
            if (! Str::startsWith($key, SiteContent::PREFIX)) {
                Setting::set($key, $value);
            }
        }

        return response()->json($this->settings());
    }

    private function settings()
    {
        return Setting::query()
            ->whereNot('key', 'like', SiteContent::PREFIX.'%')
            ->pluck('value', 'key');
    }
}
