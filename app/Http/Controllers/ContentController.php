<?php

namespace App\Http\Controllers;

use App\Support\SiteContent;
use Illuminate\Http\Request;

/** Admin: website copy (defaults live in resources/content/site.json). */
class ContentController extends Controller
{
    public function index()
    {
        // Cast so an empty set stays {} in JSON rather than [].
        return response()->json((object) SiteContent::overrides());
    }

    public function update(Request $request, string $section)
    {
        abort_unless(array_key_exists($section, SiteContent::defaults()), 404);

        $data = $request->validate(['values' => 'present|array']);

        SiteContent::save($section, $data['values']);

        return response()->json(SiteContent::section($section));
    }
}
